# ===============================
# SETUP
# ===============================
library(WDI)
library(dplyr)
library(tidyr)
library(zoo)

# País (ISO2)
country <- "AR"   # cambiar por ISO2
start_year <- 2000
end_year   <- 2024

# ===============================
# INDICADORES
# ===============================
indicators <- c(
  
  # Demanda y macro
  gdp_pc       = "NY.GDP.PCAP.CD",
  gdp_growth   = "NY.GDP.MKTP.KD.ZG",
  inflation    = "FP.CPI.TOTL.ZG",
  consumption  = "NE.CON.PRVT.ZS",
  
  # Base digital
  internet     = "IT.NET.USER.ZS",
  urban        = "SP.URB.TOTL.IN.ZS",
  electricity  = "EG.ELC.ACCS.ZS",
  
  # Pagos / inclusión financiera
  bank_account = "FIN.ACC.TOTL.ZS",
  digital_pay  = "FIN.DIGI.ZS",
  cards        = "FIN.CARD.ZS",
  
  # Logística
  lpi          = "LP.LPI.OVRL.XQ",
  roads        = "IS.ROD.PAVE.ZS",
  
  # Mercado laboral
  unemployment = "SL.UEM.TOTL.ZS",
  labor_prod   = "SL.GDP.PCAP.EM.KD",
  
  # Riesgo institucional (WGI)
  rule_law     = "RL.EST",
  reg_quality  = "RQ.EST",
  pol_stab     = "PV.EST"
)

# ===============================
# DESCARGA
# ===============================
raw_data <- WDI(
  country   = country,
  indicator = indicators,
  start     = start_year,
  end       = end_year
)

# ===============================
# LIMPIEZA
# ===============================
data <- raw_data |>
  select(-country, -iso2c, -iso3c) |>
  arrange(year)

# ===============================
# CHEQUEO DE MISSING
# ===============================
missing_summary <- sapply(data, function(x) mean(is.na(x)))

print(missing_summary)

# ===============================
# OUTPUT FINAL
# ===============================
data

data <- data |>
  arrange(year) |>
  mutate(across(
    c(internet, urban, electricity, rule_law, reg_quality, pol_stab, inflation, lpi),
    ~ na.locf(., na.rm = FALSE)
  ))

data <- data |>
  mutate(
    inflation = ifelse(
      is.na(inflation),
      quantile(inflation, 0.75, na.rm = TRUE),
      inflation
    )
  )

data <- data |>
  arrange(year) |>
  mutate(
    lpi = na.locf(lpi, na.rm = FALSE)
  )

data$lpi <- na.locf(data$lpi, fromLast = TRUE)

risk_index <- data |>
  mutate(
    risk = scale(inflation) +
      scale(unemployment) -
      scale(internet) -
      scale(lpi)
  )
library(MASS)

lambda <- exp(0.3 + 0.7 * risk_index$risk)

N <- rnbinom(
  n = length(lambda),
  mu = lambda,
  size = 2
)

severity <- function(n) {
  rlnorm(n, meanlog = 10, sdlog = 1)
}

losses <- numeric(length(N))

for (i in seq_along(N)) {
  if (N[i] > 0) {
    losses[i] <- sum(severity(N[i]))
  }
}

VaR_99 <- quantile(losses, 0.99)
ES_99  <- mean(losses[losses > VaR_99])

hist(losses)
