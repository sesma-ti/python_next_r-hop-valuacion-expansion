import requests
import pandas as pd
import pycountry

def iso2_to_iso3(iso2):
    c = pycountry.countries.get(alpha_2=iso2)
    return c.alpha_3 if c else None

def wb_indicator(country, indicator):
    if not country:
        return None
    try:
        url = f"https://api.worldbank.org/v2/country/{country}/indicator/{indicator}?format=json"
        r = requests.get(url, timeout=5)
        r.raise_for_status()
        data = r.json()
        if not isinstance(data, list) or len(data) < 2 or data[1] is None:
            return None
        for e in data[1]:
            if e.get("value") is not None:
                return e["value"]
    except Exception:
        return None
    return None

def fetch_gdp_history(iso3, start_year=None, end_year=None):
    base_url = "https://api.worldbank.org/v2/country"
    indicator = "NY.GDP.MKTP.CD"
    params = {"format": "json"}
    if start_year and end_year:
        params["date"] = f"{start_year}:{end_year}"

    url = f"{base_url}/{iso3}/indicator/{indicator}"
    resp = requests.get(url, params=params, timeout=10)
    resp.raise_for_status()

    data = resp.json()
    if isinstance(data, list) and len(data) >= 2:
        series = data[1]
        # Convertimos a DataFrame
        df = pd.DataFrame(series)
        df = df[["date", "value"]]
        df.columns = ["year", "gdp"]
        df["year"] = df["year"].astype(int)
        df["gdp"] = pd.to_numeric(df["gdp"], errors="coerce")
        df.sort_values("year", inplace=True)
        return df
    return pd.DataFrame()
