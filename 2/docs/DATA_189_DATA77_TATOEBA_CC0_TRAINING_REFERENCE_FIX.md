# DATA-189 — corregir referencia de candidatos tras la ingesta Tatoeba CC0

**Fecha:** 12 de diciembre de 2026  
**Área:** DATA-30 / adquisición autorizada y entrenamiento autoregresivo  
**Estado:** corrección implementada en la rama del PR #744; la repetición del smoke debe confirmar el entrenamiento, la evaluación retenida y la generación 30/97.

## Evidencia del primer intento real

El workflow [DATA-30 autoregressive neural LM smoke training, run 48962875426](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48962875426), sobre el commit `fbe82f0854a4809e83c958624c23f33974a78f1f`, terminó en `failure`. La adquisición Tatoeba había completado correctamente la descarga e importación del archivo oficial CC0 del 12-12-2026 antes de que el entrenador fallara.

El recibo de adquisición consignó:

- `acceptedDocuments=86970`; `rejectedDocuments=475363`.
- 20 idiomas base representados, no 30: en 41.515; fr 14.202; uk 393; es 37; ru 23.143; pl 57; cs 4; nl 50; de 46; pt 17; da 34; it 19; ar 2; no 5; he 27; sv 208; ja 2; zh 1; bn 7.151; hi 57.
- `explicitLanguageTagDocuments=0`, `explicitRegionalVariantDocuments=0` y `baseLanguageFallbackDocuments=86970`. Por tanto, no se atribuye a Tatoeba cobertura de tags regionales ni 30/97.
- Licencia exclusiva `cc0-1.0`; snapshot `2026-12-12T06:12:00.000Z`; bytes anunciados y descargados `41878100`.
- SHA-256 del archivo: `f0638ae2554c98fd1d9ffcd0c0036f1da2c3d38514b25c6d3cf1208b149fa5dc`.
- 475.352 rechazos por idioma fuera del catálogo DATA-30, siete por posible correo/teléfono y cuatro por texto vacío o demasiado corto.

Estos números son el resultado del importador, **no** el total de documentos finalmente seleccionados tras el filtro de solapamientos ni el número de muestras realmente consumidas por el optimizador.

## Causa del fallo

Tras admitir una fuente externa, el script construía dos candidatos con estos identificadores:

1. `expanded-external-feed-v0.5`: referencia exact-locale/source sobre el nuevo conjunto de entrada.
2. `family-balanced-external-feed-v0.9`: comparación emparejada que distribuye muestras entre familias original-proyecto y externas licenciadas.

Sin embargo, la validación posterior buscaba siempre `expanded-sample-budget-v0.3`, identificador que solo existe en el modo histórico sin fuentes externas. El fallo observado fue:

```
Error: Falta el candidato de referencia obligatorio.
at train-neural-character-language-model.mjs:1176
```

La adquisición Tatoeba no causó ese error; el problema estaba en la resolución de la referencia del comparador.

## Corrección

Se separa la política de selección en `scripts/neural-character-candidate-policy.mjs` y se comprueba con pruebas unitarias:

- Sin fuentes externas aprobadas, la referencia sigue siendo `expanded-sample-budget-v0.3`.
- Con fuentes externas aprobadas, la referencia pasa a ser `expanded-external-feed-v0.5`, que sí forma parte del par construido para ese conjunto de entrada.
- La elegibilidad robusta identifica dinámicamente el candidato de referencia activo.
- El informe registra `baselineCandidateId` para que el resultado indique contra qué modelo se comparó la calibración.

No se altera el corpus, la licencia, los splits, las hiperparámetros, la semilla ni el presupuesto de muestras de esos dos candidatos emparejados. Tampoco se usa el test retenido para seleccionar modelos.

## Verificación posterior

El smoke [DATA-30 autoregressive neural LM #48964597435](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48964597435), sobre el commit `d09b64d766fe2217f956d67ca9aa85c65ad7c313`, terminó en `success`. Confirmó el uso de la referencia `expanded-external-feed-v0.5`, entrenó los dos candidatos, realizó calibración completa, evaluación held-out y 30 comprobaciones de generación. En el candidato seleccionado hubo 976 muestras Tatoeba y 226 muestras IndicCorp dentro de 94.175 muestras totales. La evidencia completa y las métricas por fuente/modelo están en [DATA-190](DATA_190_DATA77_EXTERNAL_TRAINING_AND_EVALUATION_20261212.md).

La corrección resuelve el error de referencia, pero no convierte por sí sola la ingesta externa en una mejora demostrada: DATA-190 documenta que la ablación IndicCorp fue negativa en el agregado global y que el candidato family-balanced superó el límite de regresiones por variante.

**Límites vigentes:** la fuente Tatoeba reportó 20 idiomas base y ningún tag regional explícito; los datos externos son train-only; la evaluación se mantiene experimental, sin gold humano y no apta para producción. No se afirma comprensión narrativa ni calidad nativa.
