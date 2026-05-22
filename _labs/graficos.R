library(ggplot2)

df <- read_csv("AR_Macro.csv")

df |>
  ggplot(aes(x = year)) +
  geom_line(aes(y = `PBI per cápita (US$ corrientes)`, color = "Nominal")) +
  geom_line(aes(y = `PBI per cápita (PPA, US$ internacionales)`, color = "PPA")) +
  scale_color_manual(values = c("Nominal" = "red", "PPA" = "blue")) +
  labs(
    title = "Argentina – PBI per cápita",
    y = "US$",
    color = ""
  ) +
  theme_minimal()

df |>
  ggplot(aes(x = year, y = `Crecimiento real del PBI (% anual)`)) +
  geom_col(fill = "steelblue") +
  geom_hline(yintercept = 0, linetype = "dashed") +
  labs(
    title = "Crecimiento real del PBI",
    y = "% anual"
  ) +
  theme_minimal()

df |>
  ggplot(aes(x = year)) +
  geom_line(aes(y = `Inversión bruta fija (% del PBI)`, color = "Inversión")) +
  geom_line(aes(y = `Consumo final privado (% del PBI)`, color = "Consumo")) +
  scale_color_manual(values = c("Inversión" = "darkgreen", "Consumo" = "orange")) +
  labs(
    title = "Inversión vs Consumo (% del PBI)",
    y = "% del PBI",
    color = ""
  ) +
  theme_minimal()

df |>
  ggplot(aes(x = year)) +
  geom_line(aes(y = `Exportaciones de mercancías (US$)`, color = "Exportaciones")) +
  geom_line(aes(y = `Importaciones de mercancías (US$)`, color = "Importaciones")) +
  scale_color_manual(values = c("Exportaciones" = "blue", "Importaciones" = "red")) +
  labs(
    title = "Comercio exterior",
    y = "US$",
    color = ""
  ) +
  theme_minimal()

df |>
  ggplot(aes(x = year, y = `Exportaciones de alta tecnología (% manuf.)`)) +
  geom_line(color = "purple") +
  labs(
    title = "Exportaciones de alta tecnología",
    y = "% de manufacturas"
  ) +
  theme_minimal()

df |>
  ggplot(aes(x = year)) +
  geom_line(aes(y = `Usuarios de Internet (% población)`, color = "Internet")) +
  geom_line(aes(y = `Banda ancha fija (por 100 hab.)`, color = "Banda ancha")) +
  scale_color_manual(values = c("Internet" = "darkblue", "Banda ancha" = "darkred")) +
  labs(
    title = "Conectividad",
    y = "",
    color = ""
  ) +
  theme_minimal()
