export const ROLES = {
  GF: {
    synonyms: ["Geschäftsführer", "Vorstand", "Managing Director", "CEO"],
    departments: ["executive"],
    seniority: "c_suite",
    negativeKeywords: ["assistant", "stellvertretend"],
  },
  TechnischerLeiter: {
    synonyms: [
      "Technischer Leiter",
      "Technischer Objektleiter",
      "Technischer Property Manager",
      "Technical Property Manager",
      "Immobilienverwalter"
    ],
    departments: ["operations", "engineering"],
    seniority: "director",
    negativeKeywords: ["junior", "student"],
  },
};

export const DEFAULT_CANONICAL_ROLES = Object.keys(ROLES);
