# DATA-106 — 97 notas originales de estudio de campo en 30 idiomas

**Área:** 2 — obtención y preparación de datos propios  
**Dataset:** `AREA2-DATA106-ORIGINAL-FIELD-STUDY-CASE-NOTES`  
**Fecha:** 2026-12-02  
**Estado de trabajo:** datos, registro, preparador y pruebas preparados; corrección de importación y sustitución de duplicados aplicadas; validación CI final pendiente.

## Cobertura y formato

- 30 idiomas base y 67 variantes regionales: los 97 tags del catálogo.
- Una nota independiente por tag, tres párrafos por documento.
- Estructura: pregunta de campo; método y condiciones repetibles; observación acotada, limitaciones y continuidad.
- Temas diferentes según el tag: drenaje, humedad, filtros, señalización, ventilación, iluminación, cultivos, almacenamiento, mediciones ambientales y mantenimiento.

## Procedencia y límites

Textos originales del proyecto asistidos por IA: `humanAuthored:false`, `thirdPartyContentUsed:false`, `goldStatus:not-gold`, `productIntakeEligible:false`. No son escritura humana certificada, revisión nativa ni gold. El tag regional identifica la cobertura pretendida, no certifica naturalidad dialectal.

## Archivos

- Datos: `data/original-written-field-case-supplement-30/written-field-case-supplement-30-data106.jsonl`
- Registro: `data/original-written-field-case-supplement-30/registry.json`
- Preparador: `scripts/prepare-original-field-study-case-notes-30.mjs`
- Pruebas: `tests/original-field-study-case-notes-30.test.mjs`
- Comando: `npm run prepare:original-field-study-case-notes-30`
- Informe: `reports/data106-original-field-study-case-note-acquisition.json`

## Criterios de aceptación

- 97/97 tags presentes; 30 idiomas base y 67 variantes.
- 97 IDs de documento, 97 IDs de fuente y 97 textos únicos.
- Tres párrafos por texto, 25 puntos de código como mínimo por párrafo y 150 por documento.
- Deduplicación SHA-256 contra DATA-30 y DATA-92 a DATA-105: 2.959 documentos previos. Auditoría manual posterior a sustituciones: 0 duplicados exactos.
- 97/97 adquisiciones completas; cero parciales; cero discrepancias de escritura y dirección.
- Informe sin texto fuente, superficies ni IDs.
- `gateEffect:none`; `interpretation:not-started`.

## Estado CI

La primera ejecución falló por una importación de test que conservaba el nombre de la función anterior; el nombre fue corregido. La ejecución posterior debe pasar preparador, pruebas específicas y suites de integración antes de declarar adquisición completa.

## Frente paralelo de diagnóstico CJK

Se añade `diagnoseCjkResidualContexts` y `npm run report:cjk-residual-contexts`. El análisis procesa documentos completos del corpus base y DATA-92–DATA-106, agrupa los tramos no resueltos por huella SHA-256, recurrencia documental, longitud y tipo de unidad vecina. El informe no incluye superficies fuente ni identificadores y no transforma residuos en candidatos léxicos de forma automática.

## Próxima continuidad

Continuar aumentando la variedad y longitud de los textos completos en los 30 idiomas. Priorizar más contextos para zh/ja/th y conservar los tramos no resueltos del extractor provisional; no introducir fragmentos dudosos para bajar métricas.
