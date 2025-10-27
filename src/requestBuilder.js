import { ROLES } from '../config/roles.js';

const uniqueStrings = (values) => [...new Set((values ?? []).filter(Boolean))];

const expandRoleSynonyms = (roles, allowExpansion = true) => {
  const expanded = (roles ?? []).flatMap((role) => {
    const config = ROLES[role];
    if (!config) return role;
    if (!allowExpansion) return [role];
    return [role, ...config.synonyms];
  });
  return uniqueStrings(expanded);
};

const appendIfMissing = (list, value) => {
  if (!value) return list;
  if (list.includes(value)) return list;
  return [...list, value];
};

export const buildMicroworldsPayload = (input) => {
  const {
    companyName,
    targetRoles,
    roleExpansion = true,
    locations = [],
    includeDomains = [],
    maxLeads = 500,
    emailStatus,
    excludeCatchAllDomains,
    includeUnknownFoundedYear,
    contactLevels,
    keywords,
    excludedKeywords,
    companyIndustries,
    excludedIndustries,
    companyEmployeeRanges,
    companyHiringJobTitles,
    contactLocations,
    excludedContactLocations,
    minTotalExperience,
    maxTotalExperience,
    minYearsInRole,
    maxYearsInRole,
    minMonthsInRole,
    maxMonthsInRole,
    minRevenue,
    maxRevenue,
  } = input;

  const jobTitles = expandRoleSynonyms(targetRoles, roleExpansion);
  const normalizedKeywords = appendIfMissing(uniqueStrings(keywords), companyName);

  const payload = {
    max_result: maxLeads,
    contact_job_titles: jobTitles,
    company_locations: uniqueStrings(locations),
    company_domains: uniqueStrings(includeDomains),
    email_status: uniqueStrings(emailStatus),
    contact_email_exclude_catch_all_domains: Boolean(excludeCatchAllDomains),
    company_include_unknown_founded_year: includeUnknownFoundedYear !== false,
  };

  const setArray = (key, values) => {
    const unique = uniqueStrings(values);
    if (unique.length) {
      payload[key] = unique;
    }
  };

  const setNumber = (key, value) => {
    if (value === undefined || value === null) return;
    payload[key] = value;
  };

  setArray('contact_levels', contactLevels);
  setArray('keywords', normalizedKeywords);
  setArray('not_keywords', excludedKeywords);
  setArray('company_industry', companyIndustries);
  setArray('company_not_industry', excludedIndustries);
  setArray('company_num_employees_range', companyEmployeeRanges);
  setArray('company_job_titles', companyHiringJobTitles);
  setArray('contact_location', contactLocations);
  setArray('contact_not_location', excludedContactLocations);

  setNumber('contact_min_total_year_of_experience', minTotalExperience);
  setNumber('contact_max_total_year_of_experience', maxTotalExperience);
  setNumber('contact_min_years_in_current_role', minYearsInRole);
  setNumber('contact_max_years_in_current_role', maxYearsInRole);
  setNumber('contact_min_months_in_current_role', minMonthsInRole);
  setNumber('contact_max_months_in_current_role', maxMonthsInRole);
  setNumber('min_revenue', minRevenue);
  setNumber('max_revenue', maxRevenue);

  return payload;
};

export default buildMicroworldsPayload;
