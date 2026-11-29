import type { AqiCategoryId, PollutantKey, PollutantReadings } from './schemas';

interface BreakpointRow {
  cLow: number;
  cHigh: number;
  iLow: number;
  iHigh: number;
}

const CPCB_BREAKPOINTS: Record<PollutantKey, BreakpointRow[]> = {
  pm25: [
    { cLow: 0, cHigh: 30, iLow: 0, iHigh: 50 },
    { cLow: 30, cHigh: 60, iLow: 51, iHigh: 100 },
    { cLow: 60, cHigh: 90, iLow: 101, iHigh: 200 },
    { cLow: 90, cHigh: 120, iLow: 201, iHigh: 300 },
    { cLow: 120, cHigh: 250, iLow: 301, iHigh: 400 },
    { cLow: 250, cHigh: 500, iLow: 401, iHigh: 500 },
  ],
  pm10: [
    { cLow: 0, cHigh: 50, iLow: 0, iHigh: 50 },
    { cLow: 50, cHigh: 100, iLow: 51, iHigh: 100 },
    { cLow: 100, cHigh: 250, iLow: 101, iHigh: 200 },
    { cLow: 250, cHigh: 350, iLow: 201, iHigh: 300 },
    { cLow: 350, cHigh: 430, iLow: 301, iHigh: 400 },
    { cLow: 430, cHigh: 650, iLow: 401, iHigh: 500 },
  ],
  no2: [
    { cLow: 0, cHigh: 40, iLow: 0, iHigh: 50 },
    { cLow: 40, cHigh: 80, iLow: 51, iHigh: 100 },
    { cLow: 80, cHigh: 180, iLow: 101, iHigh: 200 },
    { cLow: 180, cHigh: 280, iLow: 201, iHigh: 300 },
    { cLow: 280, cHigh: 400, iLow: 301, iHigh: 400 },
    { cLow: 400, cHigh: 600, iLow: 401, iHigh: 500 },
  ],
  so2: [
    { cLow: 0, cHigh: 40, iLow: 0, iHigh: 50 },
    { cLow: 40, cHigh: 80, iLow: 51, iHigh: 100 },
    { cLow: 80, cHigh: 380, iLow: 101, iHigh: 200 },
    { cLow: 380, cHigh: 800, iLow: 201, iHigh: 300 },
    { cLow: 800, cHigh: 1600, iLow: 301, iHigh: 400 },
    { cLow: 1600, cHigh: 2200, iLow: 401, iHigh: 500 },
  ],
  co: [
    { cLow: 0, cHigh: 1, iLow: 0, iHigh: 50 },
    { cLow: 1, cHigh: 2, iLow: 51, iHigh: 100 },
    { cLow: 2, cHigh: 10, iLow: 101, iHigh: 200 },
    { cLow: 10, cHigh: 17, iLow: 201, iHigh: 300 },
    { cLow: 17, cHigh: 34, iLow: 301, iHigh: 400 },
    { cLow: 34, cHigh: 50, iLow: 401, iHigh: 500 },
  ],
  o3: [
    { cLow: 0, cHigh: 50, iLow: 0, iHigh: 50 },
    { cLow: 50, cHigh: 100, iLow: 51, iHigh: 100 },
    { cLow: 100, cHigh: 168, iLow: 101, iHigh: 200 },
    { cLow: 168, cHigh: 208, iLow: 201, iHigh: 300 },
    { cLow: 208, cHigh: 748, iLow: 301, iHigh: 400 },
    { cLow: 748, cHigh: 1000, iLow: 401, iHigh: 500 },
  ],
};

export interface AqiBandMeta {
  id: AqiCategoryId;
  minAqi: number;
  maxAqi: number;
  labelEn: string;
  labelHi: string;
  iconKey: 'leaf' | 'check-circle' | 'cloud-haze' | 'mask' | 'alert-triangle' | 'shield-alert';
  badgeBgLight: string;
  badgeTextLight: string;
  badgeBorderLight: string;
  badgeBgDark: string;
  badgeTextDark: string;
  badgeBorderDark: string;
  advisoryEn: string;
  advisoryHi: string;
}

export const AQI_BANDS: readonly AqiBandMeta[] = [
  {
    id: 'good',
    minAqi: 0,
    maxAqi: 50,
    labelEn: 'Good',
    labelHi: 'अच्छा',
    iconKey: 'leaf',
    badgeBgLight: '#e6f4ea',
    badgeTextLight: '#135e29',
    badgeBorderLight: '#7ac292',
    badgeBgDark: '#123320',
    badgeTextDark: '#9ce2b3',
    badgeBorderDark: '#368a55',
    advisoryEn: 'Minimal impact. Normal outdoor routines and cross-ventilation are safe.',
    advisoryHi: 'बहुत कम प्रभाव। सामान्य बाहरी गतिविधियाँ और खिड़कियाँ खोलना सुरक्षित है।',
  },
  {
    id: 'satisfactory',
    minAqi: 51,
    maxAqi: 100,
    labelEn: 'Satisfactory',
    labelHi: 'संतोषजनक',
    iconKey: 'check-circle',
    badgeBgLight: '#eef6e6',
    badgeTextLight: '#2f5711',
    badgeBorderLight: '#9cc26d',
    badgeBgDark: '#1d2f11',
    badgeTextDark: '#c5e699',
    badgeBorderDark: '#5b8a2f',
    advisoryEn: 'Minor discomfort possible for very sensitive people.',
    advisoryHi: 'अत्यधिक संवेदनशील लोगों को हल्की असुविधा हो सकती है।',
  },
  {
    id: 'moderate',
    minAqi: 101,
    maxAqi: 200,
    labelEn: 'Moderate',
    labelHi: 'मध्यम',
    iconKey: 'cloud-haze',
    badgeBgLight: '#fef7e0',
    badgeTextLight: '#6b4700',
    badgeBorderLight: '#d8ab38',
    badgeBgDark: '#332506',
    badgeTextDark: '#ffd978',
    badgeBorderDark: '#9c7112',
    advisoryEn:
      'Breathing discomfort for people with asthma, heart disease, children, and elderly.',
    advisoryHi: 'अस्थमा, हृदय रोग वाले लोगों, बच्चों और बुजुर्गों को सांस लेने में तकलीफ हो सकती है।',
  },
  {
    id: 'poor',
    minAqi: 201,
    maxAqi: 300,
    labelEn: 'Poor',
    labelHi: 'खराब',
    iconKey: 'mask',
    badgeBgLight: '#fdece2',
    badgeTextLight: '#8a3407',
    badgeBorderLight: '#df8552',
    badgeBgDark: '#3a1a0a',
    badgeTextDark: '#ffb994',
    badgeBorderDark: '#a84f22',
    advisoryEn: 'Breathing discomfort on prolonged exposure. Wear N95 outdoors and limit exertion.',
    advisoryHi: 'लंबे समय तक बाहर रहने पर सांस की तकलीफ। बाहर N95 मास्क पहनें और भारी व्यायाम कम करें।',
  },
  {
    id: 'very_poor',
    minAqi: 301,
    maxAqi: 400,
    labelEn: 'Very Poor',
    labelHi: 'बहुत खराब',
    iconKey: 'alert-triangle',
    badgeBgLight: '#fce8e8',
    badgeTextLight: '#8f1717',
    badgeBorderLight: '#dc7373',
    badgeBgDark: '#3c1111',
    badgeTextDark: '#ffa6a6',
    badgeBorderDark: '#ab3d3d',
    advisoryEn:
      'Respiratory illness risk on prolonged exposure. Keep children indoors and filter indoor air.',
    advisoryHi: 'लंबे समय तक संपर्क से श्वसन रोग का जोखिम। बच्चों को अंदर रखें और घर की हवा साफ करें।',
  },
  {
    id: 'severe',
    minAqi: 401,
    maxAqi: 500,
    labelEn: 'Severe',
    labelHi: 'गंभीर',
    iconKey: 'shield-alert',
    badgeBgLight: '#f5e6ef',
    badgeTextLight: '#6e1038',
    badgeBorderLight: '#c9618c',
    badgeBgDark: '#380d22',
    badgeTextDark: '#ff9ec8',
    badgeBorderDark: '#9e3866',
    advisoryEn:
      'Affects healthy people and seriously impacts vulnerable groups. Avoid all outdoor exertion.',
    advisoryHi:
      'स्वस्थ लोगों को भी प्रभावित करता है और संवेदनशील समूहों के लिए गंभीर जोखिम। बाहर व्यायाम न करें।',
  },
];

export function computeCpcbSubIndex(pollutant: PollutantKey, concentration: number): number {
  const safeVal = Math.max(0, concentration);
  const table = CPCB_BREAKPOINTS[pollutant];
  for (const row of table) {
    if (safeVal <= row.cHigh) {
      const ratio = (safeVal - row.cLow) / (row.cHigh - row.cLow);
      return Math.round(row.iLow + ratio * (row.iHigh - row.iLow));
    }
  }
  return 500;
}

export function getAqiCategoryFromValue(aqi: number): AqiCategoryId {
  const clamped = Math.max(0, Math.min(500, Math.round(aqi)));
  if (clamped <= 50) return 'good';
  if (clamped <= 100) return 'satisfactory';
  if (clamped <= 200) return 'moderate';
  if (clamped <= 300) return 'poor';
  if (clamped <= 400) return 'very_poor';
  return 'severe';
}

export function getAqiBandMeta(category: AqiCategoryId): AqiBandMeta {
  const found = AQI_BANDS.find((band) => band.id === category);
  if (!found) {
    // Unreachable given AqiCategoryId enum, satisfies noUncheckedIndexedAccess safely.
    return AQI_BANDS[2]!;
  }
  return found;
}

export function computeCpcbAqi(pollutants: PollutantReadings): {
  aqi: number;
  category: AqiCategoryId;
  dominantPollutant: PollutantKey;
  subIndices: Record<PollutantKey, number>;
} {
  const keys: PollutantKey[] = ['pm25', 'pm10', 'no2', 'so2', 'co', 'o3'];
  const subIndices: Record<PollutantKey, number> = {
    pm25: 0,
    pm10: 0,
    no2: 0,
    so2: 0,
    co: 0,
    o3: 0,
  };

  let maxAqi = 0;
  let dominantPollutant: PollutantKey = 'pm25';

  for (const key of keys) {
    const sub = computeCpcbSubIndex(key, pollutants[key]);
    subIndices[key] = sub;
    if (sub > maxAqi) {
      maxAqi = sub;
      dominantPollutant = key;
    }
  }

  return {
    aqi: maxAqi,
    category: getAqiCategoryFromValue(maxAqi),
    dominantPollutant,
    subIndices,
  };
}

export function getPollutantLabel(pollutant: PollutantKey): string {
  switch (pollutant) {
    case 'pm25':
      return 'PM2.5';
    case 'pm10':
      return 'PM10';
    case 'no2':
      return 'NO2';
    case 'so2':
      return 'SO2';
    case 'co':
      return 'CO';
    case 'o3':
      return 'O3';
  }
}
