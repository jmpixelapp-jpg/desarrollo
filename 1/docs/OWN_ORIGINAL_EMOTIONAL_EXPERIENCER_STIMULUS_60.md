# OWN-BASE-EMOTIONAL-EXPERIENCER-STIMULUS-60 — experimentante y estímulo emocional

**Fecha:** 2026-12-02  
**Lote:** `OWN-BASE-EMOTIONAL-EXPERIENCER-STIMULUS-60-2026-12-02` · **Versión:** 0.1.0  
**Archivo:** `data/own-language-packs/drafts/own-original-emotional-experiencer-stimulus-60-v0.1.0.jsonl`  
**Estado:** borradores originales asistidos por IA; revisión competente pendiente.

## Auditoría de novedad

Se inspeccionó el inventario JSONL de borradores de esta carpeta. Los lotes anteriores cubren observación testimonial, evidencialidad, causación, instrumentalidad, comitativo, destinatario y benefactivo, entre otros fenómenos. No se encontró un lote específico que anote el participante experimentante de una emoción y el estímulo que desencadena una respuesta emocional.

Este lote separa:
- **Experimentante emocional:** participante animado que siente un estado afectivo.
- **Estímulo emocional:** entidad/evento que desencadena una respuesta afectiva en otra persona.

No se interpreta al experimentante como beneficiario, destinatario, instrumento o agente intencional. El estímulo psicológico tampoco se etiqueta automáticamente como agente volitivo.

## Contenido incorporado

Se añadieron **60 oraciones originales**, dos por idioma base:
| Clase | Registros | Cobertura |
|---|---:|---:|
| Experimentante en estado emocional | 30 | 30/30 idiomas |
| Estímulo que provoca respuesta emocional | 30 | 30/30 idiomas |
| **Total** | **60** | **30/30 idiomas** |

Los textos se redactaron directamente en cada lengua objetivo; no se tradujeron en serie desde una oración pivote ni se copiaron textos/datasets de terceros. Se conservaron estrategias distintas, incluidos experimentantes dativos o locativos donde aparece esa construcción.

## Anotación

- Experimentante: `experiencerSpan` y `psychologicalPredicateSpan`.
- Estímulo: `stimulusSpan`, `psychologicalPredicateSpan` y `experiencerSpan`.
- Cada fila incluye idioma/tag, escritura, dirección, ID, clase semántica, estrategia candidata y nota de análisis en español.
- Los offsets son UTF-16 y se comprueban con `sentence.slice(startUtf16, endUtf16)`.

## Verificación reproducible

- Verificador: `scripts/verify-own-emotional-experiencer-stimulus-60.mjs`
- Pruebas: `tests/own-emotional-experiencer-stimulus-60.test.mjs`
- Comando: `npm run verify:emotional-experiencer-stimulus`
- Prevalidación: 60 filas; 30/30 idiomas; 60 IDs únicos; 60 oraciones únicas; 210 spans UTF-16 exactos.
- CI: pendiente de ejecución para el commit de esta tanda.

## Límites

Las estructuras psicológicas varían entre idiomas; un mismo verbo puede admitir distinto régimen o matices según contexto. La naturalidad, caso, adposición y segmentación requieren revisión competente por idioma/variante. Son borradores asistidos por IA: revisión lingüística, derechos y privacidad pendientes; no gold, no corpus empírico, sin integración. El lote aumenta únicamente **CONTENIDO-30**, no DATA-30, RUNTIME-30 ni COMPRENSIÓN-30.
