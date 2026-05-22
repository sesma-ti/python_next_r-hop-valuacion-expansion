library(tseries)
library(dplyr)
library(ggplot2)
library(ggfortify)
library(forecast)

source("fetch_country_indicators.R")

COUNTRY <- "AR"

# https://datos.bancomundial.org/indicator?tab=all

INDICATORS <- c(
  "NY.GDP.PCAP.CD",
  "NY.GDP.PCAP.PP.CD",
  "NY.GDP.MKTP.CD",
  "NY.GDP.MKTP.KD.ZG"
)

df <- fetch_country_indicators(COUNTRY, INDICATORS)

ts_f <- df$NY.GDP.MKTP.CD |> log() |> diff() |> 
  ts(start = c(1960, 1), freq = 1)
  
autoplot(ts_f)
  
adf.test(ts_f)

tsdisplay(ts_f)

mdl <- auto.arima(ts_f)

residuos <- residuals(mdl)
acf(residuos^2)
Box.test(residuos^2, type = "Ljung-Box")


