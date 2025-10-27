import { describe, expect, test } from '@jest/globals';
import filterLeads from '../src/leadFilter.js';

const sampleLead = (overrides = {}) => ({
  first_name: 'Max',
  last_name: 'Mustermann',
  title: 'Geschäftsführer',
  organization_name: 'Aufzughelden',
  ...overrides,
});

describe('filterLeads', () => {
  test('keeps leads that match canonical roles', () => {
    const leads = [sampleLead()];

    const filtered = filterLeads(leads, {
      targetRoles: ['GF'],
      maxLeads: 10,
    });

    expect(filtered).toHaveLength(1);
    expect(filtered[0].matchedRole).toBe('GF');
  });

  test('deduplicates by company, name and role', () => {
    const leads = [
      sampleLead({ email: 'a@example.com' }),
      sampleLead({ email: 'b@example.com' }),
    ];

    const filtered = filterLeads(leads, {
      targetRoles: ['GF'],
      maxLeads: 10,
    });

    expect(filtered).toHaveLength(1);
    expect(filtered[0].email).toBe('a@example.com');
  });

  test('respects maxLeads limit', () => {
    const leads = Array.from({ length: 5 }).map((_, idx) =>
      sampleLead({
        first_name: `Max${idx}`,
      })
    );

    const filtered = filterLeads(leads, {
      targetRoles: ['GF'],
      maxLeads: 2,
    });

    expect(filtered).toHaveLength(2);
  });
});
