# DATA-196 — consumo de MOT v1.11 en los optimizadores BPE nativos

**Fecha:** 17 de diciembre de 2026  
**Área:** 2 — DATA-30 / integración de corpus externo train-only  
**Fuente:** MOT v1.11, colección CC BY 4.0, con SHA-256 fijado por asset.

## Objetivo

Cerrar la brecha entre adquirir/preparar MOT y demostrar su consumo real en los optimizadores nativos de DATA-30. MOT no se incorpora al inventario de escritos propios, al split reservado, a las variantes regionales ni al producto.

## Integración técnica

El entrenador nativo BPE de Carpeta 2 puede solicitar MOT mediante DATA30_ENABLE_MOT_V111_TRAINING=1. La adquisición utiliza los nueve assets y sus hashes inmutables. Después, una segunda admisión en el entrenador vuelve a comprobar release, licencia, fuente, asset/SHA, URL HTTPS, NFC, hash del texto y split train.

Antes de formar el feed, compara los hashes NFC con el corpus propio de entrenamiento, el corpus held-out y los feeds IndicCorpV2, Tatoeba y Wikisource. Los duplicados entre corpus se excluyen; cualquier solapamiento con el conjunto held-out se excluye y contabiliza. El entrenamiento solo continúa con MOT admitido cuando quedan al menos 32 documentos únicos por cada uno de sus nueve idiomas base. No se infieren tags regionales desde MOT.

Los documentos admitidos se entregan directamente a MLP BPE y Transformer BPE. El comando usa un presupuesto máximo predeterminado de 48.000 muestras por optimizador, hasta 1.600 por idioma y 800 por locale/familia de fuente, con tres épocas y checkpoints independientes con sufijo MOT v1.11; las cuotas reales se registran y pueden ser menores si la cobertura admisible no alcanza ese volumen. El recibo conserva por modelo samplesBySource y samplesByLanguageAndSource; el código falla si un modelo no consume MOT o si alguno de los nueve idiomas no recibe muestras MOT. Los datos externos permanecen fuera de calibración y evaluación.

## Ejecución reproducible

    npm --prefix 2 run train:wikisource-native:mot

El comando de Carpeta 2 activa MOT sin requerir secretos ni claves API. El muestreo MOT selecciona de forma determinista hasta 512 artículos por cada uno de sus nueve idiomas; puede ajustarse con `DATA30_MOT_MAX_DOCUMENTS_PER_LANGUAGE` entre 32 y 2.048. El wrapper conserva el modo tolerante de adquisición: si Wikisource no está disponible, Tatoeba CC0, IndicCorpV2 o MOT pueden continuar aportando datos autorizados. El corpus preparado MOT queda en un directorio temporal privado y exclusivo por proceso, que se elimina en un bloque finally tras la admisión, incluso si falla. Los checkpoints del entrenamiento con MOT usan IDs separados de los del modelo base, y el directorio de artefactos incorpora el sufijo MOT v1.11 para no sobrescribir el candidato anterior. Los pesos y checkpoints se guardan en directorios privados fuera del repositorio; no se publica texto fuente ni se modifica ninguna carpeta fuera de 2/.

## Validación y límites

Las pruebas herméticas comprueban los nueve idiomas, los hashes por asset, licencia/release, exclusión de solapamiento held-out, deduplicación entre fuentes y mínimo de 32 documentos train por idioma después del filtrado. La suite CI debe pasar antes de aceptar la implementación.

El presupuesto de 48.000 es un máximo, no una cuota que el sistema rellene artificialmente: si el feed autorizado de una lengua contiene menos muestras únicas, el optimizador consume solo las disponibles y el recibo conserva `availableSamplesByLanguage`, `selectedSamplesByLanguage`, `perLanguageSampleQuotas` y `unusedSampleBudget`. No se duplican ejemplos para aparentar el volumen objetivo.

La ejecución del comando debe producir un recibo MLP y otro Transformer con muestras MOT positivas y por idioma, manteniendo idéntico el fingerprint del conjunto held-out respecto del baseline. Hasta completar ese job, la implementación está integrada en código pero MOT no debe contarse como entrenamiento nuevo.

humanGold=false, comprehensionProven=false y productionEligible=false permanecen sin cambios.
