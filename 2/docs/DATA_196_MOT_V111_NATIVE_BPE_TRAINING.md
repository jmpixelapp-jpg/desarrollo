# DATA-196 — consumo de MOT v1.11 en los optimizadores BPE nativos

**Fecha:** 17 de diciembre de 2026  
**Área:** 2 — DATA-30 / integración de corpus externo train-only  
**Fuente:** MOT v1.11, colección CC BY 4.0, con SHA-256 fijado por asset.

## Objetivo

Cerrar la brecha entre adquirir/preparar MOT y demostrar su consumo real en los optimizadores nativos de DATA-30. MOT no se incorpora al inventario de escritos propios, al split reservado, a las variantes regionales ni al producto.

## Integración técnica

El entrenador nativo BPE de Carpeta 2 puede solicitar MOT mediante DATA30_ENABLE_MOT_V111_TRAINING=1. La adquisición utiliza los nueve assets y sus hashes inmutables. Después, una segunda admisión en el entrenador vuelve a comprobar release, licencia, fuente, asset/SHA, URL HTTPS, NFC, hash del texto y split train.

Antes de formar el feed, compara los hashes NFC con el corpus propio de entrenamiento, el corpus held-out y los feeds IndicCorpV2, Tatoeba y Wikisource. Los duplicados entre corpus se excluyen; cualquier solapamiento con el conjunto held-out se excluye y contabiliza. El entrenamiento solo continúa con MOT admitido cuando quedan al menos 32 documentos únicos por cada uno de sus nueve idiomas base. No se infieren tags regionales desde MOT.

Los documentos admitidos se entregan directamente a MLP BPE y Transformer BPE. El recibo conserva por modelo samplesBySource y samplesByLanguageAndSource; el código falla si un modelo no consume MOT o si alguno de los nueve idiomas no recibe muestras MOT. Los datos externos permanecen fuera de calibración y evaluación.

## Ejecución reproducible

    DATA30_ENABLE_MOT_V111_TRAINING=1 npm --prefix 2 run train:wikisource-native:strict

La automatización .github/workflows/data30-native-bpe-training.yml instala solo Carpeta 2, usa una ruta privada temporal para corpus/checkpoints, ejecuta la adquisición multifuente y publica únicamente pesos, tokenizer, checkpoints y recibos agregados. Los textos/archivos originales privados se eliminan al finalizar el job. El workflow puede ejecutarse por workflow_dispatch y se activa al cambiar las rutas fuente/entrenador correspondientes.

## Validación y límites

Las pruebas herméticas comprueban los nueve idiomas, los hashes por asset, licencia/release, exclusión de solapamiento held-out, deduplicación entre fuentes y mínimo de 32 documentos train por idioma después del filtrado. La suite CI debe pasar antes de aceptar la implementación.

La ejecución del workflow debe producir un recibo MLP y otro Transformer con muestras MOT positivas y por idioma, manteniendo idéntico el fingerprint del conjunto held-out respecto del baseline. Hasta completar ese job, la implementación está integrada en código pero MOT no debe contarse como entrenamiento nuevo.

humanGold=false, comprehensionProven=false y productionEligible=false permanecen sin cambios.
