# DATA-215 — aumentar capacidad del generador y probar las 97 variantes

**Fecha:** 8 de diciembre de 2026  
**Área:** 2 — generador neuronal autoregresivo  
**Estado:** ajuste de entrenamiento y cobertura de generación añadidos; CI pendiente.

## Evidencia de la ejecución DATA-211

La ejecución `48100243225` usó vocabulario proporcional de 2.048 tokens:
- 16.000 muestras y 2 épocas.
- Embedding 8, hidden 16, contexto 8.
- Cobertura OOV ponderada por frecuencia: chino 73,3%, japonés 90,8%, coreano 83,5%.
- Cobertura de caracteres únicos: chino 38,7%, japonés 73,6%, coreano 38,5%.
- Evaluación de 5.000 muestras: cross-entropy 3,9476; perplexity 51,81; next-character accuracy 20,42%.

El vocabulario redujo sustancialmente los caracteres desconocidos, pero la salida de 2.048 clases no convergió suficientemente en dos épocas. Además, el smoke test de generación solo ejercitaba español, inglés, árabe y japonés, aunque la evaluación cubría 30 idiomas y 97 variantes.

## Correcciones

1. Actualiza el generador a versión `0.3.0`.
2. Aumenta embedding de 8 a 12 y hidden de 16 a 24.
3. Entrena tres épocas y hasta 20.000 muestras, con learning rate 0,02; conserva vocabulario 2.048 y contexto 8.
4. Añade `evaluateNeuralCharacterGenerationCoverage`, que genera una prueba determinista por cada idioma base y cada tag exacto.
5. El reporte privado incluye `generationChecksByLanguage` (30) y `generationChecksByVariant` (97), con solo booleanos y conteos; no guarda prompts ni textos generados.
6. El entrenamiento falla si alguna de las 30/97 pruebas no encuentra datos o no produce salida.

## Evaluación y privacidad

Los corpus externos permanecen train-only. DATA-77 test sigue reservado para evaluación. El informe OOV y las pruebas de generación no publican contenido textual. La mejora solo se considera válida si la siguiente ejecución reduce loss/perplexity o mejora next-character accuracy sin degradar la cobertura Unicode.
