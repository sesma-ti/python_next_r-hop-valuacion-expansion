# ===============================
# SETUP
# ===============================
library(quantmod)
library(tibble)
library(dplyr)
library(lubridate)

ticker <- "MSFT"
capital <- 1000
RiskProfile <- 0.5
N_SIM <- 100000
set.seed(123)

# ===============================
# DATOS DE PRECIOS
# ===============================
prices <- getSymbols(ticker, auto.assign = FALSE) |> Ad()
prices <- diff(log(prices)) |> na.omit()
colnames(prices) <- "ret"
prices <- as_tibble(prices, rownames = "index")

# ===============================
# ANALISIS DE FRECUENCIA (LDA)
# ===============================
claims <- prices %>%
  filter(ret < 0) %>%
  mutate(month = floor_date(as.Date(index), "month")) %>%
  group_by(month) %>%
  summarise(n = n(), .groups = "drop")

mu <- mean(claims$n)
va <- var(claims$n)

# Underdispersion check
print(va < mu)

# Binomial estructural
p_hat <- 1 - va / mu
n_hat <- round(mu / p_hat)

print(p_hat)
print(n_hat)

# Simulación de frecuencia mensual
F <- rbinom(N_SIM, size = n_hat, prob = p_hat)

# ===============================
# SEVERIDAD (CORRECCION CLAVE)
# ===============================
# Pérdidas diarias individuales
losses <- prices %>%
  filter(ret < 0) %>%
  mutate(loss = -ret * capital)

# Ajuste Lognormal correcto
mu_sev <- mean(log(losses$loss))
sd_sev <- sd(log(losses$loss))

print(mu_sev)
print(sd_sev)

# ===============================
# SIMULACION LDA (AGGREGATE LOSS)
# ===============================
simulate_severity <- function(k) {
  if (k == 0) return(0)
  sum(rlnorm(k, mu_sev, sd_sev))
}

LD <- numeric(N_SIM)

for (i in seq_len(N_SIM)) {
  LD[i] <- simulate_severity(F[i])
}

# ===============================
# METRICAS DE RIESGO
# ===============================
EL <- mean(LD)

VaR_90 <- as.numeric(quantile(LD, 0.90))
VaR_95 <- as.numeric(quantile(LD, 0.95))
VaR_99 <- as.numeric(quantile(LD, 0.99))

TVaR_90 <- mean(LD[LD >= VaR_90])
TVaR_95 <- mean(LD[LD >= VaR_95])
TVaR_99 <- mean(LD[LD >= VaR_99])

EC_99 <- VaR_99 - EL

# ===============================
# RESULTADOS (JSON-FRIENDLY)
# ===============================
results <- list(
  Model   = "LDA Binomial-Lognormal",
  Ticker  = ticker,
  Horizon = "Monthly",
  Capital = capital,
  
  EL = EL,
  
  VaR = list(
    "0.90" = VaR_90,
    "0.95" = VaR_95,
    "0.99" = VaR_99
  ),
  
  TVaR = list(
    "0.90" = TVaR_90,
    "0.95" = TVaR_95,
    "0.99" = TVaR_99
  ),
  
  EC_99 = EC_99,
  
  Premium = EL + RiskProfile * EC_99,
  
  Score = if (EL > 0) RiskProfile * EC_99 / EL else NA_real_
)

print(results)

# ===============================
# BENCHMARK: VAR HISTORICO MENSUAL
# ===============================
hist_monthly <- prices %>%
  mutate(
    month = floor_date(as.Date(index), "month"),
    pnl   = -ret * capital
  ) %>%
  group_by(month) %>%
  summarise(
    loss = sum(pnl[pnl > 0]),
    .groups = "drop"
  )

print(quantile(hist_monthly$loss, c(0.90, 0.95, 0.99)))

