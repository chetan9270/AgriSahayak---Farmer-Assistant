import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ExternalLink,
  CheckCircle2,
  XCircle,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Search,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { checkSchemesEligibility, checkSingleSchemeEligibility } from "../api/schemeApi";
import { getApiErrorMessage } from "../api/client";
import { useFarms } from "../context/FarmContext";
import { INDIAN_STATES } from "../constants/options";
import Alert from "../components/Alert";
import LoadingSpinner from "../components/LoadingSpinner";
import FarmSummaryBanner from "../components/FarmSummaryBanner";

const STATUS_BADGES = {
  likely_eligible: {
    label: "Likely eligible",
    classes: "bg-agri-100 text-agri-800 border-agri-200",
    icon: CheckCircle2,
  },
  not_eligible: {
    label: "Not eligible",
    classes: "bg-red-50 text-red-700 border-red-200",
    icon: XCircle,
  },
  more_info_required: {
    label: "More information required",
    classes: "bg-amber-50 text-amber-800 border-amber-200",
    icon: HelpCircle,
  },
};

const SchemesPage = () => {
  const { selectedFarm } = useFarms();

  const [stateFilter, setStateFilter] = useState(selectedFarm?.state || "");
  const [searchTerm, setSearchTerm] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedId, setExpandedId] = useState(null);
  const [answersByScheme, setAnswersByScheme] = useState({});
  const [checkingSchemeId, setCheckingSchemeId] = useState(null);

  useEffect(() => {
    if (selectedFarm?.state && !stateFilter) {
      setStateFilter(selectedFarm.state);
    }
  }, [selectedFarm, stateFilter]);

  const loadAndCheckSchemes = useCallback(
    async (chosenState) => {
      setLoading(true);
      setError("");
      try {
        const res = await checkSchemesEligibility({
          farmId: selectedFarm?.id || null,
          state: chosenState || null,
          answers: answersByScheme,
        });
        setResults(res.data.results || []);
      } catch (err) {
        setError(getApiErrorMessage(err, "Unable to fetch government schemes."));
      } finally {
        setLoading(false);
      }
    },
    [selectedFarm?.id]
  );

  useEffect(() => {
    loadAndCheckSchemes(stateFilter);
  }, [stateFilter, loadAndCheckSchemes]);

  const handleAnswerChange = (schemeId, questionKey, value) => {
    setAnswersByScheme((prev) => ({
      ...prev,
      [schemeId]: {
        ...(prev[schemeId] || {}),
        [questionKey]: value,
      },
    }));
  };

  const handleRecheckScheme = async (schemeId) => {
    setError("");
    setCheckingSchemeId(schemeId);
    try {
      const res = await checkSingleSchemeEligibility(schemeId, {
        farmId: selectedFarm?.id || null,
        state: stateFilter || null,
        answers: answersByScheme[schemeId] || {},
      });

      setResults((prev) =>
        prev.map((entry) =>
          entry.scheme.id === schemeId
            ? { scheme: res.data.scheme, eligibility: res.data.eligibility }
            : entry
        )
      );
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not re-check eligibility."));
    } finally {
      setCheckingSchemeId(null);
    }
  };

  const filteredResults = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) return results;
    return results.filter(({ scheme }) => {
      return (
        scheme.name.toLowerCase().includes(query) ||
        scheme.shortName.toLowerCase().includes(query) ||
        scheme.category.toLowerCase().includes(query) ||
        scheme.description.toLowerCase().includes(query)
      );
    });
  }, [results, searchTerm]);

  const hasUnverifiedSamples = results.some(({ scheme }) => !scheme.verified);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Government Scheme Finder</h1>
        <p className="mt-1 text-sm text-stone-600">
          Rule-based eligibility checking (no LLM) using your state, active farm details, and only the extra answers required by a scheme rule.
        </p>
      </div>

      <FarmSummaryBanner />

      {hasUnverifiedSamples && (
        <Alert
          type="warning"
          title="Sample Data Notice"
          message="Records labeled 'Unverified sample' are starter templates only. Always confirm actual benefits, deadlines, exclusions, and documents on the official .gov.in portal."
        />
      )}

      {/* Filter Bar */}
      <div className="card grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label htmlFor="scheme-search" className="label-text">Search Schemes</label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-stone-400" />
            <input
              id="scheme-search"
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by scheme name or category..."
              className="input-field pl-9"
            />
          </div>
        </div>

        <div>
          <label htmlFor="state-filter" className="label-text">Filter by State</label>
          <select
            id="state-filter"
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="input-field"
          >
            <option value="">All India (Central + All States)</option>
            {INDIAN_STATES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
      </div>

      <Alert type="error" message={error} />

      {loading ? (
        <LoadingSpinner label="Evaluating schemes against your farm rules..." />
      ) : filteredResults.length === 0 ? (
        <div className="card py-10 text-center text-sm text-stone-600">
          No schemes matched your filter. If your MongoDB database is empty, run{" "}
          <code className="rounded bg-stone-100 px-1.5 py-0.5 text-xs">
            npm run seed:schemes
          </code>{" "}
          inside <code className="rounded bg-stone-100 px-1.5 py-0.5 text-xs">backend/</code>.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredResults.map(({ scheme, eligibility }) => {
            const badge = STATUS_BADGES[eligibility.status] || STATUS_BADGES.more_info_required;
            const StatusIcon = badge.icon;
            const isExpanded = expandedId === scheme.id;
            const currentAnswers = answersByScheme[scheme.id] || {};
            const extraQuestions = (eligibility.missingQuestions || []).filter(
              (q) => q.source === "question"
            );

            return (
              <article key={scheme.id} className="card space-y-4">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-stone-700">
                        {scheme.level === "central" ? "Central" : "State"} · {scheme.category}
                      </span>

                      {scheme.verified ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-agri-200 bg-agri-50 px-2.5 py-0.5 text-[11px] font-semibold text-agri-800">
                          <ShieldCheck className="h-3 w-3" />
                          Verified {scheme.verificationDate ? `(${scheme.verificationDate})` : ""}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                          <ShieldAlert className="h-3 w-3" />
                          Unverified sample
                        </span>
                      )}
                    </div>

                    <h2 className="text-lg font-bold text-stone-900">{scheme.name}</h2>
                    <p className="text-sm text-stone-600">{scheme.description}</p>
                  </div>

                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${badge.classes}`}
                  >
                    <StatusIcon className="h-3.5 w-3.5" />
                    {eligibility.statusLabel}
                  </span>
                </div>

                {/* Rule Evaluation Reason */}
                <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5 text-xs text-stone-700">
                  <p className="font-semibold text-stone-900">{eligibility.summary}</p>
                  {eligibility.passedReasons?.length > 0 && (
                    <ul className="mt-1.5 space-y-0.5 text-agri-800">
                      {eligibility.passedReasons.map((reason, idx) => (
                        <li key={`pass-${idx}`}>• {reason}</li>
                      ))}
                    </ul>
                  )}
                  {eligibility.failedReasons?.length > 0 && (
                    <ul className="mt-1.5 space-y-0.5 text-red-700">
                      {eligibility.failedReasons.map((reason, idx) => (
                        <li key={`fail-${idx}`}>• {reason}</li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Additional Rule Questions (only shown when required!) */}
                {eligibility.status === "more_info_required" && extraQuestions.length > 0 && (
                  <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-amber-900">
                      Additional information required for this rule check
                    </p>

                    {extraQuestions.map((q) => (
                      <div key={q.key} className="space-y-1.5">
                        <p className="text-sm font-medium text-stone-900">{q.label}</p>
                        {q.helpText && <p className="text-xs text-stone-600">{q.helpText}</p>}

                        {q.type === "boolean" && (
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleAnswerChange(scheme.id, q.key, true)}
                              className={`rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition ${
                                currentAnswers[q.key] === true
                                  ? "border-agri-600 bg-agri-600 text-white"
                                  : "border-stone-300 bg-white text-stone-700 hover:bg-stone-50"
                              }`}
                            >
                              Yes
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAnswerChange(scheme.id, q.key, false)}
                              className={`rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition ${
                                currentAnswers[q.key] === false
                                  ? "border-agri-600 bg-agri-600 text-white"
                                  : "border-stone-300 bg-white text-stone-700 hover:bg-stone-50"
                              }`}
                            >
                              No
                            </button>
                          </div>
                        )}

                        {q.type === "select" && (
                          <select
                            value={currentAnswers[q.key] || ""}
                            onChange={(e) => handleAnswerChange(scheme.id, q.key, e.target.value)}
                            className="input-field max-w-xs"
                          >
                            <option value="">Select an option</option>
                            {(q.options || []).map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        )}

                        {q.type === "number" && (
                          <input
                            type="number"
                            value={currentAnswers[q.key] ?? ""}
                            onChange={(e) => handleAnswerChange(scheme.id, q.key, e.target.value)}
                            className="input-field max-w-xs"
                          />
                        )}
                      </div>
                    ))}

                    <button
                      type="button"
                      disabled={checkingSchemeId === scheme.id}
                      onClick={() => handleRecheckScheme(scheme.id)}
                      className="btn-primary px-3.5 py-2 text-xs"
                    >
                      {checkingSchemeId === scheme.id ? "Checking..." : "Check Eligibility"}
                    </button>
                  </div>
                )}

                {/* Actions Row */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 pt-3">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : scheme.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-agri-700 hover:underline"
                  >
                    {isExpanded ? (
                      <>
                        Hide scheme details
                        <ChevronUp className="h-4 w-4" />
                      </>
                    ) : (
                      <>
                        View benefits, documents & steps
                        <ChevronDown className="h-4 w-4" />
                      </>
                    )}
                  </button>

                  <a
                    href={scheme.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:underline"
                  >
                    Official Portal
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>

                {/* Expandable Details */}
                {isExpanded && (
                  <div className="grid gap-4 border-t border-stone-200 pt-4 text-sm sm:grid-cols-2">
                    <div>
                      <h3 className="font-bold text-stone-900">Benefits</h3>
                      <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs text-stone-700">
                        {(scheme.benefits || []).map((b, idx) => (
                          <li key={`ben-${idx}`}>{b}</li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <h3 className="font-bold text-stone-900">Eligibility Summary</h3>
                      <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs text-stone-700">
                        {(scheme.eligibilitySummary || []).map((item, idx) => (
                          <li key={`elig-${idx}`}>{item}</li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <h3 className="font-bold text-stone-900">Required Documents</h3>
                      <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs text-stone-700">
                        {(scheme.requiredDocuments || []).map((doc, idx) => (
                          <li key={`doc-${idx}`}>{doc}</li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <h3 className="font-bold text-stone-900">Application Steps</h3>
                      <ol className="mt-1.5 list-decimal space-y-1 pl-5 text-xs text-stone-700">
                        {(scheme.applicationSteps || []).map((step, idx) => (
                          <li key={`step-${idx}`}>{step}</li>
                        ))}
                      </ol>
                    </div>

                    {scheme.sourceNote && (
                      <p className="sm:col-span-2 rounded-lg bg-stone-100 px-3 py-2 text-xs text-stone-600">
                        {scheme.sourceNote}
                      </p>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default SchemesPage;
