# DATA-205 — Validación estricta del CSV de StorySparkQA

**Estado:** parser endurecido y pruebas de regresión añadidas en `2/`. La validación de integridad del dataset y su estado de adjudicación independiente no cambian.

## Problema corregido

El lector CSV de la muestra StorySparkQA ya respetaba comillas escapadas y campos multilínea, pero aceptaba dos formas de corrupción silenciosa: comillas dentro de campos no entrecomillados y caracteres arbitrarios después de una comilla de cierre. Esos casos podían alterar la interpretación de una pregunta, respuesta o sección sin producir un error de parseo.

## Cambio implementado

El parser ahora mantiene explícitamente el estado de inicio de campo y cierre de comillas. Rechaza:
- una comilla que aparece después de contenido en un campo no entrecomillado;
- cualquier carácter distinto de coma o fin de registro después de cerrar un campo entrecomillado;
- campos que terminan con comillas sin cerrar.

Conserva las comillas dobles escapadas, los saltos de línea dentro de campos entrecomillados y los finales de registro CRLF. Rechaza retornos de carro aislados y exige que un CR posterior a un campo entrecomillado forme parte de CRLF. La validación existente de cabeceras, columnas, metadatos, hashes Git y conteos se mantiene.

## Pruebas

Se añadieron casos de regresión para cada corrupción rechazada, retornos de carro aislados, CRLF después de campos entrecomillados y un caso positivo que combina comillas escapadas, texto multilínea y CRLF. Son pruebas del parser sobre fixtures; no son nuevas anotaciones narrativas ni datos de entrenamiento.

## Límites

El cambio no adjudica la corrección semántica de las 19 QA, no alinea automáticamente conceptos con spans de evidencia, no amplía cobertura lingüística y no conecta StorySparkQA al optimizador neuronal. El estado de revisión independiente de los 19 pares continúa pendiente. No declarar el conjunto como gold interno ni como prueba de comprensión hasta completar esa adjudicación y una evaluación de modelo sobre historias no vistas.
