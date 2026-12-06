# Tercera pasada de reconciliación documental — 2026-12-06

**Base:** `6ded8f1c1e5bcbf830c014239144112d69c0a8f4`  
**Rama:** `docs/third-pass-historical-priority-reconciliation-20261206`  
**Alcance:** README maestro, prioridad maestra histórica, directivas/sprints de Áreas 1, 2 y 3, sprint raíz histórico, política de corpus de COMPRENSIÓN-30 y registro de continuidad (9 archivos Markdown).  
**Tipo de cambio:** documentación únicamente.

## Hallazgos y correcciones

1. **README.md — prioridad de producto confundida con secuencia de desarrollo.** Se sustituyó la frase «30 idiomas → adquisición → comprensión» por una distinción explícita: RUNTIME-30 → DATA-30 → COMPRENSIÓN-30 organiza integración y aceptación de dependencias, mientras las tres áreas desarrollan en paralelo.
2. **PRIORIDAD_MAESTRA_30_IDIOMAS.md — instrucciones secuenciales obsoletas.** El documento contenía un sprint con fecha objetivo del 3 de diciembre de 2026 y órdenes incompatibles con la política vigente («no trabajar en Fase 2/3 hasta cerrar la fase anterior» y «trabajar exclusivamente en la primera fase incompleta»). Se marcó el documento como histórico, se identificó el vencimiento del sprint y se reemplazaron los mandatos secuenciales restantes, incluidas sus repeticiones, por objetivos por área y gates de aceptación. La lista de 30 idiomas y el estado inicial se conservan como registro histórico.
3. **3/INSTRUCCIONES_IA.md — alcance de uso externo y responsabilidad entre áreas.** Se alinearon las instrucciones con `PROJECT_PERMISSIONS.md` y la política específica de COMPRENSIÓN-30: Área 3 puede investigar, seleccionar y utilizar corpus externos para desarrollar, entrenar, calibrar, probar y evaluar componentes propios cuando los derechos y contratos lo permitan. DATA-30 conserva la adquisición primaria y preparación/custodia de paquetes; Área 3 no duplica ese intake ni invade su carpeta. Se preservan la separación de corpus externo frente a originales propios/gold y la prohibición de incorporar software/modelos de terceros.
4. **Límites de Área 3 preservados.** La cuarentena individual de los 29 archivos históricos permanece. La responsabilidad de adquisición primaria sigue en DATA-30. Los requisitos de evidencia, adjudicación y revisión de COMPRENSIÓN-30 no se eliminan ni se sustituyen por la política AI-evaluated que aplica exclusivamente a RUNTIME-30.

4. **Sprints históricos de Áreas 1 y 2 y sprint raíz del 1 de diciembre.** Los documentos conservaban órdenes de «prioridad inmediata», gates secuenciales y/o una prohibición general de corpus de terceros. Se marcaron explícitamente como registros históricos con plazo vencido y se sustituyeron los mandatos operativos por la regla vigente: desarrollo paralelo, integración progresiva y derechos por fuente/release. La prohibición de software/modelos externos no se confunde con los permisos de datos textuales.

## Validación y alcance

- Se inspeccionaron las políticas rectoras, los README de las tres áreas, instrucciones operativas raíz y de Área 3, estados/planes y los sprints de Áreas 1 y 2 y del sprint raíz histórico.
- El inventario observado en esta pasada contiene **1.050 archivos Markdown**.
- La pasada modifica nueve documentos; la revisión fue focalizada y no representa auditoría línea por línea de los 1.050 archivos.
- En una corrección posterior del 2026-12-06 se precisó en `3/INSTRUCCIONES_IA.md` que Área 3 puede investigar, seleccionar y utilizar datos externos dentro de la autorización transversal, sin asumir la adquisición primaria de DATA-30.
- La CI del commit `c15bebdf64c41566c78de26b477f87c4a02d6a65` quedó en ejecución al registrar este informe; no se declara aprobada.
- Se conserva la distinción entre permiso del propietario y derechos de terceros por fuente/release.
- No se modificaron código, datos, corpus, manifiestos, allowlists, scripts, guards ni workflows.
- No se declara CI aprobada hasta observar checks de la PR. Tampoco se afirma que se haya ejecutado adquisición o entrenamiento.

## Precisión adicional de alcance

En la revisión posterior de esta misma pasada se aclaró en `PRIORIDAD_MAESTRA_30_IDIOMAS.md` que el lote original/sintético de DATA-30 es una línea de trabajo propia y no una prohibición de adquirir o utilizar corpus externos autorizados. En `2/SPRINT_ENTREGA_48_HORAS.md` se delimitó de igual modo la instrucción «sin contenido de terceros» al lote sintético específico, preservando el permiso transversal de `PROJECT_PERMISSIONS.md` y DATA-159. El total de documentos distintos modificados sigue siendo nueve.

## Archivos modificados

- `README.md`
- `PRIORIDAD_MAESTRA_30_IDIOMAS.md`
- `3/INSTRUCCIONES_IA.md`
- `1/SPRINT_ENTREGA_48_HORAS.md`
- `2/SPRINT_ENTREGA_48_HORAS.md`
- `SPRINT_ENTREGA_48_HORAS_2026-12-01.md`
- `3/docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md`
- `3/docs/REGISTRO_CONTINUIDAD_Y_REFERENCIAS_EXTERNAS.md`
- Este informe.
