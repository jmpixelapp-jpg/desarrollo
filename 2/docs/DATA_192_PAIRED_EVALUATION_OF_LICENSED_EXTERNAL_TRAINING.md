# DATA-192 — comparación pareada de entrenamiento con corpus externo autorizado

**Fecha:** 16 de diciembre de 2026  
**Área:** 2 — DATA-30 / evaluación neuronal  
**Implementación:** `fb164c484e63f5ac984576974c88ad0fdd4dd0ad`  
**Pruebas añadidas:** `aec9f4328b9a34031a61adc092b6cdbe4a048b3b`

## Problema corregido

El entrenador DATA-30 ya podía admitir ciertos recursos externos autorizados en el conjunto de entrenamiento, manteniéndolos fuera de validación/test y separados del inventario propio. Sin embargo, el comparador pareado solo aceptaba informes con estado `experimental-trained-owned-original-corpus-only`. Por ello rechazaba precisamente los informes de ejecuciones que incorporaban entrenamiento externo, impidiendo medir de forma directa si ese material mejoraba o empeoraba el modelo.

## Cambio práctico

- El comparador admite ahora los dos estados experimentales: corpus propio solamente y corpus propio más datos externos autorizados exclusivamente en train.
- Para un candidato externo exige conciliar fuentes, cantidades y releases en `trainingPolicy` y `externalTrainingData`.
- Rechaza candidatos externos sin procedencia completa, con evaluación externa habilitada o con inferencia de variantes regionales.
- Sigue exigiendo el mismo fingerprint SHA-256 y el mismo número de documentos held-out; también conserva la comparación de arquitectura y las 30/97 métricas.
- El resultado muestra el estado de entrenamiento, cantidad de documentos externos y fuentes del candidato, además de los deltas globales, por idioma y por variante.

## Pruebas

Se añadieron pruebas para:
1. comparar un baseline propio con un candidato de entrenamiento externo train-only;
2. verificar que la procedencia externa se informa;
3. rechazar un candidato externo sin recibos de procedencia.

Las pruebas anteriores de igualdad de partición, cobertura 30/97 y clasificación de regresiones se mantienen.

**Estado de ejecución:** el código y las pruebas están confirmados en GitHub. No se ha observado todavía una ejecución CI posterior a estos commits ni una ejecución de entrenamiento externo que permita declarar mejora de pérdida, bits-per-byte o perplexity. No se inventan resultados de aprendizaje.

## Ejecución y criterio

Con dos informes privados producidos por el entrenador, ejecutar:

```bash
node 2/scripts/compare-data30-neural-runs.mjs BASELINE_REPORT CANDIDATE_REPORT
```

El baseline y el candidato deben proceder del mismo corpus propio y conservar el mismo split held-out. El corpus externo puede variar solo en train y debe superar sus validadores específicos de fuente/licencia/procedencia antes de alcanzar el optimizador. Menor bits-per-byte y perplexity indican mejor predicción en esta prueba, pero no demuestran comprensión narrativa, fluidez nativa ni calidad de producto.

## Límites que permanecen

- El entrenador actual no incorpora automáticamente todos los recursos del registro: cada fuente necesita un adaptador, manifiesto y recibo válidos.
- Los informes de entrenamiento permanecen privados; no publicar textos, checkpoints ni identificadores de registros.
- El corpus propio de 1.940 documentos sigue clasificado como original asistido por IA, no humano y no gold.
- La cobertura de evaluación 30 idiomas/97 tags no equivale a validación lingüística humana.
- DATA-192 no cambia G-DATA-30, G-EXTRACT-30 ni la elegibilidad para producto/runtime.
