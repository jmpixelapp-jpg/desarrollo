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

## 2026-11-29 — Detección conservadora de descripciones en aposición

- **Objetivo:** añadir una segunda capacidad narrativa al paquete autónomo: proponer descripciones nominales explícitas vinculadas a una mención catalogada.
- **Problema detectado:** el paquete solo vinculaba nombres/alias; las descripciones en aposición podían quedar sin recuperar. El motor principal contiene extractores de etiquetas descriptivas, cláusulas relativas y referencias descriptivas basadas en perfiles; se inspeccionaron sus contratos y pruebas para acotar el nuevo comportamiento.
- **Decisión técnica:** reutilizar el detector nominal autónomo como fuente de anclas; aceptar solo frases con determinante y delimitación inmediata por coma o raya. No confirmar atributos ni guardar alias. Los anclajes homónimos generan resultados ambiguos.
- **Archivos creados:** src/descriptive-mentions.ts, tests/descriptive-mentions.test.mjs.
- **Archivos modificados:** src/adapter.ts, src/index.ts, tests/entity-mentions.test.mjs, docs/AUDITORIA_INICIAL.md, docs/ARQUITECTURA_Y_API.md, PLAN_DE_TRABAJO.md, ESTADO_Y_PROGRESO.md y BITACORA_DE_DESARROLLO.md.
- **Implementación realizada:** extractor de aposiciones ES/PT/EN con gramática conservadora; evidencia exacta separada para ancla y descripción; estado candidate/ambiguous; límite configurable con advertencias y omisiones; operación pública descriptive-mention-candidates.
- **Pruebas añadidas:** aposición española; homónimo ambiguo; artículos/conectores en portugués e inglés; ancla por alias; ausencia de ancla y falta de delimitadores; offsets UTF-16 con emoji; truncamiento; límites/proyecto; determinismo e inmutabilidad; adaptador.
- **Comandos ejecutados:** en un harness temporal aislado: tsc --noEmit; tsc; Node 22 con ocho escenarios de humo.
- **Resultados reales:** el módulo TypeScript compiló contra contratos y dependencias estructurales simuladas; se sustituyó el slicing de sufijos repetidos por una expresión regular sticky posicionada mediante lastIndex; los ocho escenarios de humo pasaron. No se ejecutó npm test ni el typecheck del paquete real; el resultado del harness no acredita la integración completa.
- **Límites, riesgos y tareas pendientes:** la gramática solo identifica aposiciones nominales delimitadas; no detecta cláusulas relativas ni descripciones libres. La etiqueta siempre requiere revisión humana. Pendiente ejecutar el paquete completo con sus dependencias reales y ampliar pruebas de regresión.
- **Compatibilidad del contrato:** no cambia contrato 1.0.0; se amplían exportaciones y capacidades del adaptador propio.
- **Commit de implementación:** 2d8dfb30349c4898b5e29a9153647f3965a541a1.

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
