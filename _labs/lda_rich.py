import requests
import pandas as pd
import numpy as np
from sklearn.discriminant_analysis import LinearDiscriminantAnalysis
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.metrics import classification_report

year = 2022

# Indicadores cíclicos
indicadores = {
    'NY.GDP.MKTP.KD.ZG': 'GDP_growth',
    'NY.GDP.PCAP.KD.ZG': 'GDP_pc_growth',
    'FP.CPI.TOTL.ZG': 'Inflacion',
    'SL.UEM.TOTL.ZS': 'Desempleo',
    'NE.EXP.GNFS.KD.ZG': 'Export_growth'
}

# Países (podés ampliar a 80+)
paises = ['US','DE','FR','AR','BR','CN','JP','IT','ES','CA','MX','CL',
           'NG','ZA','IN','PK','TR','KR','AU','NL']

def get_wb_data(country, indicator):
    url = f"https://api.worldbank.org/v2/country/{country}/indicator/{indicator}?date={year}&format=json"
    r = requests.get(url)
    data = r.json()
    if len(data) > 1 and data[1]:
        return data[1][0]['value']
    return None

# Construcción dataset
rows = []

for pais in paises:
    fila = {}
    for code, name in indicadores.items():
        fila[name] = get_wb_data(pais, code)
    fila['Pais'] = pais
    rows.append(fila)

df = pd.DataFrame(rows)
df = df.dropna()

# Definición objetiva de clases
df = df[(df['GDP_growth'] > 3) | (df['GDP_growth'] < 0)]

df['Clase'] = np.where(df['GDP_growth'] > 3, 1, 0)

X = df[list(indicadores.values())].values
y = df['Clase'].values

# Normalización
scaler = StandardScaler()
X = scaler.fit_transform(X)

# LDA
lda = LinearDiscriminantAnalysis()
scores = cross_val_score(lda, X, y, cv=5)

print("CV Accuracy:", scores.mean())

lda.fit(X, y)

print("\nCoeficientes discriminantes:")
for name, coef in zip(indicadores.values(), lda.coef_[0]):
    print(f"{name}: {coef:.4f}")
