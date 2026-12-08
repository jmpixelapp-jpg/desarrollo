# DATA-204 — ampliación del contexto autoregresivo neuronal

**Fecha:** 8 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Rama:** `data30/generative-context-window-8-20261208`  
**Estado:** implementación y pruebas añadidas; validación CI pendiente.

## Problema que se corrige

El generador autoregresivo DATA-198 condicionaba el siguiente carácter a solo los dos caracteres inmediatamente anteriores. Esa ventana limita la información local disponible para aprender patrones ortográficos, secuencias de grafemas y regularidades de palabras. No es una arquitectura suficiente para afirmar comprensión semántica.

## Implementación DATA-204

- Amplía la entrada de contexto de 2 a **8 puntos de código Unicode**.
- Cada posición de contexto tiene su embedding y contribuye a la capa oculta tanh; se retropropagan gradientes a los embeddings de todas las posiciones.
- El contexto se rellena por la izquierda con BOS y se actualiza de forma deslizante durante la generación.
- Mantiene la reserva de muestras round-robin por par idioma/variante, la reserva de vocabulario por idioma y la separación de test por obra.
- Conserva vocabulario máximo 512, embedding 8, hidden 16, 2 épocas, presupuesto de 16.000 contextos y semilla fija para que el experimento aísle el cambio de ventana.
- El checkpoint cambia a versión 0.2.0 y arquitectura `unicode-eight-character-context-embedding-tanh-softmax-autoregressive-v2`; el reporte registra `contextLength`.

## Pruebas añadidas

- Verifica arquitectura y dimensiones de pesos para la ventana 8.
- Entrena una variante con ventana 12 y verifica las dimensiones y la generación.
- Rechaza tamaños de contexto fuera del intervalo permitido.
- Mantiene pruebas Unicode, evaluación holdout, balance por locale y compatibilidad con frases CC0 cortas.

## Datos y derechos

No se descargan nuevas fuentes en este cambio. El workflow de entrenamiento existente sigue verificando el snapshot Tatoeba CC0-1.0 fijado y el paquete Wikisource con revisión de derechos por obra, licencia de transcripción y procedencia. Las fuentes externas continúan train-only; el test DATA-77 permanece reservado. Los textos y checkpoints se mantienen en staging privado efímero.

## Validación y criterio de comparación

La prueba unitaria nueva se ejecuta en la integración de Área 2–3. El workflow de entrenamiento generativo se dispara al integrar los cambios de modelo/entrenador en `main`. La comparación debe contrastar con DATA-198 bajo el mismo snapshot de datos, semilla, límite de muestras y test reservado:
- loss por época;
- cross-entropy y perplexity globales;
- exactitud del siguiente carácter;
- macro-métricas por 30 idiomas y 97 variantes;
- tasa de objetivos UNK y cobertura efectiva del vocabulario.

No se declara mejora hasta comparar resultados. El modelo sigue siendo un predictor de caracteres experimental: ampliar el contexto no demuestra comprensión, razonamiento, fluidez ni competencia nativa.
