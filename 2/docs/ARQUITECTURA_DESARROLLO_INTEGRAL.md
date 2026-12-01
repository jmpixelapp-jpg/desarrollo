# Arquitectura de desarrollo integral — Área 2

**Objetivo rector:** 1/, 2/ y 3/ son conjuntamente el espacio completo del programa. Cada área implementa su responsabilidad, adaptadores versionados, fixtures y pruebas; la integración no puede quedar como supuesto.

## Flujo completo por fases — prioridad P0 de Área 2
1. Solicitud explícita del usuario: operación, proyecto/libro, revisión, alcance, idioma/variante y autorización. No hay análisis autónomo.
2. Área 1: lectura/decodificación/OCR/estructura/segmentación y recursos/corpus autorizados con sus puertas de adquisición.
3. **Área 2 — Fase 1 P0:** obtención de señales textuales/estructurales/lexicales/morfológicas, menciones como spans, diálogo/citas, señales de acciones/eventos, tiempo/espacio/discurso, evidencia y cobertura en 30 idiomas; no resolver aún su significado narrativo.
4. **G-DATA-30:** exigir recursos lingüísticos reales, versionados y autorizados de Área 1.
5. **G-EXTRACT-30:** exigir que Área 2 obtenga realmente las familias de datos acordadas sobre textos fuente en los 30 idiomas, con corpus, métricas, spans y CI.
6. **Área 2 — Fase 2:** solo tras superar ambas puertas, interpretar identidad/coreferencia, sintaxis/semántica, hablantes/roles, eventos, relaciones, estados, tiempo, conocimiento, causalidad y contradicciones.
7. Área 3: análisis solicitado, escritura asistida, continuidad o traducción; QA e informe. Traducciones son artefactos separados.
8. Informe integral: módulos ejecutados/no ejecutados, dependencias, presupuesto, cobertura, evidencias, incertidumbres, conflictos, omisiones y razones.
1. Solicitud explícita del usuario: operación, proyecto/libro, revisión, alcance, idioma/variante y autorización. No hay análisis autónomo.
2. 1: bytes→formatos/OCR→estructura/segmentación→libro canónico, offsets y auditoría.
3. **2: segmentos/evidencia→plan de extractores por dependencias→menciones/referencias→entidades/eventos/relaciones/estados/tiempo/conocimiento→grafo y auditoría.**
4. 3: análisis solicitado, escritura asistida, corrección, continuidad o traducción; QA e informe. Traducciones son artefactos separados.
5. Informe integral: módulos ejecutados/no ejecutados, dependencias, presupuesto, cobertura, evidencias, incertidumbres, conflictos, omisiones y razones.

## Propiedad de esta área
Propietaria de menciones, entidades, alias, coreferencia, acciones, eventos, diálogos, relaciones, estados, objetos, lugares, tiempo, causalidad, conocimiento de personajes, contradicciones y grafo narrativo. Coordina el plan de extracción narrativa y consolida evidencia sin inventar ni fusionar automáticamente.
1 no interpreta canon ni resuelve identidades. 3 no duplica extractores narrativos. Los módulos anfitriones se auditan y reutilizan mediante adaptadores/fixtures; no duplicar a ciegas. No modificar archivos fuera de 2/.

## Orquestación narrativa
El orquestador es planificador/ejecutor, no otro extractor. Cada módulo declara ID/versión, operación, idiomas/variantes/escrituras, entradas/salidas, dependencias, coste estimado/real, presupuesto, límites, cache key, determinismo, cancelación, errores, evidencia y cobertura.
- Construir DAG y validar dependencias; ejecutar solo etapas necesarias para la solicitud autorizada.
- Reutilizar solo si proyecto, documento, revisión, perfil lingüístico, versión de extractor/recursos y parámetros coinciden; invalidar descendientes afectados.
- Presupuesto global: tiempo, memoria, texto, tokens/modelo, OCR, hallazgos y concurrencia; explicar truncamientos.
- Cada etapa devuelve completed/partial/skipped/failed/cancelled con evidencia y motivo.
- Mantener offsets UTF-16 absolutos, revisión, bloque/página, fragmento literal y cadena de procedencia.
- Distinguir no buscado, no compatible, omitido por presupuesto, fallido, ambiguo y ausencia respaldada. Falta de hallazgo no prueba inexistencia.
- Consolidar grafo sin borrar candidatos, contradicciones, incertidumbres ni decisiones humanas; no fusionar identidades automáticamente.

## Requisito multilingüe obligatorio

La lista exacta es en, zh, es, fr, de, ru, ja, pt, it, ar, ko, nl, hi, bn, ur, tr, pl, sv, fa, id, vi, el, he, uk, ro, cs, th, da, no, ta (inglés, chino mandarín, español, francés, alemán, ruso, japonés, portugués, italiano, árabe, coreano, neerlandés/holandés, hindi, bengalí, urdu, turco, polaco, sueco, persa/farsi, indonesio, vietnamita, griego, hebreo, ucraniano, rumano, checo, tailandés, danés, noruego y tamil).

**Secuencia no negociable:** (1) recursos/corpora de Área 1 G-DATA-30; (2) extracción real de señales por Área 2 G-EXTRACT-30; (3) interpretación correcta de esos datos por Área 2. La interpretación no empieza como prioridad hasta acreditar 30/30 en ambas puertas. Perfiles, metadata-only, locales aceptados y fixtures sintéticos no equivalen a paquetes ni extracción completa.

30 idiomas: en, zh, es, fr, de, ru, ja, pt, it, ar, ko, nl, hi, bn, ur, tr, pl, sv, fa, id, vi, el, he, uk, ro, cs, th, da, no, ta; **870 pares direccionales**. Admitir variantes BCP 47 (pt-BR/PT, en-US/GB, zh-Hans/Hant), texto mixto y desconocido. Cobertura por idioma/variante/escritura/operación/formato/dirección. Considerar Unicode, grafemas, normalización reversible, offsets UTF-16, CJK, tailandés, RTL, morfología, sintaxis, pragmática y dialectos. 1 valida adquisición; 2 comprensión narrativa; 3 análisis/escritura/traducción. Equivalencias interlingüísticas deben ser revisables y probadas, nunca identidad automática por similitud.

## Puertas G0–G6
G0 inventario sin duplicación; G1 contrato de entradas/salidas/evidencia/idioma/límites; G2 código funcional; G3 pruebas positivas/negativas/ambiguas/adversariales/regresión/límites/aislamiento/fixtures; G4 typecheck/build/tests en mismo snapshot; G5 integración entre adaptadores, caché/invalidation, presupuesto y fallos parciales; G6 matriz verificable de cobertura. Sin ejecución real, pendiente.

## Secuencia prioritaria de Área 2
1. [ ] Auditar módulos/productores y qué datos obtienen realmente por idioma/variante/familia.
2. [ ] Inventariar brechas y recursos de Área 1, corpus, licencias y pruebas.
3. [ ] Implementar y medir adquisición de señales en los 30 idiomas con evidencia original.
4. [ ] Superar G-DATA-30 y G-EXTRACT-30 en 30/30.
5. [ ] Solo entonces interpretar: identidad/coreferencia, roles, eventos, relaciones, estados, tiempo, conocimiento, causalidad y contradicciones.
6. [ ] Consolidar e integrar los resultados con informe de cobertura, dependencias, presupuesto, ambigüedades y omisiones.

1. [ ] Inventariar y conectar extractores existentes; declarar entradas/salidas, dependencias, coste, idioma, límites y procedencia.
2. [ ] Implementar DAG/planificador narrativo, dependencias, caché por revisión/segmento y presupuesto global.
3. [ ] Completar extracción multilingüe para 30 idiomas: morfología, sintaxis, menciones, coreferencia, diálogo, eventos, relaciones y tiempo; abstenerse sin evidencia.
4. [ ] Unificar entidades, eventos, relaciones, estados, lugares, objetos, cronología, ideas y enlaces probatorios en grafo versionado; conservar candidatos y conflictos.
5. [ ] Resolver equivalencias interlingüísticas con IDs, alias y transliteraciones con evidencia; no asumir identidad por parecido.
6. [ ] Emitir auditoría: módulos ejecutados/no ejecutados, cobertura, dependencias incumplidas, presupuesto, ambigüedades, contradicciones y omisiones.

Orden global: A inventario/estabilización; B adquisición canónica; C perfiles lingüísticos; D extracción narrativa/grafo; E orquestador/presupuestos; F análisis y asistencia; G motor generativo/traducción; H QA y cobertura de 30 idiomas/870 pares. Paralelismo solo con contratos claros.

## Estado honesto
**Estado inicial de Área 2:** adquisición integral G-EXTRACT-30 = 0/30 validado; ES/PT/EN presentan solo prototipos/patrones parciales. Fase 2 BLOQUEADA. Los estados se modifican únicamente con corpus, métricas, pruebas y CI comprobados. Esta arquitectura no implementa por sí sola los 30 idiomas ni abre las puertas.

Etiquetar implementada y validada, implementada sin validar, parcial, propuesta, pendiente, no compatible o bloqueada. Esta arquitectura no implementa por sí sola el orquestador ni los 30 idiomas. Contrato común 1.0.0 sin cambios hasta acuerdo tripartito.



## Revisión de eventos y frontera de confianza

La revisión de eventos de objetos es una etapa posterior a la detección, no un clasificador automático. El DAG ordena `object-event-mentions` → `object-event-review`. La primera etapa crea propuestas; la segunda solo puede promover candidatos no ambiguos con decisiones explícitas caller-supplied y los requisitos de cronología/roles. La decisión se conserva junto a su `reviewId`, `reviewerId`, `reviewedAt`, documento y revisión.

La procedencia del runner prueba qué módulo produjo el discovery dentro de la ejecución, pero no autentica al revisor humano. `reviewerId` y timestamp son caller-attested. El host debe autenticar y autorizar la sesión antes de emitir el artefacto de decisiones; Área 2 valida estructura, identidad/revisión del documento y consistencia del candidato, no credenciales.

Esta capacidad no demuestra cobertura semántica ni lingüística general: los candidatos continúan basados en léxico/markers explícitos.


## Etapa de relaciones agente–acción–objeto

El módulo `action-relation-candidates` se coloca después de dos productores independientes: `object-event-mentions` (propuestas léxicas objeto–acción) y `shared-subject-candidates` (propuestas de sujeto explícito compartido). El módulo compara la evidencia del predicado y solo compone una relación candidata cuando los tramos coinciden exactamente dentro de la evidencia de acción–objeto.

No infiere un agente por proximidad, no confirma que el objeto sea argumento sintáctico y no produce hechos soportados. Cada salida conserva los IDs de ambos candidatos de origen. El presupuesto de la etapa es acumulado y una entrada parcial o truncamiento suprime el artefacto completo. La cobertura léxica del sujeto sigue limitada a un inventario cerrado es/pt/en; no representa el cierre de NAR-007/NAR-008 ni de los 30 idiomas.

## Proyección parcial de grafo NAR-021 desde relaciones revisadas (Área 2, 0.12.22)

`action-relation-graph-projection` genera una vista documental a partir de asociaciones agente–acción–objeto aceptadas explícitamente por `action-relation-review` en la misma ejecución. Usa IDs opacos de persona/objeto, preserva procedencia y spans, y excluye propuestas rechazadas o pendientes. Es una primera proyección parcial, no el grafo unificado: persistencia, estados temporales, contradicciones, otras familias de relación, consultas e historial incremental permanecen pendientes. Las aristas no asignan roles sintácticos agente/paciente ni causalidad.

## Vista agregada de grafo narrativo — alcance incremental 0.12.23

La cadena de proyección y agregación mantiene una frontera explícita: la proyección documental solo convierte revisiones humanas aceptadas en asociaciones de persona/objeto; la agregación posterior las reúne en una vista del conjunto exacto de snapshots y revisiones solicitados.

El agregado se invalida conceptualmente al cambiar cualquiera de las revisiones seleccionadas; su artefacto incluye el mapa completo documentRevisions y usa scope documents. Las referencias se deduplican por proyecto, tipo e ID opaco, mientras que las aristas preservan su procedencia documental. No se persiste ni se infiere historial, identidad semántica, causalidad, roles sintácticos o canon.


## Segunda familia de grafo NAR-021 — eventos de objetos revisados (0.12.26)

La familia `object-event-graph-projection` → `object-event-graph-aggregation` se ejecuta después de `object-event-review` en el mismo DAG. Convierte cada evento confirmado en un nodo con evidencia/revisión y enlaces de participante a referencias opacas de objeto, personaje y lugar; agrega proyecciones de las revisiones documentales exactas.

Esta familia no se mezcla aún con el grafo de asociaciones agente–acción–objeto ni con su historial CAS. `chronologyOrder` se conserva dentro de `timelineId`, pero no se ordenan documentos entre sí ni se infieren intervalos o causalidad. Los eventos no se persisten físicamente en esta versión. NAR-021 sigue parcial.


## Sobre transversal de familias de grafo — alcance 0.12.27

`narrative-graph-envelope` define un contenedor programático versionado para transportar los agregados revisados de relaciones agente–acción–objeto y eventos de objetos. Las familias conservan sus discriminadores, contratos, nodos, aristas, resúmenes y procedencia propios. La raíz declara el proyecto, documentos y revisiones exactas y distingue un paquete completo respecto a las dos familias conocidas de un paquete parcial.

Este es un paso de interoperabilidad documental, no un grafo semántico único. El sobre vuelve a validar estructura, contadores, enlaces, roles, metadatos y la geometría UTF-16 de la evidencia. La comparación literal del fragmento con el manuscrito continúa siendo responsabilidad de los agregadores de origen, que sí poseen los snapshots.

La API aún no es una operación DAG ni un handler. No modifica el contrato común 1.0.0, no persiste y no integra los eventos de objetos al historial CAS de relaciones. La cobertura de NAR-021 continúa parcial; identidad, estados, tiempo, conocimiento, causalidad, contradicciones, backend durable y validación lingüística permanecen fuera de este hito.

## Política transversal de arquitectura — desarrollo propio

Las tres áreas desarrollan el Motor Literario como producto propio. Cada área implementa sus capacidades con algoritmos, motores, recursos funcionales, adaptadores y pruebas creados por el proyecto. Ninguna capacidad se delega a programas, paquetes, SDK, frameworks, binarios, APIs, servicios, OCR, parsers, traductores o modelos preentrenados de terceros. Los adaptadores no pueden ocultar una dependencia funcional externa.

Node.js, TypeScript de compilación y GitHub/Actions se reconocen como infraestructura general de desarrollo y ejecución, no como capacidades del producto. Las dependencias de runtime funcionales deben ser cero; las herramientas de desarrollo externas requieren autorización, inventario y justificación. La norma completa está en `docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md` y su copia transversal en `3/docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md`.

La regla de propiedad no autoriza a Área 2 a editar carpetas ajenas ni cambia el contrato común unilateralmente. Cada IA mantiene sus cambios dentro de su carpeta y documenta propuestas compartidas.
