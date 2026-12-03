# DATA-118 — auditoría de recibos privados de PleIAs Common Corpus

**Área:** 2 — adquisición y preparación.  
**Estado:** implementación en rama de trabajo; pendiente de CI.  
**Uso:** exclusivamente entrenamiento auxiliar privado. No es DATA-30 ni entrada de producto.

## Problema

El registro externo ya permite PleIAs Common Corpus con filtro de derechos por documento, pero el auditor de cobertura solo conciliaba Tatoeba CC0 y Common Voice. Por eso la preparación local de Common Corpus no se reflejaba en el estado de cobertura 30/97.

La ficha oficial describe un dataset grande, multilingüe y con campos de licencia, idioma, identificador/origen y texto por documento. No se debe descargar el dataset completo para probar un importador: el trabajo aquí se limita a recibos agregados de una preparación privada ya ejecutada.

## Implementación

- Incorpora PleIAs Common Corpus como tercera fuente autorizada en el auditor de cobertura externa.
- El recibo solo se lee desde una ruta explícita bajo `2/.private-training-corpus/`; se rechazan enlaces simbólicos, archivos fuera de la raíz privada, JSON inválido o recibos demasiado grandes.
- Concilia `acceptedDocuments`, `rejectedDocuments`, `duplicateTexts` e `inputRecords`.
- Comprueba que los subtotales de idioma, tag y licencia sumen el total aceptado.
- Verifica que los tags regionales se mapeen a su idioma base usando el catálogo real 30/97 (incluye reglas de tags como `nb`/`nn` del paquete `no`).
- Acepta únicamente licencias normalizadas `public-domain`, `cc0-1.0`, `cc-by-4.0` y `odc-by-1.0`; exige que los registros CC-BY/ODC coincidan con `attributionRequiredDocuments`.
- Confirma `trainingOnly`, ausencia de texto fuente y metadatos de hablantes/audio/demografía, y `gateEffect/data30InventoryEffect/productCorpusEffect = none`.
- Añade cobertura combinada por idioma base y por tag exacto entre Tatoeba, Common Voice y Common Corpus. No convierte fallbacks base en cobertura regional.

## Uso con una preparación real

Preparar un subconjunto JSONL local previamente filtrado:

```bash
npm --prefix 2 run prepare:external-training-corpus -- --format common-corpus-jsonl --dataset-version SNAPSHOT --input ./subset.jsonl
```

Si el conjunto incluye licencias que requieren atribución, permitirlas de forma explícita:

```bash
npm --prefix 2 run prepare:external-training-corpus -- --format common-corpus-jsonl --dataset-version SNAPSHOT --input ./subset.jsonl --allow-attribution
```

El preparador genera, en el workspace privado, `2/.private-training-corpus/pleias-common-corpus/SNAPSHOT/preparation-report.json`. Para conciliarlo:

```bash
npm --prefix 2 run audit:external-training-coverage -- --common-corpus-report ./.private-training-corpus/pleias-common-corpus/SNAPSHOT/preparation-report.json
```

El path se resuelve desde `2/` y debe permanecer bajo `.private-training-corpus/`. Si no se proporciona recibo, el auditor informa `awaiting-private-preparation-report`; no inventa una importación.

## Pruebas

- Sin recibo: Common Corpus se presenta como pendiente y no aumenta la cobertura.
- Recibo válido: reconcilia base `en` + `en-US` + `pt-BR`, separa un fallback de dos tags regionales y valida Public Domain/CC0/CC-BY con una unidad atribuible.
- Recibo incoherente: rechaza discrepancias entre licencias CC-BY/ODC y atribución requerida.
- Privacidad: rechaza recibos que resuelven fuera de la raíz privada.

## Límites y estado real

Esta entrega implementa el auditor y sus pruebas; **no descarga ni afirma haber importado Common Corpus**. La cobertura real de PleIAs solo aumentará cuando exista un recibo local válido. El dataset externo sigue fuera de Git y separado de DATA-30.

No se habilita runtime ni cambia G-DATA-30/G-EXTRACT-30. Los conteos de fuentes auxiliares no demuestran escritura humana, calidad literaria, comprensión semántica ni revisión nativa.

Fuente pública de metadatos del dataset: https://huggingface.co/datasets/PleIAs/common_corpus
