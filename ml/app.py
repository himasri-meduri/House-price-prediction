# Import required libraries
import os
import json
import joblib
import pandas as pd

# Import Flask functions to create API routes and handle requests
from flask import Flask, request, jsonify

# Import CORS to allow requests from the frontend
from flask_cors import CORS

# Create the Flask application
app = Flask(__name__)

# Enable CORS so the frontend/backend can communicate with this service
CORS(app)

# Get the folder path where this Python file is located
BASE = os.path.dirname(os.path.abspath(__file__))

# Set the path of the folder containing trained machine learning models
MODELS_DIR = os.path.join(BASE, 'models')

# Store the names of all available models and their corresponding .pkl files
MODEL_FILES = {
    'XGBoost': 'model_xgboost.pkl',
    'Gradient': 'model_gradient.pkl',
    'Random Forest': 'model_random_forest.pkl',
    'Decision Tree': 'model_decision_tree.pkl',
    'Linear': 'model_linear.pkl',
}

# Dictionary used to cache loaded models in memory
# This avoids loading the same model repeatedly on every request
_pipelines = {}


# Function to load a machine learning model pipeline
def load_pipeline(name):
    # Fallback if requested model name is invalid or missing
    if name not in MODEL_FILES:
        name = get_active_model_name()

    # Check whether the requested model is already loaded in memory
    if name not in _pipelines:
        # Get the complete path of the model file
        path = os.path.join(MODELS_DIR, MODEL_FILES[name])
        if not os.path.exists(path):
            raise FileNotFoundError(f'Model file not found: {path}. Run train_model.py first.')
        # Load the trained model pipeline using joblib
        _pipelines[name] = joblib.load(path)

    # Return the loaded model pipeline
    return _pipelines[name]


# Helper: read metrics.json and return the name of the active best model
def get_active_model_name():
    path = os.path.join(MODELS_DIR, 'metrics.json')
    try:
        if os.path.exists(path):
            with open(path, 'r', encoding='utf-8') as f:
                metrics = json.load(f)
            for m in metrics:
                if m.get('active'):
                    return m.get('name') if m.get('name') in MODEL_FILES else 'Gradient'
    except Exception:
        pass

    # Fallback order: XGBoost if its file exists, else Gradient
    if os.path.exists(os.path.join(MODELS_DIR, MODEL_FILES['XGBoost'])):
        return 'XGBoost'
    return 'Gradient'


# API route to check whether the prediction server is running
@app.route('/health', methods=['GET'])
def health():
    # Check which model files are missing from disk
    missing = [
        f for f in MODEL_FILES.values()
        if not os.path.exists(os.path.join(MODELS_DIR, f))
    ]

    # Return server status, available models, missing files, and active model
    return jsonify({
        'ok': len(missing) == 0,
        'models': list(MODEL_FILES.keys()),
        'missing': missing,
        'activeModel': get_active_model_name(),
    })


# API route to get the model performance metrics
@app.route('/metrics', methods=['GET'])
def metrics():
    # Get the path of the metrics JSON file
    path = os.path.join(MODELS_DIR, 'metrics.json')

    # Check whether the metrics file exists
    if not os.path.exists(path):
        return jsonify({'message': 'metrics.json not found. Run train_model.py'}), 404

    # Open the metrics file and return its contents as JSON
    with open(path, 'r', encoding='utf-8') as f:
        return jsonify(json.load(f))


# API route to get preprocessing stats (duplicates, outliers, missing values)
@app.route('/preprocessing', methods=['GET'])
def preprocessing():
    path = os.path.join(MODELS_DIR, 'preprocessing.json')
    if not os.path.exists(path):
        return jsonify({'message': 'preprocessing.json not found. Run train_model.py'}), 404

    with open(path, 'r', encoding='utf-8') as f:
        return jsonify(json.load(f))


# API route to clear cached pipelines after retraining
@app.route('/reload', methods=['POST'])
def reload_models():
    _pipelines.clear()
    return jsonify({
        'ok': True,
        'message': 'Cached model pipelines cleared and reloaded on next prediction',
        'activeModel': get_active_model_name(),
    })


# API route to predict the price of a property
@app.route('/predict', methods=['POST'])
def predict():
    try:
        # Get the property details sent by the backend/frontend
        data = request.get_json() or {}

        # Get selected model; if not provided or invalid, use the active best model
        model_name = data.get('model') or get_active_model_name()
        if model_name not in MODEL_FILES:
            model_name = get_active_model_name()

        # Get property amenities from the request
        amenities = data.get('amenities') or []

        # Count amenities whether provided as a list or comma-separated string
        if isinstance(amenities, str):
            amenities_count = len([a for a in amenities.split(',') if a.strip()])
        else:
            amenities_count = len(amenities)

        # Parse garden flag from either garden="Yes" or hasGarden=true
        garden_raw = data.get('garden')
        has_garden_raw = data.get('hasGarden')
        if has_garden_raw is not None:
            has_garden = 1 if bool(has_garden_raw) or str(has_garden_raw).lower() in ('yes', 'true', '1') else 0
        else:
            has_garden = 1 if str(garden_raw or '').lower() in ('yes', 'true', '1') else 0

        # Build DataFrame with the exact feature columns expected by the trained pipeline
        row = pd.DataFrame([{
            'city': str(data.get('city', '') or '').strip(),
            'locality': str(data.get('locality', '') or '').strip(),
            'property_type': str(data.get('propertyType', 'Apartment') or 'Apartment').strip(),
            'area': float(data.get('area') or 0),
            'bedrooms': int(data.get('bedrooms') or 0),
            'bathrooms': int(data.get('bathrooms') or 0),
            'floors': int(data.get('floors') or 1),
            'age': int(data.get('age') or 0),
            'furnishing': str(data.get('furnishing', 'Unfurnished') or 'Unfurnished').strip(),
            'parking': str(data.get('parking', 'None') or 'None').strip(),
            'amenities_count': amenities_count,
            'balconies': int(data.get('balconies') or 0),
            'has_garden': has_garden,
        }])

        # Load the selected trained model pipeline
        pipe = load_pipeline(model_name)

        # Predict property price using the trained model
        price = float(pipe.predict(row)[0])

        # Return predicted price and model name
        return jsonify({
            'estimatedPrice': int(round(price)),
            'model': model_name,
        })

    except Exception as e:
        # Log error on server and return safe response
        print('Prediction error:', e)
        return jsonify({'message': f'Prediction failed: {e}'}), 500


# Start the Flask server when this file is run directly
if __name__ == '__main__':
    # debug=False is safer for normal use; change to True only while developing
    app.run(host='127.0.0.1', port=8000, debug=False)