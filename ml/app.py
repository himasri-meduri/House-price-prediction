import os
import json
import joblib
import pandas as pd
from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

BASE = os.path.dirname(os.path.abspath(__file__))
MODELS_DIR = os.path.join(BASE, 'models')

MODEL_FILES = {
    'Gradient': 'model_gradient.pkl',
    'Random Forest': 'model_random_forest.pkl',
    'Decision Tree': 'model_decision_tree.pkl',
    'Linear': 'model_linear.pkl',
}

_pipelines = {}


def load_pipeline(name):
    if name not in _pipelines:
        path = os.path.join(MODELS_DIR, MODEL_FILES[name])
        _pipelines[name] = joblib.load(path)
    return _pipelines[name]


@app.route('/health', methods=['GET'])
def health():
    return jsonify({'ok': True, 'models': list(MODEL_FILES.keys())})


@app.route('/metrics', methods=['GET'])
def metrics():
    path = os.path.join(MODELS_DIR, 'metrics.json')
    if not os.path.exists(path):
        return jsonify({'message': 'metrics.json not found. Run train_model.py'}), 404
    with open(path) as f:
        return jsonify(json.load(f))


@app.route('/predict', methods=['POST'])
def predict():
    try:
        data = request.get_json() or {}

        model_name = data.get('model', 'Gradient')
        if model_name not in MODEL_FILES:
            model_name = 'Gradient'

        amenities = data.get('amenities') or []
        if isinstance(amenities, str):
            amenities_count = len([a for a in amenities.split(',') if a.strip()])
        else:
            amenities_count = len(amenities)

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

        pipe = load_pipeline(model_name)
        price = float(pipe.predict(row)[0])

        return jsonify({
            'estimatedPrice': int(round(price)),
            'model': model_name,
        })
    except Exception as e:
        return jsonify({'message': f'Prediction failed: {e}'}), 500


if __name__ == '__main__':
    app.run(port=8000, debug=True)