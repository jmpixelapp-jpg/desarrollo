# DATA-94 — 97 fichas procedimentales originales en 30 idiomas

**Área:** 2 — obtención y preparación de datos propios  
**Dataset:** `AREA2-DATA94-ORIGINAL-PROCEDURE-SUPPLEMENT`  
**Fecha de creación:** 2026-12-02  
**Estado inicial:** escritos creados; adquisición integral y CI pendientes.

## Cobertura y diseño
- 30 idiomas base y 67 variantes regionales: 97 tags.
- Una ficha original de dos párrafos por tag.
- Géneros `original-procedure-card-1` y `original-variant-procedure-card-1`.
- Acciones y comprobación final para préstamo, apertura de salas, inventario, archivo, seguridad, mantenimiento, bibliotecas y actividades comunitarias.
- Los textos se redactaron directamente para cada tag, sin semilla común ni copia de manuales externos.

## Procedencia y límites
Contenido original del proyecto asistido por IA: `humanAuthored:false`, `thirdPartyContentUsed:false`, `goldStatus:not-gold`, `productIntakeEligible:false`. No es escritura humana certificada, revisión nativa ni gold. Los tags regionales no certifican naturalidad dialectal. No cambia gates ni inicia interpretación.

## Archivos
- Datos: `data/original-written-procedure-supplement-30/written-procedure-supplement-30-data94.jsonl`
- Registro: `data/original-written-procedure-supplement-30/registry.json`
- Preparador: `scripts/prepare-original-procedure-supplement-30.mjs`
- Pruebas: `tests/original-procedure-supplement-30.test.mjs`
- Comando: `npm run prepare:original-procedure-supplement-30`

## Validación requerida
El preparador comprueba UTF-8, catálogo 30/97, reparto 30/67, dos párrafos, unicidad de IDs/textos, procedencia y ausencia de duplicados exactos contra DATA-30 (1.940 escritos), DATA-92 y DATA-93. Cada ficha atraviesa `acquireSourceText`; el informe no incluye manuscritos, superficies ni IDs. La adquisición completa demuestra recorrido técnico, no calidad nativa o dialectal.
