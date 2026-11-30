# Plan de trabajo — CARPETA 2 — INTELIGENCIA NARRATIVA Y BASE DE CONOCIMIENTO

Este plan es vivo. Marcar una tarea como terminada exige implementación comprobada, pruebas y documentación.

## Objetivo y límites
## Misión exclusiva
Construir el subsistema que comprende y organiza lo que ocurre en la obra a partir de texto estructurado y evidencias. Debe recuperar información con precisión, mantener ambigüedades visibles y formar un conocimiento narrativo verificable.

### Incluye
- Detección de menciones y candidatos de entidades: personajes, animales, lugares, objetos, grupos, instituciones y conceptos.
- Resolución de identidad, nombres, alias, homónimos, cambios de nombre, identidades ocultas y fusiones solo con autorización explícita.
- Correferencia nominal, pronominal, descriptiva y elíptica; sujetos omitidos, hablantes y participantes del diálogo.
- Acciones, predicados, participantes, roles semánticos, estados, intenciones explícitas y cambios de estado.
- Acontecimientos, escenas como unidades referidas por la ingesta, secuencias, cadenas de eventos y vínculos explícitos.
- Relaciones entre personajes y sus transiciones, alianzas, conflictos y cambios, siempre con evidencia.
- Conocimiento de personajes: qué sabe, cree, ignora, descubre, oculta, comunica o recibe cada personaje y cuándo.
- Ideas, temas, observaciones, preguntas y respuestas, compromisos, promesas, secretos, revelaciones y asimetrías de información.
- Objetos, atributos, posesión, localización, estados y trayectorias.
- Lugares, presencia, desplazamientos y transiciones.
- Referencias temporales, anclas, intervalos, simultaneidad y orden parcial de acontecimientos.
- Grafo de conocimiento narrativo, afirmaciones, procedencia, historial y actualizaciones incrementales.
- Resolución de contradicciones entre afirmaciones narrativas, sin decidir silenciosamente cuál es verdadera.

### No incluye
- Leer binarios ni reconstruir maquetación/OCR: consume el resultado de Carpeta 1.
- Diagnóstico de ortografía, gramática editorial, estilo, ritmo o calidad del texto.
- Dictaminar si una novela funciona, si una trama está bien cerrada o recomendar reescrituras.
- Modificar el manuscrito o confirmar automáticamente el canon del escritor.
- Crear interfaz gráfica o ejecutar procesos por cuenta propia.

## Fases
1. [ ] Auditar los extractores, conocimiento y grafos existentes; identificar capacidades, límites y duplicaciones. **Parcial:** `docs/REGISTRO_EXTRACTORES_Y_DEPENDENCIAS-0.12.2.md` registra 11 módulos y `src/execution-planner.ts` describe un DAG por artefactos; faltan consumidores runtime, costes medidos, auditoría del grafo completo y ejecución de suites.
2. [ ] Definir entidades, menciones, afirmaciones, participantes, eventos y relaciones como candidatos con evidencia. **Parcial:** contrato común, validación de evidencia, extractores de menciones/referencias, registro versionado de módulos y salidas de candidatos implementados; faltan extracción abierta y demás tipos narrativos, orquestación y validación runtime.
3. [ ] Fortalecer desambiguación de identidad y correferencia multilingüe.
4. [ ] Mejorar comprensión de oraciones complejas: cláusulas, sujetos compartidos, elipsis, cambios de sujeto y referencias ambiguas. **Parcial:** relativas heurísticas, sujeto compartido en coordinación directa, gapping preposicional y candidatos de primera persona gramatical no expresada ES/PT en inicio, coordinación y subordinación; comparación morfológica principal-subordinada sin resolver correferencia; siguen pendientes validación sintáctica, otros tipos de elipsis, segunda/tercera persona, cambios de sujeto y coordinación compleja.
5. [ ] Construir extracción de acciones/eventos y su estructura temporal y causal explícita.
6. [ ] Completar perfiles de personajes: estados, conocimiento, objetivos, relaciones y trayectorias.
7. [ ] Unificar objetos, lugares, ideas, diálogo, secretos, promesas y recepción de información en un grafo coherente.
8. [ ] Crear detección de contradicciones entre afirmaciones con revisión humana y trazabilidad.
9. [ ] Implementar consultas y vistas de conocimiento reproducibles, aisladas por proyecto.
10. [ ] Entregar adaptador público y fixtures de contrato para Carpeta 3. **Parcial:** adaptadores canónicos documental, libro y bundle EPUB 1.0.0 creados; faltan ejecución de la suite completa y pruebas cruzadas en runtime con Carpeta 1/3.

## Criterio para dar una fase por terminada
- Código funcional dentro de esta carpeta.
- Tipos y API pública documentados.
- Pruebas automatizadas positivas, negativas y de límites.
- Typecheck/build/tests ejecutados y resultado registrado.
- Evidencia, offsets, procedencia y límites verificados.
- Estado y bitácora actualizados.
- Sin dependencias privadas de las otras carpetas.

## Próxima tarea

La versión 0.12.10 alineó la invocación host con la firma auditada del productor: snapshot íntegro, `baseOffset` cero/ausente, arrays densos y límites 5.000/5.000/10.000, `maxAssignments` 1–5.000 y callback síncrono. Su CI aprobó typecheck/build, Área 2 446/446, Área 3 716/716, E2E 2→3 8/8 y E2E global 1→2→3 14/14.

En 0.12.11 se incorporó contabilidad de recursos por etapa en el runner 0.2.0; la CI global 1→2→3 aprobó typecheck/build, Área 1 429/429, Área 2 447/447, Área 3 778/778 e integración 14/14 ([46354297095](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46354297095)).

En 0.12.12 se alinea el adaptador con el soporte real de `baseOffset` del productor: acepta texto completo o tramo literal con offset UTF-16 absoluto, verifica el slice exacto y rechaza límites que dividen pares sustitutos. La evidencia producida continúa absoluta y se revalida contra el snapshot íntegro. La ficha está en `docs/PROCESAMIENTO_POR_SPANS_PRODUCTOR_PARTICIPANTES-0.12.12.md`. CI específica 2→3 aprobada: typecheck/build, Área 2 449/449, Área 3 809/809 e integración 9/9 ([#46355939566](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46355939566)). La CI global aprobó typecheck/build, Área 1 450/450, Área 2 449/449, Área 3 809/809 e integración cruzada 15/15 ([#46355939500](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46355939500)).

Siguiente prioridad: integrar en el pipeline propietario el símbolo real `resolveNarrativeDialogueParticipants` y demostrar productor anfitrión→adaptador Área 2→handler pronominal→adaptador Área 3 sobre un mismo snapshot. Área 2 deja preparada la invocación y los tests locales seguirán usando fixtures; los workflows y productores externos no se editan desde esta carpeta.

Persisten la autenticación de procedencia en el host, los productores reales libro/EPUB de Área 1, medición de otros recursos, persistencia/reanudación, caché e invalidación. Mantener gapping y sujeto implícito congelados hasta disponer de corpus anotado y métricas de precisión/recobrado.

## Programa multilingüe obligatorio — 30 idiomas

Consultar docs/OBJETIVO_30_IDIOMAS_Y_TRADUCCION.md.
1. [ ] Crear registro versionado de perfiles lingüísticos y variantes para los 30 idiomas.
2. [ ] Ampliar detección de menciones, nombres, alias y formas flexionadas por idioma/script.
3. [ ] Implementar correferencia pronominal/descriptiva/elíptica por idioma, con orden sintáctico y morfología específicos.
4. [ ] Ampliar extracción de diálogo, hablantes, acciones, eventos, relaciones, conocimiento y tiempo con fixtures por idioma.
5. [ ] Modelar variantes de nombres, transliteraciones y equivalencias entre idiomas con revisión, evidencia y sin fusiones automáticas.
6. [ ] Producir contexto narrativo trazable y alineable que pueda consumir Carpeta 3 para traducción literaria.
7. [ ] Validar cada idioma de forma independiente y mantener la matriz de cobertura/limitaciones.

La prioridad inmediata sigue siendo terminar la cobertura estructural y la validación del paquete actual; ampliar inventarios sin corpus y pruebas no cuenta como soporte lingüístico.


## Reorganización integral obligatoria
La arquitectura, reparto, secuencia, orquestación, 30 idiomas/870 pares y puertas G0–G6 están definidos en `docs/ARQUITECTURA_DESARROLLO_INTEGRAL.md`. Prioriza tareas del área; cada extractor debe tener consumidor, evidencia, estado, presupuesto y pruebas de integración. Lo pendiente no pasa a completado por esta reorganización documental.


## Inventario maestro y siguiente tarea
El alcance completo compartido y los IDs de capacidades están en `docs/INVENTARIO_MAESTRO_CAPACIDADES.md`. El desglose técnico de esta área está en `docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md`; la cobertura multilingüe está en `docs/MATRIZ_COBERTURA_30_IDIOMAS.md`. Estos documentos prevalecen como backlog detallado; este plan conserva prioridades operativas. En cada sesión actualizar estado/bitácora y seleccionar el pendiente de mayor prioridad con dependencias satisfechas.


## Hito anterior — primera proyección de asignaciones 0.12.8

Este hito quedó superado por el adaptador 0.2.1 / paquete 0.12.10 y su validación CI 1→2→3. Se conserva esta referencia como historial, no como tarea vigente.

En 0.12.13 se incorpora un adaptador host para `auditNarrativeExtractionByDomain`. Valida snapshots, evidencia y tramos UTF-16, nueve dominios, aritmética de cobertura y truncamiento, y produce `narrative.domain-extraction-audit`. No replica el algoritmo anfitrión ni interpreta gaps como ausencia semántica. Las pruebas usan fixtures; la integración real con el símbolo anfitrión y el pipeline Área 3 siguen pendientes. La próxima prioridad de integración continúa siendo invocar el productor real en el pipeline propietario con el mismo snapshot/revisión.


Hito 0.12.13 fusionado en main mediante PR #68 (`48a00d6bae0ccb86370a2cac14eeb14fd78c05da`). Queda implementado el puente de auditoría de cobertura por dominio y validados sus límites en Área 2→3. Próxima prioridad: conectar en el host el callback real `auditNarrativeExtractionByDomain`, autenticar su procedencia y abastecer evidencias de los nueve dominios; luego ejecutar E2E productor→artefacto de auditoría→consumidor. La CI global conserva un fallo separado en Área 1, documentado en el estado y bitácora, sin alterar el scope de esta área.


## Avance 0.12.14 — auditoría ejecutable desde el DAG

La auditoría de cobertura 0.2.0 queda registrada como módulo `domain-extraction-audit`, con dos artefactos de entrada versionados, dependencia externa de la función host, budgets de stage y salida `narrative.domain-extraction-audit`. Se añade `createNarrativeDomainExtractionAuditHandler` para integrar la invocación del callback en el runner. El caller debe inyectar la función real. No se añade al conjunto de handlers nativos autónomos.

La siguiente tarea no bloqueada consiste en extender el informe de ejecución para que la etapa/artefacto de auditoría sea observable como resultado consumible y probar su serialización de ida y vuelta con un caller externo. La integración real del símbolo anfitrión, evidencia de los nueve dominios y atestación siguen pendientes de la propiedad del host.


La primera CI de 0.12.14 detectó cuatro expectativas de tests no alineadas con el nuevo contrato de entrada, la sanitización de mapas de revisión y el rechazo del runner para dependencias externas no reconfirmadas. Se corrigieron las pruebas y el texto del warning; queda pendiente repetir CI sobre el nuevo SHA.


Hito 0.12.14 integrado en `main` mediante [PR #69](https://github.com/jmpixelapp-jpg/desarrollo/pull/69), commit `77cfa34205aa240ab5eda620e5fc97671d4a04b0`. CI específica 2→3 [#46360441498](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46360441498) y CI global [#46360441491](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46360441491) aprobaron typecheck/build, Área 2 473/473, Área 3 841/841, integración 2→3 12/12, Área 1 466/466 e integración global 18/18.

Tras 0.12.15, el informe del runner cuenta con serialización/deserialización versionada y validación de vínculos etapa-artefacto. La siguiente tarea propietaria del Área 2 sigue siendo apoyar el flujo de evidencias reales para `narrative.domain-extraction-audit-evidence`; su producción y autenticación, así como la invocación real de `auditNarrativeExtractionByDomain`, requieren integración en el host y no pueden certificarse desde este paquete aislado. La prueba actual es runner + callback fixture, no E2E de productores reales.


## Avance 0.12.15 — transporte versionado del informe del runner

Se implementó `narrative-execution-report.v1.0.0`, con exportación e importación JSON de `NarrativeExecutionRun`, límites de recursos, copia inmutable y validación de proyecto, estados y referencias bidireccionales entre módulos y artefactos. La prueba utiliza la ejecución del handler DAG de auditoría; no autentica al host. Detalle: `docs/INFORME_EJECUCION_SERIALIZABLE-0.12.15.md`. Validación aprobada: [CI Área 2→3 #46363235653](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46363235653) y [CI global #46363235648](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46363235648); Área 2 476/476, Área 3 863/863, Área 1 488/488, integración 2→3 12/12 y global 18/18.


### Revalidación final 0.12.15

La rama actual volvió a pasar la CI específica 2→3 (#46363724302) y la global (#46363724318). Resultados: Área 1 488/488, Área 2 476/476, Área 3 863/863, integración 2→3 12/12 y global 18/18; typecheck/build aprobados. La incidencia transitoria de compilación externa en Área 3 ya no se reproduce en la base actualizada. PR #70 continúa abierto, pendiente de revisión/fusión.


## Avance 0.12.16 — razones estructuradas de ejecución (ORQ-006 parcial)

Se añaden códigos cerrados reasonCodes a resultados de etapa y al resultado agregado del runner. El consumidor deja de depender del idioma o texto libre de error, warnings u omissions para distinguir bloqueos, fallos, cancelación, timeout, falta de handler, salidas inválidas y resultados parciales. Los códigos se agregan en orden de primera aparición y sin duplicados; el plan registra el límite de módulos omitidos.

El runner avanza a 0.3.0 y el paquete a 0.12.16. La extensión del informe JSON 1.0.0 es retrocompatible: ambos arrays son opcionales para leer informes históricos. ORQ-006 continúa parcial: todavía no se emite un registro de etapa skipped para cada módulo omitido, ni hay reanudación/retry. Detalle: docs/CODIGOS_RAZON_EJECUCION-0.12.16.md. La integración del callback real del host continúa como prioridad externa pendiente.


### Productor de recurrencia textual integrado

- [x] Implementar detección de oraciones repetidas literalmente, sin inferir equivalencias semánticas.
- [x] Emitir referencias con evidencia ligada a proyecto, documento y revisión exacta.
- [x] Registrar handler incorporado, artefacto de salida, scope y presupuesto (2.000 por defecto; máximo 10.000).
- [x] Exponer la capacidad `assertion-recurrence.verbatim-sentence` y operación `verbatim-assertion-recurrence`.
- [x] Probar el productor y el handler real; Carpeta 2 477/477 y contrato 2→3 E2E 12/12 aprobados.
- [ ] Finalizar y comprobar la matriz completa 1→2→3 del último commit.


### Resultado de CI del snapshot documentado — 2026-11-30

El commit final de documentación `c1f846b35a76e33db7313e948681fababfe14360` quedó validado en las matrices pertinentes:
- Área 3: 868/868 pruebas aprobadas.
- Integración 2→3: Carpeta 2 477/477, Carpeta 3 868/868 y E2E 12/12 aprobadas.
- Matriz global 1→2→3: compilación/typecheck de las tres áreas aprobado; Carpeta 2 477/477; Carpeta 3 868/868; E2E 18/18. La matriz global conserva un fallo ajeno a estos cambios en Carpeta 1: `1/tests/language-corpus-manifest.test.mjs:109`, prueba «acepta etiquetas unknown y mixed con revisión gold doble»; esperaba `valid` y recibió `rejected` (505/506 en Carpeta 1). No se modificó Carpeta 1.


### Validación ORQ-006 0.12.16 — aprobada

Commit de código/pruebas `12be7fe5d4124b027843cc86c21738963dc82035`:

- [CI específica 2→3 #46365886940](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46365886940): typecheck/build, Área 2 483/483, Área 3 868/868 e integración 13/13, todo success.
- [CI global #46365886964](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46365886964): typecheck/build, Área 1 506/506, Área 2 483/483, Área 3 868/868 e integración global 19/19, todo success.

La primera compilación tras fusionar la base señaló una exportación faltante en el runner; se corrigió antes del commit validado. ORQ-006 sigue parcial porque aún no genera filas de etapa skipped por módulo omitido y no implementa retry/reanudación.


### Verificación E2E de recurrencia — 2026-11-30

- [x] Añadir prueba que invoque el productor real `discoverVerbatimAssertionRecurrence` de Carpeta 2.
- [x] Simular el límite de intercambio serializando el DTO con JSON.
- [x] Entregarlo al executor real de Carpeta 3 a través de `narrativeProvider`.
- [x] Comprobar agrupación, ocurrencias y evidencias ancladas al snapshot.
- [ ] Confirmar CI de este nuevo commit.


### CI confirmado para la prueba E2E de recurrencia — 2026-11-30

Validación del commit de código `fbb424ebec7efddf26214a85213fa63405ba9cde` (HEAD de código antes de estos apuntes documentales):
- Área 3: typecheck/build y 868/868 pruebas aprobadas.
- Integración 2→3: Carpeta 2 477/477, Carpeta 3 868/868 y E2E 13/13 aprobadas.
- Matriz 1→2→3: typecheck/build aprobado; Carpeta 1 506/506, Carpeta 2 477/477, Carpeta 3 868/868 y E2E 19/19 aprobadas.

La prueba añadida verifica el productor real de Carpeta 2, el JSON roundtrip y la ejecución del handler de Carpeta 3 con evidencia ligada al snapshot. No quedan fallos en estas ejecuciones para el commit indicado.


### Puente narrativo directo hacia Carpeta 3

- [x] Crear un proveedor compatible con `LiteraryOperationExecutor.narrativeProvider`.
- [x] Limitarlo a la operación explícita `narrative-assertion-recurrence`.
- [x] Validar identidad de proyecto, documento y snapshot antes de producir el sobre.
- [x] Propagar `budgets.maxItems`, advertencias, omisiones y estado parcial.
- [x] Añadir pruebas de envelope, operación no aplicable, presupuesto parcial y rechazos de identidad.
- [ ] Confirmar CI del proveedor y de la E2E actualizada.


### CI del proveedor directo y la E2E — 2026-11-30

Para el código del proveedor `provideNarrativeAssertionRecurrence` y la prueba E2E actualizada, las ejecuciones específicas finalizaron correctamente: Área 3 868/868; integración 2→3: Carpeta 2 482/482, Carpeta 3 868/868 y E2E 13/13. La matriz global compiló las tres áreas y pasó Carpeta 2 482/482, Carpeta 3 868/868 y E2E 19/19, pero reportó 2 fallos ajenos a estos cambios en Carpeta 1 (510/512): `1/tests/language-corpus-evaluation.test.mjs:86` esperaba `canonical-text-digest-mismatch` y recibió `canonical-text-length-mismatch`; `1/tests/language-corpus-manifest.test.mjs:92` esperaba versión `1.0.0` y recibió `1.1.0`. No se modificó Carpeta 1.
