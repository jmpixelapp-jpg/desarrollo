# DATA-105 — 97 relatos originales de historia oral comunitaria

**Fecha:** 3 de diciembre de 2026. **Área:** 2 — obtención y preparación de escritos en 30 idiomas y 97 tags.

## Entrega

Se incorporan 97 relatos originales de tres párrafos: 30 tags base y 67 variantes regionales. Cada texto se compuso directamente en la lengua/tag declarado, sin semilla común ni traducción encadenada. El tema general es la preservación de memorias comunitarias, pero los escenarios, fuentes, objetos y conflictos documentales varían por idioma y locale.

## Archivos y ejecución

- Datos: `data/original-written-oral-history-supplement-30/written-oral-history-supplement-data105.jsonl`
- Registro: `data/original-written-oral-history-supplement-30/registry.json`
- Preparador: `scripts/prepare-original-oral-history-supplement-97.mjs`
- Pruebas: `tests/original-oral-history-supplement-97.test.mjs`
- Comando: `npm --prefix 2 run prepare:original-oral-history-supplement-97`

El preparador valida el catálogo exacto 30/97, reparto 30+67, tres párrafos, longitud, IDs/textos únicos, procedencia y deduplicación exacta frente a DATA-30 y DATA-92–DATA-104. Cada registro debe completar `acquireSourceText` sin mismatch de escritura ni dirección. El informe agrega métricas por idioma/tag y no incluye manuscritos, superficies, IDs ni hashes de texto individuales.

## Separación y límites

Son escritos originales asistidos por IA: no son textos humanos certificados, gold ni muestras dialectales validadas por hablantes nativos. El lote se mantiene separado del DATA-30 principal, de las fuentes externas CC0, de los datos QA y del producto. No modifica gates ni inicia interpretación narrativa.

## Preflight de contenido medido

El JSONL contiene 97/97 tags únicos, 30 escritos base y 67 regionales, 97 IDs de documento y fuente únicos, y 97 textos únicos. Los 97 documentos tienen tres párrafos. Total: 55,740 puntos de código; rango de longitud documental: 183–869 puntos de código; mínimo por párrafo: 49. Desglose completo: `reports/data105-original-oral-history-content-preflight.json`.

**Adquisición y deduplicación verificadas:** 97/97 escritos completos, 0 parciales, 0 discrepancias de escritura/dirección; 97 IDs de documento, 97 IDs de fuente y 97 textos únicos. Se deduplicó frente a 2.862 documentos anteriores. Métricas: 55.740 puntos de código, 53.271 grafemas y 18.228 unidades; permanecen 2.274 grafemas no resueltos (zh 1.366, ja 340, th 568).

**Historial CI corregido:** el primer workflow #47051966096 terminó en `failure` en la suite general de Área 2 por una expectativa histórica de 399 documentos CJK; no debe citarse como run verde. Después de actualizar el total esperado a 412, Área 2→3 #47052287520 pasó con 1.110/1.110 pruebas de Área 2, 2.303/2.303 de Área 3 y 16/16 integraciones; el workflow transversal #47052287547 también terminó success. La confirmación posterior #47052547768 (Área 2→3) y #47052547685 (transversal) terminó success.

**Minería CJK medida:** 412 documentos (zh 282, ja 65, th 65); partición documental train/holdout, sin inserción automática del léxico y con revisión manual requerida. La integración de main #47057301468 también terminó success sobre el commit `7366e12e0cae8458fc7c47c9c2398c330aae7094`; esa referencia no se extiende automáticamente a commits posteriores.
