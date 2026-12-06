# DATA-184 — Orden maestra de desarrollo integral DATA-30

**Fecha:** 6 de diciembre de 2026  
**Autoridad:** orden expresa del propietario, recibida el 6 de diciembre de 2026.  
**Ámbito:** exclusivamente DATA-30 (carpeta `2/`).  
**Estado:** directiva operativa vigente; prevalece sobre instrucciones históricas incompatibles dentro de DATA-30.

## 1. Mandato

Desarrollar DATA-30 de forma continua, simultánea e integral en sus componentes independientes, hasta disponer de un sistema ejecutable, integrado y probado que adquiera, cree, prepare, organice, audite y valide datos lingüísticos reales en 30 idiomas y 97 variantes.

La orden autoriza buscar, obtener, descargar y utilizar corpus externos de dominio público o con licencias compatibles; crear y ampliar corpus propios; producir textos originales; y desarrollar importadores, recolectores, analizadores, preparadores, entrenadores y auditores. Cada fuente y finalidad debe cumplir su licencia, privacidad, atribución y condiciones de acceso. Esta autorización no permite copiar software/código de terceros ni eludir controles de acceso.

## 2. Líneas simultáneas obligatorias

1. Adquisición real de textos para los 30 idiomas y 97 variantes.
2. Creación y ampliación de corpus originales del proyecto.
3. Adquisición e integración de corpus externos autorizados.
4. Identificación lingüística y regional con evidencia y abstención ante incertidumbre.
5. Preparación UTF-8/Unicode, grafemas, párrafos, diálogos, puntuación y segmentación.
6. Integridad, deduplicación, detección de incompletos y conflictos entre fuentes.
7. Entrenamiento/mejora de componentes únicamente con materiales y finalidades licenciados.
8. Evaluación lingüística interna por IA, con límites explícitos y sin fingir validación independiente humana.
9. Pruebas reales por idioma/tag, cobertura, calidad, rendimiento y recuperación.
10. Documentación, trazabilidad, integración, mantenimiento y coordinación entre colaboradores.

No se exige que todas las líneas se ejecuten en el mismo proceso. Deben avanzar en paralelo cuando sean independientes; dependencias concretas se registran sin detener el resto.

## 3. Separación obligatoria de clases de datos

Mantener inventarios, espacios de almacenamiento y etiquetas independientes para:
- escritos originales humanos del proyecto, con autoría y derechos acreditados;
- escritos originales generados por IA/asistidos por IA;
- corpus externos licenciados, con fuente, versión, licencia y finalidad;
- fixtures sintéticos y datos simulados;
- anotaciones y referencias de evaluación, identificando si son IA, humanas o gold.

Un corpus externo no se convierte en escrito propio. Un fixture sintético no se presenta como corpus humano real. La presencia de textos en un idioma base no acredita automáticamente una variante regional.

## 4. Revisión jurídica y de procedencia por fuente

Antes de adquirir o procesar una fuente, verificar el recurso y release exactos, autoría cuando conste, idioma/tag, licencia y versión, derechos de obra/edición/traducción/transcripción/anotación/compilación por separado cuando corresponda, jurisdicción, atribución, términos de acceso, privacidad y finalidad autorizada. Registrar URL, fecha, hash SHA-256, transformaciones, particiones, restricciones y estado de revisión. Si una condición no está clara, aislar esa fuente y continuar con otras válidas.

La autorización del propietario es una autorización de proyecto, no una licencia sobre obras de terceros ni una sustitución de la revisión específica de derechos.

## 5. Reglas de evidencia y aceptación

- No declarar cobertura sin inventario reproducible, tag exacto, conteos, integridad y evidencia de ejecución.
- No equiparar número de documentos con calidad nativa, comprensión, gold o representatividad.
- No elevar cobertura de variantes a partir de etiquetas inferidas.
- Informar por separado adquisición, preparación, auditoría, evaluación y entrenamiento.
- Conservar incertidumbre, omisiones, errores y límites.
- La evaluación propia por IA debe etiquetarse como evaluación interna de IA; no como validación humana independiente.
- Los gates son criterios de aceptación, no bloqueos para desarrollar componentes independientes.

## 6. Código y permisos heredados

Las restricciones de `PROJECT_PERMISSIONS.md` y `AGENTS.md` destinadas exclusivamente a RUNTIME-30 (`1/`) no se deben aplicar automáticamente a DATA-30 (`2/`). La autorización DATA-30 específica se define en DATA-159 y esta orden DATA-184. Los hard-stops técnicos que todavía impidan una operación DATA-30 autorizada deben reemplazarse por controles DATA-30 específicos, no eliminarse indiscriminadamente: mantener validación de manifiestos, licencias, privacidad, cuotas, integridad, rutas privadas y no redistribución.

No desactivar las salvaguardas específicas de RUNTIME-30 ni cambiar la allowlist de esa área al corregir DATA-30. No usar un bypass genérico. Cada importador debe tener política y pruebas propias.

## 7. Protección del trabajo concurrente

Antes de editar, revisar HEAD, ramas, PR y archivos recientes. Trabajar en rama propia cuando exista riesgo de concurrencia. No sobrescribir ni duplicar trabajo de otros colaboradores. Integrar mediante cambios pequeños y verificables; resolver conflictos explícitamente.

## 8. Registro obligatorio

Por cada avance registrar fecha, rama/commit, archivos, comportamiento implementado, fuentes y licencias afectadas, comandos y pruebas realmente ejecutados, resultados, fallos, límites y siguientes pasos. No afirmar que se ejecutó una prueba si solo se inspeccionó código o documentación.

## 9. Criterio de finalización

DATA-30 solo se considera terminado cuando exista un sistema ejecutable e integrado que demuestre adquisición, creación, preparación, organización, auditoría y validación de datos reales en los 30 idiomas y 97 variantes, con evidencia verificable por tag, procedencia y licencias trazables, pruebas reproducibles y documentación coherente. Las cifras parciales o las fixtures no satisfacen este criterio.

## 10. Relación con las políticas anteriores

- DATA-159 sigue siendo la autorización específica para materiales lingüísticos externos y define las comprobaciones de licencia y procedencia.
- DATA-163 conserva su alcance histórico limitado a pruebas PD/CC0; no debe confundirse con las adquisiciones DATA-30 posteriores autorizadas para desarrollo, entrenamiento y evaluación por DATA-159 y DATA-184.
- Las autorizaciones y restricciones específicas de RUNTIME-30 siguen aplicándose únicamente a RUNTIME-30.
- Esta directiva sustituye cualquier texto de DATA-30 que prohíba en general corpus externos o que reduzca toda adquisición externa a test-only, siempre sujeto a la revisión por fuente descrita aquí.
