# DATA-254 — balanceo inverso de clases en cabezas de idioma

Fecha: 2026-12-07  
Rama: `feat/data30-free-generation-evaluation-20261207`

## Problema que aborda

El piloto Tatoeba CC0 previo mostró colapso del clasificador de idioma hacia una etiqueta predominante (accuracy de prueba 13,95% con 20 idiomas observados). El conjunto de entrenamiento multilingüe puede tener frecuencias desiguales por etiqueta; la pérdida categórica sin ponderación deja que las clases mayoritarias dominen el gradiente.

## Cambio implementado

Commits:
- Motor: `fdc0eb491eb0ebf7829ad17a72198a0fdd5fa278`
- Prueba: `cc57f7466715102c5211d9c46dfc215369f814ec`

Para las tareas clasificatorias `language-recognition` y `regional-variant`:
- Cuenta las frecuencias observadas de cada etiqueta en el conjunto de entrenamiento.
- Calcula peso inverso normalizado por clase: (N/(K n_c)), donde N es el total de ejemplos clasificatorios, K el número de clases y n_c la frecuencia de la clase.
- Aplica ese peso a la pérdida y al gradiente de la muestra.
- Expone conteos y pesos en los metadatos del checkpoint para facilitar auditoría.
- No cambia las métricas de evaluación held-out ni utiliza las etiquetas de dev/test para ajustar el entrenamiento.

La prueba añade un caso deliberadamente desbalanceado (3 ejemplos de español frente a 1 de inglés) y comprueba los pesos calculados, además de conservar las pruebas de cabezales de clasificación.

## Límites y validación pendiente

El balanceo no garantiza que desaparezca el colapso: el modelo sigue siendo pequeño, los datos de entrada pueden no ser representativos y el piloto original usa supervisión débil. Se debe comparar en el mismo split de prueba:
- accuracy y macro-F1 por idioma,
- matriz de confusión y predicción mayoritaria,
- estabilidad con varias semillas,
- resultados por tag regional exacto.

La modificación sólo se considera eficaz si el nuevo entrenamiento mejora macro-F1 sin degradar de forma inaceptable las clases minoritarias o la calibración. No se declara ninguna mejora de competencia hasta que terminen las pruebas y el entrenamiento real.

## Próximos pasos paralelos

1. Ejecutar suite completa de Área 2 e integraciones tras estos commits.
2. Obtener una ejecución no cancelada del piloto ELTeC-rom/MOT/Tamil y auditar manifiestos de licencia/procedencia y particiones.
3. Reentrenar y comparar con el piloto Tatoeba anterior usando idénticos splits y métricas.
4. Continuar corpus para los idiomas base que faltan y los tags regionales realmente documentados.
5. Mantener evaluación semántica independiente: el balanceo del clasificador no constituye comprensión ni razonamiento.
