# DATA-30 — endurecimiento de la puerta de entrenamiento externo v1.5

Fecha: 2026-12-13

## Hallazgo

La verificación del workflow `.github/workflows/comprension30-external-narrative-training.yml` comprobaba que el candidato externo v1.5 existiera y que incluyera métricas de calibración para 97 variantes. No exigía explícitamente que el campo `robustCalibration.robustEligible` fuera `true`. Por ello, una ejecución podía publicar como satisfactoria la etapa de verificación aun cuando el candidato estuviera presente pero hubiera fallado los umbrales de regresión.

## Corrección implementada en esta rama

Se agregó `2/scripts/verify-external-v1-5-training-report.mjs`, que rechaza el informe salvo que:

- exista exactamente un candidato `family-balanced-external-feed-external-ceiling-v1.5`;
- el límite de muestras externas por idioma sea 64;
- la calibración compare exactamente 97 variantes y declare `robustEligible: true`;
- el número de variantes regresivas sea entero y no supere 19 de 97;
- la regresión máxima por variante no supere 0,25;
- la pérdida de entropía cruzada del peor decil no exceda la referencia en más de 0,1;
- la variación de exactitud macro del siguiente carácter no sea inferior a -0,01;
- existan métricas held-out independientes para el candidato, con muestras válidas y cobertura de las 97 variantes.

El workflow invoca ahora esta verificación antes de publicar el informe agregado y repite la condición `robustEligible === true` en su propia puerta de aceptación.

## Pruebas añadidas

`2/tests/verify-external-v1-5-training-report.test.mjs` cubre:
- aceptación de un informe válido;
- rechazo cuando la robustez falla;
- rechazo de cobertura de calibración inferior a 97 variantes;
- rechazo de cobertura held-out inferior a 97 variantes;
- rechazo de un número excesivo de regresiones.

Estas pruebas forman parte del descubrimiento automático de `2/scripts/run-project-tests.mjs`, que ejecuta los archivos `.test.mjs` del área 2.

## Límites y estado

Esta corrección endurece la aceptación; no modifica pesos, corpus, muestras ni resultados de entrenamiento. No declara que v1.5 haya mejorado el modelo. La ejecución externa `49093989905` seguía en entrenamiento cuando se inició esta corrección y no debe considerarse validada por este cambio.

La rama se mantiene separada de `data30/external-dose-capped-v1-4` para no alterar ni cancelar el entrenamiento activo. La validación final requiere que CI ejecute las pruebas y una nueva ejecución de entrenamiento con el control reforzado. No se fusiona ni se promueve ningún candidato sin esos resultados.

## Resultado de CI de la primera iteración

La primera ejecución de la suite encontró un defecto en el fixture de prueba: el objeto de variantes de calibración y el de held-out compartían la misma referencia, de modo que la prueba de ausencia de una variante modificaba ambos conjuntos. Se corrigió el fixture creando copias independientes. La primera pasada ejecutó 1.521 pruebas: 1.520 correctas y una fallida por esa expectativa del fixture, no por el verificador. La nueva revisión debe volver a ejecutar la suite completa antes de aceptar el cambio.

## Control adicional de procedencia y consumo efectivo

En la auditoría del serializador del entrenador se confirmó que cada candidato publica `trainingSamplesBySource`, mientras que el informe agregado publica `externalUniqueTextDocuments`. Se amplió la puerta para impedir que la mera adquisición se confunda con aprendizaje: el candidato v1.5 debe mostrar muestras efectivamente consumidas de Tatoeba CC0, Wikisource y AI4Bharat IndicCorp; además, el informe debe acreditar documentos externos de Wikisource admitidos. Se añadieron dos pruebas negativas para la ausencia de documentos Wikisource y para una fuente admitida que no llega al entrenamiento.

Esto no afirma que el entrenamiento activo ya haya usado esas fuentes. Lo exige como condición de aceptación de la nueva ejecución.

La suite negativa se amplió también para los límites de regresión máxima, peor decil, exactitud macro y consumo efectivo de IndicCorp/Tatoeba. El CI de esta revisión debe volver a ejecutar las suites completas del área 2 y las integraciones.

## Reejecución de CI tras corregir el fixture

La ejecución sobre el commit intermedio `807ddb3` falló en cinco pruebas porque el fixture todavía no contenía los campos `externalUniqueTextDocuments` y `trainingSamplesBySource` que introdujo el verificador. El fixture actualizado se incorporó después y las 12 pruebas específicas se ejecutaron localmente con Node.js 22: 12 correctas, 0 fallidas. Esta evidencia local no sustituye al CI de GitHub; se requiere una ejecución nueva sobre el head actualizado de la rama.

## Límite de activación del entrenamiento externo en este PR

El workflow de entrenamiento externo se activa para `pull_request` cuando la rama base es `main`. Este PR #778 tiene como base la rama de trabajo `data30/external-dose-capped-v1-4`, por lo que su CI de integración valida build y suites, pero no ejecuta por sí solo el entrenamiento externo. La ejecución externa `49093989905` pertenece al flujo previo de PR #773 y todavía no había terminado en la última consulta. No se atribuye a ella la validación de este nuevo verificador. Para probar la puerta sobre entrenamiento real, los cambios deben incorporarse a la rama del PR #773 o ejecutarse en una revisión cuya base sea `main`; no se realiza esa integración automáticamente para evitar fusionar cambios sin autorización explícita.
