import { ROLES } from '../config/roles.js';

const normalize = (value) => (value ?? '').toString().toLowerCase();

const buildRoleSynonymMap = (targetRoles) => {
  const map = new Map();
  targetRoles.forEach((role) => {
    const config = ROLES[role];
    const synonyms = config ? [role, ...config.synonyms] : [role];
    map.set(role, synonyms.map(normalize));
  });
  return map;
};

const resolveCanonicalRole = (title, roleMap) => {
  const normalizedTitle = normalize(title);
  if (!normalizedTitle) return null;

  for (const [canonical, synonyms] of roleMap.entries()) {
    if (synonyms.some((syn) => normalizedTitle.includes(syn))) {
      return canonical;
    }
  }

  return null;
};

const buildDedupeKey = (item, matchedRole) => {
  const name = normalize(`${item.first_name ?? ''} ${item.last_name ?? item.full_name ?? ''}`.trim());
  const company = normalize(item.organization_name ?? item.company ?? '');
  return `${company}|${name}|${matchedRole ?? ''}`;
};

export const filterLeads = (items, input) => {
  const {
    targetRoles = [],
    maxLeads = 500,
  } = input;

  const roleMap = buildRoleSynonymMap(targetRoles);
  const seen = new Set();
  const filtered = [];

  for (const item of items ?? []) {
    const candidateTitle = item.title ?? item.job_title ?? item.headline;
    const matchedRole = resolveCanonicalRole(candidateTitle, roleMap);
    if (!matchedRole) continue;

    const key = buildDedupeKey(item, matchedRole);
    if (seen.has(key)) continue;
    seen.add(key);

    filtered.push({ ...item, matchedRole });
    if (filtered.length >= maxLeads) break;
  }

  return filtered;
};

export default filterLeads;
