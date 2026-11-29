import type { KbChunk } from './types';

export const GRAP_INDOOR_CHUNKS: readonly KbChunk[] = [
  {
    id: 'caqm-grap-stages',
    title: 'CAQM Graded Response Action Plan (GRAP) Stages I to IV',
    sourceName: 'Commission for Air Quality Management (CAQM)',
    section: 'Revised GRAP Action Matrix (NCR & Winter Smog)',
    url: 'https://caqm.nic.in/',
    publishedYear: 2024,
    tags: ['grap', 'stage', 'ban', 'school', 'wfh', 'diesel', 'coal', 'firewood', 'construction'],
    content:
      'GRAP activates progressive curbs as AQI worsens: Stage I (AQI 201-300 Poor) enforces dust control, mechanical road sweeping, and open waste-burning bans; Stage II (AQI 301-400 Very Poor) bans coal and firewood in tandoors/eateries, restricts diesel generators, and increases metro/bus frequency; Stage III (AQI 401-450 Severe) halts non-essential construction, restricts BS-III petrol and BS-IV diesel cars, and advises hybrid classes up to Grade 5; Stage IV (AQI >450) restricts heavy trucks, recommends 50% work-from-home, and closes physical schools.',
  },
  {
    id: 'epa-indoor-cadr-ach',
    title: 'EPA Air Purifier CADR and Room-Size Air Changes per Hour (ACH)',
    sourceName: 'US Environmental Protection Agency (EPA)',
    section: 'Guide to Air Cleaners in the Home (EPA 402-F-08-004)',
    url: 'https://www.epa.gov/indoor-air-quality-iaq/guide-air-cleaners-home',
    publishedYear: 2023,
    tags: ['purifier', 'hepa', 'cadr', 'room', 'size', 'ach', 'bedroom', 'clean', 'filter'],
    content:
      'True HEPA portable air cleaners capture at least 99.97% of 0.3-micron particles including PM2.5 smog. Size the purifier using Clean Air Delivery Rate (CADR): target 4 to 5 Air Changes per Hour (ACH) during heavy smog, meaning required CADR (m3/h) = room floor area (m2) x ceiling height (m) x 4.5 (or CFM = m3/h / 1.699). Keep doors and windows closed in the room where the purifier runs, place it away from walls, and run continuously rather than only 1 hour.',
  },
  {
    id: 'epa-diy-corsi-rosenthal',
    title: 'EPA Guidance on DIY Box-Fan Air Cleaners (Corsi-Rosenthal Box)',
    sourceName: 'US EPA Research / Indoor Air Quality',
    section: 'DIY Air Cleaners to Reduce Wildfire & Urban Smoke Indoors',
    url: 'https://www.epa.gov/air-research/research-diy-air-cleaners-reduce-wildfire-smoke-indoors',
    publishedYear: 2023,
    tags: ['diy', 'box fan', 'corsi', 'rosenthal', 'merv', 'budget', 'cheap', 'low cost'],
    content:
      'When commercial HEPA purifiers exceed household budgets, a DIY box-fan air cleaner built with a newer certified box fan and MERV-13 pleated furnace filters taped tightly (a Corsi-Rosenthal cube or single-filter shroud) achieves high CADR and cuts indoor PM2.5 by roughly 40% to 65% in closed rooms. Use only a modern fan with thermal overload protection, never leave damaged cords unattended, and replace loaded grey filters.',
  },
  {
    id: 'epa-ventilation-wet-cleaning',
    title: 'Ventilation Windows, Draft Sealing, and Wet Mopping vs Dry Sweeping',
    sourceName: 'US EPA / CPCB Indoor Air Guidance',
    section: 'Controlling Indoor Particulate Infiltration & Resuspension',
    url: 'https://www.epa.gov/indoor-air-quality-iaq/indoor-particulate-matter',
    publishedYear: 2023,
    tags: ['window', 'ventilation', 'open', 'seal', 'mop', 'broom', 'sweep', 'dust', 'door'],
    content:
      'Outdoor PM2.5 infiltrates indoors through leaky windows and doors. During Poor, Very Poor, or Severe AQI (>200), keep windows sealed except for brief afternoon ventilation only if hourly AQI drops below Moderate thresholds; seal bottom door gaps with damp towels or draft stoppers. Always wet-mop floors and damp-wipe surfaces rather than dry brooming or dusting, because dry sweeping resuspends settled fine dust directly into children’s breathing zone.',
  },
  {
    id: 'epa-plants-myth-debunk',
    title: 'Indoor Houseplants vs Air Purifiers: What Evidence Shows',
    sourceName: 'Drexel University / US EPA Indoor Air Science',
    section: 'Journal of Exposure Science & Environmental Epidemiology (Cummings & Waring, 2019)',
    url: 'https://www.epa.gov/indoor-air-quality-iaq',
    publishedYear: 2019,
    tags: ['plants', 'snake plant', 'areca', 'money plant', 'myth', 'clean air', 'indoor'],
    content:
      'Potted indoor houseplants (such as snake plant, areca palm, or money plant) do NOT meaningfully clean indoor smog, PM2.5, or household VOCs at realistic home densities. Peer-reviewed analysis of chamber studies (Cummings & Waring, 2019) found you would need roughly 10 to 1,000 plants per square meter of floor area to match a single mechanical air purifier or normal building ventilation. Keep plants for greenery and wellbeing, not as a substitute for source control or HEPA/DIY filtration.',
  },
  {
    id: 'epa-cooking-biomass-heating',
    title: 'Cooking Smoke, Incense, and No-Burn Indoor Heating Safety',
    sourceName: 'WHO Indoor Air Quality Guidelines: Household Fuel Combustion',
    section: 'Solid Fuels, Wood Burning, and Clean Alternatives',
    url: 'https://www.who.int/publications/i/item/9789241548885',
    publishedYear: 2014,
    tags: [
      'wood',
      'coal',
      'angithi',
      'biomass',
      'burn',
      'heater',
      'cooking',
      'lpg',
      'induction',
      'incense',
      'agarbatti',
      'mosquito',
      'coil',
      'carbon monoxide',
    ],
    content:
      'Burning wood, charcoal, coal, cow dung, or crop residue indoors in an angithi, chulha, or fireplace is unsafe: it spikes indoor PM2.5 above 1,000 ug/m3 and releases deadly invisible carbon monoxide (CO). Never burn solid fuels inside closed rooms. Switch cooking to electric induction or vented LPG with a chimney/exhaust fan, avoid incense sticks (agarbatti) and mosquito coils during high-smog days, and warm rooms safely using thermal curtains, warm layering, or thermostat-controlled oil-filled electric heaters.',
  },
  {
    id: 'cpcb-commute-alternatives',
    title: 'Low-Emission Commuting: Metro, Bus, Carpool, and WFH Exposure',
    sourceName: 'CPCB / CSE Urban Transport & Exposure Assessments',
    section: 'Commuter Micro-Environment Exposure & Tailpipe Emissions',
    url: 'https://cpcb.nic.in/',
    publishedYear: 2023,
    tags: ['commute', 'metro', 'bus', 'carpool', 'car', 'bike', 'two wheeler', 'auto', 'wfh'],
    content:
      'Open two-wheelers and open auto-rickshaws expose commuters directly to tailpipe PM2.5 and road dust at 2x to 4x ambient urban background levels. Switching from solo private cars or two-wheelers to air-conditioned metro rail, electric buses, or carpooling cuts per-passenger CO2e and tailpipe PM emissions while lowering personal inhalation exposure (especially when paired with an N95 mask on platforms and last-mile walks). Working from home on Severe days eliminates commute exposure completely.',
  },
];
