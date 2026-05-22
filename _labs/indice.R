library(dplyr)
library(zoo)
library(tidyr)
library(ggplot2)

df <- read_csv("AR_Macro.csv")

df_idx <- df |>
  mutate(
    exp_pbi = `Exportaciones de mercancías (US$)` / `Producto Interno Bruto (US$ corrientes)`,
    
    inflacion_inv = -`Inflación IPC (% anual)`,
    
    crecimiento_ma = rollmean(
      `Crecimiento real del PBI (% anual)`,
      k = 5,
      fill = NA,
      align = "right"
    )
  )

normalize <- function(x) {
  rng <- quantile(x, probs = c(0.05, 0.95), na.rm = TRUE)
  pmin(pmax((x - rng[1]) / (rng[2] - rng[1]), 0), 1)
}

df_idx <- df_idx |>
  mutate(
    idx_nivel = rowMeans(cbind(
      normalize(`PBI per cápita (PPA, US$ internacionales)`),
      normalize(`PBI per cápita (US$ corrientes)`)
    ), na.rm = TRUE)
  )

df_idx <- df_idx |>
  mutate(
    idx_dinamica = rowMeans(cbind(
      normalize(crecimiento_ma),
      normalize(`Inversión bruta fija (% del PBI)`),
      normalize(inflacion_inv)
    ), na.rm = TRUE)
  )

df_idx <- df_idx |>
  mutate(
    idx_externa = rowMeans(cbind(
      normalize(exp_pbi),
      normalize(`Exportaciones de alta tecnología (% manuf.)`),
      normalize(-`Tipo de cambio oficial (moneda local / US$)`)
    ), na.rm = TRUE)
  )

df_idx <- df_idx |>
  mutate(
    ICR = 100 * (
      0.30 * idx_nivel +
        0.40 * idx_dinamica +
        0.30 * idx_externa
    )
  )

df_idx |>
  ggplot(aes(x = year, y = ICR)) +
  geom_line(color = "darkblue", linewidth = 1) +
  labs(
    title = "Índice de Capacidad de Riqueza – Argentina",
    y = "ICR (0–100)",
    x = ""
  ) +
  theme_minimal()

df_dec <- df_idx |>
  mutate(
    nivel_100    = 100 * idx_nivel,
    dinamica_100 = 100 * idx_dinamica,
    externa_100  = 100 * idx_externa
  )

df_dec <- df_dec |>
  arrange(year) |>
  mutate(
    d_ICR = ICR - lag(ICR),
    
    contrib_nivel =
      0.30 * (nivel_100 - lag(nivel_100)),
    
    contrib_dinamica =
      0.40 * (dinamica_100 - lag(dinamica_100)),
    
    contrib_externa =
      0.30 * (externa_100 - lag(externa_100))
  )

df_dec |>
  filter(!is.na(d_ICR)) |>
  pivot_longer(
    cols = starts_with("contrib_"),
    names_to = "pilar",
    values_to = "contrib"
  ) |>
  ggplot(aes(x = year, y = contrib, fill = pilar)) +
  geom_col() +
  geom_hline(yintercept = 0) +
  labs(
    title = "Contribución de cada pilar al cambio del ICR",
    y = "Puntos del índice",
    fill = ""
  ) +
  theme_minimal()

crisis <- df_dec |>
  filter(d_ICR < -5) |>
  select(year, d_ICR, contrib_nivel, contrib_dinamica, contrib_externa)

View(crisis)
