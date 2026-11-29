import { Hono } from 'hono';
import { z } from 'zod';
import {
  cityPresetToCoarseLocation,
  findCityPresetById,
  findNearestCityPreset,
  searchCityPresets,
} from '../../data/cities';
import { roundCoarseCoord, type CoarseLocation } from '../../domain/schemas';
import type { AqiService } from '../../services/aqi/aqiService';

const aqiQuerySchema = z.object({
  cityId: z.string().trim().min(1).max(64).optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lon: z.coerce.number().min(-180).max(180).optional(),
  cityName: z.string().trim().max(100).optional(),
  wardName: z.string().trim().max(100).optional(),
});

export function createAqiRouter(aqiService: AqiService): Hono {
  const router = new Hono();

  router.get('/cities', (c) => {
    const q = c.req.query('q') ?? '';
    const latRaw = c.req.query('lat');
    const lonRaw = c.req.query('lon');
    if (latRaw !== undefined && lonRaw !== undefined) {
      const parsedLat = Number(latRaw);
      const parsedLon = Number(lonRaw);
      if (
        Number.isFinite(parsedLat) &&
        Number.isFinite(parsedLon) &&
        parsedLat >= -90 &&
        parsedLat <= 90 &&
        parsedLon >= -180 &&
        parsedLon <= 180
      ) {
        const nearest = findNearestCityPreset(parsedLat, parsedLon);
        return c.json({
          nearest: cityPresetToCoarseLocation(nearest),
          presets: searchCityPresets(q).map((p) => ({
            id: p.id,
            cityName: p.cityName,
            wardName: p.wardName,
            stateOrRegion: p.stateOrRegion,
            countryCode: p.countryCode,
            lat: p.lat,
            lon: p.lon,
          })),
        });
      }
    }

    return c.json({
      presets: searchCityPresets(q).map((p) => ({
        id: p.id,
        cityName: p.cityName,
        wardName: p.wardName,
        stateOrRegion: p.stateOrRegion,
        countryCode: p.countryCode,
        lat: p.lat,
        lon: p.lon,
      })),
    });
  });

  router.get('/aqi', async (c) => {
    const parsed = aqiQuerySchema.safeParse({
      cityId: c.req.query('cityId'),
      lat: c.req.query('lat'),
      lon: c.req.query('lon'),
      cityName: c.req.query('cityName'),
      wardName: c.req.query('wardName'),
    });

    if (!parsed.success) {
      return c.json(
        {
          error: 'Invalid location query parameters',
          issues: parsed.error.issues.map((i) => i.message),
        },
        400
      );
    }

    const { cityId, lat, lon, cityName, wardName } = parsed.data;
    let location: CoarseLocation;

    if (cityId) {
      const preset = findCityPresetById(cityId);
      if (!preset) {
        return c.json({ error: `Unknown city preset: ${cityId}` }, 404);
      }
      location = cityPresetToCoarseLocation(preset);
    } else if (lat !== undefined && lon !== undefined) {
      const nearest = findNearestCityPreset(lat, lon);
      location = {
        cityId: nearest.id,
        cityName: cityName || nearest.cityName,
        wardName: wardName || nearest.wardName,
        lat: roundCoarseCoord(lat),
        lon: roundCoarseCoord(lon),
        countryCode: nearest.countryCode,
      };
    } else {
      return c.json({ error: 'Provide either cityId or both lat and lon coordinates' }, 400);
    }

    const snapshot = await aqiService.getSnapshot(location);
    c.header(
      'Cache-Control',
      snapshot.isStale || snapshot.isEstimated ? 'no-store' : 'public, max-age=120'
    );
    return c.json(snapshot, 200);
  });

  return router;
}
