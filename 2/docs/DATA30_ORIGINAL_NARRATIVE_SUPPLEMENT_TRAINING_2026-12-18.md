# DATA-30 — Entrenamiento con narrativas originales DATA-95 y DATA-105

Fecha: 18-12-2026. Alcance: exclusivamente carpeta 2.

Se conectan DATA-95 (97 microhistorias) y DATA-105 (97 relatos de historia oral): 194 documentos, 30 idiomas y 97 tags. Son escritos originales asistidos por IA, no gold y no certificados como humanos.

El cargador valida directamente los JSONL: identidad, cobertura exacta, procedencia, estructura de párrafos, normalización NFC, géneros base y regionales, y ausencia de duplicados. No depende del paquete opcional de observación que requiere artefactos compilados. Solo promueve documentos de development a train. No modifica el corpus principal de 1.940 documentos ni los conjuntos de validación y prueba.

El informe distingue ambas fuentes y registra consumo real por MLP y Transformer. La integración solo se considera efectiva cuando ambos optimizadores muestran muestras positivas de cada fuente. No se interpreta la predicción del siguiente token como comprensión narrativa.


## Resultado medido de la primera integración — runs 111 y 112

Los entrenamientos [run 111](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50375271739) y [run 112](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50375281225) terminaron correctamente y produjeron artefactos idénticos. Cada optimizador consumió 12.000 muestras, incluyendo 3.395 de DATA-105, 3.326 de DATA-95, 4.479 del corpus original DATA-30 y 800 de IndicCorpV2 CC0. Los recibos demuestran consumo real de ambas narrativas en MLP y Transformer, con cobertura de 30 idiomas y 97 variantes.

La evaluación conserva exactamente la huella del test anterior: `e318cf666166c966d03054e72811ed149aae5057261e7e50b39bd95072b7be54`, 582 documentos y 4.216 ventanas. Frente al run 99:

| Modelo | Test BPC run 99 | Test BPC run 111 | Validación run 99 | Validación run 111 |
|---|---:|---:|---:|---:|
| MLP | 3,42935 | 3,56382 | 3,45636 | 3,49832 |
| Transformer | 3,47485 | 3,45367 | 3,50370 | 3,42895 |

El Transformer mejora modestamente en BPC global y en 17/30 idiomas y 55/97 variantes. El MLP empeora globalmente y mejora solo en 5/30 idiomas y 27/97 variantes. Por tanto, la integración acredita exposición y consumo de los suplementos, pero no se acepta todavía como mejora general del motor. No es una evaluación de comprensión narrativa: sigue midiendo predicción del siguiente byte/token.

## Ajuste controlado de exposición para la siguiente ejecución

El primer recibo mostró que DATA-95 y DATA-105, con el mismo tope de 48 ventanas por documento que el corpus principal, recibieron conjuntamente 6.721 de las 11.200 muestras internas. Para reducir el riesgo de desplazar el corpus principal, el cargador fija ahora un máximo independiente de 16 muestras por documento suplementario, conservando el tope de 48 para el corpus principal. El tope se incluye en el reporte para que el consumo efectivo pueda auditarse.

El siguiente entrenamiento mantiene los mismos 194 documentos, particiones, tokenizer, arquitecturas, semilla, presupuesto global, contexto, clipping y test. Es una prueba de mezcla de fuentes, no una mejora asumida. Se aceptará únicamente si los recibos muestran consumo de ambas fuentes en ambos modelos y validation/test, idiomas y variantes no presentan regresiones materiales. Los experimentos de reanudación y de contexto deben volver a cargar exactamente los mismos suplementos para que sus comparaciones sean pareadas.
