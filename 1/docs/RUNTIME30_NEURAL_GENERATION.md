# RUNTIME-30 — decodificación neuronal autoregresiva acotada

**Fecha:** 7 de diciembre de 2026  
**Área:** 1 / RUNTIME-30  
**Estado:** implementación propuesta en rama independiente; validación CI pendiente.

## Implementación

Se añade `generateRuntime30NeuralText`, que reutiliza el checkpoint propio de predicción de siguiente punto de código y ejecuta un bucle autoregresivo acotado.

- Decodificación greedy determinista (`temperature=0`) o muestreo top-K con PRNG reproducible por semilla.
- Límite estricto entre 1 y 4.096 puntos de código nuevos.
- Verificación de tag exacto: no permite fallback de una variante regional no entrenada al idioma base.
- El token desconocido de vocabulario (<unk>, expuesto como U+FFFD por el predictor actual) se excluye de la salida.
- Informa motivo de finalización, estrategia, semilla y tag utilizado.

## Pruebas

- Generación acotada desde un checkpoint neuronal entrenado durante la prueba.
- Reproducibilidad del muestreo con semilla idéntica.
- Rechazo de una variante no entrenada.
- Validación de contexto, presupuestos, temperatura y semilla.

## Límites explícitos

El modelo actual predice el siguiente punto de código y no tiene cabeza de fin de secuencia. Esta API demuestra decodificación autoregresiva funcional, no un generador lingüístico completo: no garantiza gramática, significado, veracidad ni fluidez literaria. El entrenamiento de la prueba es fixture sintético y no se cuenta como corpus real ni como entrenamiento de producción.
