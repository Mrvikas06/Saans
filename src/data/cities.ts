import { roundCoarseCoord, type CoarseLocation } from '../domain/schemas';

export interface CityPreset {
  id: string;
  cityName: string;
  wardName: string;
  stateOrRegion: string;
  countryCode: string;
  lat: number;
  lon: number;
  winterBaselinePm25: number;
  winterBaselinePm10: number;
  typicalTempC: number;
  typicalHumidityPct: number;
  typicalWindKmh: number;
}

export const CITY_PRESETS: readonly CityPreset[] = [
  {
    id: 'delhi-anand-vihar',
    cityName: 'Delhi',
    wardName: 'Anand Vihar',
    stateOrRegion: 'Delhi NCR',
    countryCode: 'IN',
    lat: 28.65,
    lon: 77.32,
    winterBaselinePm25: 195,
    winterBaselinePm10: 340,
    typicalTempC: 14,
    typicalHumidityPct: 72,
    typicalWindKmh: 4.5,
  },
  {
    id: 'delhi-rk-puram',
    cityName: 'Delhi',
    wardName: 'R.K. Puram',
    stateOrRegion: 'Delhi NCR',
    countryCode: 'IN',
    lat: 28.56,
    lon: 77.19,
    winterBaselinePm25: 165,
    winterBaselinePm10: 290,
    typicalTempC: 15,
    typicalHumidityPct: 68,
    typicalWindKmh: 5.2,
  },
  {
    id: 'delhi-rohini',
    cityName: 'Delhi',
    wardName: 'Rohini',
    stateOrRegion: 'Delhi NCR',
    countryCode: 'IN',
    lat: 28.73,
    lon: 77.12,
    winterBaselinePm25: 185,
    winterBaselinePm10: 325,
    typicalTempC: 14,
    typicalHumidityPct: 74,
    typicalWindKmh: 4.1,
  },
  {
    id: 'noida-sector-62',
    cityName: 'Noida',
    wardName: 'Sector 62',
    stateOrRegion: 'Uttar Pradesh (NCR)',
    countryCode: 'IN',
    lat: 28.62,
    lon: 77.36,
    winterBaselinePm25: 175,
    winterBaselinePm10: 310,
    typicalTempC: 14,
    typicalHumidityPct: 71,
    typicalWindKmh: 4.8,
  },
  {
    id: 'gurugram-dlf',
    cityName: 'Gurugram',
    wardName: 'DLF Phase IV',
    stateOrRegion: 'Haryana (NCR)',
    countryCode: 'IN',
    lat: 28.47,
    lon: 77.08,
    winterBaselinePm25: 155,
    winterBaselinePm10: 280,
    typicalTempC: 15,
    typicalHumidityPct: 66,
    typicalWindKmh: 5.5,
  },
  {
    id: 'ghaziabad-indirapuram',
    cityName: 'Ghaziabad',
    wardName: 'Indirapuram',
    stateOrRegion: 'Uttar Pradesh (NCR)',
    countryCode: 'IN',
    lat: 28.64,
    lon: 77.37,
    winterBaselinePm25: 190,
    winterBaselinePm10: 330,
    typicalTempC: 14,
    typicalHumidityPct: 73,
    typicalWindKmh: 4.4,
  },
  {
    id: 'faridabad-nit',
    cityName: 'Faridabad',
    wardName: 'NIT / Sector 16A',
    stateOrRegion: 'Haryana (NCR)',
    countryCode: 'IN',
    lat: 28.41,
    lon: 77.31,
    winterBaselinePm25: 168,
    winterBaselinePm10: 295,
    typicalTempC: 15,
    typicalHumidityPct: 69,
    typicalWindKmh: 5.0,
  },
  {
    id: 'lucknow-gomti-nagar',
    cityName: 'Lucknow',
    wardName: 'Gomti Nagar',
    stateOrRegion: 'Uttar Pradesh',
    countryCode: 'IN',
    lat: 26.85,
    lon: 80.99,
    winterBaselinePm25: 135,
    winterBaselinePm10: 240,
    typicalTempC: 16,
    typicalHumidityPct: 70,
    typicalWindKmh: 5.5,
  },
  {
    id: 'kanpur-nehru-nagar',
    cityName: 'Kanpur',
    wardName: 'Nehru Nagar',
    stateOrRegion: 'Uttar Pradesh',
    countryCode: 'IN',
    lat: 26.47,
    lon: 80.32,
    winterBaselinePm25: 148,
    winterBaselinePm10: 260,
    typicalTempC: 16,
    typicalHumidityPct: 72,
    typicalWindKmh: 5.1,
  },
  {
    id: 'patna-kankarbagh',
    cityName: 'Patna',
    wardName: 'Kankarbagh',
    stateOrRegion: 'Bihar',
    countryCode: 'IN',
    lat: 25.6,
    lon: 85.16,
    winterBaselinePm25: 158,
    winterBaselinePm10: 275,
    typicalTempC: 17,
    typicalHumidityPct: 75,
    typicalWindKmh: 4.3,
  },
  {
    id: 'chandigarh-sector-22',
    cityName: 'Chandigarh',
    wardName: 'Sector 22',
    stateOrRegion: 'Chandigarh',
    countryCode: 'IN',
    lat: 30.73,
    lon: 76.77,
    winterBaselinePm25: 95,
    winterBaselinePm10: 175,
    typicalTempC: 13,
    typicalHumidityPct: 67,
    typicalWindKmh: 6.2,
  },
  {
    id: 'jaipur-malviya-nagar',
    cityName: 'Jaipur',
    wardName: 'Malviya Nagar',
    stateOrRegion: 'Rajasthan',
    countryCode: 'IN',
    lat: 26.85,
    lon: 75.81,
    winterBaselinePm25: 98,
    winterBaselinePm10: 210,
    typicalTempC: 17,
    typicalHumidityPct: 52,
    typicalWindKmh: 7.1,
  },
  {
    id: 'kolkata-ballygunge',
    cityName: 'Kolkata',
    wardName: 'Ballygunge',
    stateOrRegion: 'West Bengal',
    countryCode: 'IN',
    lat: 22.53,
    lon: 88.36,
    winterBaselinePm25: 122,
    winterBaselinePm10: 215,
    typicalTempC: 20,
    typicalHumidityPct: 74,
    typicalWindKmh: 5.8,
  },
  {
    id: 'mumbai-bandra',
    cityName: 'Mumbai',
    wardName: 'Bandra Kurla Complex',
    stateOrRegion: 'Maharashtra',
    countryCode: 'IN',
    lat: 19.06,
    lon: 72.86,
    winterBaselinePm25: 76,
    winterBaselinePm10: 155,
    typicalTempC: 26,
    typicalHumidityPct: 68,
    typicalWindKmh: 9.5,
  },
  {
    id: 'bengaluru-indiranagar',
    cityName: 'Bengaluru',
    wardName: 'Indiranagar',
    stateOrRegion: 'Karnataka',
    countryCode: 'IN',
    lat: 12.97,
    lon: 77.64,
    winterBaselinePm25: 42,
    winterBaselinePm10: 88,
    typicalTempC: 23,
    typicalHumidityPct: 60,
    typicalWindKmh: 10.2,
  },
];

export function cityPresetToCoarseLocation(preset: CityPreset): CoarseLocation {
  return {
    cityId: preset.id,
    cityName: preset.cityName,
    wardName: preset.wardName,
    lat: roundCoarseCoord(preset.lat),
    lon: roundCoarseCoord(preset.lon),
    countryCode: preset.countryCode,
  };
}

export function findCityPresetById(cityId: string): CityPreset | undefined {
  return CITY_PRESETS.find((c) => c.id === cityId);
}

export function findNearestCityPreset(lat: number, lon: number): CityPreset {
  let best = CITY_PRESETS[0]!;
  let bestDistSq = Number.POSITIVE_INFINITY;
  for (const preset of CITY_PRESETS) {
    const dLat = preset.lat - lat;
    const dLon = preset.lon - lon;
    const distSq = dLat * dLat + dLon * dLon;
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      best = preset;
    }
  }
  return best;
}

export function searchCityPresets(query: string): CityPreset[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...CITY_PRESETS];
  return CITY_PRESETS.filter(
    (c) =>
      c.cityName.toLowerCase().includes(q) ||
      c.wardName.toLowerCase().includes(q) ||
      c.stateOrRegion.toLowerCase().includes(q)
  );
}
