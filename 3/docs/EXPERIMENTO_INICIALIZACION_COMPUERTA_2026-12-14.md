# Experimento de inicialización de la compuerta de retención — 2026-12-14

## Hipótesis

En v0.16.1 la compuerta de retención partía con proyecciones de token y estado previo exactamente nulas. Tras una época, sus normas seguían siendo muy pequeñas (L2 de entrada ≈0,00191 y recurrente ≈0,00034), y la distribución observada permanecía concentrada cerca del prior 0,8. La compuerta tenía derivada disponible, pero apenas desarrollaba condicionamiento token/contexto.

v0.16.2 conserva el prior 0,8 y cambia únicamente la inicialización de las proyecciones: una corriente pseudoaleatoria determinista e independiente inicializa la proyección de token con escala 0,04 y la recurrente con escala 0,0125. La corriente separada evita alterar la inicialización previa del codificador y las cabezas.

## Variable aislada

- v0.16.1: proyecciones de compuerta inicializadas en cero.
- v0.16.2: proyecciones pequeñas, deterministas y no nulas.
- Se mantienen el dataset/release, IDs, particiones por obra, semilla, arquitectura recurrente, BPTT, número de épocas y presupuesto.
- No se ajustan hiperparámetros ni umbrales con el test.

## Señales a revisar

1. Dispersión observada de la retención por token, tarea e idioma-variante.
2. Normas L2 de ambas proyecciones y cambios del sesgo.
3. Ranking débil por tarea y variante exacta, comparado con v0.16.1.
4. Métricas de decisión por separado; no interpretar ausencia de positivos predichos como éxito.
5. Coste de operaciones, estabilidad numérica y regresiones.

## Criterio de rechazo

Rechazar o investigar si la variación de compuerta no aparece, si el estado se vuelve inestable, si el ranking cae de forma consistente o si el cambio solo eleva la dispersión sin señal útil. Una mejora de ranking débil no demuestra comprensión humana.

## Límites

La comparación usa etiquetas débiles, no gold humana. El split de prueba es pequeño y solo representa tres idiomas en el test. No habilita promoción ni producción. Se requiere evaluación humana independiente y por obra antes de afirmar comprensión narrativa.
