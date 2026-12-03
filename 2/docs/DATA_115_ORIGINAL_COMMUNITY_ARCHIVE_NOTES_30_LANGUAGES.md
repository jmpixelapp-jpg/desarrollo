# DATA-115 — escritos sobre custodia de archivos comunitarios en 30 idiomas

**Fecha:** 3 de diciembre de 2026. **Área:** 2. **Estado:** adquisición técnica 30/30; 27 integrados y 3 CJK en staging pendiente.

## Entrega

DATA-115 contiene 30 escritos originales sobre conservación de archivos comunitarios: uno por idioma base (`en`, `zh`, `es`, `fr`, `de`, `ru`, `ja`, `pt`, `it`, `ar`, `ko`, `nl`, `hi`, `bn`, `ur`, `tr`, `pl`, `sv`, `fa`, `id`, `vi`, `el`, `he`, `uk`, `ro`, `cs`, `th`, `da`, `no`, `ta`). Cada registro tiene tres párrafos y metadatos explícitos de idioma, escritura, dirección y procedencia.

Los textos se redactaron directamente en cada idioma; no son traducciones de una semilla compartida. Los escenarios incluyen mapas urbanos, diarios meteorológicos, registros portuarios, libros escolares, cuadernos de reparación y catálogos locales.

## Separación del corpus

| Grupo | Documentos | Ubicación | Tratamiento |
|---|---:|---|---|
| Idiomas base no CJK | 27 | `data/original-written-community-archive-notes-30/` | Integrados en el inventario `original-written-*` |
| CJK base zh / ja / th | 3 | `data/staged-community-archive-notes-cjk-30/` | Staging; no participa todavía en el auditor/minero global CJK |
| **Total del lote** | **30** | Dos JSONL y dos registros de dataset | Los 30 atraviesan adquisición |

La separación evita que el auditor dinámico de residuos CJK contabilice 418 documentos mientras el minero compartido consume su lista explícita de 415. Los tres textos CJK permanecen versionados y se adquieren con el mismo extractor, pero no se incorporan a `original-written-*` hasta que el registro de fuentes/minero/cola se actualice coordinadamente. No se cambian consumidores compartidos que están siendo modificados en PR paralelas.

## Flujo ejecutable

- Preparador: `scripts/prepare-original-community-archive-notes-30.mjs`.
- Pruebas de extremo a extremo: `tests/original-community-archive-notes-30.test.mjs`.
- Registros de dataset: `data/original-written-community-archive-notes-30/registry.json` y `data/staged-community-archive-notes-cjk-30/registry.json`.
- Ejecución desde `2/`: `node scripts/prepare-original-community-archive-notes-30.mjs`.
- El preparador valida los 30 idiomas, IDs de documento/fuente únicos, textos distintos, esquema, tres párrafos, escritura/dirección y procedencia. Audita globalmente los 27 documentos integrados y llama a `acquireSourceText` en los 30, incluidos los tres CJK en staging.
- El informe agrega métricas por idioma y lote, incluye SHA-256 de los dos JSONL y omite textos, spans, IDs y hashes individuales.

## Resultado técnico y CI verificados

La ejecución de Área 2→3 [workflow 47166529817](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47166529817) terminó en `success`: Área 2 **1.145/1.145**, Área 3 **2.303/2.303**, integración **16/16**, cero fallos.

La integración transversal [workflow 47166529786](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47166529786) también terminó en `success`: Área 1 **2.033/2.033**, Área 2 **1.145/1.145**, Área 3 **2.303/2.303**, integración **23/23**, cero fallos.

Métricas adquiridas por DATA-115 en CI:

| Métrica | Resultado |
|---|---:|
| Documentos adquiridos completos | 30/30 |
| Documentos integrados | 27 |
| Documentos CJK en staging | 3 |
| Inventario global antes / después de integrar | 2.989 / 3.016 |
| Puntos de código | 25.350 |
| Grafemas | 24.182 |
| Unidades de texto | 8.079 |
| Grafemas no resueltos | 865 |
| Desajustes de escritura / dirección | 0 / 0 |

Los 865 grafemas no resueltos se distribuyen así: zh 216, ja 210 y th 439. Los otros 27 idiomas presentan cero en esta medición del lote. Esto permite priorizar el frente de adquisición/segmentación CJK; no se interpreta como un error del texto ni como prueba de comprensión.

Estos resultados prueban el recorrido técnico de adquisición de los 30 registros; no demuestran naturalidad nativa, corrección dialectal, calidad semántica ni cobertura regional.

## Procedencia y límites

**Procedencia:** escritura sintética original asistida por IA, creada para el proyecto. No es escritura humana certificada, corpus gold ni anotación revisada por hablantes nativos. No se utilizó contenido de terceros ni se atribuye autoría/consentimiento humano. No es elegible para producto y requiere revisión lingüística independiente antes de usarse como evidencia de calidad.

DATA-115 no altera DATA-30 principal, los objetivos regionales 67, Tatoeba/Common Voice, el léxico ni las puertas G-DATA-30/G-EXTRACT-30. No inicia interpretación narrativa. La adquisición técnica del lote no autoriza pasar a la fase de interpretación de los 30 idiomas.
