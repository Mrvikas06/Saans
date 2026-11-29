import { describe, expect, it } from 'vitest';
import { fetchOpenMeteoSnapshot } from '../../src/services/aqi/openMeteoAdapter';

describe('Open-Meteo live adapter', () => {
  it('parses air quality and weather feeds into a CPCB AqiSnapshot', async () => {
    const mockFetch = async (url: string): Promise<Response> => {
      if (url.includes('air-quality-api.open-meteo.com')) {
        return new Response(
          JSON.stringify({
            current: {
              pm2_5: 185,
              pm10: 290,
              nitrogen_dioxide: 62,
              sulphur_dioxide: 14,
              carbon_monoxide: 1800,
              ozone: 38,
            },
            hourly: {
              time: ['2026-11-29T08:00', '2026-11-29T14:00'],
              pm2_5: [190, 95],
              pm10: [300, 180],
              nitrogen_dioxide: [60, 42],
              ozone: [30, 52],
            },
          }),
          { status: 200 }
        );
      }
      return new Response(
        JSON.stringify({
          current: {
            temperature_2m: 14.2,
            relative_humidity_2m: 74,
            wind_speed_10m: 4.1,
          },
          hourly: {
            time: ['2026-11-29T08:00', '2026-11-29T14:00'],
            temperature_2m: [13.5, 22.0],
            wind_speed_10m: [3.8, 11.2],
          },
        }),
        { status: 200 }
      );
    };

    const snapshot = await fetchOpenMeteoSnapshot(
      { cityName: 'Delhi', wardName: 'Anand Vihar', lat: 28.65, lon: 77.32, countryCode: 'IN' },
      { fetchFn: mockFetch, now: new Date('2026-11-29T08:00:00Z') }
    );

    expect(snapshot.provider).toBe('open-meteo');
    expect(snapshot.isStale).toBe(false);
    expect(snapshot.isEstimated).toBe(false);
    expect(snapshot.dominantPollutant).toBe('pm25');
    expect(snapshot.category).toBe('very_poor');
    expect(snapshot.grapStage).toBe(2);
    expect(snapshot.weather.season).toBe('winter_smog');
    expect(snapshot.weather.inversionRisk).toBe('high');
    expect(snapshot.hourly).toHaveLength(2);
    expect(snapshot.hourly[1]?.boundaryLayerRisk).toBe('low');
  });

  it('throws on upstream HTTP failure so orchestrator can fall back', async () => {
    const failingFetch = async (): Promise<Response> => new Response('down', { status: 503 });
    await expect(
      fetchOpenMeteoSnapshot(
        { cityName: 'Delhi', lat: 28.65, lon: 77.32, countryCode: 'IN' },
        { fetchFn: failingFetch }
      )
    ).rejects.toThrow(/Open-Meteo HTTP error/);
  });
});
