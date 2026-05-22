# ================================
# Librerías necesarias
# ================================
library(httr)
library(jsonlite)
library(dplyr)

# ================================
# 1) Función: Obtener un solo indicador
# ================================

wb_get_indicator <- function(indicator,
                             country = "ARG",
                             start_year = 2000,
                             end_year = 2023) {
  
  url <- paste0(
    "https://api.worldbank.org/v2/country/",
    country,
    "/indicator/",
    indicator,
    "?date=", start_year, ":", end_year,
    "&format=json&per_page=20000"
  )
  
  response <- GET(url)
  
  if (status_code(response) != 200) {
    stop("Error en la solicitud a la API")
  }
  
  data_raw <- fromJSON(content(response, "text", encoding = "UTF-8"))
  
  if (length(data_raw) < 2) {
    stop("No se encontraron datos")
  }
  
  data <- data_raw[[2]]
  
  df <- data.frame(
    country = data$country$value,
    country_code = data$countryiso3code,
    year = as.numeric(data$date),
    value = as.numeric(data$value)
  )
  
  return(df)
}

# ================================
# 2) Función: Obtener múltiples indicadores
# ================================

wb_get_indicators <- function(indicators,
                              country = "ARG",
                              start_year = 2000,
                              end_year = 2023) {
  
  df_list <- lapply(indicators, function(ind) {
    
    temp <- wb_get_indicator(
      indicator = ind,
      country = country,
      start_year = start_year,
      end_year = end_year
    )
    
    temp$indicator <- ind
    return(temp)
  })
  
  df_long <- bind_rows(df_list)
  
  # Pasar a formato wide
  df_wide <- df_long %>%
    select(country, country_code, year, indicator, value) %>%
    tidyr::pivot_wider(
      names_from = indicator,
      values_from = value
    ) %>%
    arrange(year)
  
  return(df_wide)
}

# ================================
# 3) Función: Limpiar los valores nulos de una serie de tiempo de wb
# ================================

wb_clean_series <- function(df,
                            method = "linear",
                            extrapolate = FALSE) {
  
  # Ordenar por año
  df <- df[order(df$year), ]
  
  # Columnas que NO son indicadores
  id_cols <- c("country", "country_code", "year")
  
  indicator_cols <- setdiff(names(df), id_cols)
  
  # ================================
  # 1) Eliminar columnas con todos NA
  # ================================
  
  cols_all_na <- indicator_cols[
    sapply(df[indicator_cols], function(x) all(is.na(x)))
  ]
  
  df <- df[, !(names(df) %in% cols_all_na)]
  
  indicator_cols <- setdiff(indicator_cols, cols_all_na)
  
  # ================================
  # 2) Imputar NA parciales
  # ================================
  
  for (col in indicator_cols) {
    
    y <- as.numeric(df[[col]])
    x <- df$year
    
    if (sum(!is.na(y)) >= 2) {
      
      if (method == "linear") {
        
        df[[col]] <- approx(
          x = x[!is.na(y)],
          y = y[!is.na(y)],
          xout = x,
          rule = ifelse(extrapolate, 2, 1)
        )$y
        
      } else if (method == "locf") {
        
        for (i in seq_along(y)) {
          if (is.na(y[i]) && i > 1) {
            y[i] <- y[i - 1]
          }
        }
        df[[col]] <- y
        
      } else if (method == "spline") {
        
        df[[col]] <- spline(
          x = x[!is.na(y)],
          y = y[!is.na(y)],
          xout = x
        )$y
      }
    }
  }
  
  return(df)
}

# ================================
# 4) Función: Obtener muchos indicadores limpios
# ================================
wb_get_clean_indicators <- function(indicators,
                                    country = "ARG",
                                    start_year = 2000,
                                    end_year = 2023) {
  
}

