# DATA-253 — Entrenamiento experimental activo en los 30 idiomas

**Fecha:** 2026-12-08  
**Rama:** `fix/data30-source-artifact-readiness-wait-20261208`  
**Objetivo:** impedir que la cobertura parcial de una fuente externa se convierta en una espera que deje sin entrenamiento a los demás idiomas.

## Decisión y corrección

Se añade un flujo independiente que no espera a Tatoeba, Wikidata, UN ni PleIAs. Prepara el corpus original asistido por IA que el proyecto ya mantiene y entrena el motor compartido con cobertura comprobada de **30/30 idiomas base y 97/97 tags exactos**. La preparación separa desarrollo, validación y prueba por documento antes de derivar ejemplos.

El flujo usa siete objetivos que el corpus actual puede supervisar de forma explícita:
- reconocimiento del idioma (etiqueta de metadatos);
- clasificación de variante exacta (etiqueta de metadatos);
- reconstrucción de palabra enmascarada (proxy débil);
- recuperación de orden de palabras (proxy débil);
- contexto de oraciones adyacentes (proxy limitado);
- recuperación de fragmentos tipo cloze (proxy, no comprensión gold);
- continuación autoregresiva (proxy de generación).

**Semántica y traducción permanecen bloqueadas** en este piloto: no se fabrican etiquetas ni pares paralelos para aparentar entrenamiento real en esas capacidades.

## Cambios técnicos

1. Se agrega `.github/workflows/data30-all-30-languages-proxy-pretraining.yml`, que ejecuta pruebas, prepara los 1.940 documentos originales del proyecto, verifica las 97 etiquetas y entrena un modelo compartido sin esperar a los cinco flujos de corpus externo.
2. El entrenamiento exige `--require-all-tags`; el checkpoint debe registrar 30 idiomas base, 97 tags, siete objetivos activos y las dos capacidades bloqueadas.
3. Se añade el indicador CLI `--training-data-is-synthetic` al motor para que el checkpoint marque expresamente `trainingDataIsSynthetic=true`. Los proxies también quedan identificados.
4. El checkpoint y los informes se publican como artefacto temporal de GitHub Actions; el workspace local privado se elimina al terminar.

## Interpretación correcta

Este es un **entrenamiento experimental real del código y los parámetros del motor** con datos originales sintéticos del proyecto. No es entrenamiento con 30 corpus humanos auténticos, no valida competencia lingüística, no equivale a 30/30 cobertura de corpus externo y no habilita afirmaciones de comprensión. La validación y el test usan documentos retenidos, pero al ser del mismo corpus sintético no sustituyen evaluación independiente por hablantes nativos.

La adquisición PD/CC0 externa sigue ejecutándose por separado y debe enriquecer progresivamente cada idioma. La cobertura de una fuente (por ejemplo, 20/30 en Tatoeba) nunca se debe confundir con la cobertura total del proyecto.

## Evidencia pendiente

- Ejecución satisfactoria del workflow en GitHub Actions.
- Checkpoint publicado con `observedBaseLanguages=30`, `observedTrainingTags=97`, `trainingDataIsSynthetic=true` y siete objetivos activos.
- Auditoría posterior del tamaño y distribución por idioma/tarea.
- Incorporación progresiva de corpus externos PD/CC0 auténticos, sin sustituir ni mezclar silenciosamente su procedencia.

## Próximos pasos

1. Ejecutar y revisar el nuevo piloto de 30 idiomas.
2. Repetir las auditorías de Tatoeba, Wikidata Lexemes y tags BCP-47 al terminar sus adquisiciones en curso.
3. Añadir corpus narrativos PD/CC0 para los idiomas con menor material; mantener métricas por idioma, fuente, tarea, longitud y split.
4. Desarrollar objetivos específicos y supervisión verificable para semántica y traducción.
5. Entrenar y evaluar de nuevo cuando haya material auténtico suficiente, sin contar datos sintéticos como corpus humano.
