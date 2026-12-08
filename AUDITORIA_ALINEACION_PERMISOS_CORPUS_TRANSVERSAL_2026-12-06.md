# Auditoría de reconciliación documental — autorización transversal de corpus externos

**Fecha de corte:** 2026-12-06  
**Rama:** `docs/final-reconciliation-main-current-20261206`  
**Ámbito:** autoridad documental, instrucciones operativas, políticas de corpus, planes, índices y registros históricos de RUNTIME-30, DATA-30 y COMPRENSIÓN-30.  
**Estado:** reconciliación focalizada aplicada; no se declara una auditoría integral de todos los archivos.

## 1. Regla canónica

El propietario autoriza a todo el proyecto —áreas 1, 2, 3 y componentes compartidos— a utilizar textos, obras, corpus y datos lingüísticos externos para desarrollar componentes propios. Según los derechos y términos de cada fuente/release, los usos incluyen adquisición, descarga, almacenamiento privado, preparación, procesamiento, análisis, entrenamiento/ajuste, calibración, pruebas, regresión y evaluación.

No existe una prohibición general «reference-only» o «test-only». La autorización del propietario no sustituye los derechos de terceros: cada obra, edición, traducción, transcripción/OCR, anotación, compilación y release requiere revisión de licencia/permiso, jurisdicción, atribución, privacidad, condiciones de acceso, finalidad, particiones y retención.

La autorización es para datos, no implementaciones. No permite copiar código, software, bibliotecas, APIs, servicios, motores, modelos preentrenados o pesos de terceros. Los corpus externos no se convierten en originales humanos propios ni en gold automáticamente.

## 2. Distinciones que deben mantenerse

- **RUNTIME-30 (Área 1):** las autorizaciones de entrenamiento estadístico y neuronal privado mantienen su allowlist específica de 30 fuentes. Esa restricción aplica a esos pipelines, no a DATA-30 ni a COMPRENSIÓN-30.
- **DATA-30 (Área 2):** puede adquirir y utilizar materiales externos conforme a DATA-159 y a la matriz/registro por fuente. Los originales humanos propios mantienen un intake separado; los corpus externos no incrementan los 194 slots propios.
- **COMPRENSIÓN-30 (Área 3):** puede utilizar corpus externos admitidos para desarrollo, entrenamiento/calibración, pruebas, regresión y evaluación. La adquisición/custodia compartida sigue los contratos y responsabilidades de DATA-30.
- **Lotes históricos específicos:** los 19 documentos del lote test-only DATA-154 y los 29 archivos históricos en cuarentena de Área 3 conservan sus límites concretos. La autorización transversal no los libera retroactivamente.
- **Fuentes/release concretos:** Common Voice v27 se limita a los textos CC0 con manifiesto exacto por locale; Wikisource requiere pin de obra/revisión/licencia; PleIAs full-text sigue limitado por su bloqueo técnico de lectura segura; fuentes sin derechos suficientes quedan bloqueadas para la operación afectada.
- **Entrypoints antiguos:** los guards de importadores y workflows que siguen desactivados son restricciones técnicas de esos comandos hasta adaptar manifiestos, procedencia, privacidad y controles. No deben describirse como prohibición general del propietario.

## 3. Documentación reconciliada

Se actualizaron **49 archivos existentes** y se añadió **1 auditoría nueva** (**50 archivos en total**) en las siguientes familias:

- **Raíz:** `PROJECT_PERMISSIONS.md`, `AGENTS.md`, `README.md`, `INSTRUCCIONES_IA.md`, `PLAN_DE_TRABAJO.md`, `ESTADO_Y_PROGRESO.md`, `ESTADO_INICIAL_FASES_30_IDIOMAS.md` y `DESARROLLO_PARALELO_3_AREAS.md`.
- **Área 1:** README, índice, instrucciones, plan, estado de fase y progreso, políticas de desarrollo propio, políticas específicas RUNTIME-30 y protocolos/registros históricos Tatoeba, Common Voice y corpus externos.
- **Área 2:** README, índice, instrucciones, plan, estado, DATA-78, DATA-151/152, DATA-153, DATA-155, DATA-159, DATA-163, DATA-178, DATA-179, prioridad P0 y política de desarrollo propio.
- **Área 3:** README, índice, política de corpus externos, política de desarrollo propio y plan de cierre de validación.
- **Auditorías:** se aclaró que las auditorías fechadas del 4/5 de diciembre registran la política vigente en esos cortes y que sus prohibiciones generales quedaron supersedidas el 6 de diciembre.

## 4. Desarrollo paralelo y gates

Las tres áreas desarrollan en paralelo. G-DATA-30 y G-EXTRACT-30 condicionan la aceptación de DATA-30 y las integraciones que necesiten sus entradas; no bloquean la implementación o evaluación independiente de COMPRENSIÓN-30. Los documentos de Área 2 que atribuían a DATA-30 la interpretación o exigían «adquirir primero e interpretar después» se marcaron como históricos/supersedidos o se corrigieron.

Los estados de 0/30, 0/97, 0/291, falta de gold y revisión humana se conservan como snapshots fechados cuando describen hechos de sus cortes. No se convierten en una prohibición de desarrollo independiente.

## 5. Cambios técnicos no realizados

Esta PR es documental. No modifica scripts, importadores, guards, workflows, manifiestos ni allowlists ejecutables. Por tanto:

- los entrypoints DATA-78/126/127 y otros flujos heredados que hoy están desactivados no se han reactivado;
- los launchers Windows históricos siguen sujetos a hard-stop; el test de CI distingue ese bloqueo de los flujos dedicados permitidos, como el entrenador de literatura de RUNTIME-30, que conserva su allowlist exacta;
- el workflow de integración Área 2→3 todavía muestra el paso «External corpus overlap audit (retired by reference-only owner policy)» como omitido. La etiqueta «reference-only owner policy» es histórica y no describe la autorización vigente; el paso omitido tampoco demuestra que todos los usos externos estén bloqueados;
- la allowlist de entrenamiento de RUNTIME-30 no se ha ampliado;
- no se afirma que se haya descargado, procesado o entrenado ningún corpus por el hecho de existir autorización;
- las cuarentenas source-specific siguen vigentes.

La documentación distingue ahora autorización legal del propietario, derechos de terceros, aceptación de cada fuente y habilitación técnica de cada pipeline.

## 6. Validación y límites

- Inventario del árbol de la rama (incluida esta auditoría): **1.049 archivos Markdown**.
- Revisión focalizada de documentos de política, README, instrucciones, índices, planes y corpus externos: **156 documentos relevantes**, además de una revisión dirigida de documentos de arquitectura, responsabilidad y estado.
- Relectura de los documentos rectores modificados y cotejo de las diferencias respecto de `main`.
- La rama se sincronizó con el HEAD vigente de `main` mediante commits de integración de dos padres, preservando los cambios concurrentes de código y pruebas. Último commit de sincronización comprobado: `f2ffb78438108fe06e97941df206a941647b9c68` (primer padre `d390fb8fa779ca7863c29cacbff52f968ce2013f`); el estado RUNTIME-30 se tomó del `main` correspondiente y se añadió la nota de precedencia transversal.
- CI y workflows de esta rama deben verificarse sobre su HEAD final antes de declarar aprobación.
- **No se afirma que los 1.049 Markdown hayan sido leídos individualmente ni que se haya certificado ausencia absoluta de contradicciones en todo archivo, código, workflow o manifiesto.** Los documentos históricos y técnicos no seleccionados requieren auditoría integral posterior.

## 7. Segunda pasada dirigida — alcance de Área 2 y Área 3 (2026-12-06)

La lectura de los mandatos operativos de ambas áreas detectó una ambigüedad residual: algunas instrucciones de COMPRENSIÓN-30 decían que Área 3 no podía adquirir fuentes o que solo podía consumir paquetes, mientras la autorización transversal permite a las tres áreas utilizar datos externos. Se corrigió sin transferir la responsabilidad primaria de DATA-30.

- **Área 3:** puede investigar, seleccionar y utilizar fuentes/corpus externos admitidos para desarrollar, entrenar/ajustar, calibrar, probar, hacer regresión y evaluar componentes propios. La adquisición primaria, preparación y custodia de paquetes compartidos siguen en DATA-30. Área 3 solo ejecuta adquisición directa cuando el contrato/ficha de la fuente y la política aplicable se la asignen expresamente; al usar el circuito compartido coordina con DATA-30 y no duplica su intake.
- **Área 2:** el mandato operativo ya no prohíbe en bloque los datos de terceros. DATA-30 puede utilizar fuentes externas admitidas conforme a PROJECT_PERMISSIONS y DATA-159, separándolas de los originales humanos propios, de los lotes sintéticos y de los 194 slots de intake propio.
- **DATA-163:** conserva su finalidad test-only para el lote concreto descrito en esa ficha; no limita otras fuentes ni finalidades autorizadas por PROJECT_PERMISSIONS/DATA-159.
- **Área 3 — cuarentena:** los 29 archivos históricos permanecen bloqueados individualmente; la corrección no los libera.
- **Desarrollo propio:** la autorización sigue cubriendo datos, no código, bibliotecas, modelos, pesos, APIs o servicios funcionales de terceros.

**Archivos operativos de esta segunda pasada dirigida (15):**
- `PLAN_DE_TRABAJO.md` (plan maestro)
- `ESTADO_Y_PROGRESO.md` (snapshot histórico PROPIO-02)
- `1/INSTRUCCIONES_IA.md` (uso de corpus externo y precedencia de RUNTIME-30)
- `1/SPRINT_ENTREGA_48_HORAS.md` (sprint vencido, registro histórico)
- `2/SPRINT_ENTREGA_48_HORAS.md` (sprint vencido y permiso externo)
- `SPRINT_ENTREGA_48_HORAS_2026-12-01.md` (sprint raíz vencido)
- `PRIORIDAD_MAESTRA_30_IDIOMAS.md` (prioridad secuencial histórica)
- `3/docs/REGISTRO_CONTINUIDAD_Y_REFERENCIAS_EXTERNAS.md` (responsabilidad de adquisición)
- `2/INSTRUCCIONES_IA.md`
- `2/PRIORIDAD_FASE_2_DATOS_ORIGINALES_30_IDIOMAS.md`
- `2/PLAN_DE_TRABAJO.md`
- `3/INSTRUCCIONES_IA.md`
- `3/README.md`
- `3/RESPONSABILIDAD_Y_PLAN_FASE_3_COMPRENSION_30.md`
- `3/docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md`

El árbol `main` consultado en esta pasada contiene 1.050 archivos Markdown. Esta segunda pasada modifica quince documentos operativos adicionales, además de actualizar este informe (16 archivos Markdown en el diff), y sigue siendo focalizada: no se presenta como lectura línea por línea de los 1.050 archivos. La PR resultante requiere comprobar CI sobre su HEAD final; no se afirma que se haya descargado, procesado o entrenado corpus por realizar estos cambios documentales.

**Comprobación de referencias:** se revisaron los enlaces Markdown relativos de los 16 archivos del diff contra el árbol actual del repositorio. Se encontraron cuatro destinos rotos en el plan raíz que se corrigieron para apuntar a los documentos reales de `2/`; la segunda comprobación terminó con **0 enlaces relativos rotos** en esos 16 archivos. Esta comprobación no cubre todos los enlaces de los otros 1.034 Markdown.

**Aclaración RUNTIME-30 añadida en esta revisión:** `1/INSTRUCCIONES_IA.md` distingue el permiso transversal de datos de la allowlist de 30 fuentes aplicable exclusivamente a los pipelines estadístico/neural de RUNTIME-30. También marca como snapshot histórico la antigua prioridad CONTENIDO-30 para que no detenga el trabajo vigente de runtime. La política de desarrollo propio continúa prohibiendo incorporar implementaciones funcionales de terceros.

## 8. Criterio de cierre

La documentación rectora y los conflictos conocidos de permisos transversales quedan reconciliados en esta rama. El cierre integral del repositorio requiere revisar el resto del inventario Markdown, los workflows, scripts, guards, manifiestos y referencias cruzadas; resolver cada hallazgo en el archivo propietario; ejecutar CI sobre el HEAD final; y verificar que ninguna restricción técnica se describa como prohibición general ni que una autorización general se presente como permiso automático para una fuente concreta.


## 9. Tercera corrección puntual — política rectora de Área 3 (2026-12-06)

La revisión de las políticas de desarrollo propio encontró una frase residual en `3/docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md` que indicaba que Área 3 siempre debía limitarse a consumir paquetes suministrados por DATA-30. Esa frase no reflejaba la excepción de adquisición directa asignada por contrato/ficha de fuente.

Se sustituyó por una regla alineada con PROJECT_PERMISSIONS y la política específica de COMPRENSIÓN-30:

- DATA-30 mantiene la adquisición primaria, preparación y custodia de paquetes compartidos.
- Área 3 puede investigar, seleccionar y utilizar fuentes externas admitidas.
- Área 3 solo adquiere directamente cuando el contrato/ficha de la fuente y la política aplicable se lo asignan expresamente.
- Cuando se utiliza el circuito compartido, Área 3 coordina con DATA-30, respeta manifiestos/custodia y no duplica el intake ni modifica la carpeta propietaria.

**Estado del diff actualizado:** 17 archivos Markdown (16 de la pasada anterior más la política rectora de Área 3). Esta corrección documental no modifica código, manifiestos, allowlists ni workflows. La comprobación de enlaces relativos debe repetirse sobre los 17 archivos y el CI debe verificarse en el HEAD actualizado antes de declarar aprobación.


## 10. Validación final de referencias de la PR #390 (2026-12-06)

La rama final se recreó desde el HEAD vigente de `main` para eliminar la divergencia de la rama de trabajo anterior. Comparación final: **17 commits ahead, 0 behind**. Se comprobaron los enlaces Markdown relativos de los **17 archivos modificados** contra el árbol del repositorio: **0 destinos relativos rotos**.

CI sobre HEAD `d3c5ea8fb513d7235f532483d5279a8a7dea1372` al momento de esta actualización:
- Cross-area contract integration: `in_progress`.
- Area 2-3 narrative integration: `in_progress`.
- Area 3 Literary Analysis Quality: `success`.

No declarar CI global aprobado mientras los dos workflows en curso no hayan terminado. La PR #390 permanece abierta y mergeable; no se ha fusionado a `main`. La PR anterior #388 se cerró como supersedida por la nueva rama limpia.


## 11. Cuarta pasada focalizada — referencias heredadas y adquisición asignada (2026-12-06)

La inspección de documentos de descubrimiento y continuidad encontró referencias que todavía trataban como vigente el bloqueo general de adquisición del corte del 2026-12-05, y documentos de Área 3 que describían la solicitud a DATA-30 como ruta exclusiva. Se aclararon:

- `2/docs/DATA_162_REFERENCE_SOURCE_CATALOG_30_LANGUAGES.md`: referencia ahora a DATA-159 vigente, no a la ficha reference-only histórica.
- `2/docs/DATA_187_INTERNET_SOURCE_DISCOVERY_AND_LICENSE_BOUNDARIES_2026-12-05.md`: identificado como snapshot histórico; su bloqueo general del 5 de diciembre queda sustituido por PROJECT_PERMISSIONS y DATA-159 del 6 de diciembre. La revisión de derechos por obra/documento sigue siendo obligatoria.
- `3/docs/AUTORIZACION_USO_CORPUS_EXTERNO_2026-12-02.md`, `3/docs/BITACORA_SESION_2026-12-02_CORPUS_EXTERNO.md`, `3/docs/PLAN_ADQUISICION_DATOS_REALES_30_IDIOMAS.md` y `3/docs/SOLICITUD_CORPUS_EXTERNO_A_AREA2_2026-12-02.md`: se aclara que DATA-30 conserva el intake primario de paquetes compartidos, mientras Área 3 puede adquirir directamente fuentes cuando contrato/ficha y política se lo asignen expresamente. Las solicitudes a DATA-30 son una ruta de coordinación, no una prohibición universal.

**Alcance actualizado de la PR:** 23 archivos Markdown modificados (17 de la pasada anterior más 6 de esta pasada). Comparación con `main`: 25 commits ahead, 0 behind. Los seis archivos de esta pasada se comprobaron en busca de enlaces Markdown relativos: 0 destinos rotos. Junto con la comprobación anterior de los 17 archivos, el conjunto de 23 archivos modificados queda cubierto por las comprobaciones de enlaces realizadas.

Esta pasada sigue siendo focalizada en contradicciones de permisos, procedencia y adquisición. No equivale a lectura línea por línea de los 1.050 Markdown. Los estados de fuentes individuales, lotes históricos, cuarentenas y restricciones técnicas no se amplían por esta corrección.
