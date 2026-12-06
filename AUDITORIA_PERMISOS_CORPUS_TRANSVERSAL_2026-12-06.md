# Auditoría de alineación — autorización transversal de corpus externos

**Fecha:** 2026-12-06  
**Ámbito:** documentación rectora y operativa de las áreas 1, 2 y 3.  
**Estado:** corrección documental focalizada; auditoría integral de todos los archivos aún abierta.

## 1. Criterio rector reconciliado

La autorización del propietario es transversal a todo el proyecto. Las áreas 1 (RUNTIME-30), 2 (DATA-30) y 3 (COMPRENSIÓN-30) pueden utilizar textos, obras, corpus y otros datos lingüísticos externos para desarrollar componentes propios, incluyendo adquisición, almacenamiento privado, preparación, procesamiento, análisis, entrenamiento/ajuste, calibración, pruebas, regresión y evaluación, cuando los derechos y términos de cada fuente/release cubran la operación concreta.

La autorización no es una regla general «reference-only» ni «test-only». Tampoco equivale a una aprobación automática de todas las fuentes ni elimina la revisión de licencia, jurisdicción, privacidad, atribución, condiciones de acceso, retención y finalidad.

## 2. Cambios aplicados en esta tanda

| Archivo | Corrección |
|---|---|
| `PROJECT_PERMISSIONS.md` | Añadida autorización transversal para las áreas 1/2/3 y aclarada la diferencia entre permiso general de desarrollo y límites específicos de pipelines. |
| `README.md` raíz | Reemplazada la afirmación de que la única autorización de corpus era la allowlist de RUNTIME-30; ahora distingue permiso transversal y allowlist específica del entrenamiento RUNTIME-30. |
| `DESARROLLO_PARALELO_3_AREAS.md` | Incorporada la autorización transversal y su coexistencia con restricciones concretas de fuentes/pipelines. |
| `2/README.md` | Eliminada la prohibición obsoleta de adquirir, procesar o entrenar con corpus externos en DATA-30. |
| `2/INDICE_OPERATIVO.md` | Reemplazado el bloque «solo referencia» y corregida la referencia a la política DATA-159 vigente; snapshot del 4 de diciembre marcado como histórico. |
| `2/PLAN_DE_TRABAJO.md` | Corregida la secuencia «adquirir primero, interpretar después» y delimitados los gates a aceptación/integración dependiente. |
| `2/ESTADO_Y_PROGRESO.md` | Añadida precedencia para interpretar menciones históricas de «interpretación bloqueada». |
| `2/ESTADO_FASE_2_DATOS_30_IDIOMAS.md` | Añadida nota que distingue snapshots históricos de instrucciones operativas actuales. |
| `2/docs/DATA_178_DATA30_SIX_STEP_ACQUISITION_RUNBOOK.md` | Separado el intake de originales humanos del carril de corpus externos y eliminado el bloqueo de desarrollo de COMPRENSIÓN-30 hasta completar adquisición. |
| `2/docs/DATA_179_HUMAN_AUTHORSHIP_DECLARATION_INTAKE_V2.md` | Aclarado que el gate del intake humano no bloquea comprensión independiente ni el uso separado de corpus externos autorizados. |
| `1/INSTRUCCIONES_IA.md` | Sustituida la regla general de uso externo solo como referencia/evaluación; conservada la allowlist específica de entrenamiento RUNTIME-30. |
| `1/docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md` | Alineada la política de desarrollo propio con el permiso transversal de datos y separada la restricción de software/modelos de terceros. |
| `3/README.md` | Aclarado que la autorización de Área 3 es parte de un permiso transversal, no la única área autorizada. |
| `3/docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md` | Aclarado que Área 3 puede usar corpus externos admitidos en sus tareas, manteniendo DATA-30 como responsable de adquisición/custodia primaria compartida. |

## 3. Restricciones específicas que se conservan

- La allowlist cerrada de 30 fuentes de RUNTIME-30 sigue limitando los pipelines específicos de entrenamiento estadístico y neuronal descritos en sus autorizaciones. No se presenta como prohibición transversal para DATA-30 o COMPRENSIÓN-30.
- Una fuente concreta puede quedar bloqueada para una operación si su licencia, titularidad, jurisdicción, privacidad o términos no cubren esa operación.
- Los bloqueos técnicos de un endpoint/importador y las exclusiones source-specific no equivalen a una prohibición global de corpus externos.
- El intake de originales humanos DATA-30 conserva sus requisitos de autoría, firmas, revisión y cobertura; un corpus externo no se convierte en original humano propio ni suma a los 194 slots.
- La cuarentena de los 29 archivos históricos de COMPRENSIÓN-30 permanece vigente hasta liberación individual documentada.
- DATA-163 conserva su alcance test-only histórico y privado; no restringe las adquisiciones de otras finalidades cubiertas por DATA-159.
- La autorización de datos no autoriza copiar código, bibliotecas, servicios, motores, modelos preentrenados ni pesos de terceros.
- No se afirma que una fuente haya sido descargada, procesada o entrenada solo porque su uso esté autorizado.

## 4. Documentos históricos

La ficha `2/docs/DATA_159_EXTERNAL_MATERIALS_REFERENCE_ONLY_AND_INDEPENDENT_DEVELOPMENT.md` ya se identifica expresamente como histórica y supersedida por DATA-159 vigente y PROJECT_PERMISSIONS. Los registros fechados de CI, adquisiciones omitidas, cuarentenas y estados de cobertura se conservan como hechos de sus respectivos cortes; no se reescriben retrospectivamente.

Las referencias a «interpretación bloqueada» en los registros de Área 2 deben leerse como snapshots históricos cuando están bajo notas de precedencia, bitácoras o informes fechados. No constituyen una orden vigente de detener el desarrollo paralelo.

## 5. Validación y límites

- Se releyeron los documentos modificados en la rama y se verificaron las sustituciones principales.
- Se corrigieron los puntos de entrada de raíz, Área 1, Área 2 y Área 3 que presentaban el permiso como limitado a referencia, evaluación o a una sola área.
- Esta tanda es una auditoría focalizada de documentos rectores y de los conflictos conocidos; **no certifica que se hayan leído y cotejado todos los Markdown del repositorio**, todos los workflows, scripts, guards, contratos y referencias cruzadas.
- Los guards de código pueden seguir aplicando restricciones técnicas a pipelines concretos. No se han alterado guards ni se ha afirmado que su comportamiento cambió por una edición documental.
- CI no se declara aprobada por estos cambios Markdown. La validación automatizada de los workflows afectados queda pendiente de comprobar en el HEAD de esta rama.

## 6. Criterio de cierre integral

La documentación solo podrá declararse totalmente alineada cuando se haya revisado el inventario completo del repositorio, clasificado cada prohibición por área/fuente/pipeline/fecha, corregido cualquier regla general obsoleta, comprobado enlaces y referencias cruzadas y cotejado los guards técnicos con la política vigente. Esta auditoría registra una corrección real y parcial; no certifica ausencia absoluta de contradicciones.
