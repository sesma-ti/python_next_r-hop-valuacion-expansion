import pandas as pd
import numpy as np
import wbdata
from datetime import datetime
import json
import os

# -------------------------------------------------
# Configuración países y World Bank
# -------------------------------------------------

# Países estructuralmente seguros
SAFE_COUNTRIES = [
    "NO", "CH", "DK", "SE", "FI",  # Nórdicos
    "DE", "NL", "AT", "BE",          # Europa central
    "AU", "NZ", "CA",                 # Anglosajones
    "SG", "JP", "KR",                 # Asia desarrollada
    "IE", "IS"                         # Otros
]

# Países estructuralmente riesgosos
RISK_COUNTRIES = [
    "VE", "HT", "SD", "SS", "CF",   # Crisis estructural severa
    "CD", "NE", "ML", "TD", "AF",   # Fragilidad extrema
    "YE", "SO", "SY", "LY",          # Conflicto activo
    "ZW", "BI", "MZ", "MG"           # África subsahariana frágil
]

COUNTRY_NAME_TO_ISO2 = {
    "Australia": "AU",
    "Singapur": "SG",
    # Europa Occidental / Norte
    "Germany": "DE",
    "Netherlands": "NL",
    "Belgium": "BE",
    "Denmark": "DK",
    "Sweden": "SE",
    "Norway": "NO",
    "Finland": "FI",
    "Switzerland": "CH",
    "Austria": "AT",
    "France": "FR",
    "Ireland": "IE",
    "Iceland": "IS",
    "Luxembourg": "LU",
    "United Kingdom": "GB",
    "Portugal": "PT",
    "Spain": "ES",
    "Italy": "IT",

    # Europa Central / del Este
    "Czech Republic": "CZ",
    "Slovakia": "SK",
    "Slovenia": "SI",
    "Croatia": "HR",
    "Poland": "PL",
    "Hungary": "HU",
    "Romania": "RO",
    "Bulgaria": "BG",

    # Europa Sureste / Balcánica
    "Albania": "AL",
    "Bosnia and Herzegovina": "BA",
    "Serbia": "RS",
    "Montenegro": "ME",
    "North Macedonia": "MK",
    "Moldova": "MD",
    "Greece": "GR",
    "Cyprus": "CY",
    "Malta": "MT",
    "San Marino": "SM",
    "Monaco": "MC",

    # Europa Riesgosos
    "Belarus": "BY",
    "Russian Federation": "RU",

    # Tus existentes SAFE
    "United States": "US",
    "New Zealand": "NZ",
    "Canada": "CA",
    "Japan": "JP",
    "Hong Kong SAR, China": "HK",

    # Tus existentes RISK
    "Venezuela": "VE",
    "Haití": "HT",
    "Sudán": "SD",
    "Sudán del Sur": "SS",
    "República Centroafricana": "CF",
    "República Democrática del Congo": "CD",
    "Níger": "NE",
    "Mali": "ML",
    "Chad": "TD",
    "Afganistán": "AF",
    "Yemen": "YE",
    "Somalia": "SO",
    "Siria": "SY",
    "Libia": "LY",
    "Zimbabue": "ZW",
    "Burundi": "BI",
    "Mozambique": "MZ",
    "Madagascar": "MG",
}

WORLD_BANK_INDICATORS = [
    "SE.TER.ENRR",
    "HD.HCI.OVRL",
    "NY.GDP.PCAP.KD",
    "NE.EXP.GNFS.ZS",
    "GB.XPD.RSDV.GD.ZS",
    "EG.ELC.ACCS.ZS",
    "SP.DYN.LE00.IN",
    "PV.EST",
    "NE.GDI.TOTL.ZS",
    "NY.GNS.ICTR.ZS"
]

# -------------------------------------------------
# Validación de indicadores
# -------------------------------------------------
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

# -------------------------------------------------
# Construcción DataFrame MultiIndex (country, indicator)
# -------------------------------------------------
def build_worldbank_multiindex_df(countries, indicators, start_year=2000, end_year=2023):
    print("========================================")
    print("World Bank data fetch iniciado")
    print(f"Países: {len(countries)}")
    print(f"Indicadores: {len(indicators)}")
    print(f"Período: {start_year}–{end_year}")
    print("========================================")

    print("→ Llamando a World Bank API (batch)...")
    t0 = datetime.now()

    try:
        df = wbdata.get_dataframe(
            {ind: ind for ind in indicators},
            country=countries
        )
    except Exception as e:
        raise RuntimeError(f"Fallo llamada World Bank: {e}")

    print(f"✓ Fetch completado en {(datetime.now() - t0).total_seconds():.2f}s")
    if df.empty:
        raise ValueError("World Bank devolvió DataFrame vacío")

    print(f"✓ Registros recibidos: {len(df)}")
    print(f"✓ Columnas recibidas: {len(df.columns)}")

    # -------------------------------------------------
    # Normalizar índice (country = ISO, date)
    # -------------------------------------------------
    df = df.reset_index()
    df["country"] = df["country"].map(COUNTRY_NAME_TO_ISO2)
    df["date"] = pd.to_datetime(df["date"])
    df["year"] = df["date"].dt.year
    df = df[(df["year"] >= start_year) & (df["year"] <= end_year)]
    print(f"✓ Registros luego de filtrar años: {len(df)}")

    # -------------------------------------------------
    # Pasar a formato largo
    # -------------------------------------------------
    indicator_cols = [c for c in df.columns if c not in ("country", "date", "year")]
    df_long = df.melt(
        id_vars=["country", "year"],
        value_vars=indicator_cols,
        var_name="indicator",
        value_name="value"
    )
    df_long["value"] = pd.to_numeric(df_long["value"], errors="coerce")

    # -------------------------------------------------
    # Pivot final: columnas = (ISO, indicador)
    # -------------------------------------------------
    df_final = df_long.pivot_table(
        index="year",
        columns=["country", "indicator"],
        values="value"
    ).sort_index()

    print("✓ DataFrame final construido")
    print("----------------------------------------")
    print(f"Shape final: {df_final.shape}")
    print(f"Años: {df_final.index.min()} → {df_final.index.max()}")
    print(f"Códigos de país únicos: {len(df_final.columns.levels[0])}")
    print(f"Indicadores únicos: {len(df_final.columns.levels[1])}")
    print("========================================")

    return df_final

# -------------------------------------------------
# CONSTRUCCIÓN DEL DATA FRAME PRINCIPAL
# -------------------------------------------------
VALID_INDICATORS, INVALID_INDICATORS = validate_indicators(WORLD_BANK_INDICATORS)
ALL_COUNTRIES = SAFE_COUNTRIES + RISK_COUNTRIES

df = build_worldbank_multiindex_df(
    countries=ALL_COUNTRIES,
    indicators=VALID_INDICATORS,
    start_year=2005,
    end_year=2023
)

df = df.apply(lambda col: col.fillna(col.mean()), axis=0)

# -------------------------------------------------
# CONSTRUCCIÓN DE CONJUNTO DE ENTENAMIENTO
# -------------------------------------------------

X = df.mean(axis=0) \
    .unstack(level="indicator") \
    .apply(lambda col: col.fillna(col.mean()), axis=0)

y = pd.Series(
    index=X.index,
    data=[0 if c in SAFE_COUNTRIES else 1 for c in X.index],
    name="label"
)

# -------------------------------------------------
# NORMALIZACIÓN
# -------------------------------------------------

mu = X.mean(axis=0)
sigma = X.std(axis=0, ddof=1)
Xz = (X - mu) / sigma

# -------------------------------------------------
# SEPARACIÓN DE CLASES
# -------------------------------------------------

X_0 = Xz[y == 0]
X_1 = Xz[y == 1]

# -------------------------------------------------
# CONSTRUCCIÓN DE TABLA DE MEDIAS
# -------------------------------------------------

mu_0 = X_0.mean().to_numpy()
mu_1 = X_1.mean().to_numpy()
mu_diff = mu_1 - mu_0

# -------------------------------------------------
# CONSTRUCCIÓN DE MATRIZ SSCP
# -------------------------------------------------

X0c = X_0.to_numpy() - mu_0
X1c = X_1.to_numpy() - mu_1

S0 = X0c.T @ X0c
S1 = X1c.T @ X1c
Sw = S0 + S1

eps = 1e-6
SSCP = Sw + eps * np.eye(Sw.shape[0])

# -------------------------------------------------
# RESOLVER EL SISTEMA DE ECUASIONES LINEALES
# -------------------------------------------------

w = np.linalg.solve(SSCP, mu_diff)

# -------------------------------------------------
# OUTPUT DE COEFICIENTES
# -------------------------------------------------
coef = pd.Series(w, index=Xz.columns).sort_values(key=np.abs, ascending=False)

output_path = os.path.join("/app/output", "adl_coefs.json")

with open(output_path, "w") as f:
    json.dump(coef.to_dict(), f, indent=2)
    
print(coef)