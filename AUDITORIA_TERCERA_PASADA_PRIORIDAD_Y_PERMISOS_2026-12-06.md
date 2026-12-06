# Tercera pasada de reconciliación documental — 2026-12-06

**Base:** `6ded8f1c1e5bcbf830c014239144112d69c0a8f4`  
**Rama:** `docs/third-pass-historical-priority-reconciliation-20261206`  
**Alcance:** README maestro, prioridad maestra histórica y directiva de Área 3.  
**Tipo de cambio:** documentación únicamente.

## Hallazgos y correcciones

1. **README.md — prioridad de producto confundida con secuencia de desarrollo.** Se sustituyó la frase «30 idiomas → adquisición → comprensión» por una distinción explícita: RUNTIME-30 → DATA-30 → COMPRENSIÓN-30 organiza integración y aceptación de dependencias, mientras las tres áreas desarrollan en paralelo.
2. **PRIORIDAD_MAESTRA_30_IDIOMAS.md — instrucciones secuenciales obsoletas.** El documento contenía un sprint con fecha objetivo del 3 de diciembre de 2026 y órdenes incompatibles con la política vigente («no trabajar en Fase 2/3 hasta cerrar la fase anterior» y «trabajar exclusivamente en la primera fase incompleta»). Se marcó el documento como histórico, se identificó el vencimiento del sprint y se reemplazaron los mandatos secuenciales restantes, incluidas sus repeticiones, por objetivos por área y gates de aceptación. La lista de 30 idiomas y el estado inicial se conservan como registro histórico.
3. **3/INSTRUCCIONES_IA.md — referencia de autorización externa obsoleta.** Se sustituyó la dependencia de documentos de autorización del 2 de diciembre por las fuentes vigentes `PROJECT_PERMISSIONS.md` y `3/docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md`. Se aclara que los datos externos pueden usarse en operaciones cubiertas por los derechos/términos, sin confundirlos con originales propios o gold y sin extender el permiso a software/modelos de terceros.
4. **Límites de Área 3 preservados.** La cuarentena individual de los 29 archivos históricos permanece. La responsabilidad de adquisición primaria sigue en DATA-30. Los requisitos de evidencia, adjudicación y revisión de COMPRENSIÓN-30 no se eliminan ni se sustituyen por la política AI-evaluated que aplica exclusivamente a RUNTIME-30.

4. **Sprints históricos de Áreas 1 y 2 y sprint raíz del 1 de diciembre.** Los documentos conservaban órdenes de «prioridad inmediata», gates secuenciales y/o una prohibición general de corpus de terceros. Se marcaron explícitamente como registros históricos con plazo vencido y se sustituyeron los mandatos operativos por la regla vigente: desarrollo paralelo, integración progresiva y derechos por fuente/release. La prohibición de software/modelos externos no se confunde con los permisos de datos textuales.

## Validación y alcance

- Se inspeccionaron las políticas rectoras, los README de las tres áreas, instrucciones operativas raíz y de Área 3, estados/planes y los sprints de Áreas 1 y 2 y del sprint raíz histórico.
- El inventario observado en esta pasada contiene **1.050 archivos Markdown**.
- La pasada corrige tres documentos; no representa auditoría línea por línea de los 1.050 archivos.
- Se conserva la distinción entre permiso del propietario y derechos de terceros por fuente/release.
- No se modificaron código, datos, corpus, manifiestos, allowlists, scripts, guards ni workflows.
- No se declara CI aprobada hasta observar checks de la PR. Tampoco se afirma que se haya ejecutado adquisición o entrenamiento.

## Archivos modificados

- `README.md`
- `PRIORIDAD_MAESTRA_30_IDIOMAS.md`
- `3/INSTRUCCIONES_IA.md`
- `1/SPRINT_ENTREGA_48_HORAS.md`
- `2/SPRINT_ENTREGA_48_HORAS.md`
- `SPRINT_ENTREGA_48_HORAS_2026-12-01.md`
- Este informe.
