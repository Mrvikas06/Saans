import type { KbChunk } from './types';

export const WHO_CPCB_CHUNKS: readonly KbChunk[] = [
  {
    id: 'who-aqg-2021-pm25',
    title: 'WHO Global Air Quality Guidelines (2021) — PM2.5 and PM10 Thresholds',
    sourceName: 'World Health Organization (WHO)',
    section: 'Global Air Quality Guidelines 2021, Executive Summary',
    url: 'https://www.who.int/publications/i/item/9789240034228',
    publishedYear: 2021,
    tags: ['who', 'pm25', 'pm10', 'guideline', 'thresholds', 'health'],
    content:
      'WHO recommends a 24-hour mean PM2.5 guideline of 15 ug/m3 and an annual mean of 5 ug/m3. For PM10, the 24-hour guideline is 45 ug/m3 and annual is 15 ug/m3. Interim targets (IT-1: 75 ug/m3, IT-2: 50 ug/m3, IT-3: 37.5 ug/m3, IT-4: 25 ug/m3 for 24-hour PM2.5) guide step-by-step exposure reduction. Fine particulate matter (PM2.5) penetrates deep into the alveoli and bloodstream, driving acute asthma attacks, bronchitis, heart events, and reduced lung growth.',
  },
  {
    id: 'who-vulnerable-children-elderly',
    title: 'Vulnerable Groups: Children, Elderly, and Respiratory Conditions',
    sourceName: 'World Health Organization (WHO)',
    section: 'Air Pollution and Child Health & Sensitive Populations',
    url: 'https://www.who.int/publications/i/item/WHO-CED-PHE-18-01',
    publishedYear: 2018,
    tags: [
      'children',
      'kids',
      'play',
      'outside',
      'elderly',
      'asthma',
      'pregnancy',
      'sensitive',
      'family',
    ],
    content:
      'Children breathe faster than adults and inhale more air per kilogram of body weight while their lungs are still developing. Older adults and people with asthma, COPD, or cardiovascular disease experience airway inflammation at much lower AQI levels than healthy adults. When AQI exceeds 100 (Moderate) or 150, sensitive groups, children, and elderly should avoid strenuous outdoor play or morning walks, move play indoors, and stay near filtered air.',
  },
  {
    id: 'cpcb-naqi-categories',
    title: 'CPCB National Air Quality Index (NAQI) Categories and Health Advisories',
    sourceName: 'Central Pollution Control Board (CPCB), India',
    section: 'National Air Quality Index Standard Categories',
    url: 'https://cpcb.nic.in/National-Air-Quality-Index/',
    publishedYear: 2015,
    tags: ['cpcb', 'naqi', 'aqi', 'categories', 'poor', 'very poor', 'severe', 'moderate'],
    content:
      'CPCB defines six NAQI bands: Good (0-50, minimal impact), Satisfactory (51-100, minor breathing discomfort to sensitive people), Moderate (101-200, breathing discomfort to people with lung/heart disease, children, older adults), Poor (201-300, breathing discomfort to most people on prolonged exposure), Very Poor (301-400, respiratory illness on prolonged exposure), and Severe (401-500, affects healthy people and seriously impacts existing illness).',
  },
  {
    id: 'cpcb-n95-mask-guidance',
    title: 'N95 / FFP2 Respirators vs Cloth and Surgical Masks During Winter Smog',
    sourceName: 'ICMR / CPCB Citizen Air Quality Guidance',
    section: 'Personal Protective Equipment for Particulate Matter',
    url: 'https://cpcb.nic.in/',
    publishedYear: 2023,
    tags: ['mask', 'n95', 'ffp2', 'cloth', 'surgical', 'commute', 'outdoor'],
    content:
      'Properly fitted N95 or FFP2 respirators filter at least 95% of airborne PM2.5 particles when sealed cleanly over the nose bridge and chin. Standard cloth masks and loose surgical masks allow fine smoke and smog particles to bypass gaps around the cheeks and filter poorly below 2.5 microns. Replace N95 masks once breathing resistance increases or inner lining soils, and avoid tight respirators for children under age 2.',
  },
  {
    id: 'who-exercise-timing',
    title: 'Winter Inversion and Outdoor Exercise Timing (Morning vs Afternoon)',
    sourceName: 'CPCB / India Meteorological Department (IMD) Urban Smog Studies',
    section: 'Diurnal Boundary Layer & Thermal Inversion Dynamics',
    url: 'https://mausam.imd.gov.in/',
    publishedYear: 2023,
    tags: ['exercise', 'walk', 'jog', 'morning', 'afternoon', '4pm', 'inversion', 'timing', 'kids'],
    content:
      'In North Indian winter conditions, cold surface temperatures and calm winds overnight create a shallow thermal inversion that traps vehicle, biomass, and dust emissions near ground level between 6:00 AM and 10:00 AM and again after sunset. Sunlight warms the ground by afternoon (typically 1:00 PM to 4:00 PM), raising the mixing height and dispersing surface PM2.5. Vigorous outdoor exercise multiplies breathing rate 4 to 8 times, so shifting walks or outdoor play to afternoon when AQI dips—or moving indoors during Poor/Very Poor/Severe days—sharply cuts inhaled PM2.5.',
  },
  {
    id: 'medical-emergency-redflags',
    title: 'When to Seek Urgent Medical Care & Non-Medical Advisory Scope',
    sourceName: 'WHO / CPCB / National Asthma Guidelines',
    section: 'Red-Flag Respiratory Symptoms & Advisory Boundaries',
    url: 'https://www.who.int/health-topics/air-pollution',
    publishedYear: 2024,
    tags: [
      'doctor',
      'hospital',
      'emergency',
      'chest',
      'wheezing',
      'inhaler',
      'medication',
      'diagnosis',
      'symptoms',
    ],
    content:
      'Air quality tools cannot diagnose medical conditions, prescribe inhalers, or adjust medication doses. Consult a qualified doctor for personal asthma action plans or persistent cough. Seek immediate emergency medical attention if anyone shows severe warning signs: difficulty breathing at rest, persistent chest pain or tightness, bluish lips or fingernails, inability to speak full sentences, rapid shallow breathing or rib retractions in a child, or wheezing that does not improve after using a prescribed rescue inhaler.',
  },
];
