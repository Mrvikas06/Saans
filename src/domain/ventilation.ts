import type { HourlyForecastPoint, Language, VentilationWindow } from './schemas';

export function computeVentilationWindows(
  hourly: readonly HourlyForecastPoint[],
  options: { familySafetyActive: boolean; language: Language }
): VentilationWindow[] {
  const { familySafetyActive, language } = options;
  const horizon = hourly.slice(0, 24);

  if (horizon.length === 0) {
    return [
      {
        startIso: new Date().toISOString(),
        endIso: new Date().toISOString(),
        minAqi: 250,
        maxPm25: 105,
        recommendation: 'keep_sealed',
        reason:
          language === 'hi'
            ? 'प्रति घंटा पूर्वानुमान उपलब्ध नहीं है। बाहर का धुआं अंदर आने से रोकने के लिए खिड़कियां बंद रखें।'
            : 'Hourly forecast unavailable. Keep windows closed and rely on indoor filtration.',
      },
    ];
  }

  // Score sliding 2-hour windows; prefer lowest AQI and higher daytime wind mixing.
  let bestIdx = 0;
  let bestScore = Number.POSITIVE_INFINITY;

  for (let i = 0; i < horizon.length; i++) {
    const cur = horizon[i]!;
    const next = horizon[Math.min(i + 1, horizon.length - 1)]!;
    const avgAqi = (cur.aqi + next.aqi) / 2;
    const avgWind = (cur.windSpeedKmh + next.windSpeedKmh) / 2;
    const windBonus = Math.min(20, avgWind * 1.5);
    const score = avgAqi - windBonus;
    if (score < bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }

  const startPoint = horizon[bestIdx]!;
  const endPoint = horizon[Math.min(bestIdx + 2, horizon.length - 1)]!;
  const windowSlice = horizon.slice(bestIdx, Math.min(bestIdx + 2, horizon.length));
  const minAqi = Math.min(...windowSlice.map((p) => p.aqi));
  const maxPm25 = Math.max(...windowSlice.map((p) => p.pm25));

  const openThreshold = familySafetyActive ? 150 : 200;

  if (minAqi <= 100) {
    return [
      {
        startIso: startPoint.timeIso,
        endIso: endPoint.timeIso,
        minAqi,
        maxPm25: Math.round(maxPm25),
        recommendation: 'cross_ventilate',
        reason:
          language === 'hi'
            ? `दिन की सबसे साफ हवा (न्यूनतम AQI ${minAqi})। इस समय 20-30 मिनट क्रॉस-वेंटिलेशन सुरक्षित है।`
            : `Cleanest air window of the day (min AQI ${minAqi}). Cross-ventilate for 20-30 minutes.`,
      },
    ];
  }

  if (minAqi <= openThreshold) {
    return [
      {
        startIso: startPoint.timeIso,
        endIso: endPoint.timeIso,
        minAqi,
        maxPm25: Math.round(maxPm25),
        recommendation: 'open_briefly',
        reason:
          language === 'hi'
            ? `हवा में हल्की धुंध है (AQI ${minAqi}), लेकिन दोपहर की धूप में प्रदूषण कुछ कम होता है। केवल 10-15 मिनट खिड़की खोलें।`
            : `Moderate pollution window (min AQI ${minAqi}). Open briefly for 10-15 minutes to flush indoor CO2, then close and filter.`,
      },
    ];
  }

  return [
    {
      startIso: startPoint.timeIso,
      endIso: endPoint.timeIso,
      minAqi,
      maxPm25: Math.round(maxPm25),
      recommendation: 'keep_sealed',
      reason:
        language === 'hi'
          ? `सबसे कम घंटे का AQI भी ${minAqi} है। खिड़कियां बंद रखें, खाना पकाते समय केवल चिमनी/एग्जॉस्ट चलाएं और घर के अंदर फ़िल्टर का उपयोग करें।`
          : `Even the cleanest hour stays high at AQI ${minAqi}. Keep windows sealed, run kitchen exhaust only while cooking, and filter indoor air.`,
    },
  ];
}
