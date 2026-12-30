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

# Enable CORS so the frontend can communicate with this backend
CORS(app)

# Get the folder path where this Python file is located
BASE = os.path.dirname(os.path.abspath(__file__))

# Set the path of the folder containing trained machine learning models
MODELS_DIR = os.path.join(BASE, 'models')

# Store the names of the available models and their file names
MODEL_FILES = {
    'Gradient': 'model_gradient.pkl',
    'Random Forest': 'model_random_forest.pkl',
    'Decision Tree': 'model_decision_tree.pkl',
    'Linear': 'model_linear.pkl',
}

# Dictionary used to store loaded models
# This avoids loading the same model repeatedly
_pipelines = {}


# Function to load a machine learning model
def load_pipeline(name):

    # Check whether the requested model is already loaded
    if name not in _pipelines:

        # Get the complete path of the model file
        path = os.path.join(MODELS_DIR, MODEL_FILES[name])

        # Load the trained model using joblib
        _pipelines[name] = joblib.load(path)

    # Return the loaded model
    return _pipelines[name]


# API route to check whether the prediction server is running
@app.route('/health', methods=['GET'])
def health():

    # Return server status and available model names
    return jsonify({'ok': True, 'models': list(MODEL_FILES.keys())})


# API route to get the model performance metrics
@app.route('/metrics', methods=['GET'])
def metrics():

    # Get the path of the metrics JSON file
    path = os.path.join(MODELS_DIR, 'metrics.json')

    # Check whether the metrics file exists
    if not os.path.exists(path):

        # Return an error message if the file is missing
        return jsonify({'message': 'metrics.json not found. Run train_model.py'}), 404

    # Open the metrics file and return its contents as JSON
    with open(path) as f:
        return jsonify(json.load(f))


# API route to predict the price of a property
@app.route('/predict', methods=['POST'])
def predict():
    try:

        # Get the property details sent by the frontend
        data = request.get_json() or {}

        # Get the selected model; use Gradient if no model is selected
        model_name = data.get('model', 'Gradient')

        # Check whether the selected model is available
        # If not, use the Gradient model by default
        if model_name not in MODEL_FILES:
            model_name = 'Gradient'

        # Get the property amenities from the request
        amenities = data.get('amenities') or []

        # If amenities are provided as a string, count the comma-separated items
        if isinstance(amenities, str):
            amenities_count = len([a for a in amenities.split(',') if a.strip()])
        else:
            # Otherwise, count the items in the amenities list
            amenities_count = len(amenities)

        # Create a DataFrame containing the property details
        # The column names must match the features expected by the trained model
        row = pd.DataFrame([{
            'city': data.get('city', ''),
            'locality': data.get('locality', ''),
            'property_type': data.get('propertyType', 'Apartment'),
            'area': float(data.get('area') or 0),
            'bedrooms': int(data.get('bedrooms') or 0),
            'bathrooms': int(data.get('bathrooms') or 0),
            'floors': int(data.get('floors') or 1),
            'age': int(data.get('age') or 0),
            'furnishing': data.get('furnishing', 'Unfurnished'),
            'parking': data.get('parking', 'None'),
            'amenities_count': amenities_count,
        }])

        # Load the selected trained machine learning model
        pipe = load_pipeline(model_name)

        # Predict the property price using the input details
        # Convert the predicted result into a floating-point number
        price = float(pipe.predict(row)[0])

        # Return the predicted price and selected model name to the frontend
        return jsonify({
            'estimatedPrice': int(round(price)),
            'model': model_name,
        })

    except Exception as e:

        # Return an error message if prediction fails
        return jsonify({'message': f'Prediction failed: {e}'}), 500


# Start the Flask development server when this file is run directly
if __name__ == '__main__':
    app.run(port=8000, debug=True)