# DATA-107 — notas originales de infraestructura hídrica en 30 idiomas

**Fecha:** 3 de diciembre de 2026. **Área:** 2 — obtención y preparación de escritos.

## Entrega

Se preparó un lote de 30 escritos originales, uno en cada idioma base del catálogo: en, zh, es, fr, de, ru, ja, pt, it, ar, ko, nl, hi, bn, ur, tr, pl, sv, fa, id, vi, el, he, uk, ro, cs, th, da, no y ta. Cada texto tiene tres párrafos y aborda un caso de observación, mantenimiento y verificación de infraestructura hídrica comunitaria.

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

Estas cifras describen integridad y estructura, no naturalidad lingüística. El paso por `acquireSourceText`, la deduplicación y las métricas por idioma quedan sujetos a la CI del commit; no se anticipan como resultados validados.

## Procedencia y límites

Son textos originales asistidos por IA: no son escritos humanos certificados, testimonios auténticos ni corpus gold. No tienen revisión por hablantes nativos. El lote no modifica el DATA-30 principal, no incorpora contenido de terceros, no habilita interpretación narrativa ni cambia gates.

**Estado:** preparado en una rama dedicada; pendiente de CI y revisión antes de integrar en main.
