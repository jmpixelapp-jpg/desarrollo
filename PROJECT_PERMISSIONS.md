# Permiso del propietario — consulta externa de referencia y desarrollo original

**Política vigente:** `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03`
**Ámbito:** RUNTIME-30, DATA-30 y COMPRENSIÓN-30.

## 1. Alcance autorizado

El propietario autoriza de forma permanente consultar lícitamente recursos externos como referencia para investigar formatos, estándares, interfaces, algoritmos, documentación y enfoques técnicos, y desarrollar componentes originales e independientes.

Esta autorización no requiere volver a pedir permiso general para consultas de referencia lícitas. Deben respetarse las condiciones de acceso, atribución y uso de cada fuente.

## 2. Operaciones no autorizadas

La consulta de referencia NO autoriza descargar, importar, copiar, almacenar, procesar ni reutilizar corpus, conjuntos de datos, colecciones de escritos o anotaciones externas. Tampoco autoriza usar material externo en fixtures, datasets, evaluación, validación, entrenamiento, ajuste, calibración, adaptación, publicación, redistribución o incorporación al producto.

No se debe convertir una referencia consultada en un corpus de trabajo. No se deben retener fragmentos protegidos como muestras de prueba. Las pruebas deben usar textos originales redactados para el proyecto, sintéticos, claramente etiquetados y sin presentarlos como datos humanos o gold.

Los recursos externos ya presentes en el repositorio quedan fuera de uso funcional hasta que exista una política nueva, explícita y documentada que autorice su uso concreto. No se deben leer, transformar, evaluar ni adaptar como corpus bajo esta política.

## 3. Controles técnicos obligatorios

- Los entrypoints de adquisición, importación, preparación de corpus, entrenamiento y evaluación externa deben permanecer bloqueados.
- Los workflows automáticos no deben iniciar adquisiciones ni procesamiento de corpus.
- Los workflows de CI pueden ejecutar compilación, pruebas sintéticas propias, auditorías de integridad del código y verificaciones de política.
- Los datos de prueba deben ser originales/sintéticos y llevar identificación clara de su naturaleza.
- No eludir paywalls, autenticación, límites de API ni controles técnicos.
- Registrar URL, nombre de fuente y fecha solo cuando sea necesario para citar una referencia técnica; no almacenar contenido externo reutilizable.

## 4. Desarrollo simultáneo de las tres áreas

RUNTIME-30 (`1/`), DATA-30 (`2/`) y COMPRENSIÓN-30 (`3/`) se desarrollan simultáneamente. Ninguna carpeta espera el cierre de otra para ejecutar tareas independientes. Las dependencias se resuelven mediante contratos versionados y fixtures originales/sintéticos; los gates solo limitan aceptación e integración dependiente.

## 5. Estado y aceptación

Las pruebas automatizadas demuestran propiedades técnicas de los componentes y contratos probados. No demuestran comprensión humana, precisión lingüística ni cobertura real de los 30 idiomas. Esa aceptación requiere evidencia original y validación independiente autorizada.

Toda tanda debe registrar código, pruebas, CI, límites, decisiones y próximos pasos en la bitácora e índice del área afectada.

## 6. Cambio de política

Cualquier ampliación que permita adquisición o reutilización de corpus requiere una modificación explícita de este archivo y de `AGENTS.md`, el registro de fuentes, los guards de ejecución, los workflows y sus pruebas. Una autorización conversacional general no sustituye esos cambios.
