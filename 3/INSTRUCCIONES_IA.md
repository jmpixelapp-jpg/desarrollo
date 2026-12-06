

> **Regla de precedencia sobre datos externos (2026-12-06):** la autorización general de COMPRENSIÓN-30 está en `docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md` y `PROJECT_PERMISSIONS.md`. Área 3 puede investigar, seleccionar y utilizar fuentes/corpus externos admitidos para desarrollo, entrenamiento/ajuste, calibración, pruebas, regresión y evaluación de componentes propios, siempre que los derechos y términos del release cubran la operación. DATA-30 conserva el intake primario y la custodia de los paquetes compartidos; coordinar con Área 2 cuando se utilice ese circuito. Área 3 solo ejecuta una adquisición directa cuando un contrato/ficha de fuente y la política aplicable se la asignen expresamente; esta asignación de intake no prohíbe el uso de otras fuentes autorizadas. Las instrucciones que excluyen una ruta concreta, impiden contar datos externos como corpus propio/gold o requieren un paquete de otra área solo rigen ese intake/fuente/contrato. No eludir derechos ni condiciones de acceso.

> **OBJETIVO FUNCIONAL OBLIGATORIO — COMPRENSIÓN-30 (2026-12-05):** desarrollar comprensión real de escritos completos y capítulos en siete capacidades: (1) personajes y su evolución; (2) quién conoce cada información, cuándo y por qué vía; (3) referencias y diálogos directos e indirectos; (4) acontecimientos y cronologías; (5) causalidad, contradicciones y consecuencias; (6) interpretación coherente a través de obras y capítulos; (7) demostración mediante validaciones independientes en los 30 idiomas y 97 variantes objetivo. Este mandato dirige prioridades, código, pruebas y aceptación. Los detectores aislados, validadores, índices, tests sintéticos y pipelines que solo conectan módulos son medios, no prueba de comprensión integral. Desarrollar las siete líneas de forma funcional y en paralelo; registrar evidencia, incertidumbre y límites. La definición operativa y criterios de terminado están en [OBJETIVO_FUNCIONAL_COMPRENSION_30.md](OBJETIVO_FUNCIONAL_COMPRENSION_30.md). No declarar terminado por CI verde o cobertura sintética.

> **REGLA MAESTRA VIGENTE — 2026-12-04:** las carpetas 1/ (RUNTIME-30), 2/ (DATA-30) y 3/ (COMPRENSIÓN-30) se desarrollan simultáneamente. COMPRENSIÓN-30 debe desarrollar analizadores, razonamiento contextual, pruebas y documentación independientes sin esperar el cierre de RUNTIME-30 o DATA-30. El orden RUNTIME-30 → DATA-30 → COMPRENSIÓN-30 rige integración y aceptación dependiente, nunca el inicio del trabajo. Los gates solo limitan aceptación e integración que requiera esa entrada. Los registros históricos de bloqueo quedan sustituidos como instrucciones operativas. Política completa: [DESARROLLO_PARALELO_3_AREAS.md](../DESARROLLO_PARALELO_3_AREAS.md).

---

# MANDATO OPERATIVO VIGENTE — FASE 3 / COMPRENSIÓN-30

**Este bloque prevalece sobre cualquier instrucción histórica incompatible más abajo.** Carpeta 3 es responsable de desarrollar COMPRENSIÓN-30. El desarrollo de sus analizadores comienza en paralelo; la secuencia RUNTIME-30 → DATA-30 → COMPRENSIÓN-30 ordena la aceptación integrada y el uso de entradas compartidas, no el inicio del desarrollo. Construir ahora con contratos locales, textos de prueba originales y corpus externos admitidos conforme a la política vigente. Área 3 puede investigar, seleccionar y utilizar fuentes externas admitidas. La adquisición primaria compartida, su preparación y custodia corresponden a DATA-30; Área 3 solo ejecuta adquisición directa cuando un contrato/ficha de fuente y la política aplicable se la asignen expresamente. Cuando use el circuito compartido, coordina con Área 2 sin duplicar ni modificar su carpeta. Integrar/validar también con snapshots de Áreas 1 y 2 cuando estén disponibles. Seguir [RESPONSABILIDAD_Y_PLAN_FASE_3_COMPRENSION_30.md](RESPONSABILIDAD_Y_PLAN_FASE_3_COMPRENSION_30.md) y [arquitectura maestra](../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md). Incluye comprensión lingüística y literaria, diálogos, entidades, acciones, interacciones, relaciones, tramas, subtramas, cronologías, causalidad y continuidad. No implementar el runtime lingüístico base de Área 1. Métricas de estilo o fixtures sintéticos no demuestran comprensión. Cada salida debe ser trazable y conservar incertidumbre; no modificar manuscrito/canon automáticamente.

---

# REGISTRO HISTÓRICO — MANDATO DE PRODUCTO PREVISTO PARA EL 3 DE DICIEMBRE DE 2026

Este bloque conserva el alcance de producto y la prioridad P0 definidos para la entrega prevista del 3 de diciembre de 2026. **No es una nueva fecha límite ni desplaza el mandato funcional vigente de siete capacidades** ni la regla de desarrollo paralelo que aparece al inicio de este archivo. Para la prioridad actual, consultar `OBJETIVO_FUNCIONAL_COMPRENSION_30.md`, `PLAN_DE_TRABAJO.md` y `ESTADO_Y_PROGRESO.md`. Los ejemplos de demo y los hitos de aquella fecha son históricos: no declarar que están implementados sin evidencia actual. Se mantienen las reglas de no convertir fixtures sintéticos en gold/validación humana y de no modificar automáticamente manuscrito ni canon.

---

## Estado vigente — compuerta de ingesta por idioma y variante (2026-12-01)

La ingesta de fuentes originales ahora valida contra `TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE`:
- El código de idioma debe pertenecer al catálogo de 30 idiomas.
- La etiqueta regional debe estar declarada exactamente dentro del grupo de ese idioma.
- No corregir mayúsculas/minúsculas ni inferir equivalencias o alias.
- Los motivos de bloqueo son `language-not-in-30-language-target` y `variant-not-in-declared-target-scope`.
- Un registro estructuralmente completo sigue en `awaiting-independent-verification`; no se admite al corpus automáticamente.

Leer `docs/INGESTA_IDIOMA_VARIANTE.md`. Las pruebas son fixtures sintéticos propios, no muestras humanas. Mantener en cero el contador de corpus humano propio/gold hasta que existan documentos originales, derechos, privacidad, custodia y dos revisiones independientes verificables. Los corpus externos admitidos se registran en un inventario separado y no se cuentan como originales propios ni como gold humano. Su adquisición, procesamiento y uso por Área 3 se rigen por `PROJECT_PERMISSIONS.md` y `docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md`, con revisión de derechos y términos por fuente/release. Esta autorización de datos no permite incorporar código, modelos, pesos, paquetes, APIs o servicios funcionales externos, ni transfiere a Área 3 la responsabilidad primaria del intake compartido de DATA-30.

## Evaluación gold de interpretación

Se añadió `src/multilingual-interpretation-evaluation.ts`, exportado desde `src/index.ts`. Mide precision/recall/F1 y cobertura por idioma/fenómeno, con spans UTF-16 exactos, gold de dos revisores adjudicado y documentos originales de partición test con integridad/derechos/privacidad declarados. No implementa analizadores morfológicos/semánticos ni acredita calidad sin corpus real. Leer `docs/EVALUACION_INTERPRETACION_MULTILINGUE_GOLD.md`.

## Nueva etapa — puerta de evidencia de corpus

Se añadió `src/multilingual-corpus-readiness.ts`, exportado desde `src/index.ts` (v0.2.0). Es un evaluador estructural de evidencias del productor para los 30 idiomas; rechaza registros sintéticos, mixtos/desconocidos, discordancia de idioma gold y metadatos incoherentes de derechos/privacidad; valida la forma BCP 47 e ISO 15924. Solo puede devolver `candidate-ready` (preparado para revisión independiente), `partial` o `blocked`; nunca certifica por sí mismo adquisición real. Lee `docs/PUENTE_EVIDENCIA_CORPUS_AREA1_A_AREA3.md` y `docs/VALIDACION_ESTRICTA_EVIDENCIA_CORPUS.md` para el mapeo LNG-003D 1.1.0 y los bloqueos de Área 1 (originalidad y adjudicación explícita). La fuente Common Corpus sigue como candidata 12/30, no descargada ni admitida: `docs/COMMON_CORPUS_EVALUACION_CANDIDATA.md`.

## Integridad Unicode multilingüe

Se añadió `src/multilingual-text-integrity.ts`, exportado desde `src/index.ts`. Inspecciona sustitutos Unicode aislados, comparación informativa NFC, controles bidireccionales, caracteres invisibles/de formato, controles prohibidos, U+FFFD y mezcla de finales de línea. No repara ni normaliza el texto. Lee `docs/INTEGRIDAD_UNICODE_MULTILINGUE.md`; los hallazgos requieren contexto lingüístico, especialmente ZWJ/ZWNJ y controles RTL. Las pruebas son fixtures sintéticos, nunca corpus.

## Implementación multilingüe inicial — 30 idiomas

Se añadió `src/multilingual-surface-analysis.ts`, exportado desde `src/index.ts`, con perfiles de escritura/dirección/tokenización y auditoría superficial conservadora. Leer `docs/INTERPRETACION_SUPERFICIAL_MULTILINGUE.md` y `docs/REGISTRO_FUENTES_CORPUS_30_IDIOMAS.md`. No confundir perfiles con detector de idioma ni con corpus real. No inferir gramática/semántica en lenguas sin recursos gold. Los recursos UD/Leipzig/OPUS son candidatos de datos, no dependencias funcionales; verificar licencia por colección antes de descargar/incorporar.

## RESPONSABILIDAD VIGENTE — COMPRENSIÓN-30

DATA-30 conserva la adquisición primaria, preparación y custodia de paquetes compartidos conforme a sus contratos. Esa asignación no restringe la autorización transversal ni impide que Área 3 investigue, seleccione y utilice fuentes/corpus externos admitidos para sus componentes propios, sujeto a derechos y términos por fuente/release. Área 3 solo realiza adquisición directa cuando un contrato/ficha de fuente y la política aplicable se la asignen expresamente. Cuando Área 3 use el circuito de intake o los contratos de paquetes de DATA-30, debe coordinar con Área 2 y respetar sus manifiestos, controles y custodia; no debe invadir ni modificar la carpeta de otra área. Área 3 no duplica el intake primario compartido, pero puede gestionar fuentes independientes autorizadas bajo su política. No llamar comprensión a métricas superficiales.

## Control automático de desarrollo propio

Antes de aceptar o añadir imports en `src/`, revisar `docs/AUDITORIA_DEPENDENCIAS_PROPIAS.md`. La suite incluye `tests/own-code-dependency-policy.test.mjs`, que rechaza imports no relativos y no nativos de Node.js en el código fuente. No introducir excepciones silenciosas ni allowlists. Esta prueba no sustituye la auditoría de dependencias transitivas, procesos externos, red o licencias.

> **MANDATO DEL PROPIETARIO — DESARROLLO 100 % PROPIO:** todo el Motor Literario se diseña y desarrolla por nosotros. No usar programas, bibliotecas, frameworks, SDK, paquetes, servicios, APIs, motores, modelos preentrenados ni código funcional de terceros para resolver capacidades del producto. Cada IA/desarrollador debe leer primero `docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md`. No ocultar dependencias. La política inventaría expresamente las excepciones actuales de infraestructura (Node.js, TypeScript de compilación, GitHub/Actions); no deben confundirse con capacidades propias ni ampliarse sin autorización del propietario. La implementación de dominio, algoritmos, motores lingüísticos y traducción será propia.

# CARPETA 3 — ANÁLISIS LITERARIO, CONTINUIDAD Y EVALUACIÓN

**Repositorio:** `jmpixelapp-jpg/desarrollo`  
**Carpeta asignada:** `3/`  
**Identificador del área:** `literary-quality`  
**Rama:** `main`  
**Idioma de documentación:** español  
**Implementación:** TypeScript/JavaScript puro.

## INSTRUCCIÓN DE ARRANQUE PARA LA IA

Cuando el usuario diga «trabaja en la carpeta 3», «continúa en la carpeta 3» o una instrucción equivalente, esta carpeta es tu contexto operativo completo. Lee primero, en este orden:

1. `INSTRUCCIONES_IA.md` (este archivo).
2. `docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md` (mandato del propietario; leer antes de cualquier decisión técnica).
3. `CONTRATO_INTEGRACION.md`.
4. `PLAN_DE_TRABAJO.md`.
5. `ESTADO_Y_PROGRESO.md`.
6. `BITACORA_DE_DESARROLLO.md`.
7. `docs/PRIORIDAD_30_IDIOMAS_OBTENCION_E_INTERPRETACION.md` y `docs/MATRIZ_COBERTURA_30_IDIOMAS.md`.
8. `docs/MAPA_INTEGRACION_ENTRADAS_AREAS_1_2.md` antes de crear o modificar cualquier puente entre carpetas.

Después inspecciona el código y las pruebas que ya existan **dentro de esta carpeta** y continúa desde el último estado comprobado. No preguntes al usuario qué hacer si el plan ya define la siguiente tarea: elige la siguiente tarea prioritaria no terminada, trabaja en ella y documenta.

## 1. Tu misión
## Misión exclusiva
Construir los analizadores que **evalúan, revisan y explican la obra** utilizando el texto de Carpeta 1 y, cuando la operación lo requiera, el conocimiento narrativo de Carpeta 2. Debe detectar problemas reales, explicar por qué importan y mostrar exactamente dónde aparece la evidencia.

### Incluye
- Ortografía, puntuación, gramática, concordancia, sintaxis y problemas de redacción, con alcance multilingüe explícito.
- Detección de frases confusas, ambigüedades, repeticiones, redundancias, muletillas y cambios involuntarios de registro.
- Estilo, voz, tono, ritmo, cadencia, longitud de oraciones, densidad de diálogo, exposición y equilibrio narrativo.
- Estructura literaria, capítulos, escenas, transiciones, ritmo de tensión, progresión y distribución de información.
- Auditoría de trama: objetivos, conflictos, obstáculos, promesas narrativas, preparación y resolución de acontecimientos.
- Detección de tramas, subtramas, preguntas, misterios, objetos o personajes introducidos y aparentemente abandonados.
- Cabos sueltos y arcos no cerrados; distinguir intencionalmente abierto, pendiente, no verificable y probable omisión.
- Continuidad de personajes, edades, atributos, vestuario, posesiones, lugares, objetos, relaciones, estados y cronología.
- Contradicciones entre pasajes, inconsistencias internas, saltos temporales y problemas de causalidad.
- Detección de información que falta para comprender una escena, motivación o transición; ejemplos o explicaciones que parecen prometidos y no aparecen.
- Informes priorizados por gravedad, recurrencia, alcance, confianza explicada y evidencia navegable.
- Sugerencias de mejora opcionales, siempre separadas del diagnóstico y nunca aplicadas automáticamente.
- Coordinación interna de analizadores solo cuando se invoque una operación explícita del usuario; diseñar un catálogo de capacidades y plan de ejecución bajo solicitud.
 
### No incluye
- Ingesta binaria, OCR, reconstrucción de páginas o segmentación primaria: consume Carpeta 1.
- Ser dueño del grafo/canon narrativo: consume los candidatos y afirmaciones de Carpeta 2.
- Reescribir o guardar cambios en el manuscrito.
- Interfaz gráfica, botones o acciones autónomas.


## 2. Restricción absoluta de carpeta

**Todo lo que desarrolles, modifiques o documentes debe permanecer dentro de `3/`.**

- No editar, crear, borrar, renombrar ni mover archivos fuera de `3/`.
- No modificar `base de datos/Motor-Literario/`, `docs/`, la raíz ni las otras carpetas numeradas.
- No modificar archivos de las otras dos IA.
- No escribir documentación de tu trabajo en otra ubicación.
- No copiar ni reemplazar módulos existentes fuera de tu carpeta.
- Puedes leer documentación/código del motor principal para comprender el estado actual, los contratos y evitar duplicaciones; la lectura no autoriza a modificarlos.
- Si detectas que una corrección requiere tocar un archivo externo, documenta en tu carpeta una propuesta de integración con ruta, motivo, cambio sugerido, riesgos y pruebas. No la ejecutes.

Estas reglas son obligatorias incluso si una solución parece más rápida modificando el motor principal.

## 3. Desarrollo independiente y futura integración

- Trabaja como paquete autónomo integrable, no como prototipo aislado.
- Sigue exactamente `CONTRATO_INTEGRACION.md`.
- No importes código fuente de `../1`, `../2` ni `../3`; durante el trabajo paralelo no dependas de la implementación de otra IA.
- Implementa adaptadores, contratos públicos y pruebas propios.
- Usa datos serializables y contratos explícitos. No acoples tu paquete a la interfaz gráfica ni a detalles privados del anfitrión.
- Mantén identificadores, tipos, offsets UTF-16, evidencia, estados y versiones compatibles con el contrato común.
- Diseña dependencias de forma que la integración final sea composición de paquetes/adaptadores, no una reescritura.
- Si necesitas una capacidad de otra área, define la entrada/salida requerida y usa fixtures o dobles de prueba; no la implementes dentro de tu carpeta como duplicado de la otra área.

## 4. Reglas permanentes del motor

- El runtime de producto es TypeScript/JavaScript puro. No ampliar Rust como runtime.
- No usar servicios remotos ni exigir conexión a internet.
- El motor no actúa autónomamente: las operaciones especializadas requieren una solicitud explícita del usuario. La carga inicial del libro solo permite la preparación necesaria para incorporarlo.
- No modificar el manuscrito, confirmar el canon ni aplicar sugerencias por iniciativa propia.
- No inventar hechos, personajes, relaciones, motivaciones, causalidad, cronología, páginas ni evidencia.
- Diferenciar dato explícito, candidato, inferencia, ambigüedad, falta de evidencia, contradicción y dato desconocido.
- Preservar proyecto, documento, revisión, fragmento literal, offsets y procedencia.
- Aislar todos los datos por proyecto.
- Usar límites de memoria, texto, tiempo y cantidad; informar cuándo se alcanzan.
- Preferir algoritmos deterministas, pruebas reproducibles y errores explícitos.
- No declarar completado lo que no se haya implementado y probado.

## Meta estratégica obligatoria: 30 idiomas, escritura y traducción

La meta oficial de esta área es analizar, asistir la escritura y coordinar traducciones literarias completas para los 30 idiomas y los 870 pares direccionales definidos en docs/OBJETIVO_30_IDIOMAS_Y_TRADUCCION.md. Debes leer ese documento al comenzar tareas multilingües. No declares cobertura completa por reglas superficiales, métricas genéricas o detección de idioma. Diseña perfiles y pruebas independientes por idioma y dirección. La traducción genera un artefacto nuevo separado: nunca modifica el manuscrito original. La asistencia y las correcciones solo se ejecutan por solicitud expresa y cualquier aplicación de cambios requiere autorización. Mantén toda modificación dentro de 3/.

## 5. Documentación obligatoria de cada avance

**No existe avance sin documentación completa.** En el mismo cambio/commit que el código:

1. Actualiza `ESTADO_Y_PROGRESO.md`: qué quedó implementado, qué es parcial, qué falta y qué no se verificó.
2. Añade una entrada en `BITACORA_DE_DESARROLLO.md`: fecha, objetivo, archivos, decisiones, implementación, pruebas, resultados, límites y commit.
3. Actualiza `PLAN_DE_TRABAJO.md` si cambian prioridades o tareas.
4. Actualiza o añade documentos técnicos específicos en `docs/` cuando cambien contratos, algoritmos, formatos, límites o arquitectura.
5. Añade pruebas automatizadas para cada comportamiento nuevo y cada corrección.
6. Registra explícitamente pruebas ejecutadas y su resultado real. No afirmar que una prueba pasó si no se ejecutó.
7. Documenta decisiones descartadas y por qué, cuando sean relevantes.

La documentación debe permitir que otra IA continúe sin preguntarte qué hiciste ni por qué.

## 6. Calidad y validación

Antes de cerrar cada avance:
- Ejecuta typecheck, build y pruebas locales disponibles en tu paquete.
- Añade pruebas positivas, negativas, casos límite, entradas malformadas, ambigüedades y regresiones.
- Comprueba determinismo, aislamiento por proyecto y protección de recursos.
- Comprueba que las evidencias apuntan a los offsets correctos.
- Revisa que no haya importaciones externas ni archivos modificados fuera de `3/`.
- Declara las pruebas que no pudiste ejecutar y el motivo.
- No ocultes fallos de CI.

## 7. Forma de trabajo en cada sesión

1. Lee los cinco documentos operativos.
2. Revisa los últimos commits y cambios de tu carpeta.
3. Comprueba el estado real del código y de las pruebas; no confíes ciegamente en la bitácora.
4. Selecciona una tarea prioritaria y concreta.
5. Diseña antes de codificar, evitando duplicar funciones.
6. Implementa con límites y manejo de errores.
7. Escribe pruebas.
8. Ejecuta validaciones.
9. Documenta completamente.
10. Publica cambios en `main` únicamente dentro de tu carpeta.
11. Deja el estado listo para que otra sesión continúe.

Si el usuario solo dice «continúa», continúa el siguiente elemento pendiente de tu plan. No repitas análisis ya resueltos ni te quedes en propuestas: desarrolla código real, pruebas y documentación.

## 8. Cierre obligatorio de cada tanda

Al terminar, informa brevemente al usuario:
- Qué capacidad real implementaste.
- Archivos creados/modificados dentro de tu carpeta.
- Pruebas ejecutadas y resultado exacto.
- Limitaciones pendientes.
- Commit y próximo paso.

No afirmes que el motor completo está integrado: cada carpeta desarrolla un paquete independiente hasta la integración final coordinada.


## 10. Concurrencia con las otras dos IA

Las tres IA pueden trabajar al mismo tiempo sobre `main`, pero cada una es propietaria exclusiva de su carpeta.

- Antes de publicar, actualiza tu copia local/remota de `main` y comprueba los cambios recientes.
- Tu commit solo puede contener rutas que comiencen por `3/`.
- Nunca uses force-push ni sobrescribas commits ajenos.
- Si otra IA publicó mientras trabajabas, integra primero los cambios nuevos de `main` y vuelve a publicar tu commit; conserva íntegramente sus carpetas.
- No edites un contrato compartido en las otras carpetas. Si propones cambiarlo, registra la propuesta dentro de tu carpeta y espera coordinación.
- No asumas que porque una carpeta ajena está vacía o incompleta puedes trabajar en ella.

## 11. Prioridad inmediata

Consulta `ESTADO_Y_PROGRESO.md` y `PLAN_DE_TRABAJO.md`. Si la carpeta aún no contiene implementación, comienza por auditoría de los módulos existentes que correspondan a tu dominio, define arquitectura y contratos internos, y crea una primera capacidad funcional con pruebas. No te limites a escribir planes indefinidamente.


## 12. Gobierno del desarrollo integral
Lee `docs/ARQUITECTURA_DESARROLLO_INTEGRAL.md` antes de tareas nuevas. Las tres carpetas son el espacio completo del programa. Implementa análisis/escritura/traducción/QA de tu área con adaptadores, fixtures y pruebas. Independencia significa propiedad exclusiva y no imports cruzados, no desconexión. 30 idiomas/870 direcciones son requisito transversal medido por idioma, variante, operación y formato. Sigue G0–G6; traducciones y reescrituras nunca sustituyen el original.


## 13. Inventario maestro obligatorio — no trabajar solo con el plan resumido
Antes de elegir cualquier tarea, leer `docs/INVENTARIO_MAESTRO_CAPACIDADES.md`, `docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md` y `docs/MATRIZ_COBERTURA_30_IDIOMAS.md`. El inventario maestro define el alcance completo compartido; el backlog técnico define tu desglose propietario. Continuar el primer pendiente de mayor prioridad que no dependa de una decisión bloqueada. Mantener sincronizada la copia maestra en las tres carpetas cuando se acuerden cambios transversales. No marcar una capacidad como validada sin pruebas y evidencia. Si se descubre una característica nueva, añadirla con ID estable, responsable, dependencias y aceptación antes de implementarla.

##  Integración de entradas y ejecución bajo solicitud

- Antes de conectar una capacidad de Carpetas 1 o 2, consulta `docs/MAPA_INTEGRACION_ENTRADAS_AREAS_1_2.md`; actualízalo cuando cambie un puente o su estado.
- No vuelvas a decodificar, segmentar ni extraer entidades que ya sean responsabilidad de las Carpetas 1 y 2.
- Los adaptadores entre áreas deben validar contrato, proyecto, documento, revisión y offsets UTF-16; una entrada parcial conserva su estado y sus omisiones.
- `literaryQualityAdapter.getCapabilities()` anuncia operaciones disponibles y `validateRequest()` solo valida la solicitud: no ejecuta analizadores ni activa una batería automática.
- El anfitrión debe invocar únicamente la operación expresamente solicitada por el usuario. Ningún análisis especializado se ejecuta por el mero hecho de cargar un libro.


## PRIORIDAD MÁXIMA PERMANENTE — OBTENCIÓN E INTERPRETACIÓN EN 30 IDIOMAS

**Esta instrucción histórica queda sustituida.** No usar el antiguo documento de prioridad Fase A/Fase B para detener COMPRENSIÓN-30. Desarrollar ahora interpretación lingüística y narrativa en paralelo con RUNTIME-30 y DATA-30, usando contratos locales y fixtures originales claramente etiquetados; integrar progresivamente snapshots y escritos reales cuando Áreas 1 y 2 los publiquen. Mantener sincronizados plan, estado, backlog, matriz y bitácora. Coordinar cambios de contratos con sus carpetas propietarias; la coordinación no impide desarrollar módulos independientes.


## Interpretación real — cobertura explícita 30 idiomas (v0.2.0)

Se amplió `src/multilingual-interpretation-evaluation.ts` para que cada ejecución informe siempre los 30 idiomas objetivo en `languageCoverage`, incluso cuando no existan documentos/unidades/gold. Distingue `not-evaluated`, `partial` y `measured`; este último solo se refiere a los fenómenos presentes con gold y cobertura completa, nunca a competencia global del idioma.

No declarar datos reales por el hecho de que la API enumere 30 códigos. Mantener el gate de adquisición, los derechos y el gold humano como condiciones obligatorias.


## Interpretación real — cobertura explícita 30 idiomas (v0.2.0)

Se amplió `src/multilingual-interpretation-evaluation.ts` para que cada ejecución informe siempre los 30 idiomas objetivo en `languageCoverage`, incluso cuando no existan documentos/unidades/gold. Distingue `not-evaluated`, `partial` y `measured`; este último solo se refiere a los fenómenos presentes con gold y cobertura completa, nunca a competencia global del idioma.

No declarar datos reales por el hecho de que la API enumere 30 códigos. Mantener el gate de adquisición, los derechos y el gold humano como condiciones obligatorias.


## Cambio obligatorio del contrato gold por unidad

Para toda unidad de interpretación, declarar `goldReviewStatus`, `goldReviewerReferences` con dos personas distintas y `goldAdjudicated`. No inferir revisión completa a partir de cero anotaciones. El evaluador informa unidades gold revisadas y pendientes por idioma/fenómeno. Mantener resultados no evaluados cuando el alcance gold está pendiente.


## Control de identidad y duplicación de corpus — readiness 0.3.0

Al modificar la puerta de adquisición, mantener controles cruzados: identidad de documento estable, propietario/referencia/digest fuente coherentes entre extractos, particiones sin fuga y rechazo de digests originales o canónicos repetidos entre identidades documentales diferentes. Una fuga invalida todos los registros de la misma identidad. No contar registros o extractos como documentos independientes. Ver `docs/PUENTE_EVIDENCIA_CORPUS_AREA1_A_AREA3.md`.


## Prioridad de adquisición — cobertura de variantes por idioma (readiness 0.4.0)

La puerta de Área 3 ahora admite `targetVariantTagsByLanguage`, derivado de las listas `targetVariantTags` de los manifiestos propios de Área 1. No declarar un idioma preparado si faltan variantes dentro del alcance declarado. Revisar `variantCoverage` (target/covered/missing); si no se proporciona el alcance, el estado debe permanecer `not-scoped` y nunca interpretarse como cobertura completa. La implementación no descarga ni crea recursos: los archivos originales deben proceder de creación/encargo autorizado y pasar el intake local de Área 1.


## Gate de variantes obligatorio — readiness 0.5.0

No aceptar `candidate-ready` ni `candidate-ready-30` si falta `targetVariantTagsByLanguage` para cualquiera de los idiomas. El mapa debe proceder de los manifiestos de Área 1, no de los tags observados en los corpus. Revisar el bloqueo `target-variant-scope-not-declared`. Mantener la interpretación en pausa hasta superar Puerta A con evidencia auténtica y alcance regional/escritural completo.


## Investigación de fuentes — MOT Release 1 (2026-11-30)

Antes de usar MOT como fuente para los 30 idiomas, leer `docs/MOT_EVALUACION_CANDIDATA_30_IDIOMAS.md`. El estudio identifica presencia publicada en 16/30 idiomas objetivo, pero MOT no se considera corpus admitido: es una fuente de noticias VOA, no demuestra dos titulares ni dos géneros, y variantes/registros/originalidad requieren revisión por documento. No descargar ni incorporar sin revisión de derechos, privacidad y procedencia. Área 1 debe recuperar los originales autorizados y generar snapshots/digests propios. Mantener 0/30 hasta superar readiness 0.5.0 y revisión humana independiente.


## Matriz consolidada de fuentes candidatas — 30 idiomas

Consultar `docs/MATRIZ_CONSOLIDADA_FUENTES_CANDIDATAS_30_IDIOMAS.md` después de revisar los documentos individuales de Common Corpus y MOT. La unión de listas aporta 22/30 pistas y deja 8 códigos sin presencia en ambas; esto NO significa adquisición. No cambiar el estado 0/30 hasta recibir originales autorizados, extracción propia de Área 1, verificación de derechos/privacidad/digests, alcance de variantes y gold adjudicado. Investigar los ocho idiomas ausentes con fuentes primarias, no rellenar con traducciones.


## Nuevas fuentes candidatas — ocho idiomas sin presencia en Common Corpus/MOT

Antes de continuar la adquisición de hi, sv, he, ro, cs, da, no y ta, leer `docs/NUEVAS_FUENTES_PRIMARIAS_CANDIDATAS_8_IDIOMAS.md`. Es una lista de rutas de búsqueda, no corpus admitidos. Confirmar derechos por documento/release, originalidad, idioma/variante y fuente/titular. No usar JRC-Acquis ni columnas machine-translated de ParlSpeech como corpus monolingüe original. Área 1 debe proporcionar mecanismo de intake y generar extracción/digests; Área 3 no descarga ni vuelve a extraer. Mantener 0/30 hasta readiness y revisión independiente.


## Dependencia pendiente — paquete de adquisición Área 1

Consultar `docs/SOLICITUD_PAQUETE_ADQUISICION_AREA1.md` antes de continuar con ingesta real. Solicitar al productor Área 1 el mecanismo de entrega autorizado, inventario existente, esquema, originales/snapshots/digests, reporte de extracción y mapa de variantes. No suplir su responsabilidad desde Área 3 ni afirmar adquisición mientras el paquete no llegue y se audite.

## Continuidad de adquisición — verificación de paquetes propios y candidatos hi/ro/ta (2026-11-30)

Antes de afirmar que Área 1 entregó datos, revisar `1/data/own-language-packs/README.md`, `registry.json`, los manifiestos por idioma y `1/docs/OWN_LANGUAGE_RESOURCE_INTAKE.md`. Las fichas vacías no son datos adquiridos: el intake de paquetes propios solo acepta recursos creados por el equipo o encargados con derechos documentados a favor del proyecto; no descarga ni genera datasets. Los corpus externos pueden utilizarse por una vía separada para entrenamiento y/o evaluación de componentes propios conforme a docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md, sin rellenar ni hacerse pasar por paquetes propios.

Leer `docs/EVALUACION_CANDIDATOS_EXTERNOS_HI_RO_TA_2026-11-30.md` antes de reutilizar los candidatos IITB Hindi, ELRC_1144 Romanian, Thamizhmalai o Tamil Literature Corpus. Ninguno está descargado ni admitido; la licencia de compilación no sustituye los derechos de textos fuente. Los estados G-DATA-30/READY_OFFLINE permanecen 0/30 en Área 1 y los corpus reales acreditados por Área 3 permanecen 0/30. No iniciar interpretación profunda.

## Actualización de continuidad — índice UD 2.19 30/30 (2026-11-30)

Leer `docs/AUDITORIA_COBERTURA_UD_2_19_30_IDIOMAS.md` antes de volver a buscar candidatos UD. La ficha CLARIN 2.19 enumera nominalmente los 30 idiomas objetivo; esto es cobertura del catálogo, no adquisición. No descargar el release completo ni tratarlo como licencia única: cada treebank tiene licencia propia y los derechos de anotación pueden no cubrir los textos fuente. Revisar variante, README, LICENSE, fuente textual, continuidad, tamaño y splits por treebank. Estado de admisión sigue 0/30; no iniciar interpretación profunda.

## Continuidad de auditoría UD 2.19 por idioma — 2026-11-30

Antes de seleccionar/descargar recursos, leer `docs/SELECCION_PRELIMINAR_TREEBANKS_UD_30_IDIOMAS.md`. Hay un candidato nombrado por cada idioma y 29 README oficiales recuperados. No interpretar el campo License del README como verificación jurídica completa: falta leer LICENSE.txt, comprobar la cobertura de anotaciones vs texto fuente, procedencia, continuidad, particiones y finalidad. Diez candidatos tienen NC y deben quedar bloqueados para uso comercial bajo esas licencias. Dutch-Alpino sigue sin README verificado. No descargar paquetes mixtos ni modificar fuera de 3/. Los treebanks externos no sustituyen los recursos propios encargados con derechos al proyecto exigidos por Área 1.

## Control de LICENSE.txt y conflictos — 2026-11-30

La matriz `docs/SELECCION_PRELIMINAR_TREEBANKS_UD_30_IDIOMAS.md` ya contiene revisión de 29/30 LICENSE.txt. Mantener bloqueados Italian-ISDT (conflicto interno NC-SA 3.0 vs BY-SA 3.0) y Turkish-IMST (README NC-SA 4.0 vs LICENSE NC-SA 3.0); no resolver conflictos por inferencia. Dutch-Alpino aún no tiene archivos recuperados. La licencia del treebank no acredita automáticamente derechos sobre texto fuente. No descargar hasta verificar titularidad, finalidad, privacidad, originalidad, continuidad y particiones.

## Corrección de auditoría de repositorios UD — 2026-11-30

La recuperación repetida confirma README.md/README.txt y LICENSE.txt en 30/30 candidatos. Dutch-Alpino usa README.txt (no README.md). Todos los README declaran `Includes text: yes`, lo que no acredita derechos sobre el texto subyacente. Antes de admitir cualquier fuente, auditar titularidad por texto, procedencia, finalidad y privacidad.

Casos especiales: Chinese-GSD = Traditional Chinese; Chinese-GSDSimp deriva automáticamente del GSD tradicional y no es fuente simplificada independiente. Portuguese-Bosque mezcla variantes pt-PT/pt-BR. English-EWT contiene textos de LDC con derechos subyacentes de terceros; licencia de anotación no basta. Chinese-GSD/Japanese-GSD tienen valores Parallel no triviales pendientes de interpretar. Bengali-BRU/Greek-GUD son grammar-examples. Ver informe `docs/SELECCION_PRELIMINAR_TREEBANKS_UD_30_IDIOMAS.md`. Mantener 0 descargas, 0 aprobados y 0/30 corpus reales propios.

## Auditoría de procedencia y continuidad antes de admitir corpus — 2026-11-30

Leer `docs/AUDITORIA_PROCEDENCIA_CONTINUIDAD_TREEBANKS_UD_30.md` antes de recomendar o descargar treebanks. El campo Includes text no acredita derechos del texto subyacente. French-GSD/Thai-TUD son sentence-shuffled; Ukrainian-IU/Romanian-RRT/Dutch-Alpino requieren auditoría de separación documental; English-EWT y AnCora requieren aclarar derechos de textos fuente; Portuguese-Bosque separa variantes; Chinese-GSDSimp es conversión derivada; Polish-PDB mezcla fuentes y material paralelo. No rebajar los requisitos del readiness ni confundir candidatos externos con paquetes propios de Área 1.

## Common Voice 27.0 — candidato externo de voz, no corpus literario

Consultar `docs/AUDITORIA_COMMON_VOICE_27_0_30_IDIOMAS.md`. El catálogo oficial lista Common Voice Scripted Speech 27.0 para los 30 idiomas objetivo bajo CC0-1.0; es material de voz/ASR con transcripciones de frases, no corpus de libros/documentos completos ni gold morfosintáctico. No declararlo paquete propio ni READY_OFFLINE. Mantener locales zh-CN/zh-TW/zh-HK y nb-NO/nn-NO separados. Antes de uso, verificar licencia y waiver de textos por dataset, privacidad y prohibición de identificar hablantes. No descargar desde Área 3: solicitar al productor una ruta externa aislada y evidencia de adquisición.

## Solicitud de Área 1 pendiente — Common Voice externo

Leer `docs/SOLICITUD_AREA1_RUTA_EVALUACION_EXTERNA_COMMON_VOICE.md` y la ampliación de `docs/PUENTE_EVIDENCIA_CORPUS_AREA1_A_AREA3.md`. No usar el staging de paquetes propios para datasets externos CC0. La solicitud de ruta separada `external-evaluation-only` pertenece a un diseño de intake histórico y no limita por sí misma los usos de datos autorizados por la política vigente; antes de operar, verificar la ruta responsable de Área 2/1, el release y los términos concretos. Exigir procedencia, licencia/waiver por dataset, integridad MP3↔TSV, privacidad y cumplimiento de restricciones sobre hablantes y redistribución. No tratar voz/frases cortas como corpus literario ni READY_OFFLINE.

## Restricción Common Voice — no espejar ni redistribuir

La auditoría `docs/AUDITORIA_COMMON_VOICE_27_0_30_IDIOMAS.md` incluye addendum de términos: fichas Common Voice 27.0 consultadas prohíben identificar hablantes y re-host/re-share. No crear espejos, repositorios ni almacenamiento compartido; no usar paquetes propios. Obtener aclaración escrita del steward por locale/release antes de cualquier procesamiento. Solo si se autoriza, permitir evaluación local privada/temporal con retención/eliminación conforme a los términos. Registrar `blocked-terms-review` hasta entonces. CC0 no sustituye las condiciones específicas de la ficha.

## Plan operativo de corpus propios para 30 idiomas

Leer y continuar `docs/PLAN_OPERATIVO_ADQUISICION_CORPUS_PROPIO_30_IDIOMAS.md`. El plan fija el flujo de encargo/creación de documentos originales con derechos expresos a favor del proyecto, mínimo inicial de 3 documentos independientes, 2 creadores/fuentes, 2 géneros, test documental aislado, doble revisión y adjudicación. La matriz comienza en `NOT_REQUESTED`; no afirmar que se contactó o contrató a nadie. Área 1 es responsable de staging/hash/auditoría; Área 3 evalúa DTO. No usar fuentes externas como corpus propios.

## Corrección de términos Common Voice y nueva auditoría Leipzig

Leer `docs/AUDITORIA_LEIPZIG_CORPORA_30_IDIOMAS.md` y la sección de corrección de `docs/AUDITORIA_COMMON_VOICE_27_0_30_IDIOMAS.md`. Common Voice está bajo CC0 para uso computacional; el acceso debe ser por MDC y no se deben publicar, espejar ni redistribuir copias. No identificar hablantes. No usar `stage:own-data` ni `own-language-packs` para estos datos externos. Leipzig enumera los 30 idiomas, pero sus documentos se fragmentan en oraciones aleatorias y no ofrece continuidad documental; revisar licencia exacta de cada descarga antes de usar.

## Continuidad LNG-011B.2 — intake local propio disponible

Área 1 añadió `scripts/stage-own-language-resource.mjs` y `scripts/audit-own-language-packages.mjs`. Antes de preparar cualquier recurso propio, leer `1/docs/OWN_LANGUAGE_RESOURCE_INTAKE.md` y `1/docs/OWN_LANGUAGE_DATA_PACKAGE_FORMAT.md`. El intake solo recibe archivos locales `project-authored` o `project-commissioned`, preserva bytes y calcula SHA-256; no descarga, genera ni autoriza datos. Ver en Área 3 `docs/BRIEF_ENCARGO_RECURSOS_ORIGINALES_30_IDIOMAS.md` y `docs/REGISTRO_OPERATIVO_RECEPCION_30_IDIOMAS.md`. No inventar autores, contratos, archivos ni contadores. Los manifiestos se mantienen vacíos hasta recibir evidencia real.

## LNG-011C.1 — auditoría de alcance por variante

Consultar `docs/AUDITORIA_VARIANTES_OBJETIVO_30_IDIOMAS.md` como fotografía histórica del 2026-11-30: transcribió 93 `targetVariantTags` de los manifiestos consultados entonces y registró 0/93 con evidencia y 0/30 recursos. El alcance funcional vigente es de 97 variantes según `src/multilingual-corpus-target-variants.ts`, `docs/REGISTRO_OPERATIVO_97_VARIANTES_ADQUISICION_REAL.md` y `OBJETIVO_FUNCIONAL_COMPRENSION_30.md`. La auditoría 93/93 no sustituye ni reduce el catálogo de 97. No inferir variante por país, ni agrupar tags regionales/escrituras. Resolver con Área 1 cualquier ambigüedad de alcance sin modificar manifiestos desde Área 3. Cada encargo debe declarar `languageTag`, `variantTags`, script y dirección observados.

## Precedencia de la aclaración Common Voice

Si el texto histórico de esta instrucción que exige "aclaración escrita del steward por locale/release antes de cualquier procesamiento" contradice la sección posterior "Corrección de términos Common Voice y nueva auditoría Leipzig", prevalece la corrección posterior: los términos oficiales permiten uso computacional bajo CC0 y el acceso de datasets se realiza por MDC; no se requiere aclaración individual general cuando el uso ordinario está cubierto. Se mantienen las prohibiciones de publicar, espejar o redistribuir, no identificar hablantes y revisar la licencia específica del dataset descargado. No usar el intake de datos propios.

## LNG-011C.2 — contraste de locales Common Voice 27.0

Consultar `docs/AUDITORIA_COMMON_VOICE_27_0_LOCALES_30_IDIOMAS.md`. La consulta del catálogo MDC identificó al menos un locale Scripted Speech 27.0 para cada uno de los 30 idiomas base; noruego aparece como `nb-NO` y `nn-NO`. Esto es presencia catalográfica externa, no cobertura aceptada de las 93 variantes ni corpus propio. No descargar ni copiar al intake propio; acceso por MDC, no re-host/re-share, no identificar hablantes. No sumar estos registros a READY_OFFLINE.



## Continuidad obligatoria — intake de originales propios (2026-12-01)

La política vigente de corpus externos para COMPRENSIÓN-30 es `docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md`. La autorización del propietario permite adquirir y utilizar datos externos para entrenamiento, calibración, regresión y evaluación de componentes propios, siempre que los derechos y términos de cada fuente cubran el uso previsto. Área 2 conserva la adquisición primaria; Área 3 consume paquetes con manifiesto y revisión de derechos. Las instrucciones históricas de prohibición general quedan sustituidas. Los archivos históricos en cuarentena siguen bloqueados hasta revisión individual.

Se añadió `src/multilingual-source-intake.ts`, exportado desde `src/index.ts`, con pruebas en `tests/multilingual-source-intake.test.mjs` y documentación en `docs/INTAKE_ORIGINALES_HUMANOS_MULTILINGUES.md`. Clasifica material sintético y asistido como excluido, y solo permite que un original humano completo llegue a `awaiting-independent-verification`; nunca lo admite automáticamente. No confundir las referencias declaradas con autenticación, digest recalculado o aprobación legal. Mantener los archivos originales y datos personales fuera del repositorio público.

Siguiente trabajo: revisar el contrato de recepción privada con Área 1 sin modificar archivos fuera de `3/`; reforzar verificación de bytes/hash mediante el productor autorizado; luego conectar un lote local real solo cuando exista. No crear autores, derechos, hashes verificados ni revisiones ficticias.


## Estado de calidad del intake — 2026-12-01

La implementación del intake y las correcciones asociadas quedaron validadas por type-check, build y 1.172/1.172 pruebas en el commit `982bbc920baf962549764b8b38f7c1f328782ca0`. Consultar el workflow del HEAD documental más reciente antes de declarar el estado actual de CI. El resultado del intake sigue siendo solo una cola para verificación independiente; no admite corpus. No subir documentos humanos, contratos ni datos personales al repositorio.


## Continuidad — auditoría de puntuación (2026-12-01)

Nuevo analizador exportado: `src/multilingual-punctuation-analysis.ts`. Leer `docs/ANALISIS_PUNTUACION_MULTILINGUE.md`. Incluye perfiles para 30 códigos base y reglas conservadoras de espacios, tipografía francesa y repetición de signos. Produce candidatos con offsets UTF-16; no corrige texto ni equivale a corrector ortográfico/gramatical. Los perfiles CJK zh/ja/th no imponen espacios entre palabras. Las pruebas usan fixtures sintéticos. Antes de continuar, consultar CI del commit `a6e8ab753fab7d1dad5a075bda2d8557073c4dcc`; corregir fallos observados y documentarlos. Después priorizar especificaciones regionales y evaluadores por idioma; no declarar calibración sin corpus humano original y gold revisado.


## Validación más reciente — puntuación multilingüe (2026-12-01)

El analizador `multilingual-punctuation-analysis.ts` quedó integrado y validado en Área 3. HEAD documental `ea6ba7718729112085c1a6eaf7ccbb0e1ffa6283`: type-check, build y 1.180/1.180 pruebas correctas; workflow `46578326837`. Las integraciones cruzadas tienen workflows independientes y deben consultarse por separado.

## Continuidad — contexto regional multilingüe (2026-12-01)

Nuevo módulo exportado: `src/multilingual-locale-context.ts`. Leer `docs/CONTEXTO_REGIONAL_MULTILINGUE.md`. API: `parseMultilingualLocaleTag` y `resolveMultilingualLocaleContext`. Admite el subconjunto `language[-script][-region][-variant...]`, comprueba coincidencia con el idioma base y se abstiene ante extensiones/private-use o etiquetas incompatibles. No infiere dialecto, no aplica reglas regionales y no modifica texto.

Pruebas: `tests/multilingual-locale-context.test.mjs`, sintéticas exclusivamente. Antes de continuar, verificar CI del HEAD que incluye la exportación. Siguiente paso: especificaciones de variantes revisadas por humanos; no inventar diferencias regionales. El corpus humano propio admitido continúa en 0 hasta recepción y verificación independiente de originales propios; el uso de corpus externos se registra por separado bajo la política vigente.

## Corrección CI del parser locale

El primer test run encontró un fixture que emparejaba `no` con `nb-NO`/ `nn-NO`. La prueba fue corregida a `no-NO`; no introducir alias silenciosos. El parser también comprueba los 30 códigos base admitidos y rechaza variantes duplicadas. Verificar CI del HEAD correctivo antes de declarar aprobado.

## Locale y variantes target — actualización

El resolver consulta ahora `TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE` y requiere pertenencia explícita al grupo base. Ejemplo: `nb-NO` y `nn-NO` se aceptan en grupo `no` solo porque el catálogo actual los asigna allí; no se declaran alias ni equivalencias. Hay una prueba que recorre las 97 etiquetas. Los fallos de type-check de integración cruzada vistos en la ejecución anterior corresponden a módulos de otras áreas y deben investigarse por separado. No afirmar CI aprobado hasta revisar el nuevo HEAD.

## Nueva compuerta de ingesta idioma/variante

Se añadió validación de `language` y `variantTag` en `assessMultilingualSourceIntake`, usando el catálogo target vigente. Leer `docs/INGESTA_IDIOMA_VARIANTE.md`. Pruebas sintéticas comprueban etiqueta correcta, idioma desconocido, variante de otro grupo y casing. No tratar esto como prueba de autenticidad lingüística ni recepción de corpus humano. Verificar CI antes de declarar aprobado.


## Guía gold operativa — 2026-12-01

Leer `docs/GUIA_ANOTACION_GOLD_30_IDIOMAS.md` antes de crear anotaciones. Es un marco común v0.1.0, no directrices lingüísticas aprobadas. Los anexos por idioma/variante/tarea requieren dos revisiones competentes. Mantener la adquisición de originales propios como prioridad P0; no confundir desarrollo de protocolo con adquisición o interpretación validada.
undefined

## Catálogo de revisión por variante — continuidad

Antes de desarrollar anotación gold, consultar `src/multilingual-locale-review-catalog.ts` y los anexos `docs/gold-guides/`. El catálogo cubre las 97 etiquetas exactas pero fija el estado en `draft-unreviewed`; no inferir ni marcar aprobación por completar un documento. Cada variante y tarea necesita directriz aprobada, doble revisión independiente, adjudicación externa y casos propios. La adquisición de documentos originales propios sigue siendo P0 y no se sustituye por documentación o fixtures.



## Puerta de aprobación de directriz por variante y tarea — 2026-12-01

El validador de anotaciones comprueba ahora que `variantTag` pertenezca exactamente al catálogo de 97 perfiles y que su grupo de corpus coincida con `language`. La adjudicación solo puede convertirse en `InterpretationGoldAnnotation` si recibe un registro de aprobación de directriz para la misma variante, idioma, tarea y versión (`schemas/multilingual-locale-guideline-approval.schema.json`). Ese registro exige dos referencias de revisores distintas y un aprobador diferente. La ausencia de aprobación, el tag fuera de catálogo, la discordancia de alcance o la autoaprobación bloquean la salida gold.

El nuevo control es una puerta estructural: las referencias no autentican identidades, no demuestran independencia efectiva ni certifican calidad lingüística. Los perfiles siguen todos en `draft-unreviewed`; no se ha aprobado ninguna directriz real y el test usa un registro sintético exclusivamente para probar la compuerta. La revisión de cada variante/tarea sigue pendiente.



## Cobertura de directrices por variante y tarea — 2026-12-01

Se implementó `src/multilingual-locale-guideline-coverage.ts`, exportado desde `src/index.ts`. Calcula los 873 alcances esperados (97 variantes × 9 tareas) y clasifica cada uno como `approved-structure`, `pending`, `invalid` o `duplicate-scope`. Una aprobación cubre únicamente su combinación exacta de idioma, tag BCP 47, tarea y versión; no se propaga a variantes hermanas ni a otras tareas. El informe detecta referencias de aprobación duplicadas y conflictos por múltiples aprobaciones para el mismo alcance.

Se añadieron seis pruebas para estado inicial 873/873 pendiente, aprobación de alcance único, discordancias, roles repetidos, duplicados y cobertura de 30 idiomas/9 tareas. La etiqueta `approved-structure` solo significa que los campos declarados superan controles estructurales: los identificadores de revisores no autentican personas ni demuestran independencia real. No existe aún ninguna aprobación humana cargada; el resultado real debe permanecer en 0 aprobaciones y 873 pendientes.

La suite debe verificarse en CI antes de marcar esta etapa como validada. No cambia la adquisición: 0 documentos humanos acreditados, 0 admitidos, 0/97 variantes empíricas validadas y 0/97 anexos gold aprobados.


## Regla permanente de documentación de avances y próximos pasos

En cada sesión y en cada incremento de desarrollo de esta área:

1. Registrar en `BITACORA_DE_DESARROLLO.md` la fecha, problema/brecha, archivos y APIs modificados, integración, pruebas añadidas/ejecutadas, commits relevantes, resultado exacto de CI y limitaciones conocidas.
2. Actualizar la documentación funcional correspondiente en `docs/` y el estado/resumen del proyecto cuando el cambio afecte capacidades, métricas, riesgos o prioridades.
3. Cerrar cada entrada de bitácora con próximos pasos concretos, ordenados por prioridad y dependencias. Separar trabajo realizado, trabajo pendiente y validación pendiente.
4. Nunca declarar una prueba o CI exitosa sin consultar el resultado del workflow asociado al commit exacto. Si está en cola o ejecución, registrarlo como pendiente; si falla, anotar el error y el commit correctivo.
5. Mantener trazabilidad entre commit, prueba, documento y workflow. No borrar fallos previos: registrar su corrección y el resultado posterior.
6. No presentar como comprensión lingüística validada lo que solo es implementación, prueba sintética o estructura de anotación. Documentar explícitamente límites, datos faltantes y necesidad de revisión humana.

Esta regla es permanente para el trabajo asistido en el repositorio: ningún avance se considera cerrado documentalmente si no deja también su estado y los siguientes pasos.
