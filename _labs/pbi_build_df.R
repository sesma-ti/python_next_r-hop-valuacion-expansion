library(httr)
library(jsonlite)
library(dplyr)
library(purrr)
library(zoo)
library(readr)

WB_BASE <- "https://api.worldbank.org/v2"
COUNTRY <- "AR"

INDICATORS <- c(
  "NY.GDP.PCAP.CD",
  "NY.GDP.PCAP.PP.CD",
  "NY.GDP.MKTP.CD",
  "NY.GDP.MKTP.KD.ZG",
  "NV.AGR.TOTL.ZS",
  "NV.IND.TOTL.ZS",
  "NV.SRV.TOTL.ZS",
  "NE.CON.PRVT.ZS",
  "NE.GDI.TOTL.ZS",
  "FP.CPI.TOTL.ZG",
  "IT.NET.USER.ZS",
  "IT.CEL.SETS.P2",
  "IT.NET.BBND.P2",
  "TX.VAL.TECH.MF.ZS",
  "TX.VAL.MRCH.CD.WT",
  "TM.VAL.MRCH.CD.WT",
  "IC.CUS.DURS.EX",
  "IC.CUS.DURS.IM",
  "SP.POP.TOTL",
  "SP.POP.URBN.ZS",
  "SL.UEM.TOTL.ZS",
  "PA.NUS.FCRF"
)

INDICATOR_NAMES_ES <- c(
  "NY.GDP.PCAP.CD" = "PBI per cápita (US$ corrientes)",
  "NY.GDP.PCAP.PP.CD" = "PBI per cápita (PPA, US$ internacionales)",
  "NY.GDP.MKTP.CD" = "Producto Interno Bruto (US$ corrientes)",
  "NY.GDP.MKTP.KD.ZG" = "Crecimiento real del PBI (% anual)",
  "NV.AGR.TOTL.ZS" = "Agricultura (% del PBI)",
  "NV.IND.TOTL.ZS" = "Industria (% del PBI)",
  "NV.SRV.TOTL.ZS" = "Servicios (% del PBI)",
  "NE.CON.PRVT.ZS" = "Consumo final privado (% del PBI)",
  "NE.GDI.TOTL.ZS" = "Inversión bruta fija (% del PBI)",
  "FP.CPI.TOTL.ZG" = "Inflación IPC (% anual)",
  "IT.NET.USER.ZS" = "Usuarios de Internet (% población)",
  "IT.CEL.SETS.P2" = "Suscripciones móviles (por 100 hab.)",
  "IT.NET.BBND.P2" = "Banda ancha fija (por 100 hab.)",
  "TX.VAL.TECH.MF.ZS" = "Exportaciones de alta tecnología (% manuf.)",
  "TX.VAL.MRCH.CD.WT" = "Exportaciones de mercancías (US$)",
  "TM.VAL.MRCH.CD.WT" = "Importaciones de mercancías (US$)",
  "IC.CUS.DURS.EX" = "Tiempo aduanero de exportación (días)",
  "IC.CUS.DURS.IM" = "Tiempo aduanero de importación (días)",
  "SP.POP.TOTL" = "Población total",
  "SP.POP.URBN.ZS" = "Población urbana (% del total)",
  "SL.UEM.TOTL.ZS" = "Tasa de desempleo (%)",
  "PA.NUS.FCRF" = "Tipo de cambio oficial (moneda local / US$)"
)



# ========================
# EJECUCIÓN
# ========================

df <- fetch_country_indicators(COUNTRY, INDICATORS)

df <- df |>
  mutate(across(-year, ~ ifelse(is.na(.x), mean(.x, na.rm = TRUE), .x)))

df_es <- df
names(df_es) <- ifelse(
  names(df_es) %in% names(INDICATOR_NAMES_ES),
  INDICATOR_NAMES_ES[names(df_es)],
  names(df_es)
)

write_csv(df_es, paste0(COUNTRY, "_Macro.csv"))
