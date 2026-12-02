# OWN-BASE-COMPARISON-QUANTITY-60 — gradación y cuantificación escalar

**Fecha:** 2026-12-01  
**Estado:** borrador original asistido por IA; revisión lingüística, derechos y privacidad pendientes.  
**Lote:** `OWN-BASE-COMPARISON-QUANTITY-60-2026-12-01`  
**Datos:** `data/own-language-packs/drafts/own-original-comparison-quantity-60-v0.1.0.jsonl`

## Contenido

Se añadieron 60 registros nuevos para los 30 idiomas base, dos por idioma:
- 30 comparativos de grado de altura entre dos crestas, con construcción comparativa, referente comparado y estándar de comparación anotados.
- 30 ejemplos de cuantificación escalar de cantidad pequeña/restringida, con el marcador cuantificador y su alcance nominal.

Las frases se redactaron directamente para cada lengua y se clasifican como borradores originales asistidos por IA. No proceden de corpus externos, no se tradujeron desde una lengua pivote y no son gold ni corpus humano.

## Cobertura

| Código | Idioma | Comparativo | Cuantificación |
|---|---|---:|---:|
| en | Inglés | 1 | 1 |
| zh | Chino mandarín | 1 | 1 |
| es | Español | 1 | 1 |
| fr | Francés | 1 | 1 |
| de | Alemán | 1 | 1 |
| ru | Ruso | 1 | 1 |
| ja | Japonés | 1 | 1 |
| pt | Portugués | 1 | 1 |
| it | Italiano | 1 | 1 |
| ar | Árabe | 1 | 1 |
| ko | Coreano | 1 | 1 |
| nl | Neerlandés | 1 | 1 |
| hi | Hindi | 1 | 1 |
| bn | Bengalí | 1 | 1 |
| ur | Urdu | 1 | 1 |
| tr | Turco | 1 | 1 |
| pl | Polaco | 1 | 1 |
| sv | Sueco | 1 | 1 |
| fa | Persa (farsi) | 1 | 1 |
| id | Indonesio | 1 | 1 |
| vi | Vietnamita | 1 | 1 |
| el | Griego | 1 | 1 |
| he | Hebreo | 1 | 1 |
| uk | Ucraniano | 1 | 1 |
| ro | Rumano | 1 | 1 |
| cs | Checo | 1 | 1 |
| th | Tailandés | 1 | 1 |
| da | Danés | 1 | 1 |
| no | Noruego | 1 | 1 |
| ta | Tamil | 1 | 1 |
| **Total** | **30 idiomas** | **30** | **30** |

## Procedencia y validación

Los IDs son nuevos (`own-base-ext11-{code}-...`). Cada fila contiene metadatos de idioma, escritura y dirección, familia/clase, texto, anotaciones UTF-16 y nota en español. Se conserva `candidate`, revisión nativa pendiente, derechos/privacidad pendientes, `not-gold`, `not-empirical-corpus` y `packageIntegration=false`.

- Verificador: `scripts/verify-own-comparison-quantity-60.mjs`.
- Pruebas: `tests/own-comparison-quantity-60.test.mjs`.
- Comando: `npm run verify:comparison-quantity`.
- Controles: parseo JSONL, 60 filas, IDs/oraciones únicos, 30/30 idiomas, metadatos, cobertura de escritura por oración, spans UTF-16 y marcador cuantificador dentro de su alcance.
- Pruebas negativas de span comparativo alterado, fila ausente y alcance cuantificado inválido.

Se comprobó durante la generación la cobertura e integridad de offsets. Node.js/npm y CI para este lote todavía deben ejecutarse en el repositorio; no se declara aprobada la naturalidad lingüística sin revisión competente.

## Siguiente lote

Crear 60 ejemplos de relaciones espaciales, trayectorias y localización, dos por idioma base, con marcadores y argumentos anotados.
