import requests
import pandas as pd
import numpy as np
from sklearn.preprocessing import StandardScaler

# ---------------------------
# CONFIG
# ---------------------------

INDICATORS = {
    "gdp_growth": "NY.GDP.MKTP.KD.ZG",
    "inflation": "FP.CPI.TOTL.ZG",
    "credit_private": "FS.AST.PRVT.GD.ZS",
    "m2": "FM.LBL.BMNY.GD.ZS",
    "real_interest": "FR.INR.RINR",
    "unemployment": "SL.UEM.TOTL.ZS"
}

BASE_URL = "http://api.worldbank.org/v2/country/{}/indicator/{}?format=json&per_page=100"

# ---------------------------
# FUNCTION: Fetch data
# ---------------------------

def fetch_indicator(country_code, indicator_code):
    url = BASE_URL.format(country_code, indicator_code)
    response = requests.get(url)
    data = response.json()
    
    if len(data) < 2:
        return None
    
    df = pd.DataFrame(data[1])
    df = df[["date", "value"]]
    df["date"] = df["date"].astype(int)
    df = df.sort_values("date")
    df.set_index("date", inplace=True)
    
    return df

# ---------------------------
# BUILD DATASET
# ---------------------------

def build_dataset(country_code):
    data_frames = []
    
    for name, code in INDICATORS.items():
        df = fetch_indicator(country_code, code)
        if df is not None:
            df.columns = [name]
            data_frames.append(df)
    
    df_all = pd.concat(data_frames, axis=1)
    df_all = df_all.dropna()
    
    return df_all

# ---------------------------
# CALCULATE CYCLE INDEX
# ---------------------------

def calculate_cycle_index(df):
    
    df = df.copy()
    
    # Credit impulse (delta credit)
    df["credit_impulse"] = df["credit_private"].diff()
    
    # Inflation deviation
    df["inflation_dev"] = df["inflation"] - df["inflation"].rolling(5).mean()
    
    # Monetary condition (inverse real rate)
    df["monetary_condition"] = -df["real_interest"]
    
    # Select features
    features = df[[
        "gdp_growth",
        "credit_impulse",
        "inflation_dev",
        "monetary_condition"
    ]].dropna()
    
    # Standardize
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(features)
    
    df_cycle = pd.DataFrame(
        X_scaled,
        index=features.index,
        columns=features.columns
    )
    
    # Weights
    weights = {
        "gdp_growth": 0.35,
        "credit_impulse": 0.35,
        "inflation_dev": 0.15,
        "monetary_condition": 0.15
    }
    
    df_cycle["cycle_index"] = sum(
        df_cycle[col] * weights[col] for col in weights
    )
    
    return df_cycle

# ---------------------------
# CLASSIFICATION
# ---------------------------

def classify_cycle(value):
    if value > 1:
        return "Strong Expansion"
    elif value > 0:
        return "Expansion"
    elif value > -0.5:
        return "Slowdown"
    elif value > -1:
        return "Contraction"
    else:
        return "Recession"

# ---------------------------
# MAIN FUNCTION
# ---------------------------

def analyze_country_cycle(country_code):
    df = build_dataset(country_code)
    df_cycle = calculate_cycle_index(df)

    print(df_cycle)
    
    latest_value = df_cycle["cycle_index"].iloc[-1]
    phase = classify_cycle(latest_value)
    
    return {
        "country": country_code,
        "latest_year": df_cycle.index[-1],
        "cycle_index": round(latest_value, 2),
        "phase": phase
    }


# Example:
result = analyze_country_cycle("ARG")
print(result)
