# DATA-94 — 97 fichas procedimentales originales en 30 idiomas

**Área:** 2 — obtención y preparación de datos propios  
**Dataset:** `AREA2-DATA94-ORIGINAL-PROCEDURE-SUPPLEMENT`  
**Fecha de creación:** 2026-12-02  
**Estado:** 97/97 fichas adquiridas técnicamente; CI integral confirmada.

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

## Resultado de adquisición y CI

**Commit de datos/corrección:** [`54618ee`](https://github.com/jmpixelapp-jpg/desarrollo/commit/54618eecea525b9d28ec1cfd2b0e1920a7e86a16).

- **Cobertura:** 30/30 idiomas, 97/97 tags, 30 fichas base y 67 regionales.
- **Adquisición:** 97/97 documentos completos; 0 parciales; 97 textos únicos; 0 discrepancias de escritura o dirección.
- **Duplicados:** la prueba recorrió 2.134 documentos previos (1.940 DATA-30 + 97 DATA-92 + 97 DATA-93) y no encontró colisiones exactas.
- **Área 2:** 1.080/1.080 pruebas aprobadas; incluye ambas pruebas DATA-94.
- **Área 3:** 2.243/2.243 pruebas aprobadas.
- **Integración real Área 2 → Área 3:** 16/16 pruebas aprobadas.
- **Integración transversal Áreas 1 → 2 → 3:** Área 1 1.740/1.740; Área 2 1.080/1.080; Área 3 2.243/2.243; integración 23/23.

Workflows:
- [Área 2 → 3 — run 47018570032](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47018570032): **success**.
- [Integración transversal 1 → 2 → 3 — run 47018569909](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47018569909): **success**.

### Incidencia detectada y corregida

La primera ejecución [run 47018358222](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47018358222) rechazó correctamente el tag base `ta`: el texto había quedado en tailandés bajo metadatos tamiles. Se sustituyó por una ficha redactada en tamil, manteniendo `Taml` y `ltr`, y se volvió a ejecutar la suite completa. La segunda ejecución no relajó ninguna regla y terminó con los resultados anteriores.

**Límite de la evidencia:** `complete` significa que la muestra recorrió íntegramente la adquisición técnica y que escritura/dirección no discrepan; no significa que cada palabra esté reconocida por el léxico, ni acredita naturalidad nativa, certificación dialectal o interpretación semántica. La procedencia sigue siendo asistida por IA, no humana/no gold. DATA-94 no cambia gates ni habilita interpretación.

