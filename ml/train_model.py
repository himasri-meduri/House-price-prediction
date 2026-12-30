# Import libraries required for file handling and model saving
import os
import json
import joblib
import numpy as np
import pandas as pd

# Import functions to split the dataset into training and testing data
from sklearn.model_selection import train_test_split

# Import tools to prepare numerical and categorical data
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.impute import SimpleImputer

# Import four machine learning regression algorithms
from sklearn.linear_model import LinearRegression
from sklearn.tree import DecisionTreeRegressor
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor

# Import evaluation metrics to measure model performance
from sklearn.metrics import r2_score, mean_absolute_error, mean_squared_error


# Create the models folder if it does not already exist
os.makedirs('models', exist_ok=True)

# Load the generated housing dataset from the CSV file
df = pd.read_csv('housing.csv')


# Separate the target column (property price) from the input features
y = df['price']

# Remove the price and PIN code columns from the input data
# Price is the value to predict, and PIN code is not used for training
X = df.drop(columns=['price', 'pin_code'])


# Define the numerical columns in the dataset
num_cols = ['area', 'bedrooms', 'bathrooms', 'floors', 'age', 'amenities_count']

# Define the categorical columns in the dataset
cat_cols = ['city', 'locality', 'property_type', 'furnishing', 'parking']


# Prepare numerical data before training
numeric_transformer = Pipeline(steps=[

    # Replace missing numerical values with the median value
    ('imputer', SimpleImputer(strategy='median')),

    # Scale numerical values to a similar range
    ('scaler', StandardScaler()),
])


# Prepare categorical data before training
categorical_transformer = Pipeline(steps=[

    # Replace missing categorical values with the most common value
    ('imputer', SimpleImputer(strategy='most_frequent')),

    # Convert text categories into numerical columns
    # Ignore categories that were not present during training
    ('onehot', OneHotEncoder(handle_unknown='ignore')),
])


# Combine numerical and categorical preprocessing steps
preprocessor = ColumnTransformer(transformers=[
    ('num', numeric_transformer, num_cols),
    ('cat', categorical_transformer, cat_cols),
])


# Split the dataset into training and testing portions
# 80% of the data is used for training and 20% for testing
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)


# Define the four machine learning models with their settings
models = {

    # Gradient Boosting model
    'Gradient': GradientBoostingRegressor(
        n_estimators=250, learning_rate=0.05, max_depth=4, random_state=42
    ),

    # Random Forest model
    'Random Forest': RandomForestRegressor(
        n_estimators=250, random_state=42, n_jobs=-1
    ),

    # Decision Tree model
    'Decision Tree': DecisionTreeRegressor(
        random_state=42, max_depth=10
    ),

    # Linear Regression model
    'Linear': LinearRegression(),
}


# Create an empty list to store the performance details of each model
metrics_list = []


# Train and evaluate each model one by one
for name, model in models.items():

    # Create a pipeline that first preprocesses the data
    # and then applies the selected machine learning model
    pipe = Pipeline(steps=[
        ('preprocessor', preprocessor),
        ('model', model),
    ])

    # Train the model using the training dataset
    pipe.fit(X_train, y_train)

    # Predict property prices using the testing dataset
    preds = pipe.predict(X_test)

    # Calculate the R-squared score
    r2 = r2_score(y_test, preds)

    # Calculate the Mean Absolute Error
    mae = mean_absolute_error(y_test, preds)

    # Calculate the Root Mean Squared Error
    rmse = np.sqrt(mean_squared_error(y_test, preds))


    # Create a file name for saving the trained model
    filename = f"model_{name.lower().replace(' ', '_')}.pkl"

    # Save the trained pipeline into the models folder
    joblib.dump(pipe, os.path.join('models', filename))


    # Store the model name and its performance details
    metrics_list.append({
        'name': name,
        'file': filename,
        'r2': round(float(r2), 3),
        'maeLakh': round(float(mae) / 100000, 1),
        'rmseLakh': round(float(rmse) / 100000, 1),

        # Mark Gradient Boosting as the active model
        'active': name == 'Gradient',
    })

    # Display the performance results of the current model
    print(f"{name:15s} R2={r2:.3f}  MAE={mae/100000:.1f}L  RMSE={rmse/100000:.1f}L")


# Open a JSON file to save all model performance details
with open(os.path.join('models', 'metrics.json'), 'w') as f:

    # Save the evaluation results in JSON format
    # indent=2 makes the JSON file easier to read
    json.dump(metrics_list, f, indent=2)


# Display a message after saving all trained models and metrics
print('\nSaved models to ml/models/ and metrics.json')