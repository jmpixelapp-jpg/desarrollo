# DATA-30 — entrenamiento neuronal con adquisición independiente por fuente

**Fecha:** 2026-12-14  
**Ámbito:** exclusivamente `2/`  
**Comando:** `npm run train:independent-neural-sources`

## Objetivo

Evitar que la indisponibilidad de una fuente pública detenga la adquisición y el entrenamiento con otras fuentes ya admitidas. Tatoeba CC0 y Wikisource se adquieren en paralelo. IndicCorpV2 se solicita como fuente adicional dentro del entrenador, con modo opcional explícito. Cada fuente conserva su propia decisión de admisión.

## Ejecución

Desde la raíz del repositorio:

```bash
npm run train:independent-neural-sources -- --dataset-version 2026-12-14
```

La fecha debe ser una fecha UTC real y reciente para Tatoeba. El comando instala dependencias faltantes de las carpetas 2/ y 3/ y compila los contratos de 3/ cuando no existe el build.

Fuentes opcionales:

- `--skip-tatoeba`: no descarga el export CC0 de Tatoeba.
- `--skip-wikisource`: no ejecuta la adquisición de las revisiones Wikisource.
- `--skip-indiccorp-v2`: no solicita el subconjunto CC0 de IndicCorpV2.

Por defecto intenta las tres.

## Flujo de adquisición y entrenamiento

1. Tatoeba descarga el export oficial, prepara solo filas elegibles y escribe su recibo privado. El coordinador exige fecha reciente, identificador de dataset, licencia CC0-1.0, SHA-256, número de documentos y separación train-only.
2. Wikisource consulta el manifiesto revisado, verifica página, revisión y licencia, usa checkpoints privados SHA-256 para las páginas HTML, prepara el corpus y crea el paquete neuronal train-only con licencia y procedencia.
3. Ambas adquisiciones se ejecutan en paralelo. Si una falla, se registra únicamente su clase/código de error y se omite esa fuente; la otra continúa.
4. IndicCorpV2 se solicita por separado. Su modo opcional captura un fallo de descarga, integridad o admisión y lo registra sin introducir datos no verificados ni detener las demás fuentes. En modo normal, fuera de este coordinador, IndicCorpV2 sigue siendo estricto y obligatorio cuando se solicita.
5. El entrenador principal consume las fuentes preparadas que superaron sus controles junto con los escritos originales y suplementos DATA-30. Compara candidatos sobre calibration y reserva el test para evaluación final.
6. El coordinador valida que cada fuente preparada que se declara admitida haya aportado muestras reales al optimizador. No basta con tener un archivo o un contador de adquisición.

## Criterios que no se relajan

- Tatoeba: CC0-1.0, release/fecha reciente, SHA-256 del export, hashes por registro y solo train.
- Wikisource: pageId/revisionId exactos, licencia de transcripción exacta, evidencia de derechos por obra y separación de texto fuente frente al informe.
- IndicCorpV2: commit, árbol, hashes de archivo/registro, CC0-1.0, separación train-only y muestras reales en bn/hi/ta/ur.
- Se excluyen duplicados y solapamientos exactos con calibration/test antes del entrenamiento.
- Calibration y held-out deben cubrir 30 idiomas y 97 variantes. La generación debe comprobarse en los 30 idiomas.
- La selección de candidato usa calibration; el test no selecciona hiperparámetros.
- El informe mantiene `humanGold=false`, `productionEligible=false` y `rawTextPublished=false`.

## Evidencia y almacenamiento

El coordinador genera un recibo agregado:

`2/.private-training-corpus/independent-neural/<run-id>/data30-independent-neural-training-report.json`

Los checkpoints del modelo quedan en:

`2/.private-training-corpus/independent-neural/<run-id>/model-artifacts/`

Los textos Tatoeba/Wikisource, paquetes neuronales y checkpoints Wikisource permanecen en staging privado bajo `.private-training-corpus/`, excluido de Git. No se publican textos fuente ni IDs documentales.

El recibo distingue:
- `sourceAcquisition.*.status`: adquirido/preparado, omitido por fallo de esa fuente o no solicitado.
- `neuralTraining.trainingSamplesBySource`: muestras realmente consumidas por el modelo.
- `neuralTraining.heldOutSamples`, `heldOutPerplexity` y `heldOutBitsPerByte`: evaluación final, no inferencia de comprensión gold.

Si una fuente queda omitida, no se le asignan documentos ni muestras de entrenamiento. Si todas las fuentes externas fallan, se ejecuta de todos modos el baseline con datos originales del proyecto; el recibo deja visibles las omisiones.

## Pruebas

`tests/run-independent-neural-training.test.mjs` cubre:
- validación de fecha, CC0, hash, licencia y privacidad;
- conciliación de páginas/idiomas de Wikisource;
- evaluación held-out de 30 idiomas y 97 variantes;
- continuidad del entrenamiento cuando falla Tatoeba;
- continuidad del entrenamiento cuando falla Wikisource;
- fallback al baseline original cuando fallan las dos adquisiciones externas.

La ejecución real aún requiere el comando anterior en un entorno con salida HTTPS a los orígenes oficiales. Las pruebas con dependencias inyectadas validan la orquestación, no sustituyen un recibo de entrenamiento real.

## Resultado real de entrenamiento multifuente (workflow anterior)

El workflow [49241061400](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49241061400), job 151487427279, terminó correctamente en el commit `e490cef2123dda12a7d504fc8e568c2bcb5c2392`. Es una ejecución real del entrenador principal heredado con las tres fuentes, no una ejecución del nuevo coordinador descrito en este runbook.

El informe del entrenamiento registró 86.970 documentos Tatoeba CC0-1.0 (20 idiomas), 47 páginas Wikisource (30 idiomas) y 13.607 documentos IndicCorpV2 CC0-1.0 (bn/hi/ta/ur), además del corpus original del proyecto. El optimizador BPE-Transformer consumió 10.364, 2.570 y 2.043 muestras de esas tres fuentes, respectivamente. La distribución fue 14.977 muestras externas y 33.023 originales, total 48.000.

En held-out BPE-Transformer: 3.840 muestras, CE 4,5591, PPL 95,50, accuracy de siguiente token 8,46 % y 3,2224 bits/byte. El modelo cubrió los informes 30/30 y 97/97, pero la calidad CJK sigue muy baja: chino CE 7,4146 / PPL 1.660,1; japonés CE 6,0494 / PPL 423,8; coreano CE 5,5672 / PPL 261,7. El informe mantuvo `humanGold=false`, `productionEligible=false` y `rawTextPublished=false`.

Tatoeba, pese a su volumen, no cubrió todos los idiomas: llegó a 20/30. Wikisource aportó las páginas de los 30 idiomas y IndicCorpV2 añadió cuatro lenguas indias. Esta unión permite afirmar consumo multifuente en ejecución, no cobertura suficiente ni calidad equilibrada.

**Diferencia importante:** este workflow no ejecutó `run-independent-neural-training.mjs`; dicho coordinador continúa pendiente de un recibo real. Además, sus métricas pertenecen al commit anterior al cambio actual del tokenizador CJK. La modificación nueva sube el vocabulario a 6.144 tokens y prioriza Han/Kana/Hangul; necesita una nueva ejecución para demostrar el efecto real en CE/PPL por idioma y variante.
## Ajuste posterior al diagnóstico CJK — 2026-12-14

La ejecución real encontró que las mayores pérdidas held-out estaban en zh/ja/ko. El tokenizador se ajustó dentro de 2/ para usar un máximo de 6.144 tokens, reservar 384 merges y distribuir el presupuesto de caracteres directos en Han 28 %, Kana 7 %, Hangul 18 %, otros sistemas 22 %, latín 15 % y comunes/heredados 10 %.

La redistribución de cuotas vacantes también cambió: cuando un grupo no tiene suficientes puntos de código observados, el algoritmo ya no rellena el vocabulario ordenando globalmente por frecuencia (lo que podía anular las cuotas); reasigna el remanente ponderadamente primero a Han/Kana/Hangul y luego a los demás grupos. El informe del entrenador registra caracteres, tokens, byteFallbackTokens y byteFallbackRate por idioma y variante, tanto en calibration como en held-out.

Una prueba A/B compara las asignaciones y el fallback de textos Han/Kana/Hangul contra la distribución de shares anterior. Esta prueba sintética detecta regresiones del algoritmo, pero **no prueba mejora lingüística del modelo**. Solo una nueva ejecución con el nuevo commit, evaluada sobre el test reservado por idioma/variante y con sus métricas de cross-entropy/perplexity/bits-per-byte, puede demostrar la mejora real.

## Integración opcional de MOT v1.11 en el coordinador independiente

El entrenador ya admite MOT v1.11 con nueve assets fijados por SHA-256 (bn, zh, el, fa, ko, pt, th, ur y vi), licencia CC-BY-4.0 con atribución conservada y staging privado. El coordinador independiente ahora lo solicita por defecto en modo `optional`: el fallo de MOT se registra de forma agregada y no bloquea Tatoeba, Wikisource, IndicCorpV2 ni el corpus original. Puede omitirse con `--skip-mot-v1-11`. No se requiere API key; la descarga pública ronda varios GB y requiere espacio suficiente.

### Corrección de admisión MOT

La ejecución real anterior registró un fallo opcional en el asset tailandés durante `article-validation`; el informe de seguridad solo conservó clase y etapa agregadas, no los datos privados del artículo. El auditor exigía cero registros JSON no admitidos en todo el asset, incluso cuando otros artículos del mismo idioma sí superaban los requisitos. El cambio actual los cuenta por causa (JSON malformado, tipo no artículo, idioma incorrecto, URL ausente o URL no HTTPS) y los excluye; los artículos aceptados siguen exigiendo tipo `article`, idioma ISO-639-3 exacto, URL HTTPS, párrafos útiles, atribución y hash del asset. El conjunto de entrenamiento exige al menos 32 artículos únicos por cada uno de los nueve idiomas, train-only y sin duplicados ni solapamiento calibration/test.

El recibo del modelo informa documentos preparados/admitidos/rechazados, motivos de rechazo, SHA-256 por asset y muestras consumidas por el optimizador. El coordinador trata MOT como fuente esperada solo cuando el entrenador declara `admitted-to-training-input`, y verifica entonces consumo positivo real. El cambio aún necesita una ejecución de adquisición completa para probar si el nuevo filtro permite admitir artículos tailandeses; no se atribuye volumen nuevo hasta recibir ese resultado.
