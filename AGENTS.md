> Política operativa central: [DESARROLLO_PARALELO_3_AREAS.md](DESARROLLO_PARALELO_3_AREAS.md). Las áreas 1, 2 y 3 trabajan simultáneamente; los gates ordenan aceptación e integración, nunca el inicio del desarrollo independiente.

# Instrucciones obligatorias del propietario

**Política de recursos externos:** `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03`.

El propietario autoriza consultar lícitamente recursos externos como referencia técnica para desarrollar componentes originales e independientes. Esta autorización no requiere pedir permiso general de nuevo para consultas de referencia.

**No autoriza** descargar, importar, copiar, almacenar, procesar o reutilizar corpus, colecciones de escritos o anotaciones externas. Tampoco autoriza usar material externo en fixtures, datasets, evaluación, validación, entrenamiento, ajuste, calibración, adaptación, publicación, redistribución o producto. No retener fragmentos protegidos como muestras. Las pruebas usan contenido original/sintético claramente identificado.

Los recursos externos que ya estén en el repositorio quedan en cuarentena y no pueden alimentar ejecución, evaluación, adaptación ni pruebas mientras esta política siga vigente. Los entrypoints de adquisición/importación/preparación de corpus/entrenamiento/evaluación externa y sus workflows deben permanecer bloqueados. CI puede compilar, ejecutar pruebas sintéticas propias y auditar código/políticas, pero no adquirir ni procesar corpus externo.

No eludir paywalls, autenticación, términos de servicio, límites de API ni controles técnicos. No confundir licencia de una colección con derechos de los textos subyacentes.

## Desarrollo simultáneo

Las carpetas 1/ (RUNTIME-30), 2/ (DATA-30) y 3/ (COMPRENSIÓN-30) avanzan simultánea y continuamente. Ningún gate de una carpeta bloquea el trabajo independiente de otra. Las dependencias se resuelven mediante contratos versionados y fixtures originales/sintéticos; los gates solo limitan aceptación e integración que requieren entradas faltantes.

## Registro obligatorio

Después de cada tanda, actualizar bitácora e índice del área afectada con rutas, commits, pruebas, resultados CI, límites y próximos pasos. Distinguir CI aprobada, fallida, cancelada y en ejecución. No declarar comprensión humana ni cobertura real de 30 idiomas por pruebas sintéticas.

## Material externo histórico

Los archivos y colecciones externas que ya estén presentes —incluidos los directorios históricos de LitBank, StorySparkQA y cualquier corpus humano— permanecen en cuarentena. Su presencia no autoriza lectura, transformación, evaluación, adaptación ni incorporación al producto bajo la política vigente.

Cualquier cambio de alcance exige modificar primero `PROJECT_PERMISSIONS.md`, este archivo, el registro de fuentes, los guards de ejecución, los workflows y las pruebas. Una autorización conversacional general no sustituye esos cambios.
