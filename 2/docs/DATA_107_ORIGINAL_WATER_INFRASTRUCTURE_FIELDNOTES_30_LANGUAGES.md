# DATA-107 — notas originales de infraestructura hídrica en 30 idiomas

**Fecha:** 3 de diciembre de 2026. **Área:** 2 — obtención y preparación de escritos.

## Entrega

Se preparó y validó técnicamente en CI un lote de 30 escritos originales, uno en cada idioma base del catálogo: en, zh, es, fr, de, ru, ja, pt, it, ar, ko, nl, hi, bn, ur, tr, pl, sv, fa, id, vi, el, he, uk, ro, cs, th, da, no y ta. Cada texto tiene tres párrafos y aborda un caso de observación, mantenimiento y verificación de infraestructura hídrica comunitaria.

El lote cubre 30 tags base; no contiene ni simula 67 variantes regionales. Los textos se redactaron directamente en cada idioma y no derivan de una semilla común.

## Archivos y proceso

- Datos: `data/original-written-water-infrastructure-fieldnotes-30/water-infrastructure-fieldnotes-data107.jsonl`
- Registro: `data/original-written-water-infrastructure-fieldnotes-30/registry.json`
- Preflight de contenido: `reports/data107-original-water-infrastructure-content-preflight.json`
- Preparador: `scripts/prepare-original-water-infrastructure-fieldnotes-30.mjs`
- Pruebas: `tests/original-water-infrastructure-fieldnotes-30.test.mjs`
- Comando: `npm --prefix 2 run prepare:original-water-infrastructure-fieldnotes-30`

El preflight revisa cobertura, unicidad, tres párrafos, longitud y procedencia. El preparador realiza deduplicación exacta contra DATA-30 y DATA-92–DATA-105 y ejecuta cada escrito mediante `acquireSourceText`. Las pruebas también comprueban la ampliación de los documentos CJK en el minero.

## Preflight de contenido

- Registros: 30/30.
- IDs de documento/fuente/textos únicos: 30/30.
- Tres párrafos: 30/30.
- Mínimo de puntos de código por escrito: 223.
- Mínimo de puntos de código por párrafo: 66.
- Total de puntos de código: 19.834.

Estas cifras describen integridad y estructura, no naturalidad lingüística.

## Adquisición y validación CI

- `acquireSourceText`: 30/30 completos, 0 parciales.
- Deduplicación exacta frente a 2.959 documentos anteriores: 30 textos nuevos aceptados; 30 IDs de documento y fuente únicos.
- Discrepancias de escritura/script: 0; discrepancias de dirección: 0.
- Señales: 19.834 puntos de código, 18.906 grafemas y 6.661 unidades de texto.
- Grafemas no resueltos: 656; zh 163, ja 172 y th 321. Son señales de segmentación, no errores lingüísticos demostrados.
- Minería CJK: 415 documentos (zh 283, ja 66, th 66); partición documental, revisión manual y sin inserción léxica automática.

| Idioma | Documentos | Entrenamiento | Reserva | Candidatos elegibles |
|---|---:|---:|---:|---:|
| Chino (zh) | 283 | 233 | 50 | 3 |
| Japonés (ja) | 66 | 58 | 8 | 11 |
| Tailandés (th) | 66 | 46 | 20 | 104 |
| **Total** | **415** | **337** | **78** | **118** |

Los 104 candidatos tailandeses incluyen fragmentos y secuencias solapadas; el número no equivale a 104 palabras validadas. Todos los candidatos requieren revisión contextual antes de cualquier incorporación léxica.
- Área 2 → Área 3: run #47081647060, `success`; integración transversal: run #47081647017, `success`; HEAD `bb12bc43d602ba702c54e189e2726a7ee265fad0`.

La cobertura de adquisición demuestra que el lote recorrió el pipeline técnico. No demuestra naturalidad, calidad dialectal, comprensión semántica ni autoría humana.

## Procedencia y límites

Son textos originales asistidos por IA: no son escritos humanos certificados, testimonios auténticos ni corpus gold. No tienen revisión por hablantes nativos. El lote no modifica el DATA-30 principal, no incorpora contenido de terceros, no habilita interpretación narrativa ni cambia gates.

**Estado:** adquisición técnica validada en CI en la rama dedicada; PR #100 abierta y aún no integrada en main. La revisión lingüística humana/nativa sigue pendiente.
