# DATA-203 — resultado real de adquisición Tatoeba CC0 y brechas lingüísticas

**Fecha:** 2026-12-08  
**Workflow:** `48077448322` — Area 2 external CC0 corpus intake  
**Job:** `147516074682`  
**Resultado:** success  
**Artefacto privado agregado:** `16175640838` — `tatoeba-cc0-auxiliary-model-and-report-2026-12-08`

## Adquisición verificada

- Export oficial CC0 descargado y procesado: 42.873.598 bytes.
- Documentos aceptados: **86.954**.
- Registros rechazados: 475.361; 475.350 se excluyeron por estar fuera del catálogo de 30 idiomas.
- Idiomas base representados: **20 de 30**.
- SHA-256 del export: `93b98ffd37a3cf122fc7737831bea294c0f0bcee0339ad202a9fb5f43634596f`.
- Registros inválidos, duplicados o no pertenecientes a la partición de evaluación: cero.
- No se publicaron frases, identificadores ni datos de hablantes.

## Cobertura efectiva y límites

El reporte de preparación clasificó 5 idiomas con volumen suficiente para el perfil auxiliar de n-gramas (bn, en, fr, ru, uk), 15 con volumen bajo y 10 ausentes (el, fa, id, ko, ro, ta, th, tr, ur, vi). Este estado de “trained” corresponde al perfil auxiliar Tatoeba, no demuestra por sí solo entrenamiento semántico ni equivale al entrenamiento del modelo autoregresivo.

Tatoeba no declara variantes regionales en el export usado: los 86.954 registros usan fallback de idioma base, con cero tags regionales explícitos y cero documentos de variante explícita. Por ello, Tatoeba aporta texto train-only a idiomas base, pero **no demuestra cobertura de las 97 variantes**.

La evaluación auxiliar provisional comparó cinco idiomas con 8.651 documentos puntuados y obtuvo top-1 de 0,983586. No se interpreta como comprensión semántica: el objetivo es identificar coincidencias de perfil de caracteres, y diez idiomas carecen de perfil suficiente para puntuar.

## Acción correctiva

- Se priorizó el lote Common Voice v27 CC0 `el,id,ko,ro,hi,vi,he` en DATA-202 para cubrir parte de las brechas sin exceder el límite actual de 2 GiB por archivo.
- Se mantiene Wikisource con derechos revisados por obra y variante exacta; la ejecución de adquisición/entrenamiento integrada sigue en curso.
- Las 97 variantes se evalúan separadamente contra el corpus original DATA-77 y solo reciben crédito externo cuando existe evidencia de tag exacto.

**Fuente de evidencia:** salida JSON del job 147516074682 y artefacto agregado del workflow 48077448322. El artefacto contiene informe y perfil derivado, no el texto fuente.

## Entrenamiento autoregresivo integrado real

El workflow integrado `48077448814` terminó con éxito y ejecutó el modelo autoregresivo propio con DATA-77, Tatoeba CC0 y el paquete Wikisource de derechos revisados:

- Documentos de entrenamiento: **88.705** (457 originales DATA-77 development, 86.954 Tatoeba CC0 y 1.294 textos externos únicos adicionales, derivados de 3.664 ejemplos de entrenamiento Wikisource).
- Caracteres de entrenamiento: 6.447.949.
- Muestras de entrenamiento: 16.000; dos épocas; vocabulario de 512 símbolos.
- Cobertura con muestras: **30 idiomas, 97 variantes y 97 pares idioma-variante**.
- Evaluación reservada: 5.000 contextos de siguiente carácter; cross-entropy 3,282; perplexity 26,63; exactitud top-1 de siguiente carácter 26,66 %; 688 objetivos desconocidos.
- Media macro por idioma: perplexity 43,12 y exactitud de siguiente carácter 23,59 %.
- Media macro por variante: perplexity 37,53 y exactitud de siguiente carácter 27,13 %.
- Generación produjo continuación no vacía en es/en/ar/ja.

La cobertura de 30/97 es cobertura de muestreo/etiquetado del corpus DATA-77 y los ejemplos admitidos; no es una certificación de competencia lingüística por variante. Las métricas son predicción de caracteres, no comprensión semántica, razonamiento ni generación coherente. El reporte mantuvo `humanGold=false`, `productionEligible=false` y `rawTextPublished=false`.

Los resultados desglosados muestran brechas importantes: por ejemplo, la exactitud de siguiente carácter fue 0,086 en vi, 0,102 en ru y 0,117 en bn, frente a 0,695 en zh. La siguiente iteración debe ampliar corpus para idiomas débiles, aumentar el presupuesto de entrenamiento de forma controlada y comparar contra baselines por idioma sin usar el test para ajustar hiperparámetros.
