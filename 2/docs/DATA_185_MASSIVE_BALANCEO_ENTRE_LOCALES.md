# DATA-185 — balanceo de entrenamiento MASSIVE por locale

**Fecha:** 2026-12-08  
**Área:** DATA-30 / motor neuronal auxiliar  
**Estado:** implementado en `main`; pendiente de validación completa del nuevo run CI.

## Problema abordado

El entrenamiento auxiliar MASSIVE ya ponderaba clases de intención poco frecuentes, pero todas las muestras de los locales tenían el mismo peso relativo dentro de cada clase. En un corpus multilingüe desbalanceado, los locales con más filas podían dominar las actualizaciones del modelo.

## Cambio

- Se cuentan ejemplos de entrenamiento por locale exacto, exclusivamente en la partición train.
- Se derivan pesos inversamente proporcionales a la raíz cuadrada del soporte del locale.
- Los pesos están normalizados a media 1 y limitados a un máximo de 4.
- Cada actualización usa el producto del peso de clase y el peso del locale.
- El informe de entrenamiento registra `localeSampleWeights` por etiqueta exacta.
- CI comprueba que estén presentes los 29 pesos y que sean finitos, positivos y no superiores a 4.

Los pesos se calculan sin consultar validation ni test. La calibración posterior y el test holdout mantienen sus límites previos.

## Pruebas

Se añadieron pruebas deterministas para confirmar que:
- los locales de menor soporte reciben mayor peso;
- la media de los pesos es 1;
- los resultados son reproducibles;
- los conteos vacíos o con cero se rechazan.

## Baseline real anterior a la ponderación por locale

La ejecución completa `48046668461` terminó correctamente antes de incorporar este cambio de ponderación:
- 479.109 registros adquiridos desde el archivo público oficial.
- 333.906 ejemplos usados en train.
- 29 locales / 28 idiomas base.
- Validation accuracy: 0,42575.
- Test accuracy: 0,43439.
- Test macro-F1: 0,39302.
- Baseline de clase mayoritaria: accuracy 0,07028 y macro-F1 0,00223.

El clasificador supera claramente el baseline trivial, pero su accuracy de test sigue siendo moderada y no demuestra comprensión general. El nuevo run con balanceo por locale está en ejecución; sus métricas deben compararse contra este baseline antes de afirmar una mejora.

## Resultado de la ejecución con balanceo

El run `48047780656` completó adquisición, entrenamiento, verificación y publicación del artefacto agregado:
- 333.906 ejemplos de train y 86.246 de test.
- 29 pesos de locale presentes, todos iguales a 1.
- Test accuracy: 0,434385.
- Test macro-F1: 0,393017.
- 28 matrices agregadas por idioma base.

La inspección confirma que MASSIVE ya distribuye de forma uniforme el soporte de train entre los 29 locales; por eso el nuevo ponderador no alteró las métricas frente al baseline anterior. Su valor es prevenir dominancia de locales si se integran futuras fuentes desbalanceadas. La primera ejecución falló únicamente porque el informe no serializaba los pesos nuevos; se añadió `localeSampleWeights` al informe, se repitió entrenamiento y la ejecución posterior pasó todas las verificaciones.

## Alcance y límites

Esto mejora la distribución de gradientes del clasificador MASSIVE; no agrega idiomas al corpus, no crea variantes regionales nuevas y no demuestra comprensión ni generación general. MASSIVE sigue limitado a 29 locales de 28 idiomas base. El informe debe confirmar que todos los locales están presentes y el test debe compararse con el baseline antes de juzgar el resultado.

## Ejecución

El workflow `.github/workflows/area2-massive-1.1-public-acquisition.yml` ejecuta las pruebas, descarga el corpus público oficial, entrena con train real y verifica métricas de test por locale e idioma base, además de los pesos nuevos. Los datos textuales y el modelo permanecen en staging privado del runner; el repositorio público recibe únicamente código y documentación.
