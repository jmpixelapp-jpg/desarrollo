# DATA-30 — Auditoría del baseline narrativo DATA-77 (2026-12-15)

## Resultado ejecutivo

El entrenamiento terminó correctamente, pero **no acredita comprensión narrativa ni capacidad de producción**. El artefacto muestra un baseline experimental útil para detectar problemas de datos y etiquetas, no una validación de comprensión.

- Ejecución: [COMPRENSIÓN-30 neural multitask training — DATA-77 baseline](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49488865458).
- Commit evaluado: `af6a50b6970e3cdc11d8334110ffca400a958900`.
- Artefacto: `comprension30-data77-neural-training-report`, SHA-256 del ZIP: `3bfa5bc8ff1905b73d492cfbfbc7a1d99a6ac579102e693b01ac5a0631b8fdb0`.
- Modelo: `locale-segmented-unicode-token-elman-rnn-bptt-multitask-v2`, versión 0.7.0.
- Datos de entrenamiento: 1.940 documentos leídos; 457 documentos de entrenamiento; 7.304 ejemplos realmente consumidos; 187 documentos de calibración; 1.296 documentos de evaluación.
- Entrenamiento: 2 épocas, 14.608 pasos SGD, pérdida final 0,4896.
- Procedencia: escritos originales del proyecto asistidos por IA; etiquetas débiles generadas por reglas léxicas versionadas. No son anotaciones humanas ni gold.

## Cobertura: separar corpus original de datos externos

El informe registra 30 idiomas y 97 tags en los splits de entrenamiento/calibración/evaluación del corpus original DATA-77. Esta cifra es **cobertura de tags presentes en los datos originales del proyecto**, no evidencia de corpus externo adquirido ni de competencia lingüística validada.

- Cobertura original reportada: 30/30 idiomas y 97/97 tags.
- Ejemplos externos admitidos: **0**.
- Fuentes externas y obras externas: **0**.
- Cobertura externa exacta: **0/30 idiomas y 0/97 variantes**.
- Evaluación gold: `false`.
- Elegibilidad de producción: `false`.
- Estado de evaluación: `development-diagnostic-not-final-independent-holdout`.

No sumar ni presentar los 97 tags de datos originales como 97 variantes externas verificadas.

## Evaluación: la exactitud global oculta fallos graves

La exactitud de evaluación contra etiquetas débiles fue 81,30 %, sobre 18.296 ejemplos puntuados. Esta cifra no debe interpretarse sola: los positivos son escasos en varias tareas y el rendimiento positivo es bajo.

| Tarea | Soporte positivo en evaluación | Precisión positiva | Recall positivo | F1 positivo | Exactitud balanceada |
|---|---:|---:|---:|---:|---:|
| character | 68 | 5,95 % | 7,35 % | 6,58 % | 51,90 % |
| memory | 85 | 0 % | 0 % | 0 % | 49,66 % |
| event | 158 | 7,55 % | 5,06 % | 6,06 % | 50,23 % |
| dialogue | 373 | 16,41 % | 36,46 % | 22,63 % | 50,13 % |
| reference | 716 | 37,86 % | 61,87 % | 46,98 % | 57,80 % |
| temporal | 313 | 15,13 % | 7,35 % | 9,89 % | 50,41 % |
| causal | 115 | 7,62 % | 21,74 % | 11,29 % | 53,89 % |
| coherence | 169 | 8,00 % | 1,18 % | 2,06 % | 50,05 % |

Las tareas memory y coherence prácticamente no detectan positivos; character, event y temporal también presentan recall muy bajo. La exactitud global se infla por la clase negativa dominante. No declarar comprensión de personajes, memoria, eventos, causalidad o coherencia a partir de este resultado.

## Idiomas con peor exactitud de evaluación débil

| Idioma base | Ejemplos | Exactitud |
|---|---:|---:|
| Chino (zh) | 2.040 | 60,59 % |
| Inglés (en) | 1.048 | 69,27 % |
| Japonés (ja) | 304 | 70,72 % |
| Hindi (hi) | 304 | 72,04 % |
| Tamil (ta) | 800 | 79,00 % |
| Árabe (ar) | 1.048 | 80,06 % |
| Bengalí (bn) | 552 | 81,16 % |

El resultado más bajo por tag exacto incluye `zh-TW` con 55,65 %, `zh-Hans-CN` con 58,87 % y `zh-Hant-HK` con 59,27 %. La distribución y la calidad de las etiquetas deben auditarse antes de ampliar épocas.

## Decisiones técnicas y tareas correctivas

1. **No aumentar épocas a ciegas.** Primero corregir el desequilibrio de positivos y revisar la construcción de etiquetas débiles.
2. Añadir diagnósticos por tarea y por idioma/variante: matriz de confusión, precision/recall/F1 positivo, balanced accuracy, soporte y abstención.
3. No usar exactitud global como criterio de aceptación. Definir mínimos por tarea y no aceptar un modelo que colapse a la clase negativa.
4. Auditar ejemplos positivos/negativos por reglas léxicas; medir falsos positivos/negativos y revisar ambigüedades. Las revisiones automáticas deben identificarse como asistidas por IA, nunca como validación humana.
5. Aumentar material original y externo con derechos compatibles para chino, inglés, japonés, hindi y tamil, además de las tareas memory, event, temporal y coherence. Registrar manifiesto, licencia, atribución, hash y variante exacta.
6. Incorporar un holdout independiente por obra y evitar que plantillas, frases repetidas o documentos relacionados filtren entre splits.
7. Reentrenar y comparar contra baseline mayoritario y baseline anterior; conservar checkpoint y métricas por idioma/variante. No promover a producción hasta superar criterios predefinidos.

## Criterio de aceptación pendiente

DATA-77 solo podrá presentarse como mejora de comprensión cuando haya datos de evaluación independientes adecuados, positivos suficientes por tarea e idioma, métricas robustas por variante, comparación reproducible con baseline y pruebas de generalización a escritos no vistos. Este informe no certifica esos requisitos.
