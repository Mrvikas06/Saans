import { describe, expect, it } from 'vitest';
import {
  CITY_PRESETS,
  cityPresetToCoarseLocation,
  findCityPresetById,
  findNearestCityPreset,
  searchCityPresets,
} from '../../src/data/cities';

describe('regional city presets', () => {
  it('contains coarse coordinates rounded to two decimal places', () => {
    for (const preset of CITY_PRESETS) {
      const loc = cityPresetToCoarseLocation(preset);
      expect(loc.lat).toBe(Math.round(preset.lat * 100) / 100);
      expect(loc.lon).toBe(Math.round(preset.lon * 100) / 100);
    }
  });

  it('finds nearest ward from raw GPS coordinates', () => {
    const nearAnandVihar = findNearestCityPreset(28.647, 77.315);
    expect(nearAnandVihar.id).toBe('delhi-anand-vihar');

    const nearMumbai = findNearestCityPreset(19.07, 72.88);
    expect(nearMumbai.id).toBe('mumbai-bandra');
  });

  it('supports search by city, ward, and state', () => {
    expect(searchCityPresets('delhi').length).toBeGreaterThanOrEqual(3);
    expect(searchCityPresets('lucknow')[0]?.id).toBe('lucknow-gomti-nagar');
    expect(findCityPresetById('noida-sector-62')?.cityName).toBe('Noida');
  });
});
