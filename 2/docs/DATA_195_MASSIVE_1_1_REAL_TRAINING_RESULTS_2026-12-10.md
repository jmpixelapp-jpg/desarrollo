# DATA-195 — resultado reproducible de entrenamiento externo MASSIVE 1.1

**Fecha:** 2026-12-10  
**Área:** DATA-30 / adquisición, preparación, entrenamiento y evaluación  
**Ejecución:** [GitHub Actions #48601903469](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48601903469)  
**Commit evaluado:** `81d3c40fb694ae497e5f214bac50d475b0eec25e`

## Resultado

La ejecución terminó correctamente en todos sus pasos: adquisición, validación de fuente, preparación de particiones, entrenamiento, verificación del modelo e informe, publicación del artefacto agregado y eliminación del staging privado.

- Fuente: Amazon MASSIVE 1.1, licencia CC BY 4.0.
- SHA-256 del archivo fuente: `4cba5faa11c71437928e17cb1b9b3d8b8e727e7ea363a3a9a8045e19c0491577`.
- Registros: 479.109; entrenamiento 333.906, validación 58.957, prueba 86.246.
- Tarea: clasificación de intención y anotaciones de escenario/slots del corpus; el modelo entrenado en esta ejecución es únicamente una cabeza auxiliar de clasificación de intención.
- Etiquetas de intención: 60.
- Modelo: `data30-massive-intent-mlp-4`, MLP experimental de una capa oculta con embeddings de n-gramas de caracteres.
- Épocas: 10; mejor época: 10.
- SHA-256 del modelo: `fee469fb190287477eb57db2e58e66961f65303d22396f406265412ef451c8a3`.

## Métricas independientes

| Métrica | Validación | Prueba |
|---|---:|---:|
| Ejemplos | 58.957 | 86.246 |
| Accuracy | 42,9075 % | 43,5452 % |
| Macro-F1 | 39,4880 % | 39,4245 % |
| Cross-entropy | 2,209865 | 2,181016 |

Baseline mayoritario en test: accuracy 7,0276 %, Macro-F1 0,2226 %. El resultado del modelo supera ese baseline simple, pero todavía deja un margen amplio de error. No se debe presentar como comprensión general ni como rendimiento listo para producción.

## Cobertura real de la fuente

El manifiesto de adquisición registró 29 tags exactos y 28 idiomas base:

`ar-SA, bn-BD, zh-CN, zh-TW, da-DK, de-DE, el-GR, en-US, es-ES, fa-IR, fr-FR, he-IL, hi-IN, id-ID, it-IT, ja-JP, ko-KR, nb-NO, nl-NL, pl-PL, pt-PT, ro-RO, ru-RU, sv-SE, ta-IN, th-TH, tr-TR, ur-PK, vi-VN`.

**Faltantes de esta fuente:** checo (`cs`) y ucraniano (`uk`). Chino tiene dos tags regionales; noruego está representado por `nb-NO`. Por tanto, esta ejecución no cubre 30/30 idiomas ni 97/97 variantes del proyecto. Que el corpus tenga 29 tags no cambia esa meta.

## Límites de uso y privacidad

- MASSIVE es un conjunto de NLU orientado a clasificación de intenciones, escenarios y slots. No es un corpus de narrativa ni gold de personajes, memoria, eventos, diálogos, referencias o causalidad.
- El entrenamiento de este run no entrenó una cabeza de slots; solo la clasificación auxiliar de intención.
- El modelo no retiene las frases originales ni identificadores de trabajadores.
- El conjunto de prueba no se utilizó para optimizar hiperparámetros.
- Se conservó la atribución exigida por CC BY 4.0.
- Los textos de origen se mantuvieron en staging privado y fueron eliminados al finalizar el workflow.
- El modelo se mantiene como artefacto auxiliar de entrenamiento/evaluación; no cambia gates ni se declara integrado al runtime.

## Próximas acciones priorizadas

1. Completar cobertura de checo y ucraniano con fuentes independientes y licencias verificadas; no inferir cobertura desde aliases.
2. Incorporar corpus narrativos autorizados para entrenar/evaluar por separado personajes, referencias, eventos, diálogos y causalidad.
3. Mejorar clases minoritarias e idiomas de menor rendimiento con muestreo equilibrado y calibración únicamente sobre validación.
4. Comparar nuevas arquitecturas contra este checkpoint usando exactamente las mismas particiones y reportar accuracy, Macro-F1, cross-entropy y métricas por idioma/tag.
5. Mantener separados los perfiles auxiliares de intención y cualquier modelo narrativo hasta que existan evaluaciones específicas y reproducibles.

**Estado:** entrenamiento externo real completado y medido; cobertura 30 idiomas/97 variantes, comprensión narrativa y elegibilidad de producción siguen pendientes.
