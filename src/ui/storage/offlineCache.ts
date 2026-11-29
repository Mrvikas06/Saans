import { z } from 'zod';
import {
  AqiSnapshotSchema,
  DailyPlanSchema,
  HouseholdProfileSchema,
  SmogDiaryEntrySchema,
  type AqiSnapshot,
  type DailyPlan,
  type HouseholdProfile,
  type Language,
  type SmogDiaryEntry,
} from '../../domain/schemas';

const STORAGE_KEYS = {
  profile: 'saans.profile.v1',
  cachedPlanBundle: 'saans.plan_cache.v1',
  diary: 'saans.diary.v1',
  prefs: 'saans.prefs.v1',
} as const;

const CachedBundleSchema = z.object({
  savedAtIso: z.string(),
  aqi: AqiSnapshotSchema,
  plan: DailyPlanSchema,
});

export type CachedPlanBundle = z.infer<typeof CachedBundleSchema>;

const UiPrefsSchema = z.object({
  theme: z.enum(['system', 'light', 'dark', 'black']).default('system'),
  textScale: z.enum(['100', '130', '165', '200']).default('100'),
  language: z.enum(['en', 'hi']).default('en'),
});

export type UiPrefs = z.infer<typeof UiPrefsSchema>;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function getStorage(custom?: StorageLike): StorageLike | null {
  if (custom) return custom;
  if (
    typeof globalThis !== 'undefined' &&
    'localStorage' in globalThis &&
    globalThis.localStorage
  ) {
    return globalThis.localStorage;
  }
  return null;
}

export function loadProfile(storage?: StorageLike): HouseholdProfile | null {
  const s = getStorage(storage);
  if (!s) return null;
  try {
    const raw = s.getItem(STORAGE_KEYS.profile);
    if (!raw) return null;
    const parsed = HouseholdProfileSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function saveProfile(profile: HouseholdProfile, storage?: StorageLike): void {
  const s = getStorage(storage);
  if (!s) return;
  const valid = HouseholdProfileSchema.parse(profile);
  s.setItem(STORAGE_KEYS.profile, JSON.stringify(valid));
}

export function loadCachedPlanBundle(storage?: StorageLike): CachedPlanBundle | null {
  const s = getStorage(storage);
  if (!s) return null;
  try {
    const raw = s.getItem(STORAGE_KEYS.cachedPlanBundle);
    if (!raw) return null;
    const parsed = CachedBundleSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function saveCachedPlanBundle(
  aqi: AqiSnapshot,
  plan: DailyPlan,
  savedAtIso: string = new Date().toISOString(),
  storage?: StorageLike
): void {
  const s = getStorage(storage);
  if (!s) return;
  const valid = CachedBundleSchema.parse({ savedAtIso, aqi, plan });
  s.setItem(STORAGE_KEYS.cachedPlanBundle, JSON.stringify(valid));
}

export function loadDiaryEntries(storage?: StorageLike): SmogDiaryEntry[] {
  const s = getStorage(storage);
  if (!s) return [];
  try {
    const raw = s.getItem(STORAGE_KEYS.diary);
    if (!raw) return [];
    const parsed = z.array(SmogDiaryEntrySchema).safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

export function appendDiaryEntry(entry: SmogDiaryEntry, storage?: StorageLike): SmogDiaryEntry[] {
  const s = getStorage(storage);
  const current = loadDiaryEntries(s ?? undefined);
  const valid = SmogDiaryEntrySchema.parse(entry);
  const dayPrefix = valid.dateIso.slice(0, 10);
  // Avoid duplicating same action on the same calendar day.
  const filtered = current.filter(
    (e) => !(e.actionId === valid.actionId && e.dateIso.slice(0, 10) === dayPrefix)
  );
  const updated = [valid, ...filtered].slice(0, 90);
  if (s) {
    s.setItem(STORAGE_KEYS.diary, JSON.stringify(updated));
  }
  return updated;
}

export function clearDiaryEntries(storage?: StorageLike): void {
  const s = getStorage(storage);
  if (!s) return;
  s.removeItem(STORAGE_KEYS.diary);
}

export function loadUiPrefs(storage?: StorageLike): UiPrefs {
  const s = getStorage(storage);
  if (!s) return { theme: 'system', textScale: '100', language: 'en' };
  try {
    const raw = s.getItem(STORAGE_KEYS.prefs);
    if (!raw) return { theme: 'system', textScale: '100', language: 'en' };
    const parsed = UiPrefsSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : { theme: 'system', textScale: '100', language: 'en' };
  } catch {
    return { theme: 'system', textScale: '100', language: 'en' };
  }
}

export function saveUiPrefs(prefs: UiPrefs, storage?: StorageLike): void {
  const s = getStorage(storage);
  if (!s) return;
  s.setItem(STORAGE_KEYS.prefs, JSON.stringify(UiPrefsSchema.parse(prefs)));
}

export function deleteAllLocalData(storage?: StorageLike): void {
  const s = getStorage(storage);
  if (!s) return;
  s.removeItem(STORAGE_KEYS.profile);
  s.removeItem(STORAGE_KEYS.cachedPlanBundle);
  s.removeItem(STORAGE_KEYS.diary);
  s.removeItem(STORAGE_KEYS.prefs);
}

export function formatStalenessLabel(
  isoTimestamp: string,
  language: Language,
  now: Date = new Date()
): { label: string; isAged: boolean; ageMinutes: number } {
  const parsedMs = Date.parse(isoTimestamp);
  if (Number.isNaN(parsedMs)) {
    return {
      label: language === 'hi' ? 'अज्ञात समय' : 'unknown time',
      isAged: true,
      ageMinutes: 999,
    };
  }
  const ageMinutes = Math.max(0, Math.round((now.getTime() - parsedMs) / 60_000));
  const isAged = ageMinutes >= 30;
  if (ageMinutes < 2) {
    return { label: language === 'hi' ? 'अभी' : 'just now', isAged: false, ageMinutes };
  }
  if (ageMinutes < 60) {
    return {
      label: language === 'hi' ? `${ageMinutes} मिनट पहले` : `${ageMinutes}m ago`,
      isAged,
      ageMinutes,
    };
  }
  const hours = Math.floor(ageMinutes / 60);
  const mins = ageMinutes % 60;
  return {
    label: language === 'hi' ? `${hours} घंटे ${mins} मिनट पहले` : `${hours}h ${mins}m ago`,
    isAged,
    ageMinutes,
  };
}

export interface WeeklyDiarySummary {
  actionsLogged: number;
  totalPm25AvoidedUg: number;
  totalCo2eAvoidedGrams: number;
  totalPmEmittedAvoidedMg: number;
  netCostDeltaInr: number;
  dailyBars: Array<{ dayLabel: string; pm25AvoidedUg: number; actions: number }>;
}

export function summarizeWeeklyDiary(
  entries: readonly SmogDiaryEntry[],
  now: Date = new Date()
): WeeklyDiarySummary {
  const days: Array<{ key: string; dayLabel: string; pm25AvoidedUg: number; actions: number }> = [];
  for (let offset = 6; offset >= 0; offset--) {
    const dt = new Date(now.getTime() - offset * 86_400_000);
    const key = dt.toISOString().slice(0, 10);
    const dayLabel = dt.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
    days.push({ key, dayLabel, pm25AvoidedUg: 0, actions: 0 });
  }
  const dayMap = new Map(days.map((d) => [d.key, d]));

  let totalPm25AvoidedUg = 0;
  let totalCo2eAvoidedGrams = 0;
  let totalPmEmittedAvoidedMg = 0;
  let netCostDeltaInr = 0;
  let actionsLogged = 0;

  for (const entry of entries) {
    const bucket = dayMap.get(entry.dateIso.slice(0, 10));
    if (bucket) {
      bucket.pm25AvoidedUg += entry.pm25AvoidedUg;
      bucket.actions += 1;
      totalPm25AvoidedUg += entry.pm25AvoidedUg;
      totalCo2eAvoidedGrams += entry.co2eAvoidedGrams;
      totalPmEmittedAvoidedMg += entry.pmEmittedAvoidedMg;
      netCostDeltaInr += entry.costDeltaInr;
      actionsLogged += 1;
    }
  }

  return {
    actionsLogged,
    totalPm25AvoidedUg: Math.round(totalPm25AvoidedUg),
    totalCo2eAvoidedGrams: Math.round(totalCo2eAvoidedGrams),
    totalPmEmittedAvoidedMg: Math.round(totalPmEmittedAvoidedMg),
    netCostDeltaInr: Math.round(netCostDeltaInr),
    dailyBars: days.map(({ dayLabel, pm25AvoidedUg, actions }) => ({
      dayLabel,
      pm25AvoidedUg: Math.round(pm25AvoidedUg),
      actions,
    })),
  };
}
