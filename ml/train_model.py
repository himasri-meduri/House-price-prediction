import os
import json
import joblib
import numpy as np
import pandas as pd

from sklearn.model_selection import train_test_split
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LinearRegression
from sklearn.tree import DecisionTreeRegressor
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from sklearn.metrics import r2_score, mean_absolute_error, mean_squared_error

os.makedirs('models', exist_ok=True)

df = pd.read_csv('housing.csv')

y = df['price']
X = df.drop(columns=['price', 'pin_code'])  # pin_code ignored in training

num_cols = ['area', 'bedrooms', 'bathrooms', 'floors', 'age', 'amenities_count']
cat_cols = ['city', 'locality', 'property_type', 'furnishing', 'parking']

numeric_transformer = Pipeline(steps=[
    ('imputer', SimpleImputer(strategy='median')),
    ('scaler', StandardScaler()),
])

categorical_transformer = Pipeline(steps=[
    ('imputer', SimpleImputer(strategy='most_frequent')),
    ('onehot', OneHotEncoder(handle_unknown='ignore')),
])

preprocessor = ColumnTransformer(transformers=[
    ('num', numeric_transformer, num_cols),
    ('cat', categorical_transformer, cat_cols),
])

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)

models = {
    'Gradient': GradientBoostingRegressor(
        n_estimators=250, learning_rate=0.05, max_depth=4, random_state=42
    ),
    'Random Forest': RandomForestRegressor(
        n_estimators=250, random_state=42, n_jobs=-1
    ),
    'Decision Tree': DecisionTreeRegressor(
        random_state=42, max_depth=10
    ),
    'Linear': LinearRegression(),
}

metrics_list = []

for name, model in models.items():
    pipe = Pipeline(steps=[
        ('preprocessor', preprocessor),
        ('model', model),
    ])
    pipe.fit(X_train, y_train)
    preds = pipe.predict(X_test)

    r2 = r2_score(y_test, preds)
    mae = mean_absolute_error(y_test, preds)
    rmse = np.sqrt(mean_squared_error(y_test, preds))

    filename = f"model_{name.lower().replace(' ', '_')}.pkl"
    joblib.dump(pipe, os.path.join('models', filename))

    metrics_list.append({
        'name': name,
        'file': filename,
        'r2': round(float(r2), 3),
        'maeLakh': round(float(mae) / 100000, 1),
        'rmseLakh': round(float(rmse) / 100000, 1),
        'active': name == 'Gradient',
    })
    print(f"{name:15s} R2={r2:.3f}  MAE={mae/100000:.1f}L  RMSE={rmse/100000:.1f}L")

with open(os.path.join('models', 'metrics.json'), 'w') as f:
    json.dump(metrics_list, f, indent=2)

print('\nSaved models to ml/models/ and metrics.json')