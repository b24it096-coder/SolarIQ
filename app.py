from flask import Flask, render_template, request, jsonify
import joblib
import json
import pandas as pd
import os

app = Flask(__name__)

# Load the trained machine learning model
MODEL_PATH = "solariq_model.joblib"
METADATA_PATH = "solariq_metadata.json"


# Load the saved model bundle
model_bundle = joblib.load(MODEL_PATH)

# Extract the actual trained pipeline
if isinstance(model_bundle, dict):
    model = model_bundle["model"]
    feature_columns = model_bundle["feature_columns"]
else:
    model = model_bundle
    feature_columns = list(model.feature_names_in_)

# Load model metadata
with open(METADATA_PATH, "r") as file:
    metadata = json.load(file)


# Get the exact input columns used during model training
if hasattr(model, "feature_names_in_"):
    feature_columns = list(model.feature_names_in_)
else:
    feature_columns = (
        metadata.get("feature_columns")
        or metadata.get("features")
        or metadata.get("input_features")
    )

@app.route("/")
def home():
    return render_template("index.html")

@app.route("/api/health")
def health():
    return jsonify({
        "status": "success",
        "message": "SolarIQ backend is running!",
        "model_loaded": True,
        "number_of_features": len(feature_columns) if feature_columns else None
    })


@app.route("/api/model-info")
def model_info():
    feature_types = {}

    preprocessor = model.named_steps.get("preprocessor")

    if preprocessor is not None:
        for name, transformer, columns in preprocessor.transformers_:
            if name == "remainder":
                continue

            input_type = "number" if name in ("numeric", "num") else "text"
            for column in columns:
                feature_types[column] = input_type

    return jsonify({
        "features": feature_columns or [],
        "feature_types": feature_types,
        "target": metadata.get("target", "JV_default_PCE")
    })


@app.route("/api/predict", methods=["POST"])
def predict():
    if not feature_columns:
        return jsonify({
            "error": "Could not identify the model input columns."
        }), 500

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({"error": "Please send valid JSON input."}), 400

    # Arrange inputs in the same order used during training
    input_data = {
        column: data.get(column, None)
        for column in feature_columns
    }

    try:
        input_df = pd.DataFrame([input_data], columns=feature_columns)
        prediction = model.predict(input_df)[0]

        return jsonify({
            "predicted_pce": round(float(prediction), 4),
            "unit": "%"
        })

    except Exception as error:
        return jsonify({"error": str(error)}), 400

import pandas as pd
import numpy as np
from flask import jsonify

DATASET_PATH = "Solar Cell data set.csv"

@app.route("/api/insights")
def dataset_insights():
    try:
        data = pd.read_csv(DATASET_PATH)

        # Remove rows where the target PCE is missing
        pce = pd.to_numeric(data["JV_default_PCE"], errors="coerce")
        pce = pce.dropna()

        # PCE distribution
        counts, edges = np.histogram(pce, bins=10)

        distribution = []
        for i in range(len(counts)):
            distribution.append({
                "range": f"{edges[i]:.1f}–{edges[i+1]:.1f}",
                "count": int(counts[i])
            })

        # Most common materials
        material_columns = [
            "Cell_architecture",
            "ETL_stack_sequence",
            "HTL_stack_sequence",
            "Backcontact_stack_sequence"
        ]

        materials = {}

        for column in material_columns:
            top_values = (
                data[column]
                .dropna()
                .astype(str)
                .value_counts()
                .head(7)
            )

            materials[column] = [
                {"name": str(name), "count": int(count)}
                for name, count in top_values.items()
            ]

        return jsonify({
            "total_rows": int(len(data)),
            "valid_pce": int(len(pce)),
            "missing_pce": int(data["JV_default_PCE"].isna().sum()),
            "average_pce": round(float(pce.mean()), 2),
            "median_pce": round(float(pce.median()), 2),
            "maximum_pce": round(float(pce.max()), 2),
            "distribution": distribution,
            "materials": materials
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/api/feature-importance")
def feature_importance():
    try:
        # Find the estimator containing feature_importances_
        estimator = None

        if hasattr(model, "feature_importances_"):
            estimator = model
        elif hasattr(model, "named_steps"):
            for step in reversed(list(model.named_steps.values())):
                if hasattr(step, "feature_importances_"):
                    estimator = step
                    break

        if estimator is None:
            raise ValueError("Feature importance is not available.")

        importances = estimator.feature_importances_

        # Get feature names after preprocessing
        try:
            transformed_names = model[:-1].get_feature_names_out()
        except Exception:
            transformed_names = feature_columns

        importance_by_feature = {}

        for name, importance in zip(transformed_names, importances):
            for feature in sorted(feature_columns, key=len, reverse=True):
                if feature in str(name):
                    importance_by_feature[feature] = (
                        importance_by_feature.get(feature, 0)
                        + float(importance)
                    )
                    break

        if not importance_by_feature and len(importances) == len(feature_columns):
            importance_by_feature = {
                name: float(value)
                for name, value in zip(feature_columns, importances)
            }

        top_features = sorted(
            importance_by_feature.items(),
            key=lambda item: item[1],
            reverse=True
        )[:10]

        return jsonify({
            "features": [
                {
                    "feature": name,
                    "importance": round(value * 100, 2)
                }
                for name, value in top_features
            ]
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/api/compare", methods=["POST"])
def compare_cells():
    try:
        data = request.get_json(silent=True)

        if not isinstance(data, dict):
            return jsonify({"error": "Invalid comparison data."}), 400

        cell_a = data.get("cell_a")
        cell_b = data.get("cell_b")

        if not isinstance(cell_a, dict) or not isinstance(cell_b, dict):
            return jsonify({
                "error": "Please provide details for both solar cells."
            }), 400

        # Prepare both configurations using the model's input columns
        input_a = {
            column: cell_a.get(column, None)
            for column in feature_columns
        }

        input_b = {
            column: cell_b.get(column, None)
            for column in feature_columns
        }

        df = pd.DataFrame(
            [input_a, input_b],
            columns=feature_columns
        )

        # Predict both cells together
        predictions = model.predict(df)

        pce_a = float(predictions[0])
        pce_b = float(predictions[1])

        if pce_a > pce_b:
            winner = "Cell A"
        elif pce_b > pce_a:
            winner = "Cell B"
        else:
            winner = "Tie"

        return jsonify({
            "cell_a_pce": round(pce_a, 2),
            "cell_b_pce": round(pce_b, 2),
            "difference": round(abs(pce_a - pce_b), 2),
            "winner": winner,
            "unit": "%"
        })

    except Exception as error:
        return jsonify({"error": str(error)}), 400

@app.route("/api/compare", methods=["POST"])
def compare_solar_cells():
    try:
        data = request.get_json(silent=True)

        if not isinstance(data, dict):
            return jsonify({"error": "Invalid comparison input."}), 400

        cell_a = data.get("cell_a")
        cell_b = data.get("cell_b")

        if not isinstance(cell_a, dict) or not isinstance(cell_b, dict):
            return jsonify({"error": "Please provide both solar-cell configurations."}), 400

        # Arrange both configurations in the model's expected feature order
        input_a = {
            column: cell_a.get(column, None)
            for column in feature_columns
        }

        input_b = {
            column: cell_b.get(column, None)
            for column in feature_columns
        }

        df_a = pd.DataFrame([input_a], columns=feature_columns)
        df_b = pd.DataFrame([input_b], columns=feature_columns)

        # Predict PCE for both solar cells
        pce_a = float(model.predict(df_a)[0])
        pce_b = float(model.predict(df_b)[0])

        difference = abs(pce_a - pce_b)

        if abs(pce_a - pce_b) < 0.0001:
            winner = "Tie"
        elif pce_a > pce_b:
            winner = "Solar Cell A"
        else:
            winner = "Solar Cell B"

        return jsonify({
            "cell_a_pce": round(pce_a, 4),
            "cell_b_pce": round(pce_b, 4),
            "difference": round(difference, 4),
            "winner": winner
        })

    except Exception as error:
        return jsonify({"error": str(error)}), 400

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=False)
