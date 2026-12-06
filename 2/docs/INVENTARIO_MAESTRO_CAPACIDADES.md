> **ACLARACIÓN DATA-189 — 2026-12-06:** los estados `pending-native-speaker-review` y `pending-native-linguistic-review` que aparecen en snapshots y contratos antiguos son etiquetas heredadas, no un requisito vigente de revisión lingüística humana. La evaluación lingüística la realiza el asistente de IA por idioma/tag según DATA-189. Hasta registrar evidencia de esa evaluación, no declarar calidad lingüística, variante o naturalidad validadas. La procedencia assistant-generated-original-draft/sample, humanAuthored:false y not-gold se conserva; los controles de autoría, derechos y privacidad siguen separados.

# INVENTARIO MAESTRO DE CARACTERÍSTICAS Y TRABAJO PENDIENTE
**Documento rector compartido por las áreas 1, 2 y 3.**  
**Estado:** especificación maestra en construcción; no certifica implementación.  
**Versión:** 1.0.0 · **Rama objetivo:** main.

> Este inventario es la lista de alcance del programa final. Cada capacidad tiene identificador estable, área propietaria y entregables verificables. «Pendiente de auditoría» significa que todavía no se ha demostrado exhaustivamente si existe código reutilizable. No se debe duplicar un módulo antes de inspeccionar su implementación, exports, consumidores y pruebas.

## 1. Qué significa cerrar una tarea
Una tarea solo pasa a **implementada y validada** cuando: (a) existe implementación dentro del área dueña; (b) contrato y límites documentados; (c) pruebas positivas, negativas, ambiguas, adversariales, de regresión y de límites; (d) typecheck/build/tests ejecutados sobre el mismo snapshot; (e) evidencia y procedencia verificadas; (f) integración probada cuando corresponda; (g) estado actualizado con commit y resultados. Documentación escrita o código sin ejecutar no equivale a terminado.

Estados permitidos: **PENDIENTE**, **AUDITORÍA**, **DISEÑO**, **IMPLEMENTACIÓN**, **PARCIAL**, **IMPLEMENTADA_SIN_VALIDAR**, **VALIDADA**, **BLOQUEADA**, **NO_APLICA**. No marcar VALIDADA por inferencia.

## 2. Reglas invariables del producto
- Las operaciones especializadas ocurren solo por solicitud explícita del usuario; cargar un libro permite únicamente preparación indispensable.
- El manuscrito fuente es inmutable. Correcciones, reescrituras y traducciones producen artefactos derivados; aplicar/reemplazar texto requiere autorización.
- No inventar evidencia, hechos, identidades, causalidad, páginas, relaciones ni equivalencias. Distinguir explícito, inferido, candidato, ambiguo, desconocido, contradictorio y no buscado.
- Cada dato conserva proyecto, documento, revisión, localización, evidencia literal, offsets UTF-16, procedencia, versión de extractor/recursos y confianza calibrada.
- Aislamiento estricto entre proyectos; límites de memoria, tiempo, tamaño, concurrencia y resultados; cancelación y recuperación.
- Runtime de producto TypeScript/JavaScript puro; sin servicios remotos obligatorios bajo las restricciones actuales. La selección de motor generativo local/instalable requiere evaluación de viabilidad, licencias, recursos y rendimiento.
- No imports de código entre 1/, 2/ y 3/. Integración por contratos/adaptadores versionados, fixtures y serialización.
- Los módulos anfitriones se inspeccionan para reutilización; nunca se copian/duplican a ciegas. Las modificaciones permanecen en la carpeta propietaria.

## 3. Reparto de propiedad
| Área | Propiedad exclusiva | Entrega principal |
|---|---|---|
| 1 | Bytes, formatos, decodificación, OCR, estructura editorial, detección de idioma/script, segmentación primaria, offsets y cobertura de adquisición | Libro canónico fiel + auditoría de ingesta |
| 2 | Obtención de información narrativa, menciones, entidades, coreferencia, acciones/eventos, diálogo, relaciones, estados, tiempo, causalidad, conocimiento y grafo | Grafo narrativo versionado + auditoría de extracción |
| 3 | Análisis lingüístico/literario, calidad, estilo, estructura literaria, continuidad, cabos sueltos, operaciones de escritura, traducción y QA editorial | Diagnósticos, propuestas y artefactos derivados + informes |
| Coordinación compartida | Contrato común, adaptadores, perfiles lingüísticos, orquestación de punta a punta, presupuestos y pruebas de integración | Flujo reproducible con reporte completo |

## 4. Inventario maestro de capacidades

### A. Adquisición y lectura — responsable 1
- [ ] **ING-001 Inventario de formatos:** especificar soporte real, versiones, límites y estrategia para TXT, Markdown, EPUB, PDF digital, PDF escaneado, DOCX y formatos adicionales priorizados (HTML/RTF/ODT/otros solo tras decisión). Registrar lector reutilizable, dependencia/licencia y cobertura.
- [ ] **ING-002 Detección de archivo y seguridad:** MIME/firma binaria, extensión inconsistente, archivos corruptos, cifrados, protegidos, malformados, ZIP bombs, rutas inseguras y límites.
- [ ] **ING-003 Decodificación:** UTF-8/UTF-16/UTF-32 y codificaciones heredadas justificadas; BOM, errores, sustituciones y reporte de pérdida.
- [ ] **ING-004 Extracción fiel:** texto, orden, jerarquía, estilos, notas, referencias, tablas, imágenes, pies, encabezados, listas, enlaces, metadatos y anexos.
- [ ] **ING-005 OCR:** páginas/imágenes, detección de orientación, columnas, zonas, escritura, idioma, coordenadas, confianza, alternativas y corrección humana; conservar imagen y salida OCR.
- [ ] **ING-006 Reconstrucción editorial:** libro/parte/volumen/capítulo/escena/página/bloque/párrafo/línea/nota/tabla/figura/segmento, orden de lectura y relaciones.
- [ ] **ING-007 Segmentación primaria:** bloques, párrafos, oraciones, diálogo, cláusulas y unidades específicas de escritura; CJK, tailandés, RTL, texto mixto y poesía.
- [ ] **ING-008 Detección lingüística:** idioma/variante/script por documento, capítulo, bloque y segmento; confianza, mezcla, citas y estado und/mul.
- [ ] **ING-009 Unicode y offsets:** grafemas, marcas combinantes, normalización reversible, índices UTF-16, mapas byte↔UTF-16 y coordenadas fuente.
- [ ] **ING-010 Streaming y libros extensos:** lectura incremental, backpressure, cancelación, recuperación, memoria acotada y acceso por rango.
- [ ] **ING-011 Auditoría de cobertura:** bytes/páginas/elementos/bloques esperados vs leídos, duplicados, omitidos, ilegibles, OCR dudoso y razones.
- [ ] **ING-012 Libro canónico:** esquema versionado, IDs estables, orden, estructura, procedencia, revisiones y serialización.
- [ ] **ING-013 Adaptador de ingesta:** contrato público para 2 y 3, compatibilidad, errores tipados y fixtures de todos los formatos.

### B. Adquisición lingüística y recursos — responsable 1 (coordinación 2/3)
- [ ] **LNG-001 Catálogo de 30 idiomas y variantes BCP 47**, scripts, direcciones, regiones, perfiles y aliases.
- [ ] **LNG-002 Perfiles versionados:** normalización, segmentación, puntuación, transliteración, tipografía, recursos y licencias.
- [ ] **LNG-003 Detección de idioma/variante/mezcla** con calibración, umbrales y abstención.
- [ ] **LNG-004 Segmentadores específicos** para espacios, chino, japonés, tailandés, escrituras RTL y textos mixtos.
- [ ] **LNG-005 Pruebas Unicode** para grafemas, combinantes, emojis, ligaduras, números, signos, bidi y offsets.
- [ ] **LNG-006 Registro de recursos** con fuente, versión, licencia, checksum, cobertura, mantenimiento y sustitución.

### C. Inteligencia narrativa — responsable 2
- [ ] **NAR-001 Inventario funcional de extractores existentes:** inspeccionar código, exports, consumidores, dependencias, costes, pruebas, limitaciones y duplicaciones.
- [ ] **NAR-002 Registro de módulos/capacidades:** ID, versión, operación, entradas, salidas, idiomas, recursos, dependencias, coste, límites, caché, determinismo, cancelación y evidencia.
  - **Avance parcial 2026-11-29:** se publicaron adaptadores wire para documento canónico TXT/Markdown (2-NAR-002-CANONICAL-DOCUMENT-ADAPTER-01), libro multi-documento (2-NAR-002-CANONICAL-BOOK-ADAPTER-01) y bundle EPUB (2-NAR-002-CANONICAL-EPUB-IMPORT-ADAPTER-01). Paquete 0.12.0; contrato común 1.0.0; suites definidas 42/42/26, sin ejecución. No equivale al registro completo NAR-002 ni a integración cruzada validada.

- [ ] **NAR-003 Menciones:** nombres, alias, descripciones, pronombres, nominales, implícitos, vocativos, entidades genéricas y candidatos.
- [ ] **NAR-004 Resolución de entidades:** identidad, alias, variantes, títulos, transliteraciones, nombres ambiguos y separación de homónimos.
- [ ] **NAR-005 Coreferencia:** pronominal, nominal, descriptiva, elíptica, entre escenas/capítulos y multilíngüe; candidatos y abstención.
- [ ] **NAR-006 Personajes y atributos:** identidad, apariencia, edad/tiempo, personalidad expresada, capacidades, objetivos, relaciones, estados y cambios.
- [ ] **NAR-007 Acciones y participantes:** agente, paciente, instrumento, beneficiario, lugar, tiempo, modalidad, negación y aspecto.
- [ ] **NAR-008 Eventos y escenas:** evento, subevento, límites, participantes, estado inicial/final, consecuencias y evidencia.
- [ ] **NAR-009 Diálogo y hablantes:** turnos, atribución de hablante, destinatario, discurso directo/indirecto, pensamiento, narrador y ambigüedad.
- [ ] **NAR-010 Relaciones:** familiares, sociales, afectivas, profesionales, antagonismo, alianza, jerarquía, dependencia y cambios temporales.
- [ ] **NAR-011 Tiempo:** fechas, duraciones, edades, secuencia, simultaneidad, flashback, anticipación, calendario, zonas y cronología incierta.
- [ ] **NAR-012 Lugares y geografía:** lugares, contención, trayectos, orientación, distancias explícitas y cambios de ubicación.
- [ ] **NAR-013 Objetos y posesiones:** identidad, atributos, ubicación, tenencia, transferencias, destrucción, pérdida y reaparición.
- [ ] **NAR-014 Estados y continuidad:** físico, emocional expresado, conocimiento, ubicación, posesión, identidad pública/oculta y cambios.
- [ ] **NAR-015 Conocimiento narrativo:** quién sabe/ignora/cree/sospecha qué y cuándo; fuente, secreto, revelación y contradicción de conocimiento.
- [ ] **NAR-016 Intenciones y motivaciones:** objetivos declarados, inferencias, obstáculos, decisiones y grado de evidencia; no atribuir estados internos sin soporte.
- [ ] **NAR-017 Promesas y preguntas:** misterios, pistas, anticipaciones, expectativas, compromisos, deudas, amenazas y resoluciones.
- [ ] **NAR-018 Causalidad:** causa/efecto, condición, propósito, consecuencia, coincidencia y causalidad solo hipotética.
- [ ] **NAR-019 Ideas y temas:** conceptos recurrentes, símbolos candidatos, motivos, paralelos y evolución semántica.
- [ ] **NAR-020 Contradicciones:** contradicción explícita, aparente, temporal, perspectiva, narrador no fiable y explicación alternativa.
- [ ] **NAR-021 Grafo unificado:** nodos, aristas, eventos, estados, intervalos, evidencia, versiones, candidatos, conflictos y decisiones humanas. **Parcial 0.12.26:** historial append-only/CAS solo para la familia de asociaciones agente–acción–objeto; se añade proyección y agregado multi-documento independientes para eventos de objetos confirmados por revisión. Sigue pendiente sobre transversal y persistencia de todas las familias, backend durable real, estados, conocimiento, tiempo e invalidación.
- [ ] **NAR-022 Equivalencia interlingüística:** IDs persistentes, alias y transliteración con evidencia; no fusionar por similitud.
- [ ] **NAR-023 Adaptador narrativo:** resultados consumibles por 3 sin imports cruzados.
- [ ] **NAR-024 Auditoría de extracción:** qué buscó cada módulo, cobertura, omisiones, abstenciones, fallos y causas.

### D. Orquestación y ejecución — coordinación 1/2/3; 2 lidera el registro narrativo
- [ ] **ORQ-001 Catálogo de operaciones** solicitado por usuario, permisos y prerrequisitos.
- [ ] **ORQ-002 Planificador DAG** con dependencias obligatorias/opcionales, detección de ciclos y planificación incremental.
- [ ] **ORQ-003 Ejecutor** con cola, concurrencia, prioridades, cancelación, timeout, retry seguro y recuperación.
- [ ] **ORQ-004 Presupuesto global** de tiempo, memoria, bytes, páginas, tokens, OCR, modelo, hallazgos y concurrencia.
- [ ] **ORQ-005 Caché** aislada por proyecto y clave por documento/revisión/perfil/versión/recursos/parámetros; invalidación descendente.
- [ ] **ORQ-006 Resultados parciales** con estados completed/partial/skipped/failed/cancelled y motivo estructurado.
- [ ] **ORQ-007 Procedencia y evidencia** preservadas a través de todos los adaptadores.
- [ ] **ORQ-008 Consolidación** sin borrar candidatos, conflictos, resultados especializados ni decisiones humanas.
- [ ] **ORQ-009 Informe de ejecución**: pedido, módulos ejecutados/no, dependencias, coste, cobertura, errores y razones.
- [ ] **ORQ-010 Observabilidad** logs estructurados, métricas, diagnósticos, reproducibilidad y redacción segura.
- [ ] **ORQ-011 Aislamiento y seguridad** por proyecto, archivos, modelos, recursos y permisos.
- [ ] **ORQ-012 Integración host** con anfitrión sin editarlo fuera de la carpeta autorizada; registrar propuestas externas. **Parcial:** callback inyectado, preflight de snapshot y tramos UTF-16 absolutos, proyección wire y handler consumidor; falta E2E con el símbolo real y atestación de procedencia desde el host.

### E. Análisis lingüístico y literario — responsable 3
- [ ] **LIT-001 Ortografía** por idioma/variante, nombres propios, préstamos y falsos positivos.
- [ ] **LIT-002 Puntuación y tipografía** por idioma/script.
- [ ] **LIT-003 Gramática y morfología:** concordancia, flexión, tiempos, casos, género, número, persona y partículas.
- [ ] **LIT-004 Sintaxis:** dependencias, orden, cláusulas, elipsis, ambigüedad y construcciones idiomáticas.
- [ ] **LIT-005 Léxico y semántica:** selección de palabras, colocaciones, homónimos, polisemia y contexto.
- [ ] **LIT-006 Redacción:** frases confusas, fragmentos, redundancia, repetición, muletillas, transiciones y claridad.
- [ ] **LIT-007 Estilo y voz:** tono, registro, cadencia, ritmo, longitud, densidad, consistencia y voz autoral.
- [ ] **LIT-008 Diálogo:** naturalidad, atribución, voces diferenciadas, puntuación y consistencia de personaje.
- [ ] **LIT-009 Estructura:** libro, partes, capítulos, escenas, arcos, progresión, tensión, clímax y resolución.
- [ ] **LIT-010 Continuidad:** personajes, atributos, objetos, lugares, estados, vestuario, tiempo y hechos.
- [ ] **LIT-011 Trama y causalidad:** objetivos, conflictos, obstáculos, decisiones, consecuencias y plausibilidad.
- [ ] **LIT-012 Cabos sueltos:** promesas, pistas, preguntas, subtramas, personajes/objetos introducidos; distinguir intencionalmente abierto.
- [ ] **LIT-013 Transiciones y ritmo:** saltos, escenas inconexas, exposición, repetición y distribución de información.
- [ ] **LIT-014 Omisiones narrativas:** información necesaria que parece faltar; diferenciar sospecha y prueba.
- [ ] **LIT-015 Informes priorizados:** gravedad, confianza, alcance, evidencia navegable, explicación y alternativas.
- [ ] **LIT-016 Sugerencias:** diagnóstico y propuesta separados; cambios aplicados solo con autorización.
- [ ] **LIT-017 Géneros y formas:** novela, cuento, ensayo, poesía, teatro, guion, no ficción y formatos híbridos; especificar métricas por género.
- [ ] **LIT-018 Adaptadores** para analizadores anfitriones reutilizables, sin duplicar.

### F. Escritura asistida — responsable 3
- [ ] **WRT-001 Ideación y exploración** a petición: premisas, temas, personajes y escenarios.
- [ ] **WRT-002 Planificación**: estructura, capítulos, escenas, arcos y cronología.
- [ ] **WRT-003 Redacción y continuación** en idioma/variante/registro elegidos, con contexto y límites explícitos.
- [ ] **WRT-004 Reescritura controlada** por objetivo (claridad, tono, ritmo, voz, concisión) y comparación antes/después.
- [ ] **WRT-005 Corrección explicada** con alternativas y evidencia.
- [ ] **WRT-006 Preservación de voz** y preferencias por proyecto.
- [ ] **WRT-007 Revisión de coherencia** contra canon y grafo, con advertencias de conflicto.
- [ ] **WRT-008 Flujo de aceptación**: propuesta, comparación, selección, aprobación y exportación separadas.
- [ ] **WRT-009 Escritura multilingüe** con evaluación específica para los 30 idiomas/variantes.
- [ ] **WRT-010 Artefactos derivados/versiones** y reversibilidad sin modificar fuente.

### G. Traducción literaria — responsable 3; entradas 1 y 2
- [ ] **TRD-001 Especificación del motor generativo**: opciones locales/instalables, memoria/CPU/GPU, latencia, cuantización, licencia, seguridad y calidad.
- [ ] **TRD-002 Adaptador de inferencia** intercambiable, versionado, sin servicio remoto obligatorio.
- [ ] **TRD-003 Solicitud de traducción**: libro, origen, destino/variante, estilo, política de nombres y autorización.
- [ ] **TRD-004 Contexto global**: personajes, relaciones, cronología, secretos, objetos, glosario, voz y hechos.
- [ ] **TRD-005 Traducción segmentada con contexto** y coordinación de coherencia a nivel de libro.
- [ ] **TRD-006 Glosario/memoria terminológica** por proyecto, idioma, variante, personaje y obra.
- [ ] **TRD-007 Alineación fuente-destino** por bloque, párrafo, oración y nota con trazabilidad.
- [ ] **TRD-008 Conservación literaria** de sentido, intención, voz, tono, ritmo, humor, metáforas y referencias.
- [ ] **TRD-009 Conservación editorial** de capítulos, orden, notas, tablas, imágenes, citas, encabezados y pies.
- [ ] **TRD-010 QA de traducción**: omisiones, adiciones, alucinaciones, segmentos no traducidos, sentido, nombres, terminología, formato y continuidad.
- [ ] **TRD-011 Revisión humana** y gestión de ambigüedades/alternativas.
- [ ] **TRD-012 Regeneración selectiva** sin invalidar decisiones aprobadas.
- [ ] **TRD-013 Exportación** de artefacto separado + informe de cobertura/decisiones/limitaciones.
- [ ] **TRD-014 Validación de 870 direcciones** individual; no extrapolar resultados.
- [ ] **TRD-015 Derechos y licencias** de modelos, corpus, diccionarios y datos de evaluación.

### H. Pruebas, seguridad y calidad transversal — responsabilidad compartida
- [ ] **QA-001 Fixtures de contratos** compartidos y versionados.
- [ ] **QA-002 Pruebas unitarias** de cada módulo y caso límite.
- [ ] **QA-003 Pruebas de integración** 1→2→3 y operación de extremo a extremo.
- [ ] **QA-004 Regresión** de resultados, offsets, estructura, grafos y traducciones.
- [ ] **QA-005 Corpus de evaluación** con derechos claros, datos representativos y particiones sin contaminación.
- [ ] **QA-006 Evaluación humana experta** lingüística, narrativa y bilingüe.
- [ ] **QA-007 Rendimiento** libros extensos, memoria, CPU/GPU, latencia y degradación.
- [ ] **QA-008 Robustez** archivos corruptos, OCR malo, texto adversarial, ambigüedad y límites.
- [ ] **QA-009 Seguridad** aislamiento, path traversal, ZIP bomb, prompt injection en documentos, fuga entre proyectos y datos sensibles.
- [ ] **QA-010 Matrices de cobertura** formatos, idiomas, variantes, operaciones, modelos y direcciones.
- [ ] **QA-011 Informe de confianza** calibración, abstención, falsos positivos/negativos y limitaciones.
- [ ] **QA-012 Reproducibilidad** versiones, seeds cuando aplique, hashes, recursos y configuración.

## 5. Dependencias y orden obligatorio — prioridad P0 de adquisición 30/30
1. **A — Inventario real:** auditar módulos de Área 2 y capacidades anfitrionas reutilizables; registrar señal obtenida, idioma/variante, formato, recurso, consumidor y prueba.
2. **B — Contratos y evidencia:** asegurar datos de entrada, Unicode, spans UTF-16, procedencia, estados parciales y versionado sin pérdida.
3. **C — Recursos lingüísticos:** consumir paquetes/corpus reales de Área 1 y respetar su puerta G-DATA-30; perfiles metadata-only y códigos admitidos no bastan.
4. **D — Perfiles y variantes:** concretar locale BCP 47, script, dirección, regionalismos, recursos y límites para cada idioma.
5. **E — Obtención de señales narrativas 30/30 (P0 de Área 2):** extraer DATA-01…DATA-12 desde texto fuente, con evidencia original y métricas por idioma/familia.
6. **PUERTA G-EXTRACT-30:** demostrar adquisición integral en los 30 idiomas, junto con G-DATA-30 de Área 1, antes de iniciar interpretación.
7. **F — Interpretación narrativa (BLOQUEADA hasta ambas puertas):** identidad/coreferencia, hablantes/roles, semántica de eventos/relaciones/estados, tiempo, conocimiento, causalidad y contradicciones.
8. **G — Grafo/orquestación:** unificar resultados ya interpretados, registro, DAG, caché, presupuestos, historial y persistencia.
9. **H — Operaciones literarias:** análisis, continuidad, escritura y traducción bajo solicitud. Los 870 pares se evalúan aparte.
10. **I — Integración y entrega:** aceptación de extremo a extremo y documentación de límites.

### Capacidad prioritaria — 2-MULTI-30-DATA-FIRST-01
- **Objetivo:** garantizar adquisición real de datos narrativos en los 30 idiomas antes de interpretar.
- **Responsable:** Área 2, con dependencia de recursos y corpora autorizados de Área 1.
- **Estado:** P0 ACTIVA; G-EXTRACT-30 = 0/30 integral validado; interpretación BLOQUEADA.
- **Entrada:** libros/documentos canónicos con snapshot/revisión más los recursos lingüísticos correspondientes y autorizados.
- **Salida:** señales textuales/estructurales con fragmentos literales, offsets UTF-16, idioma/variante, procedencia, estado, cobertura y omisiones.
- **Aceptación:** tabla de 30 idiomas, DATA-01…DATA-12, corpus gold, métricas por familia, fixtures/CI reproducibles; sin promedio que oculte un idioma incompleto.
- **No incluye:** decidir identidades, coreferencia, roles semánticos, causalidad, intención, conocimiento o canon; esas tareas pertenecen a Fase 2.
1. **A — Inventario real:** auditoría de código anfitrión y paquetes 1/2/3; no duplicación.
2. **B — Contratos y evidencia:** cerrar modelo canónico, tipos, offsets, estados, adaptadores y versionado.
3. **C — Adquisición fiable:** formatos, OCR, estructura, Unicode, cobertura.
4. **D — Perfiles lingüísticos:** perfiles, recursos, segmentación y pruebas por idioma.
5. **E — Extracción narrativa:** adquisición validada → menciones/referencias → entidades/eventos/relaciones/estados/tiempo → grafo.
6. **F — Orquestación:** registro, DAG, caché, presupuestos, cancelación, resultados parciales e informe.
7. **G — Operaciones literarias:** análisis, continuidad, escritura y traducción bajo solicitud.
8. **H — Motor generativo:** evaluación de opciones y selección documentada antes de producción.
9. **I — Validación total:** 30 idiomas, 870 pares, formatos, libros completos y pruebas humanas.
10. **J — Integración y entrega:** aceptación de extremo a extremo, documentación operativa y límites conocidos.

## 6. Registro de decisiones aún abiertas (no inventar una respuesta)
- **DEC-001 Motor generativo:** candidatos locales/instalables, requisitos de hardware, modelos, licencias, calidad y tamaño. Responsable 3; consultar restricciones del anfitrión. Estado PENDIENTE.
- **DEC-002 Formatos adicionales:** priorización más allá de TXT/MD/EPUB/PDF/DOCX. Responsable 1. PENDIENTE.
- **DEC-003 Política OCR:** motores, idiomas, recursos y hardware; responsable 1. PENDIENTE.
- **DEC-004 Recursos lingüísticos:** diccionarios, analizadores, corpus y licencias por idioma; responsables 1/2/3 según uso. PENDIENTE.
- **DEC-005 Contrato común v2:** cambios multilingües/alineación; acuerdo tripartito requerido. El contrato v1.0.0 permanece vigente hasta aprobación. PENDIENTE.
- **DEC-006 Umbrales de confianza y métricas:** definir por tarea/idioma/género con evaluación; no usar umbral universal. PENDIENTE.
- **DEC-007 Runtime de modelos:** consumo de recursos, disponibilidad offline, instalación y actualización; PENDIENTE.
- **DEC-008 Exportaciones editoriales:** formatos de salida y preservación de maquetación por formato; responsable 1/3. PENDIENTE.

## 7. Condición para decir «el diseño está completo»
Cada requisito de este inventario debe tener: ID; área propietaria; submódulos; entradas/salidas; estrategia de obtención/algoritmo o alternativa investigable; dependencias; errores/ambigüedades; presupuesto; evidencia/procedencia; pruebas/fixtures; criterio de aceptación; estado; referencia a implementación. Toda incertidumbre debe figurar como decisión abierta con responsable y método de resolución. El diseño solo se considera cerrado cuando no haya capacidades huérfanas ni requisitos sin destino. Este inventario será ampliado al descubrir módulos existentes o requisitos adicionales; no se congela artificialmente.

## 8. Ubicación y mantenimiento
Este documento debe mantenerse idéntico en:
- `1/docs/INVENTARIO_MAESTRO_CAPACIDADES.md`
- `2/docs/INVENTARIO_MAESTRO_CAPACIDADES.md`
- `3/docs/INVENTARIO_MAESTRO_CAPACIDADES.md`

Las especificaciones propietarias y los registros de avance viven en el área dueña. Cualquier cambio transversal debe sincronizarse en las tres copias en el mismo ciclo de trabajo, sin tocar `CONTRATO_INTEGRACION.md` unilateralmente.



### Avance parcial de eventos y objetos — revisión explícita (2026-11-30)

El subentregable `2-NAR-002-OBJECT-EVENT-REVIEW-DAG-01` conecta revisión explícita a un plan DAG: descubrimiento obligatorio en la misma ejecución, artefacto caller-supplied versionado y salida versionada por documento. Esto constituye un avance implementado de NAR-008 (eventos) y NAR-013 (objetos/posesiones), **no su cierre**. No se marcan NAR-008/NAR-013 completos: siguen pendientes semántica sintáctica, estados/posesión longitudinal, escenas, relaciones agente–acción, cronología integral, corpus evaluado y cobertura por idioma/variante.


### Avance parcial de NAR-007/NAR-008 — composición de relaciones agente–acción–objeto (2026-11-30)

El subentregable `2-NAR-007-ACTION-RELATION-DAG-01` conecta dos productores y publica relaciones candidatas con evidencia e IDs de procedencia. La coincidencia exacta de predicado evita atribuir un personaje cercano en otra oración, pero no prueba una relación sintáctica agente–paciente ni identifica exhaustivamente todos los participantes. NAR-007, NAR-008 y NAR-021 siguen pendientes; también quedan pendientes múltiples agentes, voz pasiva, discurso referido, causalidad, cronología, evaluación anotada y cobertura por idioma/variante.

## Capacidad añadida — 2-NAR-007-ACTION-RELATION-REVIEW-DAG-01

| Campo | Definición |
|---|---|
| ID estable | `2-NAR-007-ACTION-RELATION-REVIEW-DAG-01` |
| Nombre | Revisión humana versionada de relaciones agente–acción–objeto |
| Responsable | Área 2 — Inteligencia narrativa |
| Dependencia | `2-NAR-007-ACTION-RELATION-DAG-01`, módulo `action-relation-candidates` |
| Entrada | Snapshot documental; descubrimiento de relaciones producido dentro del mismo DAG; decisiones del caller con contrato 1.0.0 |
| Salida | `narrative.action-relation-reviews`, contrato 1.0.0, alcance documental |
| Estados | `accepted`, `rejected`, `pending` |
| Aceptación | Solo candidato no ambiguo, `review-required`, exactamente un agente; spans vigentes contra snapshot |
| Seguridad | IDs/documentos/revisiones exactos, duplicados rechazados, presupuesto acotado, fallo atómico ante descubrimiento parcial |
| Estado | Implementación y pruebas validadas por CI en `6b1f1a0789ce5c46cb2326ed31ccad150b833a07`; Área 2 574/574, integración 2→3 15/15 y matriz global 1→2→3 con 662/574/1022 pruebas por área y E2E 21/21 |
| No cubre | Autenticación de revisor, SRL completo, paciente sintáctico, causalidad, canon automático, corpus/recobrado ni cobertura de 30 idiomas |

**Criterio de aceptación:** ninguna relación se presenta como revisada por una persona sin decisión explícita; una ausencia de decisión permanece pendiente. El ID de revisor es declarado por el caller y no constituye autenticación.

## Rerun de CI tras el cierre documental — 0.12.21

El commit documental `18b624023977c87b06f197aa0b97bdae36b834b4` volvió a ejecutar ambas matrices sin cambiar código de producción:

- Área 2→3 [#46510694375](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46510694375): **success**; typecheck/build aprobado; Área 2 **574/574**, Área 3 **1027/1027**, integración **15/15**, fail 0 y skipped 0.
- Matriz global 1→2→3 [#46510694371](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46510694371): **success**; typecheck/build de las tres áreas; Área 1 **662/662**, Área 2 **574/574**, Área 3 **1027/1027**, integración global **21/21**, fail 0 y skipped 0.
- SHA sometido a estas ejecuciones: `18b624023977c87b06f197aa0b97bdae36b834b4`. Es un commit documental sobre el mismo código validado en `6b1f1a0789ce5c46cb2326ed31ccad150b833a07`.
- Los fallos transitorios registrados en las ejecuciones intermedias de Área 3 (#465099… y #465101…) no se reprodujeron en esta repetición. El código y las pruebas de `3/` no fueron modificados por el commit documental; no se atribuye aquella variabilidad al módulo de revisión de Área 2.

## Capacidad añadida — 2-NAR-021-ACTION-RELATION-GRAPH-PROJECTION-01

| Campo | Definición |
|---|---|
| ID estable | `2-NAR-021-ACTION-RELATION-GRAPH-PROJECTION-01` |
| Nombre | Proyección documental de asociaciones agente–acción–objeto revisadas |
| Responsable | Área 2 |
| Dependencia | `2-NAR-007-ACTION-RELATION-REVIEW-DAG-01`, módulo `action-relation-review` |
| Entrada | Snapshot y artefacto de revisiones humanas 1.0.0 producido en la misma ejecución |
| Salida | `narrative.action-relation-graph-projections`, scope documents, contrato 1.0.0 |
| Modelo | Nodos opacos person-reference/object-reference y aristas reviewed-action-object-association |
| Inclusión | accepted/accept, finding no ambiguo, un ID de persona y evidencia exacta vigente |
| Exclusión | Rechazados/pendientes no forman nodos/aristas; sus contadores y omisiones se conservan |
| Presupuesto | 1.000 aristas por defecto; máximo 5.000; sin artefacto parcial al superar límite |
| Estado | Validado por CI en `52f1c6269ec0e69b2ae6f20148f2a096f734e1de`; Área 2 587/587, integración 2→3 15/15 y matriz global 687/587/1030 por área con E2E 21/21 |
| No cubre | Grafo unificado/persistente, estados, cronología, causalidad, conocimiento, contradicciones, consultas ni cierre NAR-021 |

**Criterio de aceptación:** toda arista enlaza a una decisión humana aceptada y conserva la evidencia del snapshot y la procedencia de candidatos fuente. No representa afirmación sintáctica ni canónica.

### Validación CI final de la proyección NAR-021 — 0.12.22

SHA validado: `52f1c6269ec0e69b2ae6f20148f2a096f734e1de`.

- **Typecheck/build:** aprobados en las matrices Área 2→3 y global 1→2→3.
- **Área 2→3:** [run #46514401857](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46514401857), success. Área 2 **587/587**, Área 3 **1030/1030**, integración **15/15**, fail 0, skipped 0.
- **Matriz global:** [run #46514401499](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46514401499), success. Área 1 **687/687**, Área 2 **587/587**, Área 3 **1030/1030**, integración global **21/21**, fail 0, skipped 0.
- **Incidencias corregidas:** fixture inicial mezclaba dos verbos/objetos en la misma oración y el extractor los marcaba como ambiguos; se separaron en dos cláusulas coordinadas independientes. Se actualizaron las expectativas de versión/contratos a 0.12.22. El reader del grafo rechazaba la fecha porque su patrón ISO 8601 estaba doblemente escapado; se corrigió para reconocer dígitos y conservar la exigencia de zona horaria.
- **Estado:** validado por CI; no se ejecutó npm localmente.

**Alcance no cerrado:** NAR-021 sigue parcial. Esta entrega no persiste ni consolida el grafo, no modela todas las familias de eventos/relaciones/estados/tiempo/conocimiento y no deduce roles sintácticos, causalidad ni canon.

## Capacidad añadida — 2-NAR-021-ACTION-RELATION-GRAPH-AGGREGATION-01 (0.12.23)

| Campo | Definición |
|---|---|
| ID estable | 2-NAR-021-ACTION-RELATION-GRAPH-AGGREGATION-01 |
| Nombre | Agregación de proyecciones documentales de relaciones revisadas |
| Responsable | Área 2 |
| Dependencia | action-relation-graph-projection, producida en la misma ejecución |
| Entrada | narrative.action-relation-graph-projections 1.0.0 y snapshots exactos de los documentos seleccionados |
| Salida | narrative.action-relation-graphs 1.0.0, vinculado al conjunto exacto de revisiones del run |
| Consolidación | Deduplica referencias opacas por (projectId, kind, referenceId); nunca mezcla nodos persona/objeto ni infiere alias/identidad |
| Aristas | Conserva arista por documento/revisión, IDs de candidatos fuente, metadatos de revisión y evidencia UTF-16 literal |
| Presupuesto | Por defecto 1.000 aristas / 2.000 nodos / 1.000 documentos; máximos 5.000 / 10.000 / 1.000 |
| Atomicidad | Si se supera un límite o falta cobertura exacta, no publica el grafo agregado incompleto |
| Estado | PARCIAL; implementación validada por CI en 42668c3c9b5b9120171d492e0467151bdaf86283 (A2 604/604, A3 1036/1036, E2E global 21/21) |
| No cubre | Persistencia, historial entre revisiones, alias, resolución semántica de identidad, otras familias de aristas/eventos/estados/tiempo/conocimiento, consultas, causalidad ni canon |

El artefacto usa scope documents: la vista queda vinculada a las revisiones exactas seleccionadas y no puede reutilizarse como una historia de proyecto independiente de sus snapshots. Las aristas no se colapsan aunque compartan nodos.


## Capacidad añadida — 2-NAR-021-ACTION-RELATION-GRAPH-STORE-PORT-01 (0.12.25)

| Campo | Definición |
|---|---|
| ID estable | `2-NAR-021-ACTION-RELATION-GRAPH-STORE-PORT-01` |
| Nombre | Puerto transaccional host-injected para persistir/recuperar historial del grafo |
| Responsable | Área 2 (contrato/coordinador); anfitrión (backend durable y permisos) |
| Contrato | `NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_STORAGE_CONTRACT_VERSION=1.0.0` |
| API | `loadNarrativeActionRelationGraphHistoryFromStore`, `appendNarrativeActionRelationGraphHistoryToStore` |
| Lectura | Estado JSON validado y detached; un proyecto sin registro obtiene sobre vacío sin escritura |
| Escritura | CAS atómico con token opaco; retries ante conflicto; relectura y append idempotente |
| Límites | 8 intentos por defecto, 32 máximo; conserva budgets del historial |
| Pruebas | 14 casos con fake store CAS, incluido same-graph y different-graph concurrente y pérdida de ACK |
| No cubre | Backend de producción, persistencia física demostrada, autenticación, autorización, cifrado, backup, quotas, retención ni compaction |
| Estado | PARCIAL: puerto y coordinador implementados; integración backend host pendiente |


## Capacidad añadida — 2-NAR-021-ACTION-RELATION-GRAPH-STORE-CONFORMANCE-01

| Campo | Definición |
|---|---|
| ID estable | `2-NAR-021-ACTION-RELATION-GRAPH-STORE-CONFORMANCE-01` |
| Nombre | Suite negra reutilizable de conformidad para el puerto CAS de historial |
| Responsable | Área 2 (runner de conformidad); anfitrión (ejecutar contra backend real) |
| Dependencia | `NarrativeActionRelationGraphHistoryStoragePort` 1.0.0 |
| Entrada | Fábrica de clientes independientes que comparten el mismo backing store; prefijo de proyecto único |
| Comprobaciones | 8: respuestas estrictas, not-found, commit/readback, cliente independiente, aislamiento, rotación, stale token, CAS simultáneo de ganador único y rechazo cross-project |
| Pruebas de la suite | 3: fake correcto, fake que ignora tokens y factory que aísla cada cliente |
| No cubre | Durabilidad ante caída física, fsync, autenticación/autorización, cifrado, backup/restore ni cuotas |
| Estado | Helper y tests aprobados por CI (`1fdd65f`): A2 638/638; integración 2→3 15/15; matriz global A1 850/850, A2 638/638, A3 1058/1058 y E2E 21/21; integración real del backend anfitrión pendiente |


## Capacidad añadida — 2-NAR-021-OBJECT-EVENT-GRAPH-01 (0.12.26)

| Campo | Definición |
|---|---|
| ID estable | `2-NAR-021-OBJECT-EVENT-GRAPH-01` |
| Nombre | Proyección y agregación de eventos de objetos confirmados por revisión humana |
| Responsable | Área 2 |
| Dependencia | `object-event-mentions` → `object-event-review` → `object-event-graph-projection` → `object-event-graph-aggregation` |
| Entrada | Snapshots exactos y `narrative.object-event-reviews` 1.0.0 producido por revisión en el mismo run |
| Proyección | Un nodo `object-event` por evento confirmado; nodos referencia objeto/personaje/lugar; aristas de participante con rol tipado |
| Evidencia | Proyecto/documento/revisión y fragmento literal UTF-16 comprobados contra el snapshot vigente |
| Procedencia | reviewId/reviewerId/reviewedAt se conservan; reviewerId continúa caller-attested |
| Agregado | `narrative.object-event-graphs` 1.0.0, scope documents, revisiones exactas y deduplicación por proyecto + tipo + ID opaco |
| Presupuestos | 1.000 eventos por defecto / 5.000 máximo; 1.000 documentos; 50.000 nodos y 50.000 aristas máximos |
| Exclusiones | Ambiguos, rechazados y pendientes no forman nodos; rejectedCount/pendingCount se conservan en los resúmenes |
| No cubre | Unión al historial CAS de relaciones, persistencia física, causalidad, cronología entre documentos, intervalos, alias/identidad, estados ni conocimiento |
| Estado | Validado por CI en SHA `3e67918`: Área 2 656/656, Área 3 1069/1069, integración 2→3 15/15; matriz global Área 1 856/856, Área 2 656/656, Área 3 1069/1069, E2E 21/21; ambos success, fallos 0, omitidas 0 |


## Capacidad añadida — 2-NAR-021-CROSS-FAMILY-ENVELOPE-01 (0.12.27)

| Campo | Definición |
|---|---|
| ID estable | `2-NAR-021-CROSS-FAMILY-ENVELOPE-01` |
| Nombre | Sobre transversal versionado para familias de grafo revisadas |
| Responsable | Área 2 |
| Módulo | `src/narrative-graph-envelope.ts` |
| API | `createNarrativeGraphEnvelope`, `validateNarrativeGraphEnvelope` |
| Versión | `narrative.graph-envelope` 1.0.0; paquete 0.12.27 |
| Familias admitidas | `action-relation` (`narrative.action-relation-graphs`) y `object-event` (`narrative.object-event-graphs`) |
| Invariante | Proyecto, orden documental y revisiones exactas; validación de esquemas, contadores, endpoints y roles; no se fusionan IDs entre familias |
| Estado | Código y 10 escenarios de pruebas añadidos; typecheck/build/tests/CI del SHA final pendientes |
| No cubre | Handler/DAG, persistencia/CAS, backend durable, autenticación, otras familias, fusión semántica, temporalidad entre documentos ni cobertura lingüística general |

## Regla transversal del propietario — desarrollo propio

El Motor Literario completo debe ser construido por el propio proyecto. Las capacidades funcionales se desarrollan internamente; no se aceptan programas, bibliotecas, frameworks, SDK, paquetes de dominio, binarios, servicios, APIs, modelos preentrenados ni motores externos como implementación o sustitución. Las dependencias de runtime funcionales son cero. Node.js, TypeScript de compilación y GitHub/Actions son infraestructura declarada, no software de dominio propio. Cualquier dependencia externa nueva requiere autorización expresa y documentación.

Cada capacidad del inventario debe poder señalar su algoritmo propio, archivos fuente, pruebas, recursos y procedencia. Un wrapper o adaptador alrededor de software ajeno no satisface la propiedad del desarrollo. Los corpus y fixtures propios son preferentes; el material externo de evaluación exige revisión de derechos/licencia y registro de su procedencia. La política operativa completa para Área 2 está en `docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md`; la auditoría de cumplimiento sigue la tarea `OWN-02-01`.


## Capacidad P0 parcial — DATA-08 observación de límites de cita (0.1.0)

| Campo | Registro |
|---|---|
| ID | `2-DATA-08-QUOTE-BOUNDARIES-30-001` |
| Módulo/API | `src/source-quote-observations.ts` / `observeNarrativeQuoteBoundaries` |
| Señal | Delimitadores y spans tipográficos candidatos, contenido literal, anidamiento, aperturas/cierres incompletos |
| Evidencia | Offsets UTF-16, fragmento literal, proyecto/documento/revisión y estado parcial |
| Pruebas | 10 grupos sintéticos; incluye ejemplos de contrato para los 30 códigos base |
| Estado | Prototipo técnico parcial; sin corpus gold, revisión lingüística ni métricas 30/30 |
| No cubre | Identificación de diálogo, turnos, hablantes, destinatarios, intención, semántica o canon |

DATA-08 no cambia G-DATA-30 (0/30) ni G-EXTRACT-30 (0/30 integral validado). La interpretación sigue BLOQUEADA hasta que ambas puertas se acrediten 30/30.


## Integración P0 — observador de superficie con DATA-08 (0.3.0)

| Campo | Registro |
|---|---|
| ID | `2-SURFACE-30-OBS-003` |
| Módulo/API | `src/source-surface-observations.ts` / `observeNarrativeSourceSurface` |
| Capas expuestas | Puntos de código/escritura, grafemas, estructura, unidades textuales y `quoteBoundaries` |
| Procedencia | Mismo snapshot, projectId/documentId/revision y offsets UTF-16 |
| Estado parcial | Agrega estados de las cinco capas y el offset no procesado más temprano |
| Pruebas nuevas | Dos grupos sintéticos de integración DATA-08 |
| Versión | Observador 0.3.0; paquete 0.12.34 |
| Estado de calidad | Prototipo técnico; sin validación lingüística gold por idioma/variante |

La integración no cambia DATA-08 a validado ni G-DATA-30/G-EXTRACT-30; ambos continúan 0/30.


## Bloqueo estructural P0 — contrato de idioma y DAG 30/30

| Campo | Registro |
|---|---|
| ID | `2-DATA-INT-30-001` |
| Límite confirmado | `EngineLanguage = es | pt | en | und` en el contrato de Área 2 |
| Productor 30 códigos | `NarrativeLanguageCode` en `source-surface-observations.ts` |
| Disponibilidad | API directa propia; aún sin descriptor de registry ni handler DAG |
| Acción | Contrato mayor coordinado 1/2/3; luego registry/handler/artefacto versionado |
| Estado | Bloqueante P0, no validado |
| Propuesta | `docs/PROPUESTA_CONTRATO_ENTRADA_30_IDIOMAS.md` |

No debe afirmarse que el flujo compartido procesa 30 idiomas hasta que los snapshots canónicos puedan transportarlos y el handler ejecutor lo pruebe sobre el mismo SHA.


## Capacidad P0 — DATA-EVAL-30 evaluador de extracción gold (0.1.0)

| Campo | Registro |
|---|---|
| ID | `2-DATA-EVAL-30-001` |
| Módulo/API | `src/source-acquisition-gold-evaluation.ts` / `evaluateSourceAcquisitionGold` |
| Entrada | Snapshots test + corpus propio/encargado + anotaciones adjudicadas |
| Control gold | Derechos/procedencia, creadores, train/dev/test, dos fuentes/géneros, dos revisores y adjudicación |
| Medición | TP/FP/FN, precisión/recobrado/F1 exactos por idioma, variante y familia |
| Salida | 30 filas de cobertura y métricas desagregadas; sin texto fuente ni promedio global |
| Pruebas | Diez grupos sintéticos; no equivalen a gold real |
| Estado | Herramienta de evaluación implementada; sin corpora propios incorporados |

No modifica G-DATA-30 ni G-EXTRACT-30. Los manifiestos de Área 1 siguen sin recursos; la ejecución real continúa pendiente.


**Enmienda de contrato:** mínimos gold aplicados por cada variante BCP 47; snapshot y manifiesto deben declarar el mismo tag. Suite focalizada final: 12 grupos sintéticos. Continúa sin corpus reales.


## Enmienda DATA-EVAL-30 — trazabilidad del archivo y revisión por variante

La versión de código final 0.1.0 añade dos controles obligatorios:

1. Cada documento del manifiesto gold debe identificar `sourceResourceId` y `sourceSha256` (64 caracteres hexadecimales) del recurso binario original auditado por Área 1. Cada snapshot test debe traer los mismos valores y ambos deben coincidir con el manifiesto. El evaluador no recalcula ni autentica el hash; el SHA-256 debe provenir del intake/auditor de Área 1.
2. La revisión del gold deja de ser global: el manifiesto incluye un registro de revisión por cada tag BCP 47. Cada registro requiere dos referencias distintas de revisores, fecha, evidencia y adjudicación. Una variante sin su propia revisión se rechaza. La competencia de los revisores y la autenticidad de contratos son referencias caller-attested.

La suite final alcanza **14 grupos de pruebas sintéticas**, incluidos desacuerdo de tag/variante, falta de revisión por variante y mismatch de resource ID/SHA-256. Estos tests verifican los controles del evaluador; no sustituyen datos reales ni una evaluación lingüística.


### DATA-09 — Secuencias numéricas literales (Área 2, P0)

**ID estable:** 2-DATA-09-NUMERIC-SEQUENCES-30-001.  
**Estado:** IMPLEMENTADA / NO VALIDADA LINGÜÍSTICAMENTE.

Propietario: Área 2. Extrae spans candidatos desde snapshots con ocho bloques decimales explícitos, separadores internos permitidos solo entre dígitos, sistemas mezclados, conteos por sistema y offsets UTF-16 exactos. Se integra en el observador de superficie y en el evaluador gold por idioma × variante × familia.

Artefactos: src/source-numeric-observations.ts; tests/source-numeric-observations.test.mjs; docs/SOURCE_NUMERIC_OBSERVATIONS-0.1.0.md; docs/SOURCE_SURFACE_OBSERVATIONS-0.4.0.md; docs/SOURCE_ACQUISITION_GOLD_EVALUATION-0.2.0.md.

No incluye interpretación de números, fechas, horas, cantidades ni medidas; ocho bloques no equivalen a Unicode Nd completo. Las pruebas usan fixtures sintéticas. Sin corpus gold auténtico no puede contarse como idioma validado ni sumar a G-EXTRACT-30.


### DATA-10 — Recepción y observación de lotes originales

**ID:** `2-DATA-10-SOURCE-ACQUISITION-BATCH-001`.  
**API:** `observeSourceAcquisitionBatch(input, options?)`.  
**Estado técnico inicial:** implementado; CI del paquete 0.12.37 pendiente.

Recibe los 97 tags objetivo desde Área 1, documentos canónicos reales y evidencia caller-attested de procedencia/derechos/privacidad/originalidad/autoría humana/revisión. Verifica SHA-256 y longitud UTF-8 del texto canónico con implementación propia, conserva los tags de variante, no permite fuga de particiones y produce recibos sin contenido del manuscrito.

Salida por 30 idiomas y por variante: not-received/partial/observed, mínimos de corpus, familias procesadas y omisiones. Un tag observado no es validación de precisión; readyForGoldAnnotation solo habilita la tarea de anotación. No autentica contratos ni recalcula el hash del archivo original; esa custodia pertenece a Área 1.

**Código:** `src/source-acquisition-batch.ts`, `src/sha256-utf8.ts`. **Pruebas:** `tests/source-acquisition-batch.test.mjs`, `tests/sha256-utf8.test.mjs`. **Docs:** SOURCE_ACQUISITION_BATCH_0.1.0.md, SHA256_UTF8_0.1.0.md y AUDITORIA_RECEPCION_REAL_30_IDIOMAS_2026-11-30.md.

Auditoría actual: 0/30 paquetes con recursos, 0/97 variantes con originales aceptados. No suma cobertura real ni abre G-DATA-30/G-EXTRACT-30.


### DATA-11 — Entrada ejecutable de corpus JSONL desde Área 1

**ID:** `2-DATA-11-AREA1-AREA2-LOCAL-INGESTION-001`.  
**Estado técnico:** implementado en paquete 0.12.38; CI pendiente.

Código: `src/source-corpus-jsonl-ingestion.ts`, `scripts/ingest-own-language-data.mjs`, export `ingestSourceCorpusJsonlResource` y función CLI `scanArea1Packages`. Comprueba bytes/SHA del JSONL de Área 1 y cada documento, procesa las 14 familias superficiales en cada snapshot, preserva 30 idiomas/variantes del manifiesto, valida origen/monolingüismo, derechos, privacidad, fuentes, titulares, géneros, particiones y estructura. Informe sin texto.

Pruebas: `tests/source-corpus-jsonl-ingestion.test.mjs`, `tests/area1-local-corpus-scan.test.mjs`, ampliación de `tests/sha256-utf8.test.mjs`. Comando: `npm --prefix 2 run ingest:own-data -- --project-id ID`. Docs: `AREA1_AREA2_LOCAL_INGESTION_0.1.0.md` y `SOURCE_CORPUS_JSONL_INGESTION_0.1.0.md`.

Solo procesa literary/dialogue/gold JSONL. Las otras once familias siguen pendientes. Los recursos pending no suman G-DATA-30; la observación tampoco demuestra precisión gold. Se requiere staging privado de archivos autorizados en Área 1.


## PROPIO-02 — Enmienda obligatoria: contenido 100 % original, sin terceros (2026-11-30)

**Decisión del propietario:** no incorporar contenido de terceros bajo ninguna finalidad, incluidos corpus, textos, datos abiertos, dominio público, obras licenciadas, scraping, traducciones ajenas, fixtures, validación, test o evaluación. Solo se admiten textos escritos originalmente dentro del proyecto y con titularidad del proyecto. DATA-10 acepta únicamente `project-created`; DATA-11 únicamente `project-authored`; JSONL solo `rightsBasis: author-owned`. El texto generado por IA debe marcarse como tal y no puede suplantar autoría humana ni corpus empírico. Área 1 aún permite históricamente `project-commissioned` en su CLI; se registra como pendiente de alineación en su área propietaria. Ver `docs/PROPIO_02_CONTENIDO_100_ORIGINAL.md`.

**Código actualizado en esta área:** DATA-10 y DATA-11 rechazan `project-commissioned` y licencias/permisos directos de terceros; se añadieron pruebas negativas específicas. La secuencia no cambia: adquisición propia en 30 idiomas primero, interpretación después.


## Enmienda de estado — DATA-12 / DATA-13 (2026-12-01)

La sección histórica que describía manifiestos sin recursos corresponde a un corte anterior y queda supersedida para el estado actual de main. Área 1 publica ahora, por cada uno de los 30 paquetes:
- 2 recursos lexicon: core 0.1.0 (16 filas) y expanded 0.2.0 (32 filas).
- 1 recurso orthography-unicode 0.1.0 (6 muestras).

Área 2 recibe estructuralmente 60 recursos léxicos / 1.440 filas y 30 recursos ortográficos / 180 muestras. Los dos flujos están separados; el informe no expone el contenido de las filas. Toda la semilla está declarada como AI-assisted y pending-native-speaker-review. No es corpus humano ni gold.

Cobertura: 30/30 idiomas base, solo 30/97 tags de variante, 2/14 familias. Las otras 67 variantes y 12 familias siguen pendientes. Corpus literario/dialogal humano recibido por el intake: 0 documentos. G-DATA-30 completo = 0/30; G-EXTRACT-30 integral = 0/30. No comenzar interpretación.

Prueba de software: CI commit f3d440f, Área 2 build/typecheck correcto, 818/818 pruebas aprobadas, prueba viva de 90 recursos y prueba real 2→3 aprobadas. Workflow global aún falla en CLDR/UCD (Área 1) y zh-Hans (Área 3). No se deben atribuir esos fallos al paquete 2.


## DATA-15 — Auditoría de borradores léxicos no registrados (0.1.0)

| Campo | Registro |
|---|---|
| ID | 2-DATA-15-UNREGISTERED-LEXICON-DRAFT-AUDIT-001 |
| Módulo/API | src/source-lexicon-draft-registry.ts / auditUnregisteredSourceLexiconDraftRegistry |
| Entrada | Índice drafts/lexicon-v0.3.0/registry.json y 30 archivos JSONL locales |
| Controles | 30 idiomas, 32 entradas/idioma, esquema exacto, UTF-8 estricto, byteLength, Git blob SHA-1, SHA-256, origen AI-assisted, revisión pending y rutas no registradas |
| Comparación | conceptId activos exportados por DATA-12; comparación completa solo con 48 conceptos por cada uno de los 30 idiomas |
| Salida | Conteos, hashes, estado y cobertura; no devuelve lemas, glosas ni definiciones |
| Estado | Implementación publicada; 960 borradores quedan fuera de manifest.resources y no suman cobertura aceptada |

DATA-15 audita v0.3.0 sin activarla. No cambia el conteo de 60 recursos léxicos activos/1.440 entradas, los 30 recursos ortográficos/180 muestras, G-DATA-30 ni G-EXTRACT-30. Toda la semilla sigue pending-native-speaker-review. Ficha: docs/DATA_15_UNREGISTERED_LEXICON_DRAFT_AUDIT_0.1.0.md.


## DATA-15.1 — comprobación real de referencias a manifiestos (2026-12-01)

Se reforzó el criterio de verificación: el auditor ya no se basa solo en packageManifestReference=false declarado por el índice. El CLI pasa las rutas reales de manifest.resources de los 30 paquetes; el parser comprueba que cada lista sea válida y canónica y contrasta la ruta relativa de cada JSONL v0.3.0 contra la lista efectiva del manifiesto correspondiente. Rechaza referencias activas y rutas con segmentos vacíos, . o .., barras invertidas, esquemas/drive o rutas absolutas.

El resultado incluye manifestReferenceCheckStatus, manifestReferenceCheckedLanguageCount y activeManifestDraftReferenceCount. Solo se emite verified-unregistered-draft si hay 30/30 comparaciones activas de conceptId y 30/30 comprobaciones de rutas de manifiesto. Un inventario incompleto pasa a partial-unregistered-draft; el escaneo global queda partial. Se añadieron pruebas para referencia real, ruta no canónica y manifiesto ausente.


## DATA-15.1 — cierre CI y auditoría viva del paquete 0.12.58 (2026-12-01)

Código verificado en el commit f4fa8e2d (paquete 0.12.58): typecheck/build de Áreas 2 y 3 correcto; suite de Área 2 **867/867**; integración real Área 2→3 **15/15**; integración cruzada 1→2→3 **21/21**. Workflow Área 2→3: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46586991103. Workflow cruzado: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46586991090. Aunque el workflow global concluyó failure por suites externas, los pasos de Área 2 y las pruebas de integración cruzada finalizaron en verde.

La auditoría viva del registro v0.3.0 verificó los 30 archivos/960 filas, 48 conceptId activos por idioma, 30/30 comparaciones sin solapamiento y las rutas reales de manifest.resources de 30/30 paquetes; referencias activas a los JSONL de borrador: **0**. Un manifiesto incompleto o una ruta no canónica deja el resultado partial/blocked; no puede elevarse a verified-unregistered-draft.

Fallos externos del workflow cruzado: Área 1, tests 320, 961 y 963 (comprobaciones de archivos de referencia); Área 3, test 601 (expectativa textual del catálogo de idiomas). No se modificaron archivos fuera de 2/ para esta entrega.

**Cobertura de producto sin cambios:** los 960 borradores siguen assistant-generated-original-draft y pending-native-speaker-review, fuera de manifest.resources. Los recursos activos anteriores (1.440 filas léxicas y 180 muestras ortográficas) también siguen pendientes de revisión nativa. Corpus literario/dialogal humano recibido: 0. G-DATA-30 = 0/30; G-EXTRACT-30 integral = 0/30; interpretación BLOQUEADA.


## OWN-02-02 — migración Unicode reversible de consumidores (paquete 0.12.62, 2026-12-01)

Se añadieron migraciones de la vista Unicode propia en pronoun-antecedents.ts, narrative-object-event-mentions.ts, literary-narrative-provider.ts, narrative-action-relation-candidates.ts, narrative-action-relation-review.ts, narrative-action-relation-graph.ts, implicit-subject-candidates.ts y verbal-ellipsis-candidates.ts. Sumados a entity-mentions.ts y reviewed-descriptive-references.ts, hay **10 consumidores** que usan project-unicode-view.ts para claves/validación. En implicit-subject-candidates.ts los patrones se ejecutan sobre una vista reversible por oración y cada coincidencia se remapea al texto fuente mediante originalStarts/originalEnds; se mantienen offsets UTF-16 y evidencia literal. En verbal-ellipsis-candidates.ts se migraron las claves de preposición; la búsqueda de superficie sigue usando regex Unicode.

**Validación CI del paquete 0.12.62 (commit de versión 70c3dbc):** typecheck/build correcto; Área 2 **884/884**; integración real Área 2→3 **15/15**; integración cruzada 1→2→3 **21/21**. Workflow Área 2→3: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46590443849. Workflow cruzado: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46590443838. Los workflows globales concluyeron failure por pruebas externas a Área 2: Área 1 tests 320/961/963 (referencias XML/UCD) y Área 3 test 601 (contrato/catálogo regional). Los pasos de Área 2 y las integraciones concluyeron en verde.

**Pendiente técnico Unicode:** narrative-graph-envelope.ts sigue comparando excerpt/actionPhrase con NFC/case-fold del runtime porque el envelope no transporta el idioma del documento. No se sustituye esa comparación hasta ampliar el contrato y las pruebas de ambos productores. También quedan conversiones minúsculas auxiliares en relative-clause-candidates.ts y etiquetas de clase/identificadores; no se clasifican como case-fold lingüístico. La vista del proyecto es un subconjunto canónico explícito: no es NFC/NFD completo, CaseFolding completo ni UAX #29.

**P0 sin cambios:** 30 idiomas/97 variantes declaradas; recursos de corpus literario/dialogal humanos recibidos = 0; G-DATA-30 = 0/30; G-EXTRACT-30 = 0/30; interpretación bloqueada. Los léxicos activos y los borradores v0.3.0 siguen AI-assisted/pending-native-speaker-review, no equivalen a corpus humano ni gold.


## OWN-02-02.3 — cierre CI de las migraciones Unicode reversibles (paquete 0.12.62, 2026-12-01)

Se confirmó el siguiente inventario de consumidores con project-unicode-view.ts: entity-mentions.ts, reviewed-descriptive-references.ts, pronoun-antecedents.ts, narrative-object-event-mentions.ts, literary-narrative-provider.ts, narrative-action-relation-candidates.ts, narrative-action-relation-review.ts, narrative-action-relation-graph.ts, implicit-subject-candidates.ts y verbal-ellipsis-candidates.ts (claves de preposición). En implicit-subject-candidates.ts la vista se construye por oración y las coincidencias se mapean de vuelta a los offsets UTF-16 originales. En verbal-ellipsis-candidates.ts se migran las claves de preposición, pero la búsqueda literal sigue usando regex Unicode.

**CI del código incluido en 0.12.62 (commit previo a la documentación final):** build/typecheck de las áreas 2 y 3 correcto; Área 2 **884/884**; integración real Área 2→3 **15/15**; integración cruzada 1→2→3 **21/21**. Workflow Área 2→3: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46590293491. Workflow cruzado: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46590293450. El resultado global concluyó failure por tres pruebas externas de Área 1 (320, 961, 963: validación de recursos XML/UCD) y un test de Área 3 (601: contrato/catálogo de códigos regionales). Los pasos de Área 2 y las integraciones terminaron en verde.

**Deuda restante:** narrative-graph-envelope.ts sigue comparando excerpt/actionPhrase con NFC+case-fold del runtime. El envelope no recibe ni serializa el idioma de origen del documento; migrarlo correctamente requiere un cambio versionado del contrato y pruebas en ambos lados, no una inferencia silenciosa. También quedan conversiones de minúsculas auxiliares/identificadores y regex de búsqueda, que no son equivalentes a una normalización lingüística completa.

La vista propia sigue siendo un subconjunto canónico explícito: no declara NFC/NFD total, CaseFolding completo, reordenación canónica completa ni UAX #29 completo. OWN-02-01 sigue parcialmente cerrada por la ausencia de lockfile para transitivas y por la falta de expedientes independientes de procedencia/revisión para las tablas. OWN-02-02 continúa en progreso.

**Prioridad P0 sin cambios:** no hay corpus literario/dialogal humano recibido; G-DATA-30 = 0/30; G-EXTRACT-30 = 0/30; los 1.440 recursos léxicos activos, 180 muestras ortográficas y 960 borradores v0.3.0 siguen AI-assisted/pending-native-speaker-review. Interpretación BLOQUEADA.
