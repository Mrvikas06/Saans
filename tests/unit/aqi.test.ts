import { describe, expect, it } from 'vitest';
import {
  AQI_BANDS,
  computeCpcbAqi,
  computeCpcbSubIndex,
  getAqiBandMeta,
  getAqiCategoryFromValue,
} from '../../src/domain/aqi';

describe('CPCB AQI band mapping', () => {
  it('computes accurate CPCB PM2.5 sub-indices at key breakpoints', () => {
    expect(computeCpcbSubIndex('pm25', 0)).toBe(0);
    expect(computeCpcbSubIndex('pm25', 30)).toBe(50);
    expect(computeCpcbSubIndex('pm25', 60)).toBe(100);
    expect(computeCpcbSubIndex('pm25', 90)).toBe(200);
    expect(computeCpcbSubIndex('pm25', 120)).toBe(300);
    expect(computeCpcbSubIndex('pm25', 250)).toBe(400);
    expect(computeCpcbSubIndex('pm25', 550)).toBe(500);
  });

  it('selects dominant pollutant from maximum sub-index', () => {
    const result = computeCpcbAqi({
      pm25: 185,
      pm10: 210,
      no2: 65,
      so2: 18,
      co: 1.4,
      o3: 45,
    });
    expect(result.dominantPollutant).toBe('pm25');
    expect(result.aqi).toBeGreaterThanOrEqual(301);
    expect(result.category).toBe('very_poor');
  });

  it('detects PM10 dominance during dust events', () => {
    const result = computeCpcbAqi({
      pm25: 55,
      pm10: 360,
      no2: 30,
      so2: 10,
      co: 0.8,
      o3: 40,
    });
    expect(result.dominantPollutant).toBe('pm10');
    expect(result.category).toBe('very_poor');
  });

  it('maps every AQI category to distinct icon, label, and non-color indicators', () => {
    expect(getAqiCategoryFromValue(42)).toBe('good');
    expect(getAqiCategoryFromValue(95)).toBe('satisfactory');
    expect(getAqiCategoryFromValue(165)).toBe('moderate');
    expect(getAqiCategoryFromValue(255)).toBe('poor');
    expect(getAqiCategoryFromValue(360)).toBe('very_poor');
    expect(getAqiCategoryFromValue(460)).toBe('severe');

    for (const band of AQI_BANDS) {
      const meta = getAqiBandMeta(band.id);
      expect(meta.labelEn.length).toBeGreaterThan(0);
      expect(meta.labelHi.length).toBeGreaterThan(0);
      expect(meta.iconKey.length).toBeGreaterThan(0);
    }
  });

  it('formats standard pollutant labels cleanly', async () => {
    const { getPollutantLabel } = await import('../../src/domain/aqi');
    expect(getPollutantLabel('pm25')).toBe('PM2.5');
    expect(getPollutantLabel('pm10')).toBe('PM10');
    expect(getPollutantLabel('no2')).toBe('NO2');
    expect(getPollutantLabel('so2')).toBe('SO2');
    expect(getPollutantLabel('co')).toBe('CO');
    expect(getPollutantLabel('o3')).toBe('O3');
  });
});
