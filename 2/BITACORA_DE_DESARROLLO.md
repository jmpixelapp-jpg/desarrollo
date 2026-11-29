# Bitácora de desarrollo — Carpeta 2

Este registro es acumulativo. No borrar entradas anteriores. Una entrada nueva se añade por cada tanda significativa y cada conjunto de cambios.

## Registro inicial — 2026-11-29

- **Objetivo:** establecer el espacio de trabajo autónomo de la IA asignada a la carpeta 2.
- **Estado:** instrucciones, contrato de integración, plan y estado inicial creados.
- **Código funcional:** todavía no acreditado en esta carpeta.
- **Pruebas:** no ejecutadas; esta tanda crea documentación operativa.
- **Restricción:** todas las futuras modificaciones de esta IA deben permanecer dentro de 2/.
- **Siguiente paso:** auditar el dominio correspondiente del motor principal en modo lectura y comenzar implementación real dentro de esta carpeta.

---

## 2026-11-29 — Paquete autónomo inicial y vinculación de menciones

- **Objetivo:** iniciar la implementación real de Inteligencia Narrativa dentro de 2/, sin importar ni modificar módulos de otras áreas.
- **Problema detectado:** la carpeta 2 carecía de código, configuración de TypeScript, pruebas y adaptador; el motor principal sí contiene extractores narrativos, pero fuera del límite de escritura autorizado.
- **Decisión técnica:** crear un paquete TypeScript/ESM independiente alineado con el contrato 1.0.0. La primera operación vincula nombres y alias explícitos del catálogo a texto literal; no duplica el extractor de nombres no catalogados ni decide identidad en caso de homónimos.
- **Archivos creados:** package.json, tsconfig.json, src/contracts.ts, src/evidence.ts, src/entity-mentions.ts, src/adapter.ts, src/index.ts, tests/entity-mentions.test.mjs, docs/AUDITORIA_INICIAL.md y docs/ARQUITECTURA_Y_API.md.
- **Archivos actualizados:** PLAN_DE_TRABAJO.md, ESTADO_Y_PROGRESO.md y BITACORA_DE_DESARROLLO.md.
- **Implementación realizada:** tipos de contrato; validación de instantáneas y solicitudes JSON acotadas; creación y comprobación de evidencia UTF-16 exacta; normalización Unicode por grafema con mapa de offsets originales; coincidencia nominal literal; ambigüedad explícita; límites de recursos; estado partial con omisiones visibles; adaptador público limitado a la operación disponible.
- **Pruebas añadidas:** Unicode descompuesto con emoji previo; offsets UTF-16; homónimos; límites de palabra; preferencia por nombres compuestos; aislamiento por proyecto; IDs duplicados; truncamiento; integridad de evidencia; revisión obsoleta; contrato del adaptador.
- **Comandos ejecutados:** ninguno en 2/. Se intentó verificar conectividad Git para preparar un checkout local, pero el entorno de terminal no pudo resolver github.com.
- **Resultados reales:** los archivos de prueba quedan preparados para Node 22+; no hay resultado de ejecución ni typecheck. La workflow existente del motor principal no incluye 2/ en sus filtros de rutas.
- **Límites, riesgos y tareas pendientes:** no detecta entidades nuevas, no interpreta roles, pronombres ni acciones, no fusiona fichas; requiere Intl.Segmenter; debe ejecutarse typecheck/build/tests; la búsqueda usa un patrón con límite de tamaño y no ofrece presupuesto de tiempo.
- **Compatibilidad del contrato:** tipos comunes alineados con 1.0.0; no se cambia el contrato compartido ni se importan otras carpetas.
- **Commit de implementación:** 66544e2d18be2b26885d2a9269e7a40d226f2523. La publicación se realizó como un commit atómico con los módulos y su documentación.

---

## Plantilla obligatoria para cada avance

### AAAA-MM-DD — Título breve
- **Objetivo:**
- **Problema detectado:**
- **Decisión técnica:**
- **Archivos creados/modificados (solo esta carpeta):**
- **Implementación realizada:**
- **Pruebas añadidas:**
- **Comandos ejecutados:**
- **Resultados reales:**
- **Límites, riesgos y tareas pendientes:**
- **Compatibilidad del contrato:**
- **Commit:**
