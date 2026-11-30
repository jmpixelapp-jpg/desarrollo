# ESPECIFICACIÓN Y LISTA DE TRABAJO — ÁREA 2: INTELIGENCIA NARRATIVA
**Propietaria:** obtención y estructuración de información narrativa; entidades, eventos, relaciones, estados, tiempo, conocimiento y grafo.  
**Estado:** backlog técnico; no implica que los módulos existentes estén completos o integrados.

## 1. Auditoría funcional de módulos existentes
- [ ] Inspeccionar contenido y exports de todos los módulos anfitriones relevantes, no solo rutas/nombres.
- [ ] Para cada extractor: objetivo, algoritmo, entradas, salidas, evidencia, idiomas, dependencias, costes, límites, errores, consumidores y pruebas.
- [ ] Clasificar reutilizar/adaptar/extender/reemplazar/retirar con justificación y fixture.
- [ ] Mapear solapamientos entre extractores y salidas no consumidas.
- [ ] Inventariar brechas en acciones/eventos/relaciones/tiempo/conocimiento/grafo.

## 2. Adquisición de señales narrativas (no solo transporte)
- [ ] Consumir libro canónico y crear plan de obtención por tipo de señal y contexto.
- [ ] Detectar menciones explícitas, nombres, alias, títulos, descripciones, nominales, pronombres, elipsis, vocativos y menciones implícitas como candidatos.
- [ ] Extraer citas y fragmentos probatorios con contexto anterior/posterior, offsets y localización.
- [ ] Reconocer patrones sintácticos y semánticos por idioma sin extrapolar reglas.
- [ ] Analizar diálogo, atribución de hablante/destinatario, narrador, pensamiento y discurso indirecto.
- [ ] Identificar verbos, predicados, participantes, negación, modalidad, aspecto, tiempo y roles semánticos.
- [ ] Extraer eventos, escenas, subeventos, cambios de estado, causas, consecuencias y participantes.
- [ ] Extraer relaciones explícitas y candidatas, intervalos temporales y cambios.
- [ ] Obtener conocimiento: quién sabe, cree, sospecha, oculta, descubre o ignora cada hecho y en qué momento.
- [ ] Obtener objetivos, obstáculos, promesas, amenazas, deudas, pistas, preguntas, misterios y resoluciones como candidatos probados.
- [ ] Registrar objetos, posesiones, transferencias, lugares, desplazamientos y estados.
- [ ] Distinguir dato narrado, diálogo, pensamiento, rumor, hipótesis, mentira y perspectiva del narrador.

## 3. Identidad, coreferencia y resolución
- [ ] Modelo de entidad con ID estable, tipo, nombres, alias, descripciones, variantes, transliteraciones y evidencia.
- [ ] Resolución de entidades homónimas y personajes con alias compartidos; no fusionar por coincidencia nominal.
- [ ] Coreferencia pronominal, nominal, descriptiva, elíptica, intercapítulo y entre idiomas.
- [ ] Candidatos múltiples, puntuación calibrada, explicación de señales y abstención.
- [ ] Historial de identidad: revelaciones, identidades secretas, seudónimos, cambios de nombre y narradores no fiables.
- [ ] Equivalencias interlingüísticas revisables; conservar identidad incierta y decisiones humanas.

### Subentregable de NAR-005 — sujeto compartido en coordinación directa (2-NAR-005-SHARED-SUBJECT-01)

- **Responsable:** Área 2.
- **Estado:** PARCIAL / IMPLEMENTACIÓN; pruebas añadidas, ejecución de suite pendiente.
- **Dependencia:** mención nominal exacta del catálogo (NAR-003) y evidencia UTF-16 validada.
- **Entrada:** instantánea del documento, catálogo de entidades del mismo proyecto y presupuestos de menciones/candidatos/longitud de oración.
- **Salida:** sujeto de catálogo + evidencias independientes de dos o más predicados y conjunciones coordinantes; estados candidate/ambiguous.
- **Criterio de aceptación inicial:** no proponer si el sujeto no está al inicio, si la segunda cláusula contiene sujeto/pronombre explícito en la posición inmediata, si el idioma es und, si se cruza un límite de oración o si se alcanzan límites sin informar partial.
- **Límite conocido:** inventario léxico cerrado ES/PT/EN; no sustituye análisis de dependencias, no detecta elipsis verbal general y no confirma correferencia.
- **Pendiente de cierre:** ampliar fixtures por variante, medir precisión/recobrado, ejecutar typecheck/build/tests en un mismo snapshot y conectar con entradas sintácticas validadas cuando existan.

## 4. Modelo de mundo y grafo
- [ ] Esquema versionado para personajes, entidades, objetos, lugares, eventos, escenas, relaciones, estados, afirmaciones, ideas, pistas y evidencias.
- [ ] Aristas temporales, causales, espaciales, posesión, conocimiento, participación, parentesco y dependencia.
- [ ] Intervalos de validez, estado anterior/posterior, contradicciones y versiones.
- [ ] Evidencia múltiple por afirmación, origen, perspectiva, confianza y tipo de soporte.
- [ ] Grafo incremental, índices, consultas por entidad/evento/tiempo/lugar/escena y serialización.
- [ ] No sobrescribir candidatos ni resolver automáticamente conflictos de canon.
- [ ] Aislamiento de grafos por proyecto/documento/revisión.

## 5. Planificador y orquestación narrativa
- [ ] Registro de extractores y capacidades con ID/versión, idiomas, dependencias, entradas/salidas, coste, presupuesto, límites y evidencia.
- [ ] DAG con dependencias, ciclos, prerequisitos, prioridades y subplanes por solicitud.
- [ ] Ejecutar solo módulos necesarios para la solicitud explícita.
- [ ] Cache keys por proyecto/documento/revisión/segmento/perfil/versión/recursos/parámetros.
- [ ] Invalidación descendente ante cambios de texto, perfil, extractor o recursos.
- [ ] Presupuestos de texto, tokens/modelo, memoria, tiempo, concurrencia, hallazgos y tamaño de grafo.
- [ ] Cancelación, timeout, reintentos idempotentes, recuperación y fallos parciales.
- [ ] Informe de cobertura: módulos ejecutados/no, señales buscadas/no buscadas, razones, incertidumbre y coste.

## 6. Idiomas y evaluación
- [ ] Perfil específico de los 30 idiomas y variantes; morfología, sintaxis, segmentación, nombres y coreferencia.
- [ ] Fixtures por idioma, escritura, dialecto, texto mixto, diálogo y nombres propios.
- [ ] Medir precisión/recall por tipo de entidad, referencia, evento, relación, temporalidad y conocimiento.
- [ ] Evaluación de calibración y abstención; falsos merges y falsos splits.
- [ ] Equivalencias interlingüísticas con corpus y revisión humana; no asumir transferencia.

## 7. Adaptadores e integración
- [ ] Adaptador de entrada para libro canónico de 1.
- [ ] Adaptador de salida para grafo/contexto consumible por 3.
- [ ] Serialización estable y contratos compatibles con v1.0.0 hasta acuerdo tripartito.
- [ ] Fixtures de extremo a extremo y casos de resultados parciales/fallos.
- [ ] Informe explicable: qué se leyó, qué se detectó, qué relaciones se propusieron, qué quedó sin resolver y por qué.

## 8. Criterios de aceptación de área
- [ ] Cada afirmación narrativa apunta a evidencia localizable y conserva perspectiva/tiempo.
- [ ] Entidades, eventos y relaciones mantienen candidatos/conflictos y no fusionan identidades sin prueba.
- [ ] Extracción medida por idioma/tipo, no solo por número total de nodos.
- [ ] DAG ejecuta únicamente prerrequisitos de la operación autorizada y registra omisiones.
- [ ] Cambios de revisión invalidan resultados descendientes correctos y conservan los válidos.
- [ ] Fallos parciales y presupuestos no se presentan como ausencia narrativa.
- [ ] 3 consume el grafo mediante adaptador probado.


### Subentregable de NAR-005 — gapping con complementos preposicionales (2-NAR-005-VERBAL-GAPPING-01)

- **Responsable:** Área 2.
- **Estado:** IMPLEMENTACIÓN PARCIAL; 30 pruebas definidas, ejecución pendiente.
- **Dependencia:** menciones nominales catalogadas del proyecto y evidencia UTF-16 validada.
- **Entrada:** instantánea, catálogo de entidades y límites de candidatos, menciones y longitud.
- **Patrón cubierto:** sujeto personal inicial + predicado finito explícito + complemento preposicional; conjunción + segundo sujeto personal + complemento que empieza con preposición equivalente; no se reconoce verbo finito posterior al segundo sujeto.
- **Idiomas experimentales:** ES/PT/EN, mediante inventarios cerrados; no implica cobertura integral.
- **Salida:** candidato de gapping con evidencias independientes para ambos sujetos, predicado antecedente, conjunción, preposiciones y complementos. El predicado omitido no se reconstruye ni se representa con evidencia inventada.
- **Abstención:** idioma `und`, oración fuera de límites, forma verbal/preposición no reconocida, preposiciones paralelas no equivalentes o presupuesto agotado.
- **Aceptación inicial:** conservar homónimos como ambiguous, mantener offsets UTF-16 exactos, informar partial y no modificar el manuscrito/catálogo.
- **Límite conocido:** repetición de preposición no demuestra elipsis; puede haber elipsis con otra estructura; no equivale a análisis sintáctico. El módulo se abstiene ante otra mención personal catalogada en los complementos/tercer miembro y ante varios verbos reconocidos en el primer miembro.
- **Cierre pendiente:** ejecutar typecheck/build/tests del paquete en un mismo snapshot, evaluar contra fixtures anotados, medir precisión/recobrado y ampliar patrones solo a partir de corpus revisado.


### Subentregable de NAR-005 — marcas morfológicas de sujeto omitido en primera persona (2-NAR-005-IMPLICIT-SUBJECT-FIRST-PERSON-01)

- **Responsable:** Área 2.
- **Estado:** IMPLEMENTACIÓN PARCIAL; 26 pruebas definidas, ejecución pendiente.
- **Entrada:** instantánea documental, idioma y límites de candidatos/longitud de oración.
- **Patrón cubierto:** forma finita de primera persona singular/plural incluida en inventario cerrado como primera palabra léxica de una oración en español o portugués.
- **Salida:** candidato de sujeto gramatical no expresado, evidencia literal de la forma verbal, persona/número y slot de sujeto estimado. No vincula a entidad narrativa.
- **Identidad:** `referentEntityIds=[]`, `referentResolution=unresolved`; no identifica autor/narrador ni miembros de un grupo.
- **Abstención:** idiomas distintos de ES/PT, oración larga, forma no listada o forma homógrafa excluida (español `di`, portugués `ri`, forma `vi`/número romano).
- **Aceptación inicial:** offsets UTF-16 exactos, estado candidate, sin resolución automática de entidad, parcialidad/omisiones visibles y no modificación del manuscrito.
- **Límite conocido:** una forma inicial puede aparecer en fragmento, título, cita o uso metalingüístico. No cubre sujetos omitidos de segunda/tercera persona ni primera persona precedida por adverbios o dentro de subordinadas.
- **Cierre pendiente:** ejecutar suite real del paquete; ampliar formas con corpus anotado y medir falsos positivos/negativos por variante antes de ampliar el perfil.
