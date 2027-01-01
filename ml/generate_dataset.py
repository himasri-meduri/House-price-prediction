# Import NumPy for generating random values and performing calculations
import numpy as np

# Import Pandas for creating and managing the dataset
import pandas as pd

# Set a fixed random seed so the same random sequence can be reproduced
np.random.seed(42)


# Base price per square foot for each city
CITY_BASE = {
    'Vijayawada': 5200,
    'Hyderabad': 6500,
    'Visakhapatnam': 4800,
    'Guntur': 4200,
}

# List of localities available in each city
LOCALITIES = {
    'Vijayawada': ['Benz Circle', 'MG Road', 'Labbipet', 'Governorpet', 'Patamata', 'Bhavanipuram'],
    'Hyderabad': ['Gachibowli', 'Madhapur', 'Kukatpally', 'Banjara Hills', 'Miyapur'],
    'Visakhapatnam': ['MVP Colony', 'Dwaraka Nagar', 'Gajuwaka', 'Madhurawada'],
    'Guntur': ['Brodipet', 'Arundelpet', 'Lakshmipuram', 'Pattabhipuram'],
}

# Multipliers used to adjust the property price based on locality
# Higher multiplier means a higher estimated property price
LOC_MULT = {
    'Benz Circle': 1.20, 'MG Road': 1.15, 'Labbipet': 1.10,
    'Governorpet': 1.05, 'Patamata': 1.00, 'Bhavanipuram': 0.90,
    'Gachibowli': 1.25, 'Madhapur': 1.20, 'Kukatpally': 1.05,
    'Banjara Hills': 1.30, 'Miyapur': 1.00,
    'MVP Colony': 1.15, 'Dwaraka Nagar': 1.10, 'Gajuwaka': 0.90, 'Madhurawada': 1.05,
    'Brodipet': 1.10, 'Arundelpet': 1.05, 'Lakshmipuram': 1.00, 'Pattabhipuram': 0.95,
}

# Different types of properties supported by the application
PROPERTY_TYPES = ['Apartment', 'Independent House', 'Villa', 'Plot']

# Price adjustment multipliers for different property types
PROP_MULT = {'Apartment': 1.0, 'Independent House': 1.10, 'Villa': 1.18, 'Plot': 0.85}

# Available furnishing categories
FURNISHING = ['Unfurnished', 'Semi-furnished', 'Fully furnished']

# Price adjustment based on furnishing type
FURN_MULT = {'Unfurnished': 1.0, 'Semi-furnished': 1.03, 'Fully furnished': 1.08}

# Available parking options
PARKING = ['None', 'Bike', 'Car', 'Car + Bike']

# Additional price based on the available parking facility
PARK_BONUS = {'None': 0, 'Bike': 50000, 'Car': 150000, 'Car + Bike': 250000}


# Empty list to store the generated property records
rows = []

# Generate 1500 sample property records
for _ in range(1500):

    # Randomly select a city
    city = np.random.choice(list(CITY_BASE.keys()))

    # Select a locality from the chosen city
    locality = np.random.choice(LOCALITIES[city])

    # Randomly select the property type
    property_type = np.random.choice(PROPERTY_TYPES)

    # Generate property area using a normal distribution
    area = int(np.random.normal(1350, 420))

    # Keep the area between 400 and 4000 square feet
    area = max(400, min(4000, area))

    # Calculate the number of bedrooms based on the property area
    # Keep the bedroom count between 1 and 6
    bedrooms = max(1, min(6, int(round(area / 420 + np.random.normal(0, 0.5)))))

    # Set the bathroom count equal to the bedroom count
    bathrooms = max(1, min(bedrooms + 1, bedrooms))

    # Randomly select the number of floors
    # One-floor properties have a higher chance of being selected
    floors = int(np.random.choice([1, 1, 1, 2, 2, 3]))

    # Randomly select the property age in years
    age = int(np.random.choice([0, 1, 2, 3, 4, 5, 8, 10, 15, 20]))

    # Randomly select the furnishing type
    furnishing = np.random.choice(FURNISHING)

    # Randomly select the parking option
    parking = np.random.choice(PARKING)

    # Randomly generate the number of amenities
    amenities_count = int(np.random.choice([0, 0, 1, 2, 2, 3, 4, 5, 6]))

    # Generate a random PIN code as a string
    pin_code = f"{np.random.randint(520001, 522999)}"
    balconies = int(np.random.choice([0, 1, 1, 2, 2, 3]))
    has_garden = int(np.random.choice([0, 0, 0, 1]))

    # Calculate the initial property price using area and city base price
    price = area * CITY_BASE[city]
    price += balconies * 45000
    price += has_garden * 120000
    # Adjust the price based on the selected locality
    price *= LOC_MULT[locality]

    # Adjust the price based on the property type
    price *= PROP_MULT[property_type]

    # Add extra value based on the number of bedrooms
    price += bedrooms * 180000

    # Add extra value based on the number of bathrooms
    price += bathrooms * 90000

    # Add extra value for additional floors
    price += max(0, floors - 1) * 120000

    # Calculate the reduction in price based on property age
    # Maximum depreciation is limited to 32%
    depreciation = min(0.32, age * 0.016)

    # Reduce the property price based on depreciation
    price *= (1 - depreciation)

    # Adjust the price based on furnishing type
    price *= FURN_MULT[furnishing]

    # Add the parking facility value to the property price
    price += PARK_BONUS[parking]

    # Add extra value based on the number of amenities
    price += amenities_count * 75000

    # Add small random variation to make the generated prices less uniform
    price *= np.random.normal(1.0, 0.06)

    # Store the property details and calculated price in the rows list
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
        'balconies': balconies,
        'has_garden': has_garden,
    })


# Convert all generated property records into a Pandas DataFrame
df = pd.DataFrame(rows)

# Save the generated dataset as a CSV file
# index=False prevents Pandas from adding an extra index column
df.to_csv('housing.csv', index=False)

# Display the total number of generated property records
print(f'Generated housing.csv with {len(df)} rows')

# Display the first five records of the dataset
print(df.head())