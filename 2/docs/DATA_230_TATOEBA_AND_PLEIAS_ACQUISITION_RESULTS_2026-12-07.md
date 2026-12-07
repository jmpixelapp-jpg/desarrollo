# DATA-230 — auditoría de artefactos Tatoeba CC0 y PleIAs PD

**Fecha de ejecución:** 2026-12-07  
**Rama:** `work/data30-neural-engine-main-20261206`  
**PR:** https://github.com/jmpixelapp-jpg/desarrollo/pull/395

## Tatoeba CC0: adquisición real y artefacto auditado

Workflow: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47757931192  
Artifact ID: `16032188031`  
Nombre: `data30-tatoeba-cc0-original-sentences-47757931192`

El ZIP del artefacto fue descargado y su `ACQUISITION-MANIFEST.json` inspeccionado. Evidencia:
- Fuente: export oficial `sentences_CC0.tar.bz2`.
- Derechos: CC0-1.0, limitado a oraciones originales.
- SHA-256 del archivo fuente: `483274b89de5ffde1c82cfbb97ffed41cbd9372effaf2cb12ca57334e41e0537`.
- Filas fuente: 562.315.
- Oraciones originales aceptadas: **86.963**.
- Rechazadas: 12; duplicadas: 0.
- Idiomas base representados: **20/30**.
- Tags base ausentes: `el, fa, id, ko, ro, ta, th, tr, ur, vi`.
- Ejemplos JSONL: train 295.329, dev 16.912, test 16.409.
- Hashes por split presentes en el manifiesto.
- Tareas: reconocimiento de idioma con etiqueta ISO 639-3 de la fuente; sintaxis débil por permutación; cloze; continuación; contexto intraoracional.
- No incluye traducciones, audio, ni metadatos de colaboradores. No infiere variantes regionales.

Distribución de frases por idioma es muy desigual: inglés 41.516, ruso 23.135, francés 14.202, bengalí 7.151; varios idiomas tienen solo una o pocas decenas. No usar el número global como indicador de cobertura equilibrada. Los ejemplos de sintaxis/cloze/continuación/contexto son machine-derived y no gold.

## PleIAs PD/CC0: adquisición real y artefacto auditado

Workflow: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47757931146  
Artifact ID: `16032283905`  
Nombre: `data30-pleias-pd-cc0-task-examples-47757931146`

El ZIP y el manifiesto fueron inspeccionados. Evidencia:
- Dataset: `PleIAs/common_corpus`.
- Revisión fijada y verificada antes/después: `307910e4c5d040d6f318e6edf2a2b97849155771`.
- Shard: `common_corpus_8/subset_72_10.parquet`.
- SHA-256 completo: `ca6e32a445a4004f246ce03a8d2cc4a64573ed4fb1da7512af822ee92b620055`.
- Filas escaneadas: 46.374.
- Documentos aceptados con derechos individuales: **18**, todos declarados Public Domain; 0 CC0 en este shard.
- Idioma: alemán (`de`) únicamente; ningún tag regional exacto.
- Ejemplos en train/dev/test separados por documento.
- Clasificación de idioma proviene de metadatos; sintaxis, contexto, cloze y generación son proxies débiles.
- Ninguna anotación gold afirmada.

## Implicaciones para el motor

1. Ambos artefactos son adquisiciones válidas para objetivos limitados, pero su cobertura no alcanza 30 idiomas ni 97 variantes.
2. Tatoeba ofrece buena cantidad de ejemplos, pero su distribución es muy sesgada y 10 idiomas base faltan.
3. PleIAs aporta documentos largos de un idioma en este shard; no es base para afirmar cobertura multilingüe.
4. Tatoeba no aporta pares paralelos y PleIAs no aporta anotaciones semánticas expertas; traducción y semántica no se pueden entrenar con etiquetas inventadas.
5. El nuevo motor tiene cabezas clasificadoras dedicadas para idioma base y tag regional; no se debe alimentar regional-variant desde fuentes que no aportan tag regional exacto.
6. Antes de entrenamiento conjunto, el constructor debe validar la procedencia por documento, splits, balance por idioma/tarea y compatibilidad del esquema.

## Estado de CI al cerrar esta auditoría

- Tatoeba: SUCCESS, adquisición y publicación completadas.
- PleIAs: SUCCESS, adquisición y publicación completadas.
- Validación estricta del motor y tests de nuevas cabezas: pendiente.
- Adquisición y entrenamiento de clásicos CC0: pendiente.
- Entrenamiento mixto nueve objetivos: pendiente; sigue sujeto a la puerta de supervisión real para las nueve tareas.
- Scan metadata-only PleIAs: en ejecución al consultar.

## Próximos pasos

1. Conseguir fuentes PD/CC0 adicionales para los 10 idiomas base ausentes y para los tags regionales exactos.
2. Buscar y verificar documentos narrativos largos en idiomas de baja cobertura.
3. Mejorar balance sin duplicar artificialmente filas; registrar métricas por locale.
4. Validar las nuevas cabezas clasificadoras y añadir macro-F1, matriz de confusión y evaluación retenida por documento.
5. No iniciar ni declarar entrenamiento de nueve tareas hasta que las nueve tareas tengan ejemplos válidos y una fuente/supervisión defendible.
