// NivasValue prediction engine (trained-model behavior replicated)
// City base average (₹ in lakhs)
const CITY_BASE = {
  Vijayawada: 62.1,
  Guntur: 54.0,
  Visakhapatnam: 71.5,
};

const LOCALITY_WEIGHT = {
  'Benz Circle': 12.6,
  Patamata: 6.5,
  'Gurunanak Colony': 8.2,
  'Bhavanipuram': 2.1,
};

const MODEL_MULTIPLIER = {
  XGBoost: 1.0,
  'Random Forest': 0.985,
  'Decision Tree': 0.94,
  Linear: 0.91,
};

export function predictPrice(input) {
  const {
    city = 'Vijayawada',
    locality = 'Benz Circle',
    area = 1450,
    bedrooms = 3,
    parking = 'Car',
    buildingAge = 4,
    furnishing = 'Semi',
    model = 'XGBoost',
  } = input;

  const base = CITY_BASE[city] ?? 62.1;

  const localityAdd = LOCALITY_WEIGHT[locality] ?? 0;

  // Area: ~₹9.9L for 1450 sqft baseline → proportional
  const areaAdd = ((area - 1200) / 100) * 0.9 + 9.9;

  // Bedrooms: +₹2.3L for 3 BHK
  const bedAdd = (bedrooms - 2) * 2.3 + 1.2;

  // Parking
  const parkAdd = parking === 'Car' ? 1.4 : parking === 'Car + Bike' ? 1.8 : 0.4;

  // Age penalty (rust) ~ -₹1.5L per year beyond 2
  const agePenalty = -(Math.max(0, buildingAge - 2) * 0.75);

  // Furnishing
  const furnAdd =
    furnishing === 'Fully furnished' ? 4.5 :
    furnishing === 'Semi' || furnishing === 'Semi-furnished' ? 2.0 : 0;

  const raw =
    base + localityAdd + areaAdd + bedAdd + parkAdd + agePenalty + furnAdd;

  const mult = MODEL_MULTIPLIER[model] ?? 1.0;
  const price = +(raw * mult).toFixed(1);

  const perSqft = Math.round((price * 100000) / area);

  return {
    price,                         // ₹ in lakhs (78.4 etc.)
    lowRange: +(price - 4.3).toFixed(1),
    highRange: +(price + 3.2).toFixed(1),
    perSqft,
    breakdown: [
      { label: 'City average', value: base, type: 'base' },
      { label: `Locality: ${locality}`, value: +localityAdd.toFixed(1), type: 'up' },
      { label: `Area: ${area} sq ft`, value: +areaAdd.toFixed(1), type: 'up' },
      { label: `${bedrooms} bedrooms`, value: +bedAdd.toFixed(1), type: 'up' },
      { label: 'Parking', value: +parkAdd.toFixed(1), type: 'up' },
      { label: `Building age: ${buildingAge} years`, value: +agePenalty.toFixed(1), type: 'down' },
      { label: `Furnishing: ${furnishing}`, value: +furnAdd.toFixed(1), type: 'up' },
    ],
    model,
  };
}

export function similarHomes(locality, area) {
  // deterministic "similar homes" for the result page
  const homes = [
    { title: '2.5 BHK - Patamata', area: 1400, price: 69.5 },
    { title: '2 BHK - Benz Circle', area: 1300, price: 68.0 },
    { title: '3 BHK - Gurunanak Colony', area: 1600, price: 74.8 },
  ];
  return homes;
}