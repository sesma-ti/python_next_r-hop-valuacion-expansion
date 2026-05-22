library(httr)
library(jsonlite)
library(dplyr)
library(purrr)
library(zoo)
library(readr)

fetch_country_indicators <- function(
    iso2,
    indicators,
    start_year = 1960,
    end_year = 2025,
    sleep = 0.15
) {
  WB_BASE <- "https://api.worldbank.org/v2"
  
  series <- list()
  
  for (ind in indicators) {
    
    url <- paste0(WB_BASE, "/country/", iso2, "/indicator/", ind)
    
    print(url)
    
    res <- try(
      GET(
        url,
        query = list(
          format = "json",
          per_page = 20000,
          date = paste0(start_year, ":", end_year)
        ),
        timeout(10)
      ),
      silent = TRUE
    )
    
    if (inherits(res, "try-error") || status_code(res) != 200) next
    
    data <- fromJSON(
      content(res, "text", encoding = "UTF-8"),
      simplifyVector = FALSE
    )
    
    if (length(data) < 2 || is.null(data[[2]])) next
    
    values <- map_dbl(
      data[[2]],
      function(x) {
        if (!"value" %in% names(x) || length(x$value) == 0 || is.null(x$value)) {
          return(NA_real_)
        }
        as.numeric(x$value)
      }
    )
    
    years <- map_int(
      data[[2]],
      function(x) as.integer(x$date)
    )
    
    df_ind <- data.frame(
      year = years,
      value = values
    ) |>
      filter(!is.na(value))
    
    if (nrow(df_ind) > 0) {
      series[[ind]] <- df_ind
    }
    
    Sys.sleep(sleep)
  }
  
  if (length(series) == 0) return(data.frame())
  
  df <- reduce(series, full_join, by = "year")
  colnames(df) <- c("year", names(series))
  df <- arrange(df, year) |>
    mutate(across(-year, ~ ifelse(is.na(.x), mean(.x, na.rm = TRUE), .x)))
  
  return(df)
}
