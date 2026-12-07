# DATA-186 — adquisición de pares humanos OASST1 para ampliar idiomas faltantes

**Fecha:** 7 de diciembre de 2026  
**Área:** 2 — DATA-30 / corpus auxiliar de entrenamiento supervisado  
**Estado:** fuente fijada, parser, política, importador y pruebas añadidos; descarga y preparación reales pendientes del job privado de CI.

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

OASST1 es Apache-2.0 y queda aprobado solo como material auxiliar de entrenamiento DATA-30 con atribución. No se incorpora al inventario de escritos originales ni al producto. La política específica de RUNTIME-30 no admite actualmente Apache-2.0; por tanto, no se transfiere al motor neuronal RUNTIME-30 ni se afirma que el motor haya aprendido de OASST1. La salida privada no es un checkpoint ni prueba de entrenamiento.

## Validación y próximos pasos

1. Ejecutar el job privado de adquisición activado por la PR; verificar SHA, tamaño, filas, parejas, cobertura por idioma y filtros.
2. Comparar los idiomas reales de OASST1 con los cuatro huecos de Aya; no inferir presencia a partir de la tarjeta general.
3. Si OASST1 cubre los cuatro idiomas, mantener los pares en staging auxiliar privado y medir la cobertura combinada por idioma sin mezclar datasets ni licencias.
4. Desarrollar un consumidor supervisado en un motor autorizado para Apache-2.0; RUNTIME-30 sigue excluido mientras no cambie su política.
5. No contar los pares como entrenamiento ejecutado hasta que exista un recibo de entrenamiento con ejemplos consumidos, checkpoint y evaluación holdout.

## Evidencia oficial

- Tarjeta y licencia: https://huggingface.co/datasets/OpenAssistant/oasst1/blob/fdf72ae0827c1cda404aff25b6603abec9e3399b/README.md
- Archivo train: https://huggingface.co/datasets/OpenAssistant/oasst1/blob/fdf72ae0827c1cda404aff25b6603abec9e3399b/data/train-00000-of-00001-b42a775f407cee45.parquet
- SHA-256 y tamaño LFS: https://huggingface.co/datasets/OpenAssistant/oasst1/raw/main/data/train-00000-of-00001-b42a775f407cee45.parquet
