# DATA-30 — adquisición IndicCorpV2 5K para preentrenamiento (2026-12-11)

## Alcance y derechos

Se añade una adquisición auxiliar de cuatro archivos de texto de la partición pública IndicCorpV2 5K:
- Bengalí `bn`
- Hindi `hi`
- Tamil `ta`
- Urdu `ur`

La documentación de la instantánea fijada declara CC0-1.0 para los textos y 5.000 líneas no vacías por idioma. La fuente aguas arriba es AI4Bharat IndicCorpV2. El proyecto no copia los archivos fuente al repositorio ni los cuenta como escritos originales propios.

Instantánea de espejo fijada: `rony0000013/indiccorpV2-5k@cc702752758fc4ee2c62ce0bdd1e7a0acbb8b0eb`.

La adquisición solo permite estos cuatro archivos, verifica el commit, inspecciona el árbol Git, contrasta tamaño y Git blob SHA-1 de cada archivo y calcula un SHA-256 adicional sobre sus bytes. El manifiesto de licencias y los pins están en `data/external-training-sources/registry.json`.

## Preparación y admisión

`scripts/prepare-indiccorp-v2-training-corpus.mjs`:
- decodifica UTF-8 en modo estricto;
- exige 5.000 líneas no vacías por archivo;
- normaliza NFC y conserva número de línea;
- exige longitud mínima y máxima, predominio de la escritura esperada y una cantidad mínima de caracteres de esa escritura;
- rechaza duplicados exactos y coincidencias directas de correo/teléfono;
- selecciona determinísticamente hasta 1.024 documentos por idioma;
- conserva commit, ruta, blob SHA-1, SHA-256 de archivo, línea, SHA-256 de texto, licencia, URL y etiqueta base exacta.

Los cuatro idiomas usan solo sus tags base. No se infieren variantes como `bn-BD`, `hi-IN`, `ta-IN`, `ta-LK`, `ta-SG`, `ur-IN` ni `ur-PK`.

## Uso por el motor

El entrenamiento autoregresivo incorpora los documentos después de la admisión de Tatoeba, Wikisource y MOT. El lote IndicCorpV2:
- solo tiene partición `train`;
- no alimenta calibración ni test;
- se deduplica contra las otras fuentes de entrenamiento y contra los textos retenidos;
- no modifica el inventario de DATA-30 original ni el corpus de producto.

El tokenizador y los dos candidatos subléxicos siguen utilizando la selección balanceada existente de hasta 192 documentos por idioma. El informe ahora separa los preparados, los seleccionados para tokenización y entrenamiento, y las ventanas realmente utilizadas por BPE-MLP y Transformer. La ejecución falla si alguno de los cuatro idiomas no aporta ventanas reales a cada candidato.

## Criterios de aceptación pendientes de CI

Esta implementación no declara todavía más capacidad ni una mejora de pérdida. Se aceptará como avance de entrenamiento cuando la CI demuestre:
1. Pins del commit, árbol, tamaño y blob SHA-1 de los cuatro archivos correctos.
2. Al menos 128 documentos únicos train-only por cada uno de los cuatro idiomas después de los controles de calidad.
3. Muestras reales atribuidas a IndicCorpV2 para `bn`, `hi`, `ta` y `ur` en ambos candidatos neuronales.
4. Evaluación retenida sin contaminar, comparada con el baseline anterior bajo el mismo split y con métricas globales, por idioma y por las 97 variantes.
5. Ninguna promoción de candidato si la puerta de regresión por variante no se supera.

Los archivos de texto, IDs, números de línea y hashes individuales permanecen privados. Los artefactos publicados contienen solo agregados e integridad por archivo.
