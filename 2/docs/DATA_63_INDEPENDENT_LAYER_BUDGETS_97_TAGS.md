# DATA-63 — presupuestos independientes por capa en 97 tags

**Fecha:** 2026-12-02 · **Área:** 2/ · **Prioridad:** DATA-30 P0 · **Paquete:** 0.28.0.

## Objetivo

Verificar que cada capa principal de observación puede detenerse por su propio presupuesto y comunicar el rango UTF-16 pendiente sin declarar como procesada la cola. La regresión usa los 97 escritos long-form que ya existen en el corpus, uno por tag; no añade corpus ni modifica los límites de producción.

## Cobertura ejecutable

En cada uno de los 97 tags se ejecutan seis límites independientes:

| Capa | Presupuesto | Prueba |
|---|---|---|
| Segmentación de grafemas | maxGraphemes: 3 | Emite tres grafemas completos y declara la cola |
| Unidades textuales | maxUnits: 2 | Emite dos unidades y deja pendiente el resto |
| Estructura | maxItems: 2 | Limita los elementos de estructura y conserva el rango pendiente |
| Comillas | maxQuoteMarks: 2 | No publica una cita incompleta como completa |
| Secuencias numéricas | maxCandidates: 2 | Conserva dos candidatos y marca el tercero como cola |
| Puntuación | maxMarks: 1 | Conserva un signo y deja pendiente el siguiente |

La prueba comprueba por cada llamada: estado partial, rango no vacío, inicio igual a processedTextUnits, final igual a la longitud UTF-16 original y reconstrucción literal de la cola. Las muestras de comillas, números y puntuación son fixtures técnicos internos de software, no se añaden al corpus lingüístico ni se presentan como evidencia gold.

Resultado estructural esperado: **97 tags × 6 capas = 582 comprobaciones de presupuesto**. Los escritos de narración se leen directamente del JSONL del proyecto y el tag permanece en el identificador del caso.

## Privacidad y procedencia

No se almacena ni se incluye el texto fuente en informes. El test corre sobre datos propios asistidos por IA, no humanos/no gold, sin contenido de terceros. No cambia G-DATA-30, G-EXTRACT-30, RUNTIME-30 ni la puerta de interpretación.

## CI

**CI DATA-63 confirmada:** run [46832128230](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46832128230), snapshot `6f86cdb4d75f97c8593b6c190dd9f1e86fa7e062`: las seis capas completaron 97/97 casos cada una (582/582 comprobaciones); build/typecheck de Área 2 success; suite Área 2 **1.023/1.023 pass, 0 fail**; auditoría QA 30 idiomas / 97 variantes success. En el mismo run, la adquisición DATA-30 procesó 582/582 escritos, 0 parciales, 159.899 unidades y 0 mismatches de escritura/dirección. El workflow general quedó failure por el build independiente de Área 3; tests e integración de esa área se omitieron. Área 3 no fue modificada.

## Límites

Esta regresión mide comportamiento ante presupuestos; no prueba calidad lingüística, segmentación morfológica correcta, naturalidad de las variantes ni exhaustividad de cada algoritmo. Las reglas siguen siendo propias y pueden tener coberturas deliberadamente limitadas.
