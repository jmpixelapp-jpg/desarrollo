# Política de corpus externo — referencia histórica supersedida

**Estado: NO OPERATIVA.** Este documento conserva el nombre histórico de una política anterior y no concede permisos de adquisición, procesamiento, evaluación ni entrenamiento.

La única fuente normativa vigente es:
- [`PROJECT_PERMISSIONS.md`](../../PROJECT_PERMISSIONS.md)
- [`AGENTS.md`](../../AGENTS.md)

Política vinculante: `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03`.

## Operaciones no autorizadas

No descargar, importar, copiar, almacenar, procesar ni reutilizar corpus, colecciones de escritos, diccionarios, transcripciones o anotaciones externas. Tampoco usar material externo en fixtures, datasets, evaluación, validación, entrenamiento, ajuste, calibración, adaptación, publicación, redistribución ni integración en el producto.

La consulta externa lícita solo puede servir como referencia técnica para desarrollar componentes originales e independientes. No se deben conservar fragmentos externos ni convertir las referencias consultadas en recursos de trabajo.

Los datos externos históricos del repositorio permanecen en cuarentena. Una licencia CC0, dominio público declarado, permiso de acceso o instrucción antigua no cambia esta política.

## Pipelines y pruebas

Los entrypoints y workflows de adquisición, importación, preparación de corpus, entrenamiento y evaluación externa deben permanecer bloqueados. No ejecutar comandos heredados de Tatoeba, Common Voice, UD, Wikisource u otros proveedores para descargar o procesar material.

Las pruebas de RUNTIME-30 utilizan código propio y fixtures originales/sintéticos del proyecto, claramente identificados. Los datos sintéticos no son corpus humano ni evaluación gold y no acreditan validación lingüística independiente.

Cualquier cambio futuro requiere modificar primero `PROJECT_PERMISSIONS.md` y `AGENTS.md`, además de los guards de ejecución, workflows, registros de procedencia y pruebas. Una nota histórica o autorización conversacional no sustituye ese cambio normativo.
