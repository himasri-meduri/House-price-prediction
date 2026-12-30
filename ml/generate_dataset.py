import numpy as np
import pandas as pd

np.random.seed(42)

CITY_BASE = {
    'Vijayawada': 5200,
    'Hyderabad': 6500,
    'Visakhapatnam': 4800,
    'Guntur': 4200,
}

LOCALITIES = {
    'Vijayawada': ['Benz Circle', 'MG Road', 'Labbipet', 'Governorpet', 'Patamata', 'Bhavanipuram'],
    'Hyderabad': ['Gachibowli', 'Madhapur', 'Kukatpally', 'Banjara Hills', 'Miyapur'],
    'Visakhapatnam': ['MVP Colony', 'Dwaraka Nagar', 'Gajuwaka', 'Madhurawada'],
    'Guntur': ['Brodipet', 'Arundelpet', 'Lakshmipuram', 'Pattabhipuram'],
}

LOC_MULT = {
    'Benz Circle': 1.20, 'MG Road': 1.15, 'Labbipet': 1.10,
    'Governorpet': 1.05, 'Patamata': 1.00, 'Bhavanipuram': 0.90,
    'Gachibowli': 1.25, 'Madhapur': 1.20, 'Kukatpally': 1.05,
    'Banjara Hills': 1.30, 'Miyapur': 1.00,
    'MVP Colony': 1.15, 'Dwaraka Nagar': 1.10, 'Gajuwaka': 0.90, 'Madhurawada': 1.05,
    'Brodipet': 1.10, 'Arundelpet': 1.05, 'Lakshmipuram': 1.00, 'Pattabhipuram': 0.95,
}

PROPERTY_TYPES = ['Apartment', 'Independent House', 'Villa', 'Plot']
PROP_MULT = {'Apartment': 1.0, 'Independent House': 1.10, 'Villa': 1.18, 'Plot': 0.85}

FURNISHING = ['Unfurnished', 'Semi-furnished', 'Fully furnished']
FURN_MULT = {'Unfurnished': 1.0, 'Semi-furnished': 1.03, 'Fully furnished': 1.08}

PARKING = ['None', 'Bike', 'Car', 'Car + Bike']
PARK_BONUS = {'None': 0, 'Bike': 50000, 'Car': 150000, 'Car + Bike': 250000}

rows = []

for _ in range(1500):
    city = np.random.choice(list(CITY_BASE.keys()))
    locality = np.random.choice(LOCALITIES[city])
    property_type = np.random.choice(PROPERTY_TYPES)

    area = int(np.random.normal(1350, 420))
    area = max(400, min(4000, area))

    bedrooms = max(1, min(6, int(round(area / 420 + np.random.normal(0, 0.5)))))
    bathrooms = max(1, min(bedrooms + 1, bedrooms))
    floors = int(np.random.choice([1, 1, 1, 2, 2, 3]))
    age = int(np.random.choice([0, 1, 2, 3, 4, 5, 8, 10, 15, 20]))

    furnishing = np.random.choice(FURNISHING)
    parking = np.random.choice(PARKING)
    amenities_count = int(np.random.choice([0, 0, 1, 2, 2, 3, 4, 5, 6]))
    pin_code = f"{np.random.randint(520001, 522999)}"

    price = area * CITY_BASE[city]
    price *= LOC_MULT[locality]
    price *= PROP_MULT[property_type]

    price += bedrooms * 180000
    price += bathrooms * 90000
    price += max(0, floors - 1) * 120000

    depreciation = min(0.32, age * 0.016)
    price *= (1 - depreciation)

    price *= FURN_MULT[furnishing]
    price += PARK_BONUS[parking]
    price += amenities_count * 75000

    price *= np.random.normal(1.0, 0.06)  # noise

    rows.append({
        'city': city,
        'locality': locality,
        'pin_code': pin_code,
        'property_type': property_type,
        'area': area,
        'bedrooms': bedrooms,
        'bathrooms': bathrooms,
        'floors': floors,
        'age': age,
        'furnishing': furnishing,
        'parking': parking,
        'amenities_count': amenities_count,
        'price': int(round(price)),
    })

df = pd.DataFrame(rows)
df.to_csv('housing.csv', index=False)
print(f'Generated housing.csv with {len(df)} rows')
print(df.head())