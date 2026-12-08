# DATA-186 — adquisición de pares humanos OASST1 para ampliar idiomas faltantes

**Fecha:** 7 de diciembre de 2026  
**Área:** 2 — DATA-30 / corpus auxiliar de entrenamiento supervisado  
**Estado:** fuente fijada, parser, política, importador y pruebas implementados; adquisición real completada en CI #47949116584: 49.176 pares en 19/30 idiomas base. No se ejecutó entrenamiento neuronal.

## Motivo

La adquisición DATA-184 de Aya produjo 79.918 pares válidos en 26/30 idiomas base. En esa fuente faltan `cs`, `he`, `no` y `ro`; además, no acredita variantes regionales explícitas. OASST1 declara 35 idiomas y documenta mensajes en esos cuatro idiomas (los recuentos de la tarjeta son de todo el corpus, no del split train). Se incorpora como fuente auxiliar para medir si el split de entrenamiento cubre las brechas.

## Fuente y pin

- Repositorio: https://huggingface.co/datasets/OpenAssistant/oasst1
- Revisión fijada: `fdf72ae0827c1cda404aff25b6603abec9e3399b`.
- Archivo único permitido: `data/train-00000-of-00001-b42a775f407cee45.parquet`.
- Tamaño fijado: 39.516.251 bytes.
- SHA-256 fijado: `bbfadf5ed1278ba2208c837fdcad865adf65f5df55d80abadab2745db13fcb5e`.
- Filas declaradas en train: 84.437.
- Licencia declarada por el repositorio: Apache-2.0.
- La tarjeta describe 161.443 mensajes en 35 idiomas para el corpus general; el split Parquet train contiene 84.437 mensajes y validation 4.401. Solo se adquiere train.

## Emparejamiento y filtros

El Parquet proyecta solo `message_id`, `parent_id`, `text`, `role`, `lang`, `review_count`, `review_result`, `deleted`, `synthetic` y `rank`.

- Se reconstruye en memoria el enlace exacto entre un mensaje `prompter` y su hijo `assistant`.
- Ambos deben ser no eliminados y no sintéticos; el hijo assistant debe tener `review_result=true`; ambos deben compartir exactamente el mismo `lang`.
- `message_id` y `parent_id` son campos transitorios de join: no se escriben en los pares ni en los informes.
- `user_id`, fecha de creación, metadatos de árbol, etiquetas, puntuaciones Detoxify, emojis, nombre de modelo y split validation no se proyectan.
- Se conservan prompt y completion separados, review_count y rank opcional.
- Se filtran posibles emails/teléfonos y se rechazan pares incompletos, duplicados, excesivos o de idiomas fuera del catálogo.
- Los códigos exactos se asignan conservadoramente a los 30 idiomas base; `nb` puede caer en `no`, pero no se declara una variante regional validada por ello.

## Implementación

- `data/external-training-sources/registry.json`: registro de origen, revisión, tamaño, hash, licencia, split y reglas de privacidad.
- `scripts/external-training-source-policy.mjs`: aprobación específica del pin y exclusiones OASST1.
- `scripts/prepare-external-training-corpus.mjs`: parser de árboles a pares prompt/completion y preservación de rank/review count.
- `scripts/acquire-oasst1-dataset-training.mjs`: descarga/verificación Parquet, lectura proyectada, preparación y reporte privado.
- `tests/oasst1-dataset-intake.test.mjs`: pruebas de licencia, revisión, emparejamiento, privacidad, idiomas y rechazo de datos inválidos.
- Comando: `npm --prefix 2 run acquire:oasst1-dataset-training`.

## Uso y límites

OASST1 es Apache-2.0 y queda aprobado solo como material auxiliar de entrenamiento DATA-30 con atribución. El entrenador propio de perfiles de n-gramas de caracteres ahora valida cada par y conserva el límite de licencia/privacidad antes de crear un perfil estadístico provisional. Ese perfil no es un modelo neuronal ni aprende la relación semántica pregunta-respuesta. No se incorpora al inventario de escritos originales ni al producto. La política específica de RUNTIME-30 no admite Apache-2.0; por tanto, no se transfiere al motor neuronal RUNTIME-30. El workflow de entrenamiento privado y su recibo están añadidos y esperan CI.

## Validación real — workflow #47949116584

Informe agregado y cobertura conjunta: [DATA-184 + DATA-186](../reports/data184-data186-auxiliary-training-coverage-2026-12-07.json).

**Estado:** SUCCESS — 7 de diciembre de 2026. Descarga, lectura, preparación y limpieza privada completadas.

- Archivo train: 39.516.251 bytes; SHA-256 `bbfadf5ed1278ba2208c837fdcad865adf65f5df55d80abadab2745db13fcb5e` verificado.
- Revisión: `fdf72ae0827c1cda404aff25b6603abec9e3399b`.
- Filas leídas: 84.437.
- Pares supervisados preparados: **49.176**.
- Rechazos: 1.419; duplicados: 80.
- Idiomas base representados: **19/30**: ar, cs, da, de, en, es, fr, id, it, ja, ko, pl, pt, ru, th, tr, uk, vi, zh.
- Idiomas base ausentes en OASST1: bn, el, fa, he, hi, nl, no, ro, sv, ta, ur.
- La fuente general declara 35 idiomas, pero el split train fijado solo produjo 19 idiomas del catálogo del proyecto. Los cuatro huecos de Aya se reducen solo parcialmente: OASST1 aporta 7 pares cs; no aporta he/no/ro.
- Tags regionales explícitos: 1.022 documentos: `pt-BR` 708 y `uk-UA` 314. Esto no demuestra cobertura de las 97 variantes.
- Rechazos: 1.013 por idioma fuera del catálogo y 406 por posibles emails/teléfonos; PII labels positivas se filtraron de forma transitoria.
- `user_id` no se leyó; `message_id`/`parent_id` solo se usaron para reconstruir pares en memoria y no se persistieron; labels se descartaron tras el filtro. Validation, spam y prompt-only exports no se adquirieron.
- El job terminó SUCCESS y eliminó el staging privado. No se publicó texto, pares ni artefactos.

**Cobertura combinada DATA-184 + DATA-186:** la unión de idiomas base representados pasa a **27/30**; siguen faltando **he, no y ro**. Esta unión es solo cobertura de pares auxiliares preparados, no cobertura de originales DATA-30 ni entrenamiento neuronal. Los dos tags regionales explícitos son pt-BR y uk-UA; no se afirma 97/97.

## Validación y próximos pasos

1. Adquirir fuentes autorizadas adicionales para he, no y ro, con etiquetas exactas y revisión de derechos.
2. Medir por separado calidad, duplicación, balance y contaminación entre Aya y OASST1 antes de combinar los lotes.
3. Desarrollar un consumidor supervisado en un motor autorizado para Apache-2.0; RUNTIME-30 sigue excluido mientras no cambie su política.
4. No contar los pares como entrenamiento ejecutado hasta que exista un recibo de entrenamiento con ejemplos consumidos, checkpoint y evaluación holdout.

## Evidencia oficial

- Tarjeta y licencia: https://huggingface.co/datasets/OpenAssistant/oasst1/blob/fdf72ae0827c1cda404aff25b6603abec9e3399b/README.md
- Archivo train: https://huggingface.co/datasets/OpenAssistant/oasst1/blob/fdf72ae0827c1cda404aff25b6603abec9e3399b/data/train-00000-of-00001-b42a775f407cee45.parquet
- SHA-256 y tamaño LFS: https://huggingface.co/datasets/OpenAssistant/oasst1/raw/main/data/train-00000-of-00001-b42a775f407cee45.parquet
