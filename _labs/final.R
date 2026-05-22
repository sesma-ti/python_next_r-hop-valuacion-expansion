library(fGarch)
library(dplyr)
library(zoo)
library(rugarch)

g <- df$g
g <- g[!is.na(g)]

spec <- ugarchspec(
  variance.model = list(
    model = "sGARCH",
    garchOrder = c(1, 1)
  ),
  mean.model = list(
    armaOrder = c(0, 0),
    include.mean = TRUE
  ),
  distribution.model = "norm"
)

fit <- ugarchfit(
  spec = spec,
  data = g,
  solver = "hybrid"
)

vol <- sigma(fit)

df$vol_garch <- NA_real_
df$vol_garch[!is.na(df$g)] <- vol

vol_med <- median(vol)
score_estabilidad <- 1 / vol_med
vol_reciente <- mean(tail(vol, 10))
pais_estable <- (
  mean(df$g, na.rm = TRUE) > 0 &
    vol_reciente < quantile(vol, 0.4)
)
