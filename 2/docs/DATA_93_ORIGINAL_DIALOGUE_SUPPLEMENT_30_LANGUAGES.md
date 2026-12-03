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
