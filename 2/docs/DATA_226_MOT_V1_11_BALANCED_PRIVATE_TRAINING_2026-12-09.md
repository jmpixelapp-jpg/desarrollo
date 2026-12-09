# DATA-226 — MOT v1.11: adquisición privada y entrenamiento equilibrado

Fecha: 2026-12-09  
Área: DATA-30, carpeta 2  
Rama: `data30/neural-vocabulary-language-floor-20261209`  
PR: [#646](https://github.com/jmpixelapp-jpg/desarrollo/pull/646)

## Objetivo

Ampliar el entrenamiento autoregresivo real en ocho idiomas que tenían menor cobertura en la combinación anterior: griego (`el`), persa (`fa`), indonesio (`id`), coreano (`ko`), tailandés (`th`), turco (`tr`), urdu (`ur`) y vietnamita (`vi`). MOT v1.11 publica archivos separados por sitio e idioma; el README declara que el material fuente procede de Voice of America, que las obras fuente son de dominio público y que la colección se distribuye bajo CC BY 4.0. Se conserva la cita LREC 2022 y la atribución por artículo.

Fuentes:
- Repositorio y descripción oficial: https://github.com/bltlab/mot
- Release fijada: https://github.com/bltlab/mot/releases/tag/v1.11
- Artículo: https://aclanthology.org/2022.lrec-1.224/

## Implementación

- `scripts/mot-neural-corpus-adapter.mjs`: valida la release fijada, los ocho archivos seleccionados, el idioma de sitio y detección, URL HTTPS del dominio VOA correspondiente, contenido de tipo `article`, longitud, autoría, hash, duplicados y atribución.
- `scripts/acquire-mot-v1.11-training-corpus.mjs`: consulta metadatos de release, valida ID/nombre/tamaño de cada asset, descarga los archivos, calcula SHA-256 y examina los tar.gz en modo lectura sin extraer archivos al sistema. Rechaza rutas inseguras y miembros no regulares; no publica textos fuente.
- Se toma una muestra determinista de candidatos por archivo y se prepara un máximo fijo de **96 documentos por idioma** (768 total) para evitar que los idiomas con más volumen dominen esta primera ablación.
- El preparado y los archivos se mantienen fuera del repositorio en staging privado y se eliminan al terminar el workflow.
- El entrenador valida el recibo agregado y cada registro, incluyendo derechos, atribución, idioma, partición train-only e integridad SHA-256.
- Se añadieron pruebas automatizadas para derechos, atribución, dominio de origen, idioma, registros no-artículo, longitud y deduplicación.

## Límites de derechos y uso

La licencia CC BY 4.0 de la colección no se confunde con los derechos de cada obra. La declaración de dominio público corresponde a la fuente según la documentación de MOT. Se retienen autores, título, URL original, cita y atribución. Los datos externos solo entran en entrenamiento; no se usan como validación, holdout, gold humano ni corpus original del proyecto. Los ocho idiomas se representan con sus tags base; esta incorporación no demuestra cobertura de las 97 variantes regionales.

## Integración y validación

El workflow `.github/workflows/area2-autoregressive-neural-lm-smoke.yml` ejecuta los tests del adaptador, descarga los ocho assets, verifica hashes/tamaños/licencia y exige 8 × 96 documentos antes de ejecutar el entrenador. El informe final debe declarar 768 documentos MOT, ocho idiomas y CC BY 4.0, junto con Tatoeba y Wikisource, sin incluir texto fuente.

**Estado al registrar esta documentación:** implementación y gates añadidos al branch; adquisición, preparación y entrenamiento MOT todavía pendientes de una ejecución CI completada con éxito. No se contabilizan los 768 documentos como entrenados hasta que el recibo y el informe del modelo lo confirmen.

## Próximos pasos

1. Corregir cualquier fallo real del test del adaptador o del lector seguro de tar.
2. Completar la adquisición MOT y confirmar los 768 registros equilibrados.
3. Comparar el modelo con el mismo seed, las mismas particiones y los mismos hiperparámetros, manteniendo el holdout intacto.
4. Evaluar cambios por idioma y por variante; no aceptar una mejora global si perjudica de forma marcada a idiomas concretos.
5. Investigar fuentes compatibles adicionales para rumano y tamil, que no están cubiertos por los ocho archivos MOT seleccionados.
6. Actualizar los indicadores y bitácora con cifras observadas, no estimadas.

## Métricas de aceptación

- Release ID `217453338`, tag `v1.11`.
- Ocho assets con IDs y tamaños fijados en el adaptador; SHA-256 calculado durante cada descarga.
- 96 documentos válidos por cada uno de los ocho idiomas.
- 768 documentos totales, todos `train`.
- 0 audio, vídeo o fotografías.
- 0 archivos extraídos fuera del staging privado; 0 texto fuente publicado.
- 30 idiomas y 97 variantes siguen cubiertos por las particiones originales de calibración y evaluación, no por inferencia de que MOT incluya todas las variantes.
- `humanGold=false` y `productionEligible=false` se mantienen.
