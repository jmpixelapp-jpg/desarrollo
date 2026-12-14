> **AVISO DE VIGENCIA — DOCUMENTO HISTÓRICO (corte 2026-12-01):** este archivo conserva un plan y una prioridad de sprint cuyo plazo objetivo del 3 de diciembre de 2026 ya venció. Las instrucciones de trabajo secuencial que aparecen en el cuerpo —incluidos «trabajar exclusivamente en la primera fase incompleta», «no trabajar en Fase 2 mientras Fase 1 esté incompleta» y «no trabajar en Fase 3 mientras Fase 2 esté incompleta»— están **supersedidas y no son mandatos operativos**. Actualmente RUNTIME-30 (Área 1), DATA-30 (Área 2) y COMPRENSIÓN-30 (Área 3) desarrollan en paralelo. El orden RUNTIME-30 → DATA-30 → COMPRENSIÓN-30 solo organiza aceptación e integración de dependencias concretas; no bloquea trabajo independiente. La fuente vigente es [DESARROLLO_PARALELO_3_AREAS.md](DESARROLLO_PARALELO_3_AREAS.md), junto con los README, planes y políticas actuales de cada área. Se conserva este archivo para trazabilidad del objetivo, catálogo y estado inicial; no usarlo para decidir la prioridad operativa actual.


# Prioridad maestra del proyecto: 30 idiomas, datos originales e interpretación

**SPRINT DE ENTREGA: 48 HORAS — cierre objetivo 3 de diciembre de 2026.** Trabajo P0 y criterios de cierre: [plan del sprint](SPRINT_ENTREGA_48_HORAS_2026-12-01.md).

**Vigencia:** 2026-12-01  
**Alcance cerrado:** exactamente 30 idiomas base.  
**Modo obligatorio:** desarrollo simultáneo de RUNTIME-30 (Carpeta 1), DATA-30 (Carpeta 2) y COMPRENSIÓN-30 (Carpeta 3). La prioridad de integración/aceptación puede ordenar dependencias, pero no establece una cola de inicio ni permite detener trabajo independiente.

## Catálogo oficial e inmutable

| # | Idioma | Código |
|---:|---|---|
| 1 | Inglés | en |
| 2 | Chino mandarín | zh |
| 3 | Español | es |
| 4 | Francés | fr |
| 5 | Alemán | de |
| 6 | Ruso | ru |
| 7 | Japonés | ja |
| 8 | Portugués | pt |
| 9 | Italiano | it |
| 10 | Árabe | ar |
| 11 | Coreano | ko |
| 12 | Neerlandés (holandés) | nl |
| 13 | Hindi | hi |
| 14 | Bengalí | bn |
| 15 | Urdu | ur |
| 16 | Turco | tr |
| 17 | Polaco | pl |
| 18 | Sueco | sv |
| 19 | Persa (farsi) | fa |
| 20 | Indonesio | id |
| 21 | Vietnamita | vi |
| 22 | Griego | el |
| 23 | Hebreo | he |
| 24 | Ucraniano | uk |
| 25 | Rumano | ro |
| 26 | Checo | cs |
| 27 | Tailandés | th |
| 28 | Danés | da |
| 29 | Noruego | no |
| 30 | Tamil | ta |

No agregar, quitar, sustituir ni reordenar idiomas sin una decisión explícita del propietario del proyecto.

## Objetivos por área y gates de aceptación (no secuencia de inicio)

### Área 1 — RUNTIME-30: objetivo de aceptación
Desarrollar y validar el procesamiento funcional de los 30 idiomas: catálogo único, configuración, escritura Unicode, normalización, tokenización/segmentación básica cuando corresponda, pruebas y matriz de cobertura. Este trabajo avanza en paralelo con DATA-30 y COMPRENSIÓN-30. Cada informe debe mostrar los 30 individualmente. Un idioma solo cuenta como incorporado si tiene configuración y pruebas ejecutables; una mención o un archivo vacío no cuenta.

**Puerta de salida:** 30/30 idiomas configurados y probados, sin ausencias ocultas por un total global.

### Área 2 — DATA-30: adquisición y preparación en paralelo
**Alcance de este lote propio:** en paralelo con RUNTIME-30 y COMPRENSIÓN-30, producir y almacenar lotes originales creados por el proyecto, directamente en cada idioma (sin traducir una semilla común). Esta instrucción describe el flujo de datos sintéticos/originales de DATA-30; no prohíbe adquirir, preparar o utilizar corpus externos autorizados. El uso de materiales externos en DATA-30 y las demás áreas se rige por `PROJECT_PERMISSIONS.md`, DATA-159 y los derechos/términos de cada fuente y release. Los lotes propios deben cubrir los 30 idiomas simultáneamente y variar tema, intención, género, longitud, registro y estructura. Cada registro tendrá ID, idioma, tarea, escenario, lote, texto no vacío, fecha, procedencia y estado.

Los textos redactados por el asistente son **datos sintéticos originales de prueba**: son activos reales almacenados y utilizables para probar el sistema, pero no deben etiquetarse como respuestas humanas, datos humanos auténticos ni validación por hablantes nativos. No inventar autores humanos, consentimiento, fuentes, revisiones ni certificaciones. Mantener contadores separados para textos creados, textos revisados y datos humanos (si algún día se incorporan con autorización).

**Puerta de salida:** existen archivos con contenido original y no vacío para cada uno de los 30 idiomas; hashes calculados sobre los bytes almacenados; pruebas de cobertura, unicidad, escritura y procedencia; cantidades visibles por idioma.

### Área 3 — COMPRENSIÓN-30: interpretación en paralelo
Desarrollar analizadores, razonamiento contextual y evaluación en paralelo, usando contratos y fixtures propios para el trabajo independiente. Integrar y evaluar con registros persistidos de DATA-30 cuando los paquetes estén disponibles y admitidos. Ejecutar análisis por idioma: lectura/decodificación, normalización segura, segmentación, extracción de rasgos, métricas, interpretación y evaluación. Cada resultado enlazará al registro de origen, versión del analizador, idioma, evidencia y estado.

**Puerta de salida:** informes reproducibles de interpretación para los 30 idiomas, con resultados, errores, límites y cobertura por idioma.

## Reglas del plan original (históricas; no operativas)
- La regla histórica «no trabajar en la Fase 2 mientras la Fase 1 tenga idiomas sin implementar o probar» quedó sustituida por el desarrollo paralelo.
- La regla histórica «no trabajar en la Fase 3 mientras la Fase 2 no tenga datos almacenados y auditados para los 30 idiomas» quedó sustituida por el desarrollo paralelo.
- Los gates siguen determinando aceptación de la capacidad medida y las integraciones que dependan de entradas concretas; no detienen el desarrollo independiente.
- No priorizar variantes regionales, nuevas taxonomías o infraestructura secundaria antes de completar las tres fases base.
- Los fixtures y lotes anteriores de 97 variantes se conservan como QA histórico; no amplían el alcance oficial ni cuentan automáticamente como adquisición de la nueva Fase 2.
- No presentar pruebas sintéticas como corpus humano.
- No declarar CI, pruebas, hashes o commits como exitosos sin observar su resultado.
- Cada sesión debe dejar cambios concretos: contenido, código, pruebas y bitácora. Evitar ciclos de documentación sin producción.
- Mantener el estado desglosado por los 30 idiomas, incluidos los que tengan cero.

## Estado inicial auditado el 2026-12-01
- Carpeta 1: el catálogo y registro maestro declaran 30 idiomas; el README del paquete lingüístico declara 30 fichas vacías inicialmente y 0/30 paquetes completos. Hay recursos propios en los manifiestos, pero revisiones pendientes. No se ha ejecutado aquí la auditoría local; la fase sigue abierta.
- Carpeta 2: existen scripts de ingestión y un piloto asistido por IA de 291 filas para 97 variantes. El piloto reutiliza textos base entre variantes y declara revisión nativa pendiente, no gold y exclusión del intake productivo. No se contabiliza como lote nuevo de adquisición 30/30.
- Carpeta 3: existen analizadores y fixtures multilingües; su propio README advierte que no son corpus humano y que algunas integraciones siguen parciales. No hay evidencia en esta auditoría de interpretación ejecutada sobre un nuevo lote base de 30 idiomas.

## Instrucción original para continuar (histórica; sustituida)
La instrucción de trabajar exclusivamente en la primera fase incompleta ya no rige. Para seleccionar trabajo actual, consultar primero [DESARROLLO_PARALELO_3_AREAS.md](DESARROLLO_PARALELO_3_AREAS.md), los estados y planes vigentes de las tres áreas y los gates específicos. Cada área debe producir resultados ejecutables y evidencia en paralelo; un gate solo limita su propia aceptación y las integraciones dependientes.


## Distribución operativa definitiva entre las carpetas

La prioridad general anterior se desarrolla ahora mediante el documento vinculante [ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md](ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md), que fija los tres responsables y los contadores separados:
- **RUNTIME-30 — Carpeta 1:** uso real de los 30 idiomas dentro del runtime.
- **DATA-30 — Carpeta 2:** adquisición y almacenamiento de datos de escritos en esos idiomas, con procedencia verificable.
- **COMPRENSIÓN-30 — Carpeta 3:** comprensión lingüística y narrativa de esos escritos.

La presencia de 30 recursos léxicos/ortográficos y el análisis descriptivo de 90 muestras sintéticas no equivalen a completar estas fases. Mantener las puertas y la evidencia por idioma. No usar las antiguas instrucciones de reparto de carpetas si contradicen la arquitectura operativa vigente.
> **REGLA OPERATIVA VIGENTE — 2026-12-04:** RUNTIME-30, DATA-30 y COMPRENSIÓN-30 avanzan simultáneamente. Ningún gate de una carpeta impide iniciar o continuar el desarrollo independiente de otra. Los gates condicionan únicamente la aceptación de cada área y las integraciones que necesiten entradas concretas. Las instrucciones históricas secuenciales de este documento quedan sustituidas. Autoridad: [arquitectura maestra](ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md).

> **AUTORIDAD VIGENTE:** para reparto y criterios de aceptación, seguir [ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md](ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md). La primera fase exige runtime real integrado 30/30, no solo configuración/catálogo. Fase 2 es adquisición de escritos en Carpeta 2 y Fase 3 es comprensión en Carpeta 3. Si alguna sección histórica de este archivo contradice esa definición, prevalece la arquitectura vigente.

# Prioridad maestra del proyecto: 30 idiomas, datos originales e interpretación

**SPRINT DE ENTREGA: 48 HORAS — cierre objetivo 3 de diciembre de 2026.** Trabajo P0 y criterios de cierre: [plan del sprint](SPRINT_ENTREGA_48_HORAS_2026-12-01.md).

**Vigencia:** 2026-12-01  
**Alcance cerrado:** exactamente 30 idiomas base.  
**Modo obligatorio:** desarrollo simultáneo de RUNTIME-30 (Carpeta 1), DATA-30 (Carpeta 2) y COMPRENSIÓN-30 (Carpeta 3). La prioridad de integración/aceptación puede ordenar dependencias, pero no establece una cola de inicio ni permite detener trabajo independiente.

## Catálogo oficial e inmutable

| # | Idioma | Código |
|---:|---|---|
| 1 | Inglés | en |
| 2 | Chino mandarín | zh |
| 3 | Español | es |
| 4 | Francés | fr |
| 5 | Alemán | de |
| 6 | Ruso | ru |
| 7 | Japonés | ja |
| 8 | Portugués | pt |
| 9 | Italiano | it |
| 10 | Árabe | ar |
| 11 | Coreano | ko |
| 12 | Neerlandés (holandés) | nl |
| 13 | Hindi | hi |
| 14 | Bengalí | bn |
| 15 | Urdu | ur |
| 16 | Turco | tr |
| 17 | Polaco | pl |
| 18 | Sueco | sv |
| 19 | Persa (farsi) | fa |
| 20 | Indonesio | id |
| 21 | Vietnamita | vi |
| 22 | Griego | el |
| 23 | Hebreo | he |
| 24 | Ucraniano | uk |
| 25 | Rumano | ro |
| 26 | Checo | cs |
| 27 | Tailandés | th |
| 28 | Danés | da |
| 29 | Noruego | no |
| 30 | Tamil | ta |

No agregar, quitar, sustituir ni reordenar idiomas sin una decisión explícita del propietario del proyecto.

## Objetivos por área y gates de aceptación (no secuencia de inicio)

### Área 1 — RUNTIME-30: objetivo de aceptación
Desarrollar y validar el procesamiento funcional de los 30 idiomas: catálogo único, configuración, escritura Unicode, normalización, tokenización/segmentación básica cuando corresponda, pruebas y matriz de cobertura. Este trabajo avanza en paralelo con DATA-30 y COMPRENSIÓN-30. Cada informe debe mostrar los 30 individualmente. Un idioma solo cuenta como incorporado si tiene configuración y pruebas ejecutables; una mención o un archivo vacío no cuenta.

**Puerta de salida:** 30/30 idiomas configurados y probados, sin ausencias ocultas por un total global.

### Área 2 — DATA-30: adquisición y preparación en paralelo
En paralelo con RUNTIME-30 y COMPRENSIÓN-30, producir y almacenar lotes originales creados por el proyecto, directamente en cada idioma (no traducir una semilla común, no copiar corpus ni incorporar contenido de terceros). Los lotes deben cubrir los 30 idiomas simultáneamente y variar tema, intención, género, longitud, registro y estructura. Cada registro tendrá ID, idioma, tarea, escenario, lote, texto no vacío, fecha, procedencia y estado.

Los textos redactados por el asistente son **datos sintéticos originales de prueba**: son activos reales almacenados y utilizables para probar el sistema, pero no deben etiquetarse como respuestas humanas, datos humanos auténticos ni validación por hablantes nativos. No inventar autores humanos, consentimiento, fuentes, revisiones ni certificaciones. Mantener contadores separados para textos creados, textos revisados y datos humanos (si algún día se incorporan con autorización).

**Puerta de salida:** existen archivos con contenido original y no vacío para cada uno de los 30 idiomas; hashes calculados sobre los bytes almacenados; pruebas de cobertura, unicidad, escritura y procedencia; cantidades visibles por idioma.

### Área 3 — COMPRENSIÓN-30: interpretación en paralelo
Desarrollar analizadores, razonamiento contextual y evaluación en paralelo, usando contratos y fixtures propios para el trabajo independiente. Integrar y evaluar con registros persistidos de DATA-30 cuando los paquetes estén disponibles y admitidos. Ejecutar análisis por idioma: lectura/decodificación, normalización segura, segmentación, extracción de rasgos, métricas, interpretación y evaluación. Cada resultado enlazará al registro de origen, versión del analizador, idioma, evidencia y estado.

**Puerta de salida:** informes reproducibles de interpretación para los 30 idiomas, con resultados, errores, límites y cobertura por idioma.

## Reglas
- La antigua regla «no trabajar en la Fase 2 mientras la Fase 1 tenga idiomas sin implementar o probar» está supersedida; DATA-30 trabaja en paralelo.
- La antigua regla «no trabajar en la Fase 3 mientras la Fase 2 no tenga datos almacenados y auditados para los 30 idiomas» está supersedida; COMPRENSIÓN-30 trabaja en paralelo.
- No priorizar variantes regionales, nuevas taxonomías o infraestructura secundaria antes de completar las tres fases base.
- Los fixtures y lotes anteriores de 97 variantes se conservan como QA histórico; no amplían el alcance oficial ni cuentan automáticamente como adquisición de la nueva Fase 2.
- No presentar pruebas sintéticas como corpus humano.
- No declarar CI, pruebas, hashes o commits como exitosos sin observar su resultado.
- Cada sesión debe dejar cambios concretos: contenido, código, pruebas y bitácora. Evitar ciclos de documentación sin producción.
- Mantener el estado desglosado por los 30 idiomas, incluidos los que tengan cero.

## Estado inicial auditado el 2026-12-01
- Carpeta 1: el catálogo y registro maestro declaran 30 idiomas; el README del paquete lingüístico declara 30 fichas vacías inicialmente y 0/30 paquetes completos. Hay recursos propios en los manifiestos, pero revisiones pendientes. No se ha ejecutado aquí la auditoría local; la fase sigue abierta.
- Carpeta 2: existen scripts de ingestión y un piloto asistido por IA de 291 filas para 97 variantes. El piloto reutiliza textos base entre variantes y declara revisión nativa pendiente, no gold y exclusión del intake productivo. No se contabiliza como lote nuevo de adquisición 30/30.
- Carpeta 3: existen analizadores y fixtures multilingües; su propio README advierte que no son corpus humano y que algunas integraciones siguen parciales. No hay evidencia en esta auditoría de interpretación ejecutada sobre un nuevo lote base de 30 idiomas.

## Instrucción original para continuar (histórica; sustituida)
Esta instrucción de trabajar exclusivamente en la primera fase incompleta ya no rige. Para elegir tareas actuales, consultar DESARROLLO_PARALELO_3_AREAS.md y los planes/estados vigentes de cada área. Producir resultados ejecutables y evidencia en paralelo; un gate solo limita su propia aceptación y las integraciones que dependan de entradas concretas.


## Distribución operativa definitiva entre las carpetas

La prioridad general anterior se desarrolla ahora mediante el documento vinculante [ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md](ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md), que fija los tres responsables y los contadores separados:
- **RUNTIME-30 — Carpeta 1:** uso real de los 30 idiomas dentro del runtime.
- **DATA-30 — Carpeta 2:** adquisición y almacenamiento de datos de escritos en esos idiomas, con procedencia verificable.
- **COMPRENSIÓN-30 — Carpeta 3:** comprensión lingüística y narrativa de esos escritos.

La presencia de 30 recursos léxicos/ortográficos y el análisis descriptivo de 90 muestras sintéticas no equivalen a completar estas fases. Mantener las puertas y la evidencia por idioma. No usar las antiguas instrucciones de reparto de carpetas si contradicen la arquitectura operativa vigente.
