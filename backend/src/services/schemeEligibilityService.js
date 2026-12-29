const normalizeText = (value) => String(value || "").trim().toLowerCase();

const parseAnswerValue = (question, rawValue) => {
  if (rawValue === undefined || rawValue === null || rawValue === "") {
    return { provided: false, value: null };
  }

  if (question.type === "boolean") {
    if (typeof rawValue === "boolean") return { provided: true, value: rawValue };
    const normalized = normalizeText(rawValue);
    if (["true", "yes", "1"].includes(normalized)) return { provided: true, value: true };
    if (["false", "no", "0"].includes(normalized)) return { provided: true, value: false };
    return { provided: false, value: null };
  }

  if (question.type === "number") {
    const num = Number(rawValue);
    if (Number.isFinite(num)) return { provided: true, value: num };
    return { provided: false, value: null };
  }

  return { provided: true, value: String(rawValue).trim() };
};

const evaluateRuleCondition = (operator, actual, expected) => {
  switch (operator) {
    case "equals":
      if (typeof actual === "string" && typeof expected === "string") {
        return normalizeText(actual) === normalizeText(expected);
      }
      return actual === expected;
    case "in":
      if (!Array.isArray(expected)) return false;
      return expected.some((item) => normalizeText(item) === normalizeText(actual));
    case "lte":
      return Number(actual) <= Number(expected);
    case "gte":
      return Number(actual) >= Number(expected);
    default:
      return false;
  }
};

/**
 * Pure deterministic rule-based eligibility checker (NO LLM).
 * Returns status: "likely_eligible" | "not_eligible" | "more_info_required"
 */
const evaluateSchemeEligibility = (scheme, { farm = null, state = null, answers = {} } = {}) => {
  const passedReasons = [];
  const failedReasons = [];
  const missingQuestions = [];
  const rules = scheme.rules || {};

  const effectiveState = state || farm?.state || null;

  // 1. State applicability rule
  const schemeStates = Array.isArray(scheme.states) ? scheme.states : ["ALL"];
  const isAllIndia = schemeStates.some((s) => normalizeText(s) === "all");

  if (!isAllIndia) {
    if (!effectiveState) {
      missingQuestions.push({
        key: "__state",
        label: "Which state is your farm located in?",
        helpText: `This scheme only applies to: ${schemeStates.join(", ")}.`,
        type: "select",
        options: schemeStates,
        source: "farm",
      });
    } else if (schemeStates.some((s) => normalizeText(s) === normalizeText(effectiveState))) {
      passedReasons.push(`State matches: ${effectiveState}.`);
    } else {
      failedReasons.push(
        `This scheme is limited to ${schemeStates.join(", ")}, while the selected state is ${effectiveState}.`
      );
    }
  } else {
    passedReasons.push("Applicable across Indian states/UTs (subject to scheme terms).");
  }

  // If state already disqualifies the scheme, skip extra farm/rule questions
  if (failedReasons.length > 0) {
    return buildResult("not_eligible", passedReasons, failedReasons, []);
  }

  // 2. Farm area rules (only evaluated if the scheme specifies min/max area)
  const hasAreaRule = rules.minAreaAcres !== null && rules.minAreaAcres !== undefined ||
    rules.maxAreaAcres !== null && rules.maxAreaAcres !== undefined;

  if (hasAreaRule) {
    if (!farm) {
      missingQuestions.push({
        key: "__farm",
        label: "Select or add a farm so land area can be checked against this rule.",
        helpText: "Add farm area details on the Farms page.",
        type: "farm_required",
        options: [],
        source: "farm",
      });
    } else {
      const areaInAcres = typeof farm.getAreaInAcres === "function"
        ? farm.getAreaInAcres()
        : Number(farm.areaInAcres || farm.area);

      if (rules.minAreaAcres !== null && rules.minAreaAcres !== undefined) {
        if (areaInAcres >= rules.minAreaAcres) {
          passedReasons.push(`Farm area (${areaInAcres} acres) meets minimum (${rules.minAreaAcres} acres).`);
        } else {
          failedReasons.push(
            `Farm area (${areaInAcres} acres) is below the minimum requirement (${rules.minAreaAcres} acres).`
          );
        }
      }

      if (rules.maxAreaAcres !== null && rules.maxAreaAcres !== undefined) {
        if (areaInAcres <= rules.maxAreaAcres) {
          passedReasons.push(`Farm area (${areaInAcres} acres) is within maximum (${rules.maxAreaAcres} acres).`);
        } else {
          failedReasons.push(
            `Farm area (${areaInAcres} acres) exceeds the maximum limit (${rules.maxAreaAcres} acres).`
          );
        }
      }
    }
  }

  // 3. Allowed crop rule (if defined)
  if (Array.isArray(rules.allowedCrops) && rules.allowedCrops.length > 0) {
    if (!farm || !farm.currentCrop) {
      missingQuestions.push({
        key: "__crop",
        label: "Select a farm with a current crop to check crop eligibility.",
        helpText: `Eligible crops include: ${rules.allowedCrops.join(", ")}.`,
        type: "farm_required",
        options: rules.allowedCrops,
        source: "farm",
      });
    } else if (rules.allowedCrops.some((c) => normalizeText(c) === normalizeText(farm.currentCrop))) {
      passedReasons.push(`Current crop (${farm.currentCrop}) matches scheme criteria.`);
    } else {
      failedReasons.push(
        `Current crop (${farm.currentCrop}) is not in the listed eligible crops (${rules.allowedCrops.join(", ")}).`
      );
    }
  }

  // 4. Allowed soil types rule (if defined)
  if (Array.isArray(rules.allowedSoilTypes) && rules.allowedSoilTypes.length > 0) {
    if (!farm || !farm.soilType) {
      missingQuestions.push({
        key: "__soilType",
        label: "Select a farm with a soil type recorded.",
        helpText: `Applies to soil types: ${rules.allowedSoilTypes.join(", ")}.`,
        type: "farm_required",
        options: rules.allowedSoilTypes,
        source: "farm",
      });
    } else if (rules.allowedSoilTypes.some((s) => normalizeText(s) === normalizeText(farm.soilType))) {
      passedReasons.push(`Soil type (${farm.soilType}) matches scheme criteria.`);
    } else {
      failedReasons.push(`Soil type (${farm.soilType}) does not match (${rules.allowedSoilTypes.join(", ")}).`);
    }
  }

  // 5. Allowed irrigation types rule (if defined)
  if (Array.isArray(rules.allowedIrrigationTypes) && rules.allowedIrrigationTypes.length > 0) {
    if (!farm || !farm.irrigationType) {
      missingQuestions.push({
        key: "__irrigationType",
        label: "Select a farm with an irrigation type recorded.",
        helpText: `Applies to irrigation types: ${rules.allowedIrrigationTypes.join(", ")}.`,
        type: "farm_required",
        options: rules.allowedIrrigationTypes,
        source: "farm",
      });
    } else if (
      rules.allowedIrrigationTypes.some((i) => normalizeText(i) === normalizeText(farm.irrigationType))
    ) {
      passedReasons.push(`Irrigation type (${farm.irrigationType}) matches scheme criteria.`);
    } else {
      failedReasons.push(
        `Irrigation type (${farm.irrigationType}) does not match (${rules.allowedIrrigationTypes.join(", ")}).`
      );
    }
  }

  // If farm-level rules already disqualify, do NOT ask extra questions unnecessarily
  if (failedReasons.length > 0) {
    return buildResult("not_eligible", passedReasons, failedReasons, []);
  }

  // 6. Additional rule-specific questions (asked only when needed)
  const additionalQuestions = Array.isArray(rules.additionalQuestions) ? rules.additionalQuestions : [];
  for (const question of additionalQuestions) {
    const parsed = parseAnswerValue(question, answers[question.key]);

    if (!parsed.provided) {
      missingQuestions.push({
        key: question.key,
        label: question.label,
        helpText: question.helpText || "",
        type: question.type,
        options: question.options || [],
        source: "question",
      });
      continue;
    }

    const ok = evaluateRuleCondition(question.operator, parsed.value, question.expectedValue);
    if (ok) {
      passedReasons.push(question.passReason);
    } else {
      failedReasons.push(question.failReason);
    }
  }

  if (failedReasons.length > 0) {
    return buildResult("not_eligible", passedReasons, failedReasons, []);
  }

  if (missingQuestions.length > 0) {
    return buildResult("more_info_required", passedReasons, [], missingQuestions);
  }

  return buildResult("likely_eligible", passedReasons, [], []);
};

const buildResult = (status, passedReasons, failedReasons, missingQuestions) => {
  const statusLabels = {
    likely_eligible: "Likely eligible",
    not_eligible: "Not eligible",
    more_info_required: "More information required",
  };

  let summary = "";
  if (status === "likely_eligible") {
    summary = "Based on the available rules and details, you appear likely eligible. Verify final terms officially before applying.";
  } else if (status === "not_eligible") {
    summary = failedReasons[0] || "One or more scheme rules were not met.";
  } else {
    summary = `Please answer ${missingQuestions.length} required question(s) to complete this rule check.`;
  }

  return {
    status,
    statusLabel: statusLabels[status],
    summary,
    passedReasons,
    failedReasons,
    missingQuestions,
  };
};

module.exports = { evaluateSchemeEligibility };
