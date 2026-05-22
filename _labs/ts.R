library(dplyr)
library(zoo)
library(rugarch)

df <- f %>%
  filter(!is.na(NY.GDP.MKTP.CD)) %>%
  transmute(
    fecha = as.Date(paste0(year, "-01-01")),
    pbi  = NY.GDP.MKTP.CD
  ) %>%
  mutate(
    g = log(pbi) - log(lag(pbi))
  ) %>%
  mutate(
    ma_g_2 = rollmean(g, 4, fill = NA, align = "right"),
    ma_g_4 = rollmean(g, 10, fill = NA, align = "right")
  ) %>%
  mutate(
    signal_raw = if_else(
      !is.na(ma_g_2) &
        !is.na(ma_g_4) &
        ma_g_2 > 0 &
        ma_g_2 > ma_g_4,
      1, 0
    )
  ) %>%
  mutate(
    recovery = if_else(
      rollsum(signal_raw, 2, fill = NA, align = "right") == 2,
      1, 0
    )
  )

plot(df$fecha, df$g, type = "l", col = "black",
     main = "Detección de recuperación económica (PBI anual)",
     ylab = "Crecimiento anual (log)", xlab = "")

lines(df$fecha, df$ma_g_2, col = "red", lwd = 2)
lines(df$fecha, df$ma_g_4, col = "blue", lwd = 2)

abline(h = df$g |> na.omit() |> mean(), lty = 2)

points(df$fecha[df$recovery == 1],
       df$ma_g_2[df$recovery == 1],
       col = "darkgreen", pch = 19)

legend("topleft",
       legend = c("Crecimiento", "MA 2 años", "MA 4 años", "Recuperación"),
       col = c("gray", "blue", "red", "darkgreen"),
       lwd = c(1, 2, 2, NA),
       pch = c(NA, NA, NA, 19))

hist(df$g |> na.omit())

g_clean <- df$g |> na.omit()

mean(g_clean) / sd(g_clean)
