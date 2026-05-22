from fastapi import FastAPI
import wbdata
import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import plotly.express as px
from datetime import datetime
import pycountry
import json

app = FastAPI()

def iso2_to_iso3(iso2_code):
    try:
        country = pycountry.countries.get(alpha_2=iso2_code.upper())
        return country.alpha_3 if country else None
    except Exception:
        return None
    
def validate_indicators(indicators, test_country="USA"):
    print("Validando indicadores World Bank...")
    valid, invalid = [], []

    for ind in indicators:
        try:
            wbdata.get_dataframe({ind: ind}, country=[test_country])
            print(f"✓ OK: {ind}")
            valid.append(ind)
        except Exception:
            print(f"✖ INVALIDO: {ind}")
            invalid.append(ind)

    print("--------------------------------")
    print(f"Válidos: {len(valid)} | Inválidos: {len(invalid)}")
    return valid, invalid


def build_worldbank_df_single_country(
    country,
    indicators,
    start_year=2000,
    end_year=2023
):
    print("========================================")
    print("World Bank data fetch iniciado")
    print(f"País: {country}")
    print(f"Indicadores: {len(indicators)}")
    print(f"Período: {start_year}–{end_year}")
    print("========================================")

    print("→ Llamando a World Bank API...")
    t0 = datetime.now()

    try:
        df = wbdata.get_dataframe(
            {ind: ind for ind in indicators},
            country=country
        )
    except Exception as e:
        raise RuntimeError(f"Fallo llamada World Bank: {e}")

    print(f"✓ Fetch completado en {(datetime.now() - t0).total_seconds():.2f}s")

    if df.empty:
        raise ValueError("World Bank devolvió DataFrame vacío")

    # -----------------------------------------
    # Normalizar índice (date → year)
    # -----------------------------------------
    df = df.reset_index()

    # si wbdata devuelve index como string tipo "2022"
    df["date"] = pd.to_datetime(df["date"])
    df["year"] = df["date"].dt.year

    df = df[(df["year"] >= start_year) & (df["year"] <= end_year)]

    print(f"✓ Registros luego de filtrar años: {len(df)}")

    # -----------------------------------------
    # Limpiar columnas auxiliares
    # -----------------------------------------
    df = df.drop(columns=["date"])

    # -----------------------------------------
    # Convertir a numérico
    # -----------------------------------------
    indicator_cols = [c for c in df.columns if c != "year"]

    for col in indicator_cols:
        df[col] = pd.to_numeric(df[col], errors="coerce")

    # -----------------------------------------
    # Setear index final
    # -----------------------------------------
    df = df.set_index("year").sort_index()

    print("✓ DataFrame final construido")
    print("----------------------------------------")
    print(f"Shape final: {df.shape}")
    print(f"Años: {df.index.min()} → {df.index.max()}")
    print(f"Indicadores: {len(df.columns)}")
    print("========================================")

    return df


def serialize(df):
    return json.loads(df.to_json(orient="index"))


def model_handler(iso2, weights):
    country_iso = iso2_to_iso3(iso2)

    structural_indicators = {
        "education": "SE.TER.ENRR",
        "human_capital": "HD.HCI.OVRL",
        "productivity": "NY.GDP.PCAP.KD",
        "competitiveness": "NE.EXP.GNFS.ZS",
        "innovation": "GB.XPD.RSDV.GD.ZS",
        "infrastructure": "EG.ELC.ACCS.ZS",
        "health": "SP.DYN.LE00.IN",
        "institutions": "PV.EST",
        "investment": "NE.GDI.TOTL.ZS",
        "savings": "NY.GNS.ICTR.ZS"
    }
    id_to_name = {v: k for k, v in structural_indicators.items()}

    df = build_worldbank_df_single_country(
        country=country_iso,
        indicators=list(structural_indicators.values()),
        start_year=2005,
        end_year=2023
    )

    df = df.ffill().bfill() #output

    df_norm = (df - df.min()) / (df.max() - df.min())
    df_norm = df_norm.rename(columns=id_to_name)

    missing = set(weights.keys()) - set(df_norm.columns)
    if missing:
        raise ValueError(f"Faltan columnas en el DataFrame: {missing}")
    weights_series = pd.Series(weights)
    df_weighted = df_norm[weights_series.index] * weights_series
    df_norm["structural_index"] = df_weighted.sum(axis=1) # output

    contributions = df_weighted.div(df_weighted.sum(axis=1), axis=0) # output

    debt_indicators = {
        "public_debt": "GC.DOD.TOTL.GD.ZS",
        "private_credit": "FS.AST.PRVT.GD.ZS",
        "real_rate": "FR.INR.RINR",
        "gdp_growth": "NY.GDP.MKTP.KD.ZG",
        "inflation": "FP.CPI.TOTL.ZG"
    }

    df_cycle = build_worldbank_df_single_country(
        country=country_iso,
        indicators=list(debt_indicators.values()),
        start_year=1995,
        end_year=2023
    )

    id_to_name = {v: k for k, v in debt_indicators.items()}
    df_cycle = df_cycle.rename(columns=id_to_name)

    df_cycle = df_cycle.interpolate(limit_direction="both") # output

    df_cycle["debt_trend"] = df_cycle["public_debt"].rolling(10, min_periods=5).mean()
    df_cycle["debt_gap"] = df_cycle["public_debt"] - df_cycle["debt_trend"]

    df_z = (df_cycle - df_cycle.mean()) / df_cycle.std()
    df_z["short_cycle_score"] = (
        0.4 * df_z["private_credit"] -
        0.3 * df_z["real_rate"] +
        0.3 * df_z["gdp_growth"]
    )
    df_z

    df_cycle["long_cycle_z"] = (df_cycle["public_debt"] - df_cycle["public_debt"].mean()) / df_cycle["public_debt"].std()
    df_cycle["short_cycle_score"] = df_z["short_cycle_score"]

    df_cycle["debt_cycle_score"] = (        # output
        0.6 * df_cycle["long_cycle_z"] +
        0.4 * df_z["short_cycle_score"]
    )

    df_structural = df_norm.copy()

    df_all = df_structural[["structural_index"]].join(      # output
        df_cycle[["debt_cycle_score"]],
        how="inner"
    )

    df_all["struct_z"] = (
        df_all["structural_index"] - df_all["structural_index"].mean()
    ) / df_all["structural_index"].std()

    df_all["cycle_z"] = (
        df_all["debt_cycle_score"] - df_all["debt_cycle_score"].mean()
    ) / df_all["debt_cycle_score"].std()

    return {
        "main_df": serialize(df),
        "structural": serialize(df_norm),
        "contributions": serialize(contributions),
        "cycle": serialize(df_cycle),
        "matrix": serialize(df_all),
    }

@app.get("/")
def home():
    return {"mensaje": "API funcionando correctamente"}

@app.get("/country/{iso2}")
def saludar(iso2: str):
    return model_handler(iso2, weights = {
        "education": 0.15,
        "human_capital": 0.15,
        "productivity": 0.20,
        "competitiveness": 0.10,
        "innovation": 0.10,
        "infrastructure": 0.10,
        "health": 0.10,
        "institutions": 0.10
    })
