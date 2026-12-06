# Segunda pasada de reconciliación documental — 2026-12-06

**Rama de trabajo:** `docs/second-pass-operational-reconciliation-20261206`  
**Base inicial:** `e6701c6f02a1155f232098ae39ca34d7363896df`  
**Main sincronizada:** `57c2afe6500db9b6605d9e1f58c2b489d7c3c1dc`  
**Commit de sincronización con main:** `280abc834605ba72e2c7a0a0fa7b31fec039651b`  
Los cambios documentales posteriores se añadieron encima de ese commit.  
**Alcance de esta pasada:** instrucciones operativas raíz, README maestro y precedencia entre responsabilidades de las áreas.  
**Estado:** correcciones aplicadas en una rama de documentación; pendientes de revisión CI e integración.

## Hallazgos corregidos

1. **INSTRUCCIONES_IA.md mezclaba instrucciones activas con una secuencia histórica.** Se encontraron órdenes como «solo después de G-DATA-30/G-EXTRACT-30», «no iniciar interpretación» y «la interpretación no puede comenzar», incompatibles con la política vinculante de desarrollo paralelo. Se añadió una regla de precedencia explícita; se reescribieron la misión y responsabilidad de DATA-30; se corrigieron las prioridades y se marcaron las continuidades DATA-13 en adelante como snapshots históricos.
2. **La misión descrita en INSTRUCCIONES_IA.md asignaba a Carpeta 2 la comprensión narrativa.** Se corrigió para que DATA-30 sea responsable de adquisición, preparación, validación, almacenamiento, versionado y trazabilidad, dejando RUNTIME-30 en Área 1 y COMPRENSIÓN-30 en Área 3.
3. **La instrucción de prioridad inmediata condicionaba el inicio de COMPRENSIÓN-30 a puertas de adquisición.** Se reemplazó por desarrollo simultáneo; los gates solo condicionan aceptación y las integraciones que dependen de entradas concretas.
4. **README.md presentaba un snapshot del 4 de diciembre como «estado actual verificable» y describía 0/30 como aceptación lingüística integral.** Se etiquetó como snapshot histórico y se aclaró que el contador de ese corte no mide la evaluación operativa por IA aprobada el 6 de diciembre.
5. **Metadatos de INSTRUCCIONES_IA.md identificaban la carpeta 2 como `narrative-intelligence`.** Se corrigió la identidad documental a DATA-30.

## Regla de permisos que permanece intacta

La autorización transversal de PROJECT_PERMISSIONS.md permite utilizar datos externos para desarrollar componentes propios en las tres áreas, siempre que los derechos y términos de cada fuente/release cubran la operación. Esto no incorpora código/software/modelos de terceros, no convierte datos externos en originales humanos propios o gold, no elimina cuarentenas históricas y no amplía la allowlist específica de entrenamiento de RUNTIME-30. La autorización documental tampoco reactiva automáticamente entrypoints o workflows bloqueados técnicamente.

## Validación y límites

- La base contiene **1.049 archivos Markdown**.
- La auditoría focalizada anterior cubrió **156 documentos relevantes**, no la totalidad del inventario.
- Esta pasada examinó los documentos rectores y los README/estados principales de las tres áreas, además de las instrucciones raíz.
- No se declara que los 1.049 documentos estén libres de contradicciones. Los registros fechados se conservan como historia; esta pasada corrige instrucciones operativas que podían ejecutarse erróneamente como actuales.
- No se modificó código, manifiestos, allowlists, scripts, guards ni workflows.
- La rama requiere CI y revisión del diff antes de fusionarse.

## Archivos cambiados en esta pasada

- `INSTRUCCIONES_IA.md`
- `README.md`
- Este informe de auditoría.
