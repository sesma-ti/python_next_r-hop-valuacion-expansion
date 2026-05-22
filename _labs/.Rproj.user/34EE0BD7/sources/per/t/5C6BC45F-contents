# 02_credit_cycle_analysis.R

library(WDI)
library(dplyr)
library(MSwM)
library(zoo)

analyze_credit_cycle <- function(country_code) {
  
  indicators <- c(
    gdp_growth = "NY.GDP.MKTP.KD.ZG",
    credit_private = "FS.AST.PRVT.GD.ZS",
    real_interest = "FR.INR.RINR",
    inflation = "FP.CPI.TOTL.ZG"
  )
  
  df <- WDI(
    country = country_code,
    indicator = indicators,
    start = 1995,
    end = 2024
  )
  
  df <- df %>%
    arrange(year)
  
  # Verificar datos mínimos
  if(sum(!is.na(df$gdp_growth)) < 10) {
    return("Insufficient GDP data")
  }
  
  df <- df %>%
    mutate(
      credit_impulse = credit_private - lag(credit_private),
      inflation_dev = inflation - zoo::rollmean(inflation, 5, fill = NA, align = "right"),
      monetary_condition = -real_interest
    )
  
  # Eliminar solo filas donde falte GDP
  df_model <- df %>%
    filter(!is.na(gdp_growth))
  
  # Mantener solo variables disponibles
  df_model <- df_model %>%
    dplyr::select(year, gdp_growth, credit_impulse, inflation_dev, monetary_condition)
  
  df_model <- df_model %>%
    filter(rowSums(is.na(.)) < 2)
  
  if(nrow(df_model) < 10) {
    return("Not enough complete cases for modeling")
  }
  
  lm_model <- lm(
    gdp_growth ~ credit_impulse + inflation_dev + monetary_condition,
    data = df_model
  )
  
  num_coef <- length(coef(lm_model))
  sw_vector <- rep(TRUE, num_coef + 1)
  
  ms_model <- msmFit(lm_model, k = 2, sw = sw_vector)
  
  probs <- ms_model@Fit@smoProb
  last_prob <- probs[nrow(probs),]
  
  cycle_state <- ifelse(last_prob[1] > 0.5,
                        "Expansion",
                        "Contraction")
  
  return(list(
    year = max(df_model$year),
    prob_expansion = last_prob[1],
    prob_contraction = last_prob[2],
    classification = cycle_state
  ))
}

latin_america_codes <- c(
  "AR","BR","CL","CO","MX","PE","UY",
  "PY","BO","EC","VE","CR","PA","DO",
  "GT","HN","SV","NI"
)

run_latam_credit_cycle <- function(country_list) {
  
  results <- lapply(country_list, function(code) {
    
    res <- tryCatch({
      analyze_credit_cycle(code)
    }, error = function(e) {
      return("Model_Error")
    })
    
    # Caso 1: resultado correcto (lista)
    if(is.list(res) && length(res) > 0) {
      
      return(data.frame(
        iso2c = code,
        year = ifelse(is.null(res$year), NA, res$year),
        prob_expansion = ifelse(is.null(res$prob_expansion), NA, res$prob_expansion),
        prob_contraction = ifelse(is.null(res$prob_contraction), NA, res$prob_contraction),
        classification = ifelse(is.null(res$classification), NA, res$classification),
        stringsAsFactors = FALSE
      ))
      
    } else {
      
      # Caso error o mensaje
      return(data.frame(
        iso2c = code,
        year = NA,
        prob_expansion = NA,
        prob_contraction = NA,
        classification = ifelse(length(res) == 0, "No_Output", as.character(res)),
        stringsAsFactors = FALSE
      ))
      
    }
    
  })
  
  results_df <- do.call(rbind, results)
  
  return(results_df)
}

# Ejecutar
latam_cycle_results <- run_latam_credit_cycle(latin_america_codes)

latam_cycle_results
