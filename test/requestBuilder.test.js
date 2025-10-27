import { describe, expect, test } from '@jest/globals';
import { buildMicroworldsPayload } from '../src/requestBuilder.js';

describe('buildMicroworldsPayload', () => {
  test('expands role synonyms by default and seeds keywords with company name', () => {
    const payload = buildMicroworldsPayload({
      companyName: 'Aufzughelden',
      targetRoles: ['GF'],
      locations: ['Germany'],
      includeDomains: ['aufzughelden.de'],
      maxLeads: 25,
      emailStatus: ['verified'],
    });

    expect(payload.max_result).toBe(25);
    expect(payload.contact_job_titles).toEqual(expect.arrayContaining(['GF', 'Geschäftsführer']));
    expect(payload.company_locations).toEqual(['Germany']);
    expect(payload.company_domains).toEqual(['aufzughelden.de']);
    expect(payload.email_status).toEqual(['verified']);
    expect(payload.keywords).toEqual(['Aufzughelden']);
  });

  test('skips synonym expansion when disabled', () => {
    const payload = buildMicroworldsPayload({
      companyName: 'Aufzughelden',
      targetRoles: ['TechnischerLeiter'],
      roleExpansion: false,
    });

    expect(payload.contact_job_titles).toEqual(['TechnischerLeiter']);
  });
});
