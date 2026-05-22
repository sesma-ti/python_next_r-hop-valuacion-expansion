# ===============================
# SETUP
# ===============================
library(quantmod)
library(tibble)
library(dplyr)
library(lubridate)
library(rugarch)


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

ticker <- "MSFT"
capital <- 1000

prices <- getSymbols(ticker, auto.assign = FALSE) |> Ad()
rets <- diff(log(prices)) |> na.omit()
colnames(rets) <- "ret"

spec <- ugarchspec(
  variance.model = list(
    model = "sGARCH",
    garchOrder = c(1, 1)
  ),
  mean.model = list(
    armaOrder = c(0, 0),
    include.mean = TRUE
  ),
  distribution.model = "std"  # Student-t (colas pesadas)
)

fit <- ugarchfit(
  spec = spec,
  data = rets
)

show(fit)

H <- 21
N_SIM <- 100000

sim <- ugarchsim(
  fit,
  n.sim = H,
  m.sim = N_SIM
)

sim_rets <- fitted(sim)

monthly_ret <- colSums(sim_rets)

PnL <- capital * (exp(monthly_ret) - 1)

results_garch <- list(
  Model   = "GARCH(1,1)-Student-t",
  Ticker  = ticker,
  Horizon = "1 Month",
  Capital = capital,
  
  MeanPnL = mean(PnL),
  SdPnL   = sd(PnL),
  
  VaR = list(
    "0.05" = quantile(PnL, 0.05),
    "0.01" = quantile(PnL, 0.01)
  ),
  
  Prob_Loss = mean(PnL < 0)
)

print(results_garch)

ER <- mean(PnL)
ER_EC <- if (EC_99 > 0) ER / EC_99 else NA_real_

RiskEfficiency <- list(
  Metric = "Expected Return / Economic Capital",
  Horizon = "Monthly",
  
  ExpectedReturn = ER,
  EconomicCapital = EC_99,
  
  ER_EC = ER_EC
)

print(RiskEfficiency)

Sharpe <- mean(PnL) / sd(PnL)

comparison <- list(
  Horizon = "Monthly",
  Capital = capital,
  
  ExpectedReturn = ER,
  
  Sharpe = Sharpe,
  
  ER_EC = ER_EC,
  
  Interpretation = list(
    Sharpe = if (Sharpe > 1) "Good volatility-adjusted return" else "Weak Sharpe",
    ER_EC  = if (ER_EC > 0.10) "Efficient use of economic capital" else "Capital intensive risk"
  )
)

print(comparison)


