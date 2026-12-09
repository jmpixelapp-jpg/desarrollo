# DATA-30 — auditoría de evidencia neuronal (9 de diciembre de 2026)

**Área:** `2/` — DATA-30  
**Ejecución examinada:** [workflow 48207812679](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48207812679)  
**Resultado:** `success`  
**Alcance:** revisión de informes agregados del CI. No se copiaron textos fuente, fragmentos narrativos, IDs de documentos ni pesos del modelo a este informe.

## 1. Adquisición ejecutada

El workflow realizó adquisición privada de Tatoeba CC0 y de páginas Wikisource fijadas por `pageId`/`revisionId`, validación de derechos por obra y licencia de transcripción, controles de privacidad, preparación de anotaciones débiles, entrenamiento de dos modelos, evaluación agregada y eliminación de staging y checkpoints temporales.

El manifiesto Wikisource contenía **32 páginas en 30 idiomas base**. La revisión de derechos se identifica como `assistant-ai-evidence-review`: no es una revisión humana independiente ni una certificación jurídica. La licencia de cada obra y la licencia de su transcripción se mantienen separadas.

Tatoeba admitió **86.954 frases CC0-1.0 en 20 idiomas**. Se usaron como datos externos auxiliares de entrenamiento lingüístico, no como escritos originales de DATA-30 ni como evaluación narrativa.

## 2. RNN multitarea narrativo

- Corpus propio DATA-77: 1.940 documentos.
- Particiones RNN: 6.301 ejemplos de entrenamiento, 1.496 de calibración y 10.368 de evaluación.
- Aporte Wikisource: **2.615 ejemplos**, 30 obras, un proveedor. Todas las anotaciones se identifican como weak-label.
- Los 2.615 ejemplos externos se usaron solo en `train`: calibración externa 0, evaluación externa 0.
- Corpus narrativo externo: 30 idiomas base y **30/97 tags exactos (30,93 %)**. La cobertura combinada 30/97 incluye los escritos originales del proyecto y no debe atribuirse al corpus externo.
- Macro-F1 medio de las ocho tareas: **46,61 %**; balanced accuracy macro: **49,68 %**; recall positivo medio: **29,40 %**.

| Tarea | Recall positivo | Soporte positivo |
|---|---:|---:|
| character | 8,77 % | 57 |
| memory | 0,00 % | 73 |
| event | 41,79 % | 134 |
| dialogue | 47,59 % | 166 |
| reference | 68,12 % | 483 |
| temporal | 53,99 % | 213 |
| causal | 8,57 % | 105 |
| coherence | 6,38 % | 141 |

La exactitud débil global del 67,88 % no compensa los recalls críticos. La evaluación del RNN corresponde al conjunto de DATA-77; **no existe evaluación narrativa externa** porque Wikisource se mantuvo train-only. Estos resultados miden concordancia con etiquetas débiles, no comprensión validada por personas.

## 3. Modelo autoregresivo de caracteres

- Documentos contabilizados en entrenamiento: **88.888** (457 originales del proyecto, 2.615 ejemplos Wikisource y 86.954 frases Tatoeba).
- 16.000 muestras de entrenamiento, 6.525.660 caracteres y dos épocas.
- Evaluación de siguiente carácter: 5.000 muestras; cross-entropy 3,92704; perplexity 50,75649; exactitud **19,76 %**.
- Exactitud macro de siguiente carácter: 18,93 % por idioma y 20,75 % por tag.
- Se ejecutaron 30 comprobaciones mecánicas de generación. Demuestran que se produjo texto por idioma base, no que sea fluido, fiel o comprensible.

Ambos informes declaran `goldEvaluation=false`/`humanGold=false` y `productionEligible=false`.

## 4. Auditor reproducible añadido en carpeta 2

`scripts/audit-neural-run-evidence.mjs` reconcilia los informes agregados y separa:
- cobertura exacta de fuentes externas y cobertura combinada del proyecto;
- particiones externas, impidiendo contar train-only como evaluación;
- anotaciones weak-label y métricas de las ocho tareas;
- proveedores, obras, volúmenes por locale y cobertura generativa;
- advertencias por recall positivo bajo, falta de holdout externo, baja diversidad y evaluación humana ausente.

La salida no incluye texto, URLs de fuente, IDs de registros ni hashes. El auditor no cambia puertas de derechos, no promueve modelos a producción ni reclasifica weak-label como gold.

## 5. Pruebas y limitaciones de ejecución

Las **9 pruebas nuevas** del auditor se ejecutaron localmente con Node.js 22.16.0 y pasaron. También se ejecutó el auditor contra los dos artefactos reales del workflow 48207812679; produjo un informe agregado con **13 advertencias**.

No fue posible clonar el repositorio desde este entorno debido a la conectividad saliente. Por eso no afirmo haber ejecutado localmente el conjunto completo `npm test` de carpeta 2. El nuevo test se incorpora al recolector del proyecto y debe pasar en CI al revisar esta rama.

## 6. Próximas correcciones técnicas

1. Reservar obras externas completas para test independiente; las obras de evaluación no deben aparecer en entrenamiento.
2. Adquirir ediciones con tags regionales exactos para los 67 tags ausentes; no inferir variantes.
3. Reforzar los locales de menor volumen (en este lote: ta 8, pl 16, pt 24, sv 24, fa 32, ru 37, it 44 y en 47).
4. Mejorar recall positivo en memory, causal y coherence con evidencia de entrenamiento y evaluación independiente.
5. Mantener separados datos originales humanos, datos sintéticos, anotaciones débiles, derivados y corpus externos.

## Referencias

- [Run de adquisición y entrenamiento 48207812679](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48207812679)
- [Manifiesto de derechos y páginas fijadas](../data/source-corpus-intake/wikisource-ai-review-manifest-2026-12-08.json)
