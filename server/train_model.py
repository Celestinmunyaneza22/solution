"""Rebuild the demonstration model using synthetic (not clinical) data.

This script exists to make the original project reproducible. It does not create
medically valid predictions and must not be used as a clinical model-training recipe.
Run from the project root with: python server/train_model.py
"""
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor


def train_model() -> None:
    rng = np.random.default_rng(42)
    data = pd.DataFrame({
        "weight": rng.uniform(40, 120, 500),
        "height": rng.uniform(1.4, 2.0, 500),
        "age": rng.integers(16, 70, 500),
        "calories": rng.uniform(1500, 3500, 500),
        "exercise": rng.uniform(0, 10, 500),
        "sleep": rng.uniform(4, 10, 500),
        "stress": rng.uniform(1, 10, 500),
    })
    bmi_now = data["weight"] / (data["height"] ** 2)
    data["bmi_future"] = (
        bmi_now - (data["exercise"] * 0.13) + (data["stress"] * 0.07)
        - (data["sleep"] * 0.04) + rng.normal(0, 0.5, len(data))
    )
    feature_columns = ["weight", "height", "age", "calories", "exercise", "sleep", "stress"]
    model = RandomForestRegressor(n_estimators=250, random_state=42)
    model.fit(data[feature_columns], data["bmi_future"])
    output_path = Path(__file__).resolve().parent / "model.pkl"
    joblib.dump(model, output_path)
    print(f"Synthetic demonstration model saved to {output_path}")
    print("WARNING: This model is not clinically validated and is not for health decisions.")


if __name__ == "__main__":
    train_model()
