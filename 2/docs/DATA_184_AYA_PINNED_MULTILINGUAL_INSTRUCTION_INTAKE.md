# DATA-184 — adquisición fijada de Aya Dataset para pares de instrucción multilingües

**Fecha:** 7 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Estado:** adaptador, política source-specific, preparación y pruebas implementados; adquisición real completada en CI #47947731748: 79.918 pares en 26/30 idiomas base. No se ejecutó entrenamiento neuronal.

## Objetivo

Incorporar un corpus externo de pares prompt/completion humanos, bajo Apache-2.0, para ampliar los datos auxiliares de ajuste supervisado multilingüe. No se incorpora al inventario de escritos originales DATA-30 ni al producto.

## Fuente y pin inmutable

- Repositorio: https://huggingface.co/datasets/CohereLabs/aya_dataset
- Revisión completa: `476abc28e9c61b77c600bd5239a3d007c583887d`
- Archivo permitido: `data/train-00000-of-00001.parquet`
- Tamaño fijado: 137.195.800 bytes.
- SHA-256 fijado del archivo: `51baa85043b569ba117f41516b32d1b0e4e2647fb203a08933f98a556fb1fb06`
- Licencia declarada por la tarjeta de datos: Apache-2.0.
- El commit fijado declara 202.362 filas de entrenamiento.
- La tarjeta describe 65 idiomas y 71 etiquetas contando dialectos/escrituras; esto no implica que coincidan con los 30 idiomas ni que certifique 97 variantes.

## Campos y privacidad

El importador proyecta únicamente:

- `inputs`
- `targets`
- `language`
- `language_code`
- `annotation_type`

No solicita ni persiste `user_id`, la configuración `demographics`, edad, género, país, idiomas del anotador ni dialectos del anotador. Solo se lee el split `train`; el split `test` no se incorpora a entrenamiento. Se rechazan pares incompletos, tipos de anotación desconocidos, idiomas fuera del catálogo y textos con patrones probables de email/teléfono.

Los pares prompt/completion se conservan como campos separados, además de un campo combinado para compatibilidad con evaluadores de superficie. Se conserva el tipo de anotación original/re-anotación. La atribución Apache-2.0 y la procedencia exacta se guardan en un manifiesto privado.

## Implementación

- `scripts/external-training-source-policy.mjs`: admisión explícita de Aya solo para operaciones de metadatos, importación de texto, entrenamiento y evaluación; exige revisión, hash y exclusiones exactas.
- `data/external-training-sources/registry.json`: registro del repositorio, revisión, tamaño/hash, campos permitidos/excluidos, licencia y reglas de idioma.
- `scripts/prepare-external-training-corpus.mjs`: parser de pares, mapeo conservador de códigos ISO y soporte Apache-2.0 solo con atribución explícita.
- `scripts/acquire-aya-dataset-training.mjs`: descarga el archivo fijado, verifica host HTTPS, tamaño, SHA-256, esquema y número de filas; usa lectura Parquet proyectada; escribe solo los pares preparados y atribuciones en `2/.private-training-corpus/aya-dataset/{revision}/`.
- `tests/aya-dataset-intake.test.mjs`: regresiones de licencia, política, preservación prompt/completion, exclusión de user_id, mapeo sin inferencia regional y rechazo de registros inválidos.
- Comando: `npm --prefix 2 run acquire:aya-dataset-training`.
- El workflow `.github/workflows/area2-external-corpus-intake.yml` ahora ejecuta este importador en un runner privado para las PR que modifican el importador, la política, el registro o sus pruebas; no publica artefactos y elimina el staging privado al finalizar.

## Límites de cobertura

Solo se cuentan filas cuyo `language_code` se puede mapear a un idioma base existente en el catálogo de 30. Los códigos dialectales árabes se asignan al idioma base árabe sin afirmar que el contenido esté validado para un tag regional. No se derivan variantes regionales de los nombres de idioma. El informe mostrará los idiomas realmente representados tras la adquisición.

## Integración neuronal

La salida es un paquete privado de pares de instrucción, no un checkpoint neuronal. El comando `train:external-language-profiles` ahora consume los pares mediante un entrenador propio de perfiles de n-gramas de caracteres, con validación estricta del pin, licencia, atribución, separación prompt/completion y privacidad. El modelo resultante es un perfil estadístico provisional para puntuación de superficie; **no es un modelo neuronal, no aprende correspondencias semánticas prompt→respuesta y no acredita comprensión**. La autorización específica vigente de RUNTIME-30 admite para entrenamiento externo únicamente CC0-1.0 o dominio público verificable por obra; por ello **Apache-2.0 de Aya no está admitida en RUNTIME-30**. Aya permanece en el ámbito DATA-30 auxiliar, sin transferencia a RUNTIME-30 ni al producto. La ejecución de entrenamiento privada y su recibo están añadidos al workflow y pendientes de CI.

## Validación real — workflow #47947731748

Informe agregado y cobertura conjunta: [DATA-184 + DATA-186](../reports/data184-data186-auxiliary-training-coverage-2026-12-07.json).

**Estado:** SUCCESS — 7 de diciembre de 2026. Ejecución sobre el merge ref de PR #504; job privado completado y limpieza ejecutada.

- Archivo descargado: 137.195.800 bytes.
- SHA-256: `51baa85043b569ba117f41516b32d1b0e4e2647fb203a08933f98a556fb1fb06` — coincidencia exacta.
- Revisión: `476abc28e9c61b77c600bd5239a3d007c583887d` — fijada.
- Filas leídas: 202.362.
- Pares preparados: **79.918**.
- Rechazos: 118.720; duplicados de texto: 3.724.
- Idiomas base observados: **26/30**.
- Idiomas ausentes en esta fuente: `cs`, `he`, `no`, `ro`.
- Variantes regionales explícitas: 0. Las 79.918 filas usan fallback de idioma base; no acreditan ninguna de las 97 variantes.
- Rechazos por causa: 118.005 idioma fuera del catálogo; 704 posibles emails/teléfonos; 10 pares/esquemas inválidos; 1 documento superior a 1 MB.
- Privacidad: `user_id` y demográficos no fueron leídos ni persistidos; filtro de emails/teléfonos aplicado.
- El job terminó con éxito y eliminó `2/.private-training-corpus/aya-dataset`. No se subió corpus, texto, checkpoint ni artefacto público.

**Interpretación:** se ha demostrado la descarga, verificación y preparación real de un corpus auxiliar Apache-2.0. No se ha ejecutado entrenamiento neuronal ni estadístico con estos pares, y no se ha integrado Aya en RUNTIME-30. La licencia Apache-2.0 sigue excluida por la política específica del motor.

## Validación y próximos pasos

1. Ejecutar `npm --prefix 2 test` y confirmar el cierre de todas las suites de PR #504.
2. Adquirir fuentes autorizadas adicionales que cubran `cs`, `he`, `no` y `ro`; no imputar estos cuatro idiomas a Aya.
3. Si se desea integrar Aya en RUNTIME-30, primero debe cambiarse expresamente la política de licencias del motor; hoy Apache-2.0 está excluida.
4. Desarrollar y validar un consumidor de pares supervisados en un motor que esté autorizado para Apache-2.0; no confundir preparación con entrenamiento.
5. Mantener Aya separado de originales propios, corpus gold y runtime del producto.
