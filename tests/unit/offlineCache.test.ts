import { describe, expect, it } from 'vitest';
import {
  appendDiaryEntry,
  deleteAllLocalData,
  formatStalenessLabel,
  loadCachedPlanBundle,
  loadDiaryEntries,
  loadProfile,
  loadUiPrefs,
  saveCachedPlanBundle,
  saveProfile,
  saveUiPrefs,
  summarizeWeeklyDiary,
  type StorageLike,
} from '../../src/ui/storage/offlineCache';
import { runRuleEngine } from '../../src/domain/ruleEngine';
import { buildTemplateDailyPlan } from '../../src/ai/planTemplates';
import type { AqiSnapshot, HouseholdProfile } from '../../src/domain/schemas';

class MemoryStorage implements StorageLike {
  private map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
}

const sampleProfile: HouseholdProfile = {
  language: 'en',
  location: {
    cityName: 'Delhi',
    wardName: 'Anand Vihar',
    lat: 28.65,
    lon: 77.32,
    countryCode: 'IN',
  },
  consentAccepted: true,
  members: { adults: 2, children: 1, elderly: 0, hasRespiratorySensitive: false },
  commuteMode: 'car',
  commuteMinutesOneWay: 30,
  homeType: 'apartment',
  purifierStatus: 'none',
  cookingFuel: 'lpg',
  heatingMode: 'none',
  budgetTier: 'moderate',
  outdoorExerciseMinutes: 30,
};

const sampleSnap: AqiSnapshot = {
  location: sampleProfile.location,
  aqi: 340,
  category: 'very_poor',
  dominantPollutant: 'pm25',
  pollutants: { pm25: 185, pm10: 295, no2: 58, so2: 14, co: 1.6, o3: 32 },
  weather: {
    tempC: 14,
    humidityPct: 72,
    windSpeedKmh: 4,
    inversionRisk: 'high',
    season: 'winter_smog',
  },
  hourly: [],
  grapStage: 2,
  fetchedAtIso: '2026-11-29T08:00:00Z',
  provider: 'open-meteo',
  isStale: false,
  isEstimated: false,
};

describe('offlineCache storage and Smog Diary', () => {
  it('saves, loads, and wipes profile, cached plan, and diary on one-click delete', () => {
    const store = new MemoryStorage();
    const plan = buildTemplateDailyPlan(
      sampleProfile,
      sampleSnap,
      runRuleEngine(sampleProfile, sampleSnap)
    );

    saveProfile(sampleProfile, store);
    saveCachedPlanBundle(sampleSnap, plan, '2026-11-29T08:00:00Z', store);
    appendDiaryEntry(
      {
        id: 'e1',
        dateIso: '2026-11-29T09:00:00Z',
        actionId: 'swap_commute_to_metro_carpool',
        actionTitle: 'Swap car for metro',
        slot: 'swap',
        exposureReductionPct: 12,
        pm25AvoidedUg: 220,
        co2eAvoidedGrams: 3400,
        pmEmittedAvoidedMg: 400,
        costDeltaInr: -160,
      },
      store
    );

    expect(loadProfile(store)?.location.cityName).toBe('Delhi');
    expect(loadCachedPlanBundle(store)?.aqi.aqi).toBe(340);
    expect(loadDiaryEntries(store)).toHaveLength(1);

    deleteAllLocalData(store);
    expect(loadProfile(store)).toBeNull();
    expect(loadCachedPlanBundle(store)).toBeNull();
    expect(loadDiaryEntries(store)).toHaveLength(0);
  });

  it('computes staleness age labels and 7-day Smog Diary sums', () => {
    const now = new Date('2026-11-29T10:15:00Z');
    expect(formatStalenessLabel('2026-11-29T10:14:30Z', 'en', now)).toEqual({
      label: 'just now',
      isAged: false,
      ageMinutes: 1,
    });
    expect(formatStalenessLabel('2026-11-29T08:00:00Z', 'en', now)).toEqual({
      label: '2h 15m ago',
      isAged: true,
      ageMinutes: 135,
    });

    const summary = summarizeWeeklyDiary(
      [
        {
          id: 'd1',
          dateIso: '2026-11-29T09:00:00Z',
          actionId: 'a1',
          actionTitle: 'Action 1',
          slot: 'do',
          exposureReductionPct: 15,
          pm25AvoidedUg: 250,
          co2eAvoidedGrams: 1200,
          pmEmittedAvoidedMg: 500,
          costDeltaInr: -40,
        },
        {
          id: 'd2',
          dateIso: '2026-11-28T09:00:00Z',
          actionId: 'a2',
          actionTitle: 'Action 2',
          slot: 'swap',
          exposureReductionPct: 10,
          pm25AvoidedUg: 180,
          co2eAvoidedGrams: 3400,
          pmEmittedAvoidedMg: 400,
          costDeltaInr: -120,
        },
      ],
      now
    );

    expect(summary.actionsLogged).toBe(2);
    expect(summary.totalPm25AvoidedUg).toBe(430);
    expect(summary.totalCo2eAvoidedGrams).toBe(4600);
    expect(summary.netCostDeltaInr).toBe(-160);
    expect(summary.dailyBars).toHaveLength(7);

    const prefStore = new MemoryStorage();
    saveUiPrefs({ theme: 'black', textScale: '130', language: 'hi' }, prefStore);
    expect(loadUiPrefs(prefStore)).toEqual({ theme: 'black', textScale: '130', language: 'hi' });
  });
});
