# ==========================================
# 01_fundamental_productivity_LDA.R
# ==========================================

library(WDI)
library(dplyr)
library(tidyr)
library(MASS)
library(caret)
library(pROC)

# ------------------------------------------
# CONFIG
# ------------------------------------------

START_YEAR <- 2008
END_YEAR   <- 2022

latin_america_codes <- c(
  "AR","BR","CL","CO","MX","PE","UY",
  "PY","BO","EC","VE","CR","PA","DO",
  "GT","HN","SV","NI"
)

# ------------------------------------------
# 1. INDICADORES (Proxies Dalio)
# ------------------------------------------

indicators <- c(
  education   = "SE.TER.ENRR",
  innovation  = "GB.XPD.RSDV.GD.ZS",
  gdp_pc      = "NY.GDP.PCAP.PP.CD",
  trade       = "NE.TRD.GNFS.ZS",
  logistics   = "LP.LPI.OVRL.XQ",
  market_cap  = "CM.MKT.LCAP.GD.ZS",
  inflation   = "FP.CPI.TOTL.ZG",
  gdp_total   = "NY.GDP.MKTP.CD"
)

# ------------------------------------------
# 2. DESCARGA HISTÓRICA
# ------------------------------------------

raw_data <- WDI(
  country = "all",
  indicator = indicators,
  start = START_YEAR,
  end = END_YEAR
)

raw_data <- raw_data %>%
  dplyr::select(iso2c, country, year, all_of(names(indicators))) %>%
  filter(!is.na(gdp_pc))

# ------------------------------------------
# 3. CONSTRUCCIÓN FEATURES ESTRUCTURALES
# ------------------------------------------

build_structural_features <- function(df) {
  
  df %>%
    group_by(iso2c, country) %>%
    summarise(
      
      # Promedios
      education_avg  = mean(education, na.rm = TRUE),
      innovation_avg = mean(innovation, na.rm = TRUE),
      trade_avg      = mean(trade, na.rm = TRUE),
      logistics_avg  = mean(logistics, na.rm = TRUE),
      market_cap_avg = mean(market_cap, na.rm = TRUE),
      inflation_avg  = mean(inflation, na.rm = TRUE),
      gdp_total_avg  = mean(gdp_total, na.rm = TRUE),
      gdp_pc_avg     = mean(gdp_pc, na.rm = TRUE),
      
      # Tendencias (pendientes)
      education_trend = coef(lm(education ~ year))[2],
      innovation_trend = coef(lm(innovation ~ year))[2],
      trade_trend = coef(lm(trade ~ year))[2],
      logistics_trend = coef(lm(logistics ~ year))[2],
      market_cap_trend = coef(lm(market_cap ~ year))[2],
      inflation_trend = coef(lm(inflation ~ year))[2],
      gdp_pc_trend = coef(lm(gdp_pc ~ year))[2]
      
    ) %>%
    ungroup()
}

structural_data <- build_structural_features(raw_data)

structural_data <- structural_data %>% drop_na()

# ------------------------------------------
# 4. DEFINICIÓN TARGET
# ------------------------------------------

threshold <- quantile(structural_data$gdp_pc_avg, 0.75)

structural_data$class <- ifelse(
  structural_data$gdp_pc_avg > threshold,
  "Structurally_Strong",
  "Structurally_Weak"
)

structural_data$class <- as.factor(structural_data$class)

# ------------------------------------------
# 5. TRAIN / TEST SPLIT
# ------------------------------------------

train_data <- structural_data %>%
  filter(!iso2c %in% latin_america_codes)

set.seed(123)

train_index <- createDataPartition(train_data$class, p = 0.8, list = FALSE)

train_set <- train_data[train_index, ]
test_set  <- train_data[-train_index, ]

# ------------------------------------------
# 6. ESCALADO
# ------------------------------------------

features <- train_set %>%
  select(-iso2c, -country, -class)

preProc <- preProcess(features, method = c("center", "scale"))

train_scaled <- predict(preProc, train_set)
test_scaled  <- predict(preProc, test_set)

# ------------------------------------------
# 7. LDA
# ------------------------------------------

lda_model <- lda(
  class ~ . -iso2c -country,
  data = train_scaled
)

# ------------------------------------------
# 8. EVALUACIÓN
# ------------------------------------------

pred_test <- predict(lda_model, test_scaled)$class

conf_matrix <- confusionMatrix(pred_test, test_scaled$class)
print(conf_matrix)

# ROC
prob_test <- predict(lda_model, test_scaled)$posterior[,1]

roc_obj <- roc(
  as.numeric(test_scaled$class),
  prob_test
)

print(auc(roc_obj))

# ------------------------------------------
# 9. FUNCIÓN PARA CLASIFICAR LATAM
# ------------------------------------------

classify_country_structural <- function(country_code) {
  
  country_data <- structural_data %>%
    filter(iso2c == country_code)
  
  if(nrow(country_data) == 0) {
    return("Country not available")
  }
  
  country_scaled <- predict(preProc, country_data)
  
  prediction <- predict(lda_model, country_scaled)
  
  return(list(
    classification = prediction$class,
    probability = prediction$posterior
  ))
}

# Ejemplo:
classify_country_structural("CL")
