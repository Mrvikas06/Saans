import { describe, expect, it } from 'vitest';
import {
  ChatRequestSchema,
  CoarseLocationSchema,
  HouseholdProfileSchema,
  roundCoarseCoord,
} from '../../src/domain/schemas';

describe('domain schemas', () => {
  it('rounds coordinates to coarse ward resolution (~2 decimal places)', () => {
    expect(roundCoarseCoord(28.613939)).toBe(28.61);
    expect(roundCoarseCoord(77.209021)).toBe(77.21);

    const loc = CoarseLocationSchema.parse({
      cityName: 'Delhi',
      wardName: 'Anand Vihar',
      lat: 28.646912,
      lon: 77.316145,
    });
    expect(loc.lat).toBe(28.65);
    expect(loc.lon).toBe(77.32);
    expect(loc.countryCode).toBe('IN');
  });

  it('requires explicit consent and at least one household member', () => {
    expect(() =>
      HouseholdProfileSchema.parse({
        consentAccepted: false,
        location: { cityName: 'Delhi', lat: 28.61, lon: 77.21 },
        members: { adults: 2, children: 1, elderly: 0, hasRespiratorySensitive: false },
      })
    ).toThrow();

    expect(() =>
      HouseholdProfileSchema.parse({
        consentAccepted: true,
        location: { cityName: 'Delhi', lat: 28.61, lon: 77.21 },
        members: { adults: 0, children: 0, elderly: 0, hasRespiratorySensitive: false },
      })
    ).toThrow();

    const valid = HouseholdProfileSchema.parse({
      consentAccepted: true,
      location: { cityName: 'Delhi', lat: 28.61, lon: 77.21 },
      members: { adults: 2, children: 1, elderly: 1, hasRespiratorySensitive: true },
    });
    expect(valid.language).toBe('en');
    expect(valid.commuteMode).toBe('metro_bus');
  });

  it('bounds chat query length and history size', () => {
    expect(() => ChatRequestSchema.parse({ query: '' })).toThrow();
    expect(() => ChatRequestSchema.parse({ query: 'a'.repeat(601) })).toThrow();

    const ok = ChatRequestSchema.parse({ query: 'Can kids play at 4pm?', language: 'en' });
    expect(ok.history).toEqual([]);
  });
});
