# Carga de Librerías
library(dplyr)
library(ggplot2)

# -----------------------------------------------------------------------------
# 1. DEFINICIÓN DE PARÁMETROS GLOBALES
# -----------------------------------------------------------------------------
n_sims <- 10000 # Número de simulaciones (años simulados)
horizonte_temporal_anios <- 1 # Horizonte del modelo en años

# -----------------------------------------------------------------------------
# 2. PARÁMETROS DE LAS DISTRIBUCIONES DE FRECUENCIA Y SEVERIDAD
# Nota: Estos parámetros son ilustrativos y deben ser calibrados con datos reales.
# -----------------------------------------------------------------------------

# 2.1 Riesgos Operativos: Fallos en Entrega PDE
# Fuente: Datos internos de operación (estimado)
lambda_fallo_entrega <- 150   # Número esperado de fallos de entrega por año
# Parámetros para una distribución Lognormal de la severidad (costo por fallo)
media_log_costo_fallo <- log(5)    # Media del logaritmo del costo (USD)
sigma_log_costo_fallo <- 0.5   # Desviación estándar del logaritmo del costo

# 2.2 Riesgos Operativos: Incumplimiento de SLA con Carrier
# Fuente: Contratos y registros de BI (estimado)
lambda_incumplimiento_sla <- 5 # Número esperado de incumplimientos de SLA por año
# Parámetros para una distribución Gamma de la severidad (penalidad/costo)
forma_penalidad_sla <- 2      # Parámetro de forma
escala_penalidad_sla <- 500   # Parámetro de escala (Media = forma * escala = 1000 USD)

# 2.3 Riesgos Tecnológicos: Fallo Crítico de Integración
# Fuente: Logs de IT y estimaciones de impacto de negocio (estimado)
lambda_fallo_it <- 2 # Número esperado de fallos críticos por año
# Parámetros para una distribución Lognormal de la severidad (costo del fallo)
media_log_costo_it <- log(2500) # Media del logaritmo del costo (USD)
sigma_log_costo_it <- 0.8      # Desviación estándar del logaritmo del costo

# 2.4 Riesgos Legales: Multa Regulatoria
# Fuente: Análisis legal del mercado (estimado)
prob_multa <- 0.10 # Probabilidad de recibir al menos una multa en el año
# Parámetros para una distribución Lognormal de la severidad (monto de la multa)
media_log_monto_multa <- log(10000) # Media del logaritmo del monto (USD)
sigma_log_monto_multa <- 0.6       # Desviación estándar del logaritmo del monto

# 2.5 Riesgos Macroeconómicos: Shock Inflacionario
# Fuente: Informes macroeconómicos de agencias de calificación (estimado)
prob_shock_inflacion <- 0.20 # Probabilidad de un shock inflacionario en el año
# Parámetros para una distribución Uniforme del impacto (costo adicional como % de costos variables)
costos_variables_anuales <- 500000 # Estimación de costos variables anuales
min_impacto_inflacion <- 0.05 # Impacto mínimo del 5%
max_impacto_inflacion <- 0.15 # Impacto máximo del 15%

# 2.6 Riesgos de Implementación: Retraso en Roadmap
# Fuente: Monitoreo de proyecto y P&L (estimado)
prob_retraso_roadmap <- 0.15 # Probabilidad de un retraso significativo en el año
# Parámetros para la severidad (costo fijo de los meses de retraso)
costos_fijos_mensuales <- 20000 # Estimación de costos fijos mensuales (USD)
min_meses_retraso <- 2 # Mínimo de meses de retraso
max_meses_retraso <- 6 # Máximo de meses de retraso

# -----------------------------------------------------------------------------
# 3. INICIALIZACIÓN DEL VECTOR DE RESULTADOS
# -----------------------------------------------------------------------------
pérdidas_agregadas_totales <- numeric(n_sims)

# -----------------------------------------------------------------------------
# 4. BUCLE DE SIMULACIÓN MONTE CARLO
# -----------------------------------------------------------------------------
set.seed(123) # Para reproducibilidad de los resultados
for (i in 1:n_sims) {
  
  # Simulación de pérdidas por tipo de riesgo
  
  # 4.1 Fallos en Entrega PDE
  N_fallo_entrega <- rpois(1, lambda_fallo_entrega)
  pérdida_fallo_entrega <- if (N_fallo_entrega > 0) sum(rlnorm(N_fallo_entrega, media_log_costo_fallo, sigma_log_costo_fallo)) else 0
  
  # 4.2 Incumplimiento de SLA
  N_incumplimiento_sla <- rpois(1, lambda_incumplimiento_sla)
  pérdida_sla <- if (N_incumplimiento_sla > 0) sum(rgamma(N_incumplimiento_sla, shape = forma_penalidad_sla, scale = escala_penalidad_sla)) else 0
  
  # 4.3 Fallo Crítico de IT
  N_fallo_it <- rpois(1, lambda_fallo_it)
  pérdida_it <- if (N_fallo_it > 0) sum(rlnorm(N_fallo_it, media_log_costo_it, sigma_log_costo_it)) else 0
  
  # 4.4 Multa Regulatoria (usando Bernoulli para frecuencia)
  N_multa <- rbinom(1, 1, prob_multa)
  pérdida_multa <- if (N_multa > 0) sum(rlnorm(N_multa, media_log_monto_multa, sigma_log_monto_multa)) else 0
  
  # 4.5 Shock Inflacionario (usando Bernoulli para frecuencia)
  N_shock <- rbinom(1, 1, prob_shock_inflacion)
  pérdida_inflacion <- if (N_shock > 0) runif(1, min_impacto_inflacion, max_impacto_inflacion) * costos_variables_anuales else 0
  
  # 4.6 Retraso en Roadmap (usando Bernoulli para frecuencia)
  N_retraso <- rbinom(1, 1, prob_retraso_roadmap)
  pérdida_retraso <- if (N_retraso > 0) runif(1, min_meses_retraso, max_meses_retraso) * costos_fijos_mensuales else 0
  
  # Suma de todas las pérdidas para la simulación actual (año i)
  pérdidas_agregadas_totales[i] <- pérdida_fallo_entrega + pérdida_sla + pérdida_it + pérdida_multa + pérdida_inflacion + pérdida_retraso
}

# -----------------------------------------------------------------------------
# 5. ANÁLISIS DE LA DISTRIBUCIÓN DE PÉRDIDAS AGREGADAS
# -----------------------------------------------------------------------------
cat("--- Estadísticas Descriptivas de la Pérdida Agregada Anual ---\n")
print(summary(pérdidas_agregadas_totales))

# Cálculo de métricas de riesgo clave
media_pérdida <- mean(pérdidas_agregadas_totales)
desv_est_pérdida <- sd(pérdidas_agregadas_totales)
var_95 <- quantile(pérdidas_agregadas_totales, 0.95)
var_99 <- quantile(pérdidas_agregadas_totales, 0.99)

cat("\n--- Métricas Clave de Riesgo ---\n")
cat(sprintf("Pérdida Esperada (Media): $%.2f\n", media_pérdida))
cat(sprintf("Volatilidad (Desv. Est.): $%.2f\n", desv_est_pérdida))
cat(sprintf("Valor en Riesgo (VaR) al 95%%: $%.2f\n", var_95))
cat(sprintf("   -> Existe un 5%% de probabilidad de que las pérdidas anuales superen este monto.\n"))
cat(sprintf("Valor en Riesgo (VaR) al 99%%: $%.2f\n", var_99))
cat(sprintf("   -> Existe un 1%% de probabilidad de que las pérdidas anuales superen este monto (escenario de estrés).\n"))

# Código para generar un histograma de la distribución de pérdidas
df_pérdidas <- data.frame(Pérdida = pérdidas_agregadas_totales)

grafico_pérdidas <- ggplot(df_pérdidas, aes(x = Pérdida)) +
  geom_histogram(bins = 50, fill = "steel blue", alpha = 0.8) +
  geom_vline(aes(xintercept = media_pérdida, color = "Pérdida Esperada"), linetype = "dashed", size = 1) +
  geom_vline(aes(xintercept = var_95, color = "VaR 95%"), linetype = "dotted", size = 1) +
  scale_x_continuous(labels = scales::dollar) +
  labs(
    title = "Distribución de Pérdidas Agregadas Anuales (Simulación Monte Carlo)",
    x = "Pérdida Agregada Anual (USD)",
    y = "Frecuencia (Número de Años Simulados)",
    color = "Métricas de Riesgo"
  ) +
  theme_minimal()

# Para visualizar el gráfico, ejecutar:
print(grafico_pérdidas)
  

capital_a_riesgo <- var_99 - media_pérdida
perfil_riesgo <- 0.6
prima <- media_pérdida + perfil_riesgo * capital_a_riesgo
score <- perfil_riesgo * (capital_a_riesgo / media_pérdida)

cat("\n--- Resultados del modelo ---\n")
cat(sprintf("Tolerancia al riesgo del negocio: %.2f\n", perfil_riesgo))
cat(sprintf("Capital a riesgo: $%.2f\n", capital_a_riesgo))
cat(sprintf("Prima técnica: $%.2f\n", prima))
cat(sprintf("Score: %.2f\n", score))
