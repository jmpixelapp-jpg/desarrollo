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
- CI verificada en workflow #46812705379 sobre la revisión 5b0e17262c72450ca90e7c5539406d974f056b89: Carpeta 1 type-check/build PASS y suite 1216/1216 PASS, incluidos los cuatro tests de este lote (848–851). Carpeta 2 y 3 también pasaron type-check/build; auditoría de paquetes, muestras base e ingesta PASS. Workflow global FAILURE por suites ajenas a este lote: Carpeta 2 1001/1002 (test 454), Carpeta 3 1535/1554 y la integración entre áreas 16/23. No se modificaron carpetas 2 ni 3.

## Límites

Las estructuras psicológicas varían entre idiomas; un mismo verbo puede admitir distinto régimen o matices según contexto. La naturalidad, caso, adposición y segmentación requieren revisión competente por idioma/variante. Son borradores asistidos por IA: revisión lingüística, derechos y privacidad pendientes; no gold, no corpus empírico, sin integración. El lote aumenta únicamente **CONTENIDO-30**, no DATA-30, RUNTIME-30 ni COMPRENSIÓN-30.


## Resultado de CI — 2026-12-02

La ejecución #46812705379 confirmó la aceptación técnica de Carpeta 1: type-check/build PASS y suite 1216/1216 PASS, sin fallos ni omitidas. Los cuatro tests del lote son los casos 848–851 y todos pasaron.

Las validaciones de auditoría de los paquetes lingüísticos propios, muestras base de 30 idiomas e ingesta local también pasaron. Las compilaciones de Carpetas 2 y 3 pasaron. El workflow global no quedó verde por pruebas de otras áreas: Carpeta 2 1001/1002, Carpeta 3 1535/1554 e integración 16/23. Este lote no modificó Carpetas 2 o 3 y no se atribuye esos fallos.
