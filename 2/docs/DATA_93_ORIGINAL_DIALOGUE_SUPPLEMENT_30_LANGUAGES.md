# DATA-93 — suplemento de 97 diálogos originales en 30 idiomas

**Área:** 2 — obtención y preparación de escritos propios  
**Dataset:** `AREA2-DATA93-ORIGINAL-DIALOGUE-SUPPLEMENT`  
**Fecha:** 2026-12-02  
**Estado inicial:** datos creados; validación automatizada pendiente.

## Alcance
97 diálogos de dos párrafos: 30 tags base y 67 regionales. Cada registro tiene ID de documento y fuente propios, género de diálogo y metadatos de escritura/dirección derivados del catálogo local. Los textos se redactaron directamente para cada tag, sin semilla textual común ni cadena de traducción.

## Procedencia
Todo el contenido es original del proyecto con asistencia de IA: `humanAuthored:false`, `thirdPartyContentUsed:false`, `goldStatus:not-gold`, `productIntakeEligible:false`. No es escritura humana certificada, revisión nativa ni certificación dialectal. No eleva puertas ni habilita interpretación.

## Archivos
- Datos: `data/original-written-dialogue-supplement-30/written-dialogue-supplement-30-data93.jsonl`
- Registro: `data/original-written-dialogue-supplement-30/registry.json`
- Preparador: `scripts/prepare-original-dialogue-supplement-30.mjs`
- Pruebas: `tests/original-dialogue-supplement-30.test.mjs`
- Comando: `npm run prepare:original-dialogue-supplement-30`

## Controles
El preparador comprueba UTF-8, 97 tags, reparto 30/67, IDs y textos únicos, dos párrafos, procedencia, ausencia de duplicados frente a DATA-30 y DATA-92, y procesa cada muestra con `acquireSourceText`. El informe contiene métricas agregadas sin texto, superficies ni IDs. Una adquisición completa acredita recorrido técnico del extractor, no calidad lingüística nativa.

## Validación CI completada

**Workflow:** [Area 2-3 narrative integration — run 47005747479](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47005747479)  
**Commit probado:** `8cf38f82823d45fff4eddb5e09211415ef1cdf3d`  
**Resultado del workflow:** `success`.

Comprobaciones completadas correctamente:

- Typecheck y build independientes de Área 2 y Área 3.
- Suite completa de pruebas de Área 2: success. Incluye la ejecución de los 97 registros DATA-93 a través de `acquireSourceText`.
- La prueba DATA-93 verifica 97/97 documentos completos, 0 parciales, 30 idiomas, 97 tags, 97 textos únicos y cero discrepancias de escritura/dirección.
- Auditoría del corpus de QA asistido por IA: success.
- Suite completa de Área 3: success.
- Pruebas reales de integración Área 2 → Área 3: success.

La prueba también verifica que el informe agregado no exponga texto fuente, superficies ni IDs. La validación confirma el recorrido técnico por el extractor; no certifica naturalidad nativa, calidad dialectal ni interpretación semántica. DATA-93 conserva `humanAuthored:false`, `goldStatus:not-gold`, `productIntakeEligible:false`; no altera ninguna puerta.

