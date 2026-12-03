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

**Estado honesto:** el preflight del contenido estático ha pasado. La adquisición completa DATA-106, la deduplicación y el resultado del minero quedan pendientes de CI.

## Separación

DATA-106 permanece fuera del corpus principal DATA-30, de fuentes externas CC0, QA, gold y producto. No cambia gates y no inicia interpretación narrativa.
