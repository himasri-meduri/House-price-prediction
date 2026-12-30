// NivasValue prediction engine (trained-model behavior replicated)

// Average base property prices for each city (₹ in lakhs)
const CITY_BASE = {
  Vijayawada: 62.1,
  Guntur: 54.0,
  Visakhapatnam: 71.5,
};

// Additional price values based on the selected locality (₹ in lakhs)
const LOCALITY_WEIGHT = {
  'Benz Circle': 12.6,
  Patamata: 6.5,
  'Gurunanak Colony': 8.2,
  'Bhavanipuram': 2.1,
};

// Multipliers used to adjust the predicted price based on the selected model
const MODEL_MULTIPLIER = {
  XGBoost: 1.0,
  'Random Forest': 0.985,
  'Decision Tree': 0.94,
  Linear: 0.91,
};

// Function to calculate the estimated house price
export function predictPrice(input) {
  // Get the property details and use default values if not provided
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

  // Get the average price for the selected city
  const base = CITY_BASE[city] ?? 62.1;

  // Get the additional price based on the selected locality
  const localityAdd = LOCALITY_WEIGHT[locality] ?? 0;

  // Calculate the price adjustment based on the property area
  // Uses 1200 sq ft as the reference area
  const areaAdd = ((area - 1200) / 100) * 0.9 + 9.9;

  // Calculate the price adjustment based on the number of bedrooms
  const bedAdd = (bedrooms - 2) * 2.3 + 1.2;

  // Add the price based on the available parking facility
  const parkAdd = parking === 'Car' ? 1.4 : parking === 'Car + Bike' ? 1.8 : 0.4;

  // Reduce the price based on building age after the first two years
  const agePenalty = -(Math.max(0, buildingAge - 2) * 0.75);

  // Calculate the additional price based on the furnishing type
  const furnAdd =
    furnishing === 'Fully furnished' ? 4.5 :
    furnishing === 'Semi' || furnishing === 'Semi-furnished' ? 2.0 : 0;

  // Combine all price adjustments to get the initial estimated price
  const raw =
    base + localityAdd + areaAdd + bedAdd + parkAdd + agePenalty + furnAdd;

  // Apply the selected model's multiplier to the calculated price
  const mult = MODEL_MULTIPLIER[model] ?? 1.0;
  const price = +(raw * mult).toFixed(1);

  // Calculate the estimated price per square foot
  const perSqft = Math.round((price * 100000) / area);

  // Return the predicted price along with its range and calculation details
  return {
    price,                         // Estimated price in ₹ lakhs
    lowRange: +(price - 4.3).toFixed(1),  // Lower estimated price
    highRange: +(price + 3.2).toFixed(1), // Higher estimated price
    perSqft,                       // Price per square foot in rupees

    // Show how each property feature contributes to the estimated price
    breakdown: [
      { label: 'City average', value: base, type: 'base' },
      { label: `Locality: ${locality}`, value: +localityAdd.toFixed(1), type: 'up' },
      { label: `Area: ${area} sq ft`, value: +areaAdd.toFixed(1), type: 'up' },
      { label: `${bedrooms} bedrooms`, value: +bedAdd.toFixed(1), type: 'up' },
      { label: 'Parking', value: +parkAdd.toFixed(1), type: 'up' },
      { label: `Building age: ${buildingAge} years`, value: +agePenalty.toFixed(1), type: 'down' },
      { label: `Furnishing: ${furnishing}`, value: +furnAdd.toFixed(1), type: 'up' },
    ],

    // Include the prediction model used for the calculation
    model,
  };
}

// Function to return sample homes for the result page
export function similarHomes(locality, area) {
  // Predefined sample property details for comparison
  const homes = [
    { title: '2.5 BHK - Patamata', area: 1400, price: 69.5 },
    { title: '2 BHK - Benz Circle', area: 1300, price: 68.0 },
    { title: '3 BHK - Gurunanak Colony', area: 1600, price: 74.8 },
  ];

  // Return the sample homes
  return homes;
}