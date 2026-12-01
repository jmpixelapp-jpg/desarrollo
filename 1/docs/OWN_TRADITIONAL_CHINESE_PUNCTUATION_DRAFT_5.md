# LNG-011B.26 — Muestras originales de puntuación en chino tradicional

**Área:** 1 — Ingesta  
**Familia candidata:** `punctuation-typography`  
**Escritura:** Hant (caracteres Han en chino tradicional)  
**Variantes:** `zh-Hant`, `zh-Hant-TW`, `zh-Hant-HK`, `zh-TW`, `zh-HK`  
**Estado:** borrador original asistido por IA, pendiente de revisión humana y derechos; no integrado a paquetes activos.

## 1. Por qué es un lote separado

La fuente tipográfica base de `zh` usa chino simplificado. Para no contar texto Hans como contenido Hant, las cinco variantes tradicionales se excluyeron deliberadamente de la baseline regional anterior. Este lote aporta seis muestras nuevas escritas directamente en caracteres tradicionales para cada una de esas cinco etiquetas.

## 2. Cobertura

Se incluyen seis tipos por variante:
- enunciado;
- pregunta;
- cita;
- diálogo;
- número/fecha;
- puntos suspensivos.

Total: **5 variantes × 6 tipos = 30 muestras**. Se preserva el script `Hani` y dirección `ltr`. Los cinco tags comparten una baseline de contenido tradicional; no se afirma que las convenciones de Taiwán y Hong Kong sean idénticas ni distintas. El objetivo es que el material sea revisado y luego regionalizado solo con evidencia.

## 3. Procedencia y límites

Todas las filas:
- son `assistant-generated-original-sample`;
- declaran `no-third-party-dataset-used`;
- mantienen revisión `pending-native-speaker-review`;
- mantienen derechos `pending-formal-human-confirmation`.

El registro declara `regionalOrEditorialDifferenceClaimed=false`, `empiricalStatus=not-empirical-corpus`, `packageIntegration=false` y `gData30Effect=none`. No constituyen corpus humano, gold, norma editorial aprobada ni paquete READY_OFFLINE.

## 4. Generación y validación

- Generador: `scripts/create-traditional-chinese-punctuation-draft.mjs`.
- Pruebas: `tests/traditional-chinese-punctuation-draft.test.mjs`.
- Crear: `npm --prefix 1 run draft:traditional-chinese-punctuation`.
- Verificar: `npm --prefix 1 run verify:traditional-chinese-punctuation-drafts`.

El generador calcula puntos de código, byteLength y SHA-256, y valida seis muestras por tag con el contrato de puntuación. Las pruebas verifican los 30 registros, escritura tradicional, los seis tipos por variante y correspondencia exacta entre la generación y los archivos publicados.

## 5. Condición de cierre

Se necesita revisión humana competente en chino tradicional, con distinción explícita entre zh-Hant-TW y zh-Hant-HK donde existan diferencias verificables, además de confirmación de derechos. Mantener en `drafts/` hasta cerrar esas revisiones. No cambiar G-DATA-30.


## Publicación e integridad

Archivo: `samples.jsonl`; 30 filas, 22.489 bytes UTF-8. SHA-256: `fe8d4ea442c709a3682c2d863785b45c06d6845953600d4d36712c1030ccadae`. El índice registra cinco variantes, seis muestras por tag y el mismo digest. La prueba compara el contenido publicado con la generación y valida el contrato por variante. CI pendiente al publicar esta nota.
