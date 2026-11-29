import { describe, expect, it } from 'vitest';
import type { HourlyForecastPoint } from '../../src/domain/schemas';
import { computeVentilationWindows } from '../../src/domain/ventilation';

function makeHourly(aqis: number[]): HourlyForecastPoint[] {
  return aqis.map((aqi, idx) => ({
    timeIso: `2026-11-29T${String(idx).padStart(2, '0')}:00:00Z`,
    pm25: Math.round(aqi * 0.45),
    pm10: Math.round(aqi * 0.8),
    aqi,
    windSpeedKmh: idx >= 12 && idx <= 16 ? 11 : 3,
    tempC: idx >= 12 && idx <= 16 ? 22 : 12,
    boundaryLayerRisk: idx >= 12 && idx <= 16 ? 'low' : 'high',
  }));
}

describe('computeVentilationWindows', () => {
  it('picks afternoon dip with cross-ventilation when AQI drops below 100', () => {
    const aqis = Array.from({ length: 24 }, (_, h) => (h >= 13 && h <= 15 ? 85 : 260));
    const windows = computeVentilationWindows(makeHourly(aqis), {
      familySafetyActive: false,
      language: 'en',
    });
    expect(windows[0]?.recommendation).toBe('cross_ventilate');
    expect(windows[0]?.minAqi).toBe(85);
    expect(windows[0]?.startIso).toContain('13:00');
  });

  it('enforces stricter threshold when Family Safety Mode is active', () => {
    const aqis = Array.from({ length: 24 }, () => 175);
    const standard = computeVentilationWindows(makeHourly(aqis), {
      familySafetyActive: false,
      language: 'en',
    });
    const familySafe = computeVentilationWindows(makeHourly(aqis), {
      familySafetyActive: true,
      language: 'en',
    });
    expect(standard[0]?.recommendation).toBe('open_briefly');
    expect(familySafe[0]?.recommendation).toBe('keep_sealed');
  });

  it('advises keeping windows sealed during severe all-day smog in Hindi', () => {
    const aqis = Array.from({ length: 24 }, () => 365);
    const windows = computeVentilationWindows(makeHourly(aqis), {
      familySafetyActive: true,
      language: 'hi',
    });
    expect(windows[0]?.recommendation).toBe('keep_sealed');
    expect(windows[0]?.reason).toContain('खिड़कियां बंद रखें');
  });
});
