/**
 * Seeds CLEARLY LABELED unverified sample scheme records into MongoDB.
 *
 * IMPORTANT:
 * - Do NOT treat these records as officially verified rules or amounts.
 * - Replace/update each record with data verified directly from the official
 *   government portal, then set verified: true, dataStatus: "verified", and
 *   verificationDate to the date you checked the portal.
 */
const { validateCoreEnv } = require("../config/env");
const { connectDB, disconnectDB } = require("../config/db");
const Scheme = require("../models/Scheme");

const UNVERIFIED_NOTE =
  "UNVERIFIED SAMPLE DATA: This record is a starter template for student testing only. Exact benefits, exclusions, documents, and deadlines must be verified on the official government portal before use.";

const sampleSchemes = [
  {
    code: "PM_KISAN_SAMPLE",
    name: "Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)",
    shortName: "PM-KISAN",
    category: "Income Support",
    level: "central",
    states: ["ALL"],
    description:
      "Central sector farmer income-support portal entry (sample template — verify current scheme guidelines and exclusion rules on the official portal).",
    benefits: [
      "Direct Benefit Transfer (DBT) financial assistance to eligible farmer families — verify current installment amount and schedule on pmkisan.gov.in.",
    ],
    eligibilitySummary: [
      "Intended for eligible landholding farmer families across India, subject to official exclusion categories.",
      "Verify latest landholding, e-KYC, and exclusion criteria on the official portal.",
    ],
    requiredDocuments: [
      "Aadhaar card (for e-KYC verification)",
      "Land ownership records (verify state-specific record format)",
      "Active bank account details linked with Aadhaar (verify portal instructions)",
    ],
    applicationSteps: [
      "Visit the official PM-KISAN portal and review current eligibility and exclusion guidelines.",
      "Complete farmer registration / e-KYC using the official portal or nearest CSC / agriculture office.",
      "Track verification and payment status on the official portal.",
    ],
    officialUrl: "https://pmkisan.gov.in/",
    verified: false,
    dataStatus: "unverified_sample",
    verificationDate: null,
    sourceNote: UNVERIFIED_NOTE,
    rules: {
      minAreaAcres: 0.01,
      maxAreaAcres: null,
      allowedCrops: [],
      allowedSoilTypes: [],
      allowedIrrigationTypes: [],
      additionalQuestions: [
        {
          key: "ownsCultivableLand",
          label: "Is cultivable land registered in your family's name in official land records?",
          helpText: "Confirm as per your state land record portal before checking.",
          type: "boolean",
          options: [],
          operator: "equals",
          expectedValue: true,
          passReason: "Cultivable land ownership confirmed by user.",
          failReason: "Official guidelines generally require eligible landholding records (verify exceptions officially).",
        },
        {
          key: "paidIncomeTaxLastYear",
          label: "Did any member of the farmer family pay income tax in the last assessment year?",
          helpText: "Check official exclusion criteria on pmkisan.gov.in for the full exclusion list.",
          type: "boolean",
          options: [],
          operator: "equals",
          expectedValue: false,
          passReason: "User indicated no income tax payer exclusion triggered.",
          failReason: "Income tax paying families are generally excluded under official scheme guidelines.",
        },
      ],
    },
  },
  {
    code: "PMFBY_SAMPLE",
    name: "Pradhan Mantri Fasal Bima Yojana (PMFBY)",
    shortName: "PMFBY",
    category: "Crop Insurance",
    level: "central",
    states: ["ALL"],
    description:
      "National crop insurance portal entry (sample template — participation and notified crops depend on your state/UT notification each season).",
    benefits: [
      "Crop insurance protection against covered natural risks for notified crops in notified areas — verify current premium rates and coverage on pmfby.gov.in.",
    ],
    eligibilitySummary: [
      "Availability depends on whether your state/UT participates and notifies your crop/area for the current season.",
      "Verify enrollment cut-off dates for Kharif/Rabi on the official portal.",
    ],
    requiredDocuments: [
      "Identity proof (verify accepted documents on portal)",
      "Land ownership or tenancy/cultivation proof (as applicable in your state)",
      "Bank account details and crop sowing details",
    ],
    applicationSteps: [
      "Open pmfby.gov.in and check whether your state, district, and crop are notified for the current season.",
      "Confirm the applicable enrollment deadline.",
      "Apply through the official portal, bank branch, or authorized insurance/CSC channel.",
    ],
    officialUrl: "https://pmfby.gov.in/",
    verified: false,
    dataStatus: "unverified_sample",
    verificationDate: null,
    sourceNote: UNVERIFIED_NOTE,
    rules: {
      minAreaAcres: 0.01,
      maxAreaAcres: null,
      allowedCrops: [],
      allowedSoilTypes: [],
      allowedIrrigationTypes: [],
      additionalQuestions: [
        {
          key: "isCropNotifiedInState",
          label: "Have you confirmed that your current crop is notified under PMFBY for your district this season?",
          helpText: "Check the state notification list on pmfby.gov.in.",
          type: "boolean",
          options: [],
          operator: "equals",
          expectedValue: true,
          passReason: "User confirmed crop is notified for the season.",
          failReason: "PMFBY requires the crop and area to be notified by the participating state/UT for the season.",
        },
      ],
    },
  },
  {
    code: "SOIL_HEALTH_CARD_SAMPLE",
    name: "Soil Health Card Scheme",
    shortName: "Soil Health Card",
    category: "Soil & Advisory",
    level: "central",
    states: ["ALL"],
    description:
      "Soil testing and nutrient-status card portal entry (sample template — verify testing center access and current process officially).",
    benefits: [
      "Soil nutrient status assessment and crop-wise recommendations issued via authorized soil testing labs — verify current workflow on soilhealth.dac.gov.in.",
    ],
    eligibilitySummary: [
      "Designed for farmers seeking soil testing and nutrient status reports for their agricultural land.",
      "Verify state agriculture department process for submitting soil samples.",
    ],
    requiredDocuments: [
      "Basic farmer identity and farm location details (verify exact local office requirement)",
      "Soil sample collected according to agriculture department guidance",
    ],
    applicationSteps: [
      "Visit soilhealth.dac.gov.in or contact your local Krishi Vigyan Kendra / Agriculture Office.",
      "Confirm sample collection guidance and nearest authorized soil testing laboratory.",
      "Retrieve your issued Soil Health Card once testing is complete.",
    ],
    officialUrl: "https://soilhealth.dac.gov.in/",
    verified: false,
    dataStatus: "unverified_sample",
    verificationDate: null,
    sourceNote: UNVERIFIED_NOTE,
    rules: {
      minAreaAcres: null,
      maxAreaAcres: null,
      allowedCrops: [],
      allowedSoilTypes: [],
      allowedIrrigationTypes: [],
      additionalQuestions: [],
    },
  },
  {
    code: "MAHADBT_SAMPLE",
    name: "MahaDBT Farmer Portal (Maharashtra Sample Template)",
    shortName: "MahaDBT Farmer",
    category: "State Portal",
    level: "state",
    states: ["Maharashtra"],
    description:
      "State-level sample entry demonstrating state filtering for Maharashtra farmers. Verify individual component schemes, subsidies, and deadlines directly on MahaDBT.",
    benefits: [
      "Single portal for multiple Maharashtra agriculture department schemes — verify each active scheme's actual benefit on mahadbt.maharashtra.gov.in.",
    ],
    eligibilitySummary: [
      "Applicable only to farmers with land located in Maharashtra.",
      "Each sub-scheme under MahaDBT has its own eligibility rules and documents.",
    ],
    requiredDocuments: [
      "Verify exact document list inside the specific MahaDBT sub-scheme you choose (e.g., land record extract, identity proof, bank details).",
    ],
    applicationSteps: [
      "Visit the official MahaDBT portal and create or sign in to a farmer profile.",
      "Check currently open agriculture department sub-schemes and their exact eligibility terms.",
      "Submit required documents before the published deadline.",
    ],
    officialUrl: "https://mahadbt.maharashtra.gov.in/",
    verified: false,
    dataStatus: "unverified_sample",
    verificationDate: null,
    sourceNote: UNVERIFIED_NOTE,
    rules: {
      minAreaAcres: 0.01,
      maxAreaAcres: null,
      allowedCrops: [],
      allowedSoilTypes: [],
      allowedIrrigationTypes: [],
      additionalQuestions: [
        {
          key: "hasMaharashtraLandRecord",
          label: "Do you have valid Maharashtra agricultural land records (e.g., 7/12 extract) as required by the sub-scheme?",
          helpText: "Confirm exact document requirements on the official MahaDBT portal.",
          type: "boolean",
          options: [],
          operator: "equals",
          expectedValue: true,
          passReason: "User confirmed Maharashtra land record availability.",
          failReason: "Maharashtra land records are generally required for state farmer scheme applications.",
        },
      ],
    },
  },
  {
    code: "KISAN_CREDIT_CARD_SAMPLE",
    name: "Kisan Credit Card (KCC) Scheme",
    shortName: "KCC",
    category: "Credit & Finance",
    level: "central",
    states: ["ALL"],
    description:
      "Agricultural short-term credit card scheme entry (sample template — verify current interest rates, limits, and eligibility with official sources and participating banks).",
    benefits: [
      "Timely credit access for cultivation and related agricultural needs through participating banks — verify current rates and terms officially.",
    ],
    eligibilitySummary: [
      "Eligibility depends on farmer category (owner cultivator, tenant/sharecropper, or allied activities) and participating bank guidelines.",
    ],
    requiredDocuments: [
      "Completed bank/CSC application form",
      "Identity and address proof (verify accepted KYC documents)",
      "Land cultivation/ownership records as requested by the bank",
    ],
    applicationSteps: [
      "Check current KCC guidelines through your nearest public/cooperative/regional rural bank branch or official government portal.",
      "Submit the KYC and cultivation documents required by the bank.",
      "Track approval directly with the bank branch.",
    ],
    officialUrl: "https://www.myscheme.gov.in/",
    verified: false,
    dataStatus: "unverified_sample",
    verificationDate: null,
    sourceNote: UNVERIFIED_NOTE,
    rules: {
      minAreaAcres: null,
      maxAreaAcres: null,
      allowedCrops: [],
      allowedSoilTypes: [],
      allowedIrrigationTypes: [],
      additionalQuestions: [
        {
          key: "isActiveCultivator",
          label: "Are you actively engaged in cultivation or eligible allied farming activities?",
          helpText: "Confirm bank-specific eligibility rules with your local branch.",
          type: "boolean",
          options: [],
          operator: "equals",
          expectedValue: true,
          passReason: "Active cultivation/farming confirmed.",
          failReason: "KCC generally requires active engagement in farming or eligible allied activities.",
        },
      ],
    },
  },
];

const seed = async () => {
  try {
    validateCoreEnv();
    await connectDB();

    let created = 0;
    let updated = 0;

    for (const scheme of sampleSchemes) {
      const existing = await Scheme.findOne({ code: scheme.code });
      if (existing) {
        await Scheme.updateOne({ code: scheme.code }, { $set: scheme });
        updated += 1;
      } else {
        await Scheme.create(scheme);
        created += 1;
      }
    }

    console.log(
      `Seeded schemes complete. Created: ${created}, Updated: ${updated}. All sample records are clearly marked as 'unverified_sample'.`
    );
  } catch (error) {
    console.error("Scheme seeding failed:", error.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
};

seed();
