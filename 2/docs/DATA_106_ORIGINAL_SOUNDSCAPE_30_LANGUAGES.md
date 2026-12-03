# DATA-106 — registros originales de campo de paisaje sonoro comunitario

**Fecha:** 3 de diciembre de 2026. **Área:** 2 — adquisición y preparación de escritos en 30 idiomas / 97 tags.

## Contenido creado

DATA-106 incorpora 97 registros de campo originales sobre paisaje sonoro comunitario: 30 idiomas base y 67 variantes regionales. Cada registro contiene tres párrafos y se compuso directamente en el idioma base del tag con un punto de observación diferenciado. Las variantes son borradores regionalizados y no se presentan como certificación dialectal nativa.

Preflight estático del JSONL:
- 97 documentos, 97 tags, 97 IDs de documento, 97 IDs fuente y 97 textos únicos.
- Reparto 30+67.
- Tres párrafos por documento.
- 46.337 puntos de código; mínimo 188 por documento y 57 por párrafo.
- Procedencia: original asistido por IA, no humano certificado, no gold, no elegible para producto.

Informe: `reports/data106-soundscape-content-preflight.json`.

## Preparación ejecutable

- Datos: `data/original-written-soundscape-supplement-30/soundscape-supplement-data106.jsonl`.
- Registro: `data/original-written-soundscape-supplement-30/registry.json`.
- Preparador: `scripts/prepare-original-soundscape-supplement-97.mjs`.
- Pruebas: `tests/original-soundscape-supplement-97.test.mjs`.
- Comando: `npm --prefix 2 run prepare:original-soundscape-supplement-97`.

El preparador exige cobertura exacta 30/97, validación de procedencia, IDs/textos únicos, deduplicación frente a DATA-30 y DATA-92–DATA-105, y paso individual por `acquireSourceText`. El informe agrega señales por idioma y tag sin exponer manuscritos, superficies, IDs ni hashes individuales.

## Minería CJK

El minero ahora incorpora DATA-106. Tras añadir los 13 escritos CJK del lote, la regresión espera **425 documentos**: 291 zh, 67 ja y 67 th. El algoritmo v3 ordena candidatos por soporte documental train/holdout y diversidad de contexto lateral, exponiendo solo recuentos. El vocabulario no se inserta automáticamente; requiere revisión manual.

## Adquisición y CI medidos

DATA-106 pasó el preparador y el CI: **97/97 completos**, 0 parciales, 0 discrepancias de escritura/dirección. Deduplicó contra 2.959 documentos previos. Métricas: 46.337 puntos de código, 44.254 grafemas, 14.854 unidades y 2.011 grafemas sin resolver (zh 1.214, ja 244, th 553).

El minero CJK aprobó con 425 documentos (zh 291, ja 67, th 67), partición documental train/holdout y sin auto-inserción léxica.

Suites del run Área 2→3 #47055885876: Área 2 1.117/1.117, Área 3 2.303/2.303, integración 16/16. El workflow transversal 1→2→3 #47055885927 también terminó en success.

Informe agregado: `reports/data106-original-soundscape-acquisition-summary.json`. La adquisición técnica no certifica naturalidad regional ni comprensión semántica.

## Separación

DATA-106 permanece fuera del corpus principal DATA-30, de fuentes externas CC0, QA, gold y producto. No cambia gates y no inicia interpretación narrativa.
