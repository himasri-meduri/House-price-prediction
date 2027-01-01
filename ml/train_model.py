# Import libraries required for file handling, data processing, and model saving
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

# Import regression algorithms (including XGBoost)
from sklearn.linear_model import LinearRegression
from sklearn.tree import DecisionTreeRegressor
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from xgboost import XGBRegressor

# Import evaluation metrics to measure model performance
from sklearn.metrics import r2_score, mean_absolute_error, mean_squared_error


# Create the models folder if it does not already exist
os.makedirs('models', exist_ok=True)

# Load the generated housing dataset from the CSV file
df = pd.read_csv('housing.csv')


# ==========================================
# 1. DATA PREPROCESSING (Duplicates + Outliers + Missing)
# ==========================================

# Track initial row count for preprocessing report
initial_rows = len(df)

# Remove duplicate rows from the dataset
df = df.drop_duplicates().copy()
duplicates_removed = initial_rows - len(df)

# Ensure balconies and has_garden columns exist
# (if using an older CSV, regenerate it with generate_dataset.py first)
if 'balconies' not in df.columns:
    df['balconies'] = 1
if 'has_garden' not in df.columns:
    df['has_garden'] = 0

# Count missing values before imputation
missing_filled = int(df.isna().sum().sum())

# Detect and remove outliers using the IQR method on area and price
outliers_flagged = 0
for col in ['area', 'price']:
    q1 = df[col].quantile(0.25)
    q3 = df[col].quantile(0.75)
    iqr = q3 - q1
    lower = q1 - 1.5 * iqr
    upper = q3 + 1.5 * iqr

    mask = (df[col] >= lower) & (df[col] <= upper)
    outliers_flagged += int((~mask).sum())
    df = df[mask].copy()

final_rows = len(df)
print(f'Rows: {initial_rows} -> {final_rows} | Duplicates removed: {duplicates_removed} | Outliers flagged/removed: {outliers_flagged} | Missing values filled: {missing_filled}')


# Separate the target column (property price) from the input features
y = df['price']

# Remove the price and PIN code columns from the input data
# Price is the value to predict, and PIN code is not used for training
drop_cols = [c for c in ['price', 'pin_code'] if c in df.columns]
X = df.drop(columns=drop_cols)


# Define the numerical columns in the dataset
num_cols = [
    'area',
    'bedrooms',
    'bathrooms',
    'floors',
    'age',
    'amenities_count',
    'balconies',
    'has_garden',
]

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


# ==========================================
# 2. DEFINE MODELS (5 algorithms including XGBoost)
# ==========================================
models = {
    # XGBoost model
    'XGBoost': XGBRegressor(
        n_estimators=250,
        learning_rate=0.05,
        max_depth=4,
        random_state=42,
        eval_metric='rmse',
    ),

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


# ==========================================
# 3. TRAIN & EVALUATE EACH MODEL
# ==========================================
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
    })

    # Display the performance results of the current model
    print(f"{name:15s} R2={r2:.3f}  MAE={mae/100000:.1f}L  RMSE={rmse/100000:.1f}L")


# ==========================================
# 4. IDENTIFY BEST MODEL BASED ON ACTUAL R2
# ==========================================
best_model = max(metrics_list, key=lambda m: m['r2'])
best_name = best_model['name']

for m in metrics_list:
    m['active'] = (m['name'] == best_name)

print(f"\nBest-performing model based on R2: {best_name} (R2={best_model['r2']})")


# ==========================================
# 5. SAVE METRICS & PREPROCESSING REPORT
# ==========================================
# Save model performance metrics
with open(os.path.join('models', 'metrics.json'), 'w') as f:
    json.dump(metrics_list, f, indent=2)

# Save preprocessing statistics for Admin dashboard display
preprocessing_stats = {
    'initialRows': int(initial_rows),
    'finalRows': int(final_rows),
    'duplicatesRemoved': int(duplicates_removed),
    'missingFilled': int(missing_filled),
    'outliersFlagged': int(outliers_flagged),
    'categoricalEncoded': len(cat_cols),
    'numericFeatures': len(num_cols),
    'activeModel': best_name,
}

with open(os.path.join('models', 'preprocessing.json'), 'w') as f:
    json.dump(preprocessing_stats, f, indent=2)

# Display a message after saving all trained models and metrics
print('\nSaved models to ml/models/, metrics.json, and preprocessing.json')
# Save sampled actual vs predicted points for the active model (for Admin scatter chart)
best_pipe = joblib.load(os.path.join('models', f"model_{best_name.lower().replace(' ', '_')}.pkl"))
best_preds = best_pipe.predict(X_test)
indices = np.linspace(0, len(y_test) - 1, min(80, len(y_test)), dtype=int)
prediction_points = [
    {
        'actual': round(float(y_test.iloc[i]) / 100000, 1),
        'predicted': round(float(best_preds[i]) / 100000, 1),
    }
    for i in indices
]
with open(os.path.join('models', 'predictions.json'), 'w') as f:
    json.dump(prediction_points, f, indent=2)