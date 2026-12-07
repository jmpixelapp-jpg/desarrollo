# DATA-184 — adquisición fijada de Aya Dataset para pares de instrucción multilingües

**Fecha:** 7 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Estado:** adaptador, política source-specific, esquema de preparación y pruebas unitarias añadidos; adquisición real pendiente de ejecutar en runner conectado.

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

La salida es un paquete privado de instrucción supervisada, no un checkpoint neuronal. La autorización específica vigente de RUNTIME-30 admite para entrenamiento externo únicamente CC0-1.0 o dominio público verificable por obra; por ello **Apache-2.0 de Aya no está admitida actualmente en el motor neuronal**. Aya queda en el ámbito DATA-30 como fuente auxiliar de desarrollo/preparación hasta que exista una modificación expresa de la política de licencias de RUNTIME-30. No se transfiere al motor ni se declara entrenamiento neuronal con Aya. El adaptador consumidor y su recibo siguen pendientes. El permiso transversal del proyecto no elimina los límites más específicos de cada pipeline.

## Validación y próximos pasos

1. Esperar el workflow de adquisición real activado por la PR; confirmar SHA, filas, pares aceptados, distribución real de idiomas y exclusiones de privacidad.
2. Ejecutar `npm --prefix 2 test` en CI y revisar las pruebas DATA-184.
3. Si se desea integrar Aya en RUNTIME-30, primero debe cambiarse expresamente la política de licencias del motor; hoy Apache-2.0 está excluida.
4. Desarrollar y validar un consumidor de pares supervisados en un motor que esté autorizado para Apache-2.0; no confundir preparación con entrenamiento.
5. Mantener Aya separado de originales propios, corpus gold y runtime del producto.
