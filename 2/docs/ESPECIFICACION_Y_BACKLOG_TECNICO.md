> **ACLARACIÓN DATA-189 — 2026-12-06:** los estados `pending-native-speaker-review` y `pending-native-linguistic-review` que aparecen en snapshots y contratos antiguos son etiquetas heredadas, no un requisito vigente de revisión lingüística humana. La evaluación lingüística la realiza el asistente de IA por idioma/tag según DATA-189. Hasta registrar evidencia de esa evaluación, no declarar calidad lingüística, variante o naturalidad validadas. La procedencia assistant-generated-original-draft/sample, humanAuthored:false y not-gold se conserva; los controles de autoría, derechos y privacidad siguen separados.

# ESPECIFICACIÓN Y LISTA DE TRABAJO — ÁREA 2: INTELIGENCIA NARRATIVA
**Propietaria:** obtención y estructuración de información narrativa; entidades, eventos, relaciones, estados, tiempo, conocimiento y grafo.  
**Estado:** backlog técnico; no implica que los módulos existentes estén completos o integrados.

## 0. PROPIO-01 — cumplimiento del desarrollo propio (P0 de gobierno)

Consultar obligatoriamente `docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md`. No resolver funciones del producto mediante programas, paquetes, bibliotecas, SDK, frameworks, binarios, APIs, servicios, modelos preentrenados ni motores externos.

### OWN-02-01 — auditoría inicial de dependencias y propiedad

- [x] **MANIFIESTOS:** `2/package.json` inspeccionado; cero dependencias de runtime declaradas y TypeScript `^5.9.3` como herramienta directa de desarrollo.
- [x] **LOCKFILES:** no se encuentra lockfile bajo `2/`; árbol transitivo efectivo no acreditado.
- [x] **IMPORTS:** revisión estática de 33 módulos previos; imports internos, sin paquetes externos identificados.
- [x] **PROCESOS/RED:** no se identifican llamadas a procesos, binarios ni red/servicios; expresiones `import()` detectadas son anotaciones de tipos.
- [x] **TESTS:** 43 archivos de prueba versionados; Node built-ins y módulos/helpers locales, sin framework externo. `own-development-policy.test.mjs` automatiza el control de manifiesto/imports/cargas/procesos/red.
- [~] **UNICODE:** se identifican dependencias de runtime `Intl.Segmenter` en dos módulos y `String.normalize`/case conversion en diez módulos; no son paquetes instalados, pero no constituyen algoritmos Unicode propios.
- [~] **RECURSOS:** sin datasets/modelos externos como archivos en el árbol; léxicos y patrones embebidos pendientes de inventario de autoría/procedencia y revisión por idioma.
- [~] **CI/ÁRBOL EFECTIVO:** falta lockfile para certificar transitivas y ejecutar CI del paquete en el mismo snapshot de esta auditoría.

**Resultado:** parcialmente cerrado. No se identificó delegación funcional externa en el código inspeccionado; no se certifican dependencias transitivas, procedencia de tablas embebidas ni cumplimiento pleno de algoritmos Unicode. Evidencia: `docs/AUDITORIA_PROPIEDAD_Y_RECURSOS_OWN-02-01.md`.

### OWN-02-02 — Unicode y segmentación internos

- [ ] Diseñar versión Unicode explícita para las tablas internas; no depender del locale del host.
- [~] Implementar segmentación propia de grafemas con casos de marcas combinantes, emoji/ZWJ, indicadores regionales, Hangul y escrituras índicas seleccionadas. Existe un subconjunto interno versionado; faltan rangos Unicode completos, pruebas de conformidad y revisión por variante.
- [ ] Implementar normalización interna o representación reversible que mantenga la equivalencia con el texto fuente y offsets UTF-16.
- [ ] Eliminar gradualmente `Intl.Segmenter` y conversiones dependientes del locale después de pruebas de conformidad/regresión; el nuevo segmento interno no las utiliza, pero dos extractores antiguos siguen usando `Intl.Segmenter`.
- [ ] Medir cobertura y falsos límites en corpus propios revisados; no declarar completitud Unicode por un conjunto pequeño de fixtures.

## 1. Auditoría funcional de módulos existentes
- [~] Inspeccionar contenido y exports de todos los módulos anfitriones relevantes, no solo rutas/nombres. **Avance 0.12.2–0.12.3:** auditoría estática de los 11 módulos, exports, pruebas y grafo de artefactos; falta verificar consumidores runtime y módulos del anfitrión.
- [~] Para cada extractor: objetivo, algoritmo, entradas, salidas, evidencia, idiomas, dependencias, costes, límites, errores, consumidores y pruebas. **Avance 0.12.2–0.12.3:** se registraron objetivo, API, idioma, dependencias de implementación/ejecución, artefactos, presupuestos y pruebas definidas; faltan mediciones de coste, mapa completo de consumidores y ejecución real.
- [ ] Clasificar reutilizar/adaptar/extender/reemplazar/retirar con justificación y fixture.
- [ ] Mapear solapamientos entre extractores y salidas no consumidas.
- [ ] Inventariar brechas en acciones/eventos/relaciones/tiempo/conocimiento/grafo.

## 2. FASE 1 P0 — adquisición de señales narrativas en 30 idiomas

**Regla:** esta sección tiene prioridad sobre las secciones de interpretación y grafo. Consultar docs/PRIORIDAD_P0_ADQUISICION_30_IDIOMAS.md. G-DATA-30 (recursos de Área 1) y G-EXTRACT-30 (extracción de Área 2) deben estar superadas antes de promover la interpretación.

- [ ] **AUDITORÍA-30:** mapear cada extractor, handler, adaptador y productor real por señal, idioma/variante, formato, recurso, consumidor y prueba.
- [ ] **BRECHAS-30:** construir matriz idioma × variante × DATA-01…DATA-12 × formato × módulo × recurso × corpus × métrica.
- [ ] **RECURSOS-30:** registrar IDs/versiones/licencias/checksums de paquetes lingüísticos consumidos desde Área 1; documentar faltantes y bloqueos.
- [ ] **FUENTE-30:** verificar cobertura documental y estructura del texto canónico, revisiones, spans y omisiones.
- [ ] **UNIDADES-30:** obtener escritura, dirección, grafemas, tokens/unidades, segmentación, puntuación y expresiones multipalabra por idioma.
- [ ] **LÉXICO-MORFO-30:** obtener formas, lemas/POS candidatos y rasgos morfológicos con fuente y versión.
- [ ] **ESTRUCTURA-30:** obtener frases/cláusulas/dependencias candidatas donde existan recursos; guardar alternativas y abstenciones.
- [ ] **MENCIONES-30:** recuperar nombres, nominales, pronombres, vocativos, descripciones, entidades, objetos y lugares como spans sin resolver identidad.
- [ ] **DISCURSO-30:** recuperar límites de diálogo/cita, marcadores de habla/pensamiento, negación, modalidad, evidencialidad y perspectiva.
- [ ] **ACCIONES-30:** recuperar verbos/predicados, nominalizaciones y señales de evento/tiempo/espacio como candidatos, sin interpretar roles o causalidad.
- [ ] **EVIDENCIA-30:** validar excerpt literal y offsets UTF-16 absolutos contra el snapshot original; mantener proyecto/documento/revisión y procedencia completa.
- [ ] **CORPUS-GOLD-30:** disponer de corpus legales, versiones y particiones; revisión competente de las anotaciones de cada idioma.
- [ ] **MÉTRICAS-30:** medir precisión, recall/cobertura, F1 cuando aplique, spans, Unicode, segmentación, FP/FN, abstención y omisiones por idioma/variante/familia.
- [ ] **CI-30:** ejecutar typecheck/build/tests/regresión e integración en el mismo snapshot y recursos versionados.
- [ ] **G-EXTRACT-30:** abrir solo con los 30 idiomas validados en las familias aplicables, sin promedios y sin sustituir datos reales por fixtures sintéticos.

**Límite de la Fase 1:** obtener datos no es resolverlos. No confirmar identidad/coreferencia, hablantes no explícitos, roles semánticos, eventos, causalidad, cronología, estados del mundo, conocimiento, intención o canon.

### DATA-02/03 — observador de superficie y puntos de código (implementación parcial)

- [~] `src/source-surface-observations.ts`: acepta los 30 códigos declarados y extrae puntos de código, spans UTF-16, superficie literal, escritura/categoría/dirección aproximadas, tramos y contadores mediante tablas internas.
- [x] `src/index.ts`: export público incorporado.
- [x] `tests/source-surface-observations.test.mjs`: ocho grupos de pruebas sintéticas para los 30 códigos, Unicode suplementario, marcas combinantes, RTL aproximado, parcialidad, sustitutos aislados, entradas hostiles y texto vacío.
- [ ] Evaluar con corpus propios reales y revisión competente; las muestras sintéticas actuales no certifican adquisición por idioma.
- [ ] Extender tablas y pruebas por variante, script y caracteres fuera de rango.
- [ ] Integrar de forma controlada con el snapshot canónico después de coordinar cualquier ampliación del contrato común; no ampliar unilateralmente `EngineLanguage`.

**Límite:** no detecta idioma ni variante, no segmenta grafemas/palabras, no obtiene lemas/POS/morfología/sintaxis y no interpreta. G-EXTRACT-30 permanece 0/30 integral validado. Ficha vigente del observador integrado: `docs/SOURCE_SURFACE_OBSERVATIONS-0.2.0.md`.

### DATA-02 — segmentación propia de grafemas 0.1.0 (PARCIAL)

- [~] `src/grapheme-segmentation.ts`: algoritmo interno con clases/rangos propios y reglas seleccionadas de límites de grafema, spans UTF-16 y reporte de límites/omisiones.
- [x] `src/source-surface-observations.ts`: integra la segmentación y devuelve ambas capas de adquisición.
- [x] `src/index.ts`: export de la API de grafemas.
- [x] `tests/grapheme-segmentation.test.mjs`: doce grupos de pruebas sintéticas.
- [ ] Alcanzar cobertura Unicode completa o definir con exactitud el subconjunto validado por cada escritura/variante; comparar con corpus gold propio.
- [ ] Incorporar reglas adicionales y segmentación de palabras para chino, japonés, tailandés y otras escrituras sin separación por espacios.
- [ ] Evaluar con textos auténticos propios, corpus por variante y métricas de límites, falsos cortes y fusiones.

**Límite:** no declara conformidad UAX #29 completa ni una versión exhaustiva de Unicode. La aceptación de 30 códigos y sus fixtures sintéticos no valida 30 idiomas. G-DATA-30 = 0/30; G-EXTRACT-30 = 0/30 integral. Ficha: `docs/GRAPHEME_SEGMENTATION-0.1.0.md`.

### DATA-01 — estructura superficial de fuente (implementación parcial)

- [~] `src/source-structure-observations.ts`: obtiene spans de líneas, saltos CRLF/LF/CR/U+2028/U+2029, párrafos, líneas vacías y candidatos de oración terminados en puntuación.
- [x] `src/source-surface-observations.ts`: incluye `sourceStructure` con el resto de señales de superficie/grafema.
- [x] `tests/source-structure-observations.test.mjs`: diez grupos sintéticos para 30 códigos, saltos, párrafos, comillas/puntuación, colas, límites y entradas inválidas.
- [ ] Calibrar tabla de puntuación por idioma/variante/género con corpus auténticos propios; medir falsos cortes/fusiones.
- [ ] Consumir de forma coordinada la estructura de bloques/secciones del libro canónico; no reconstruir maquetación ni repetir OCR.
- [~] Detectar mezcla de escrituras dentro de cada unidad ortográfica mediante `mixedScriptUnits`, con spans, recuentos y transiciones; sigue pendiente localizar regiones de idioma/variante mixtos y separar citas/abreviaturas solo con criterios medidos.

**Límite:** los segmentos son candidatos por puntuación, no oraciones confirmadas. No se hace análisis sintáctico ni interpretación. Fixtures sintéticos no acreditan G-EXTRACT-30. Ficha: `docs/SOURCE_STRUCTURE_OBSERVATIONS-0.1.0.md`.

### DATA-03 — unidades ortográficas y candidatos léxicos propios 0.1.0 (PARCIAL)

- [~] `src/source-text-units.ts`: extrae segmentos ortográficos entre espacios y puntuación con spans UTF-16.
- [~] `vi`: etiqueta sílabas ortográficas candidatas, no palabras; `ko`: etiqueta unidades eojeol candidatas, no morfemas ni palabras resueltas.
- [~] `zh/ja/th`: aplica coincidencia más larga de un léxico interno pequeño y provisional. Conserva desconocidos en `unresolved-script-run`.
- [x] Export público e integración como `textUnits` dentro de `observeNarrativeSourceSurface`.
- [x] Pruebas sintéticas de 30 códigos, reconstrucción literal, unidades CJK/Thai conocidas/desconocidas, vietnamita, coreano, marcas, UTF-16 y presupuestos.
- [ ] Expandir léxicos por variante con revisión y procedencia; evitar homógrafos y segmentaciones múltiples no resueltas.
- [ ] Crear corpus gold propio y medir exactitud de límites, precisión/recobrado, falsos cortes/fusiones y cobertura por variante.
- [ ] Añadir unidades multipalabra, clíticos y morfología solo después de tener recursos/evaluación por idioma.

**Límite:** no es lematizador, analizador morfológico o sintáctico. No afirma palabras confirmadas para unidades ortográficas ni para las coincidencias del léxico semilla. Fixtures sintéticas no acreditan G-EXTRACT-30. Ficha: `docs/SOURCE_TEXT_UNITS-0.1.0.md`.

### DATA-08 — límites literales de cita y discurso visible (prototipo parcial 0.1.0)

- [~] `src/source-quote-observations.ts`: recupera delimitadores y spans de cita candidatos con offsets UTF-16, fragmento literal, anidamiento, cierres huérfanos y aperturas no cerradas.
- [x] Exportar `observeNarrativeQuoteBoundaries` desde `src/index.ts` e integrar su resultado como `quoteBoundaries` en `observeNarrativeSourceSurface` 0.3.0, manteniéndolo separado de interpretación.
- [x] Añadir diez grupos de pruebas sintéticas, incluida una muestra de contrato por cada código declarado.
- [ ] Obtener corpus originales propios por idioma/variante con anotaciones gold revisadas de citas, anidamiento, apóstrofos y límites incompletos.
- [ ] Medir precisión, recall, F1 cuando corresponda, exactitud de offsets y falsos positivos/negativos por idioma/variante.
- [ ] Ampliar estilos y reglas regionales solo con evidencia revisada y documentar abstenciones.
- [ ] Completar turnos visibles y marcadores de habla/pensamiento como señales separadas sin resolver hablantes implícitos.

**Límite:** las comillas son delimitadores tipográficos candidatos; no prueban diálogo ni pensamiento, y no identifican hablantes/destinatarios. Las muestras son sintéticas. DATA-08 y G-EXTRACT-30 siguen sin validación integral 30/30. Ficha: `docs/SOURCE_QUOTE_BOUNDARIES-0.1.0.md`.

### DATA-INT-30 — contrato canónico y ejecución DAG para 30 idiomas (BLOQUEANTE P0)

- [x] Detectar y documentar que `EngineLanguage`/ `DocumentSnapshot.language` aceptan actualmente solo `es | pt | en | und`.
- [x] Confirmar que el observador directo admite 30 códigos locales, pero aún no aparece como descriptor en `NARRATIVE_MODULE_REGISTRY` ni como handler incorporado.
- [ ] Acordar una versión mayor coordinada del contrato compartido con 30 códigos base + `und`, variante/locale BCP 47 explícita y preservación de procedencia.
- [ ] Actualizar simultáneamente las tres copias del contrato y los adaptadores/consumidores de Áreas 1, 2 y 3; no cambiar una copia unilateralmente.
- [ ] Tras el contrato, registrar `source-surface-observations` en el registry, implementar el handler del DAG y publicar un artefacto versionado de superficie/citas por documento/revisión.
- [ ] Añadir pruebas de contrato y runtime para los 30 códigos, variantes, `und`, inválidos, presupuesto, omisiones y revisión.
- [ ] Validar la ejecución real solo con corpus originales autorizados y gold revisado por idioma/variante.

**Bloqueo:** admitir códigos dentro de una función no significa que el snapshot compartido o el ejecutor puedan transportar esos idiomas. Propuesta de migración: `docs/PROPUESTA_CONTRATO_ENTRADA_30_IDIOMAS.md`. No ampliar el DAG hasta que exista el contrato coordinado.

### DATA-EVAL-30 — comparación propia de extracción con gold por idioma/variante (0.1.0)

- [x] Crear `src/source-acquisition-gold-evaluation.ts` / `evaluateSourceAcquisitionGold` para medir familias de superficie con spans exactos y etiquetas.
- [x] Exigir corpus del proyecto creado/encargado, derechos/procedencia, train/dev/test, separación de fuentes/géneros, dos revisores y adjudicación.
- [x] Exigir cobertura gold explícita para cada documento test × familia; los vacíos requieren adjudicación `reviewedEmpty`.
- [x] Calcular TP/FP/FN, precisión, recobrado y F1 por código, tag/variante y familia; informar 30 códigos sin promedios cruzados.
- [x] Verificar revisión, idioma, variante, longitud UTF-16 y excerpt literal; mantener texto fuera del informe.
- [ ] Incorporar y evaluar corpora propios auténticos para cada idioma/variante; no se han recibido en esta entrega.
- [ ] Acordar umbrales por familia × idioma × variante antes de revisar métricas y registrar falsos positivos/negativos.
- [ ] Añadir gold por familias todavía no producidas: léxico, morfología, sintaxis, menciones, verbos/eventos, tiempo/espacio y discurso.

**Límite:** el estado `measured` significa comparación ejecutada, no validación lingüística. Las pruebas incluidas son sintéticas. La revisión/autoría/derechos son referencias caller-attested. DATA-EVAL-30 no abre G-DATA-30 ni G-EXTRACT-30. Ficha: `docs/SOURCE_ACQUISITION_GOLD_EVALUATION-0.1.0.md`.

## 3. FASE 2 — interpretación correcta de los datos en 30 idiomas (BLOQUEADA)

No priorizar hasta que Área 1 haya superado G-DATA-30 y Área 2 G-EXTRACT-30. Después abordar con corpus y evaluación por idioma:
- [ ] Resolver menciones y entidades, alias, homónimos y coreferencia nominal/pronominal/descriptiva/elíptica.
- [ ] Interpretar estructuras gramaticales/sintácticas y roles de participantes.
- [ ] Atribuir hablantes, destinatarios, narrador, pensamiento y discurso indirecto.
- [ ] Clasificar y vincular acciones, eventos, escenas, relaciones, estados y transiciones.
- [ ] Interpretar tiempo, intervalos, simultaneidad, espacio y causalidad explícita.
- [ ] Interpretar conocimiento, creencias, dudas, secretos, revelaciones, objetivos e intenciones con evidencia.
- [ ] Detectar contradicciones y construir grafo/versiones con candidatos, conflictos y revisión humana.
- [ ] Evaluar cada capacidad de interpretación por idioma/variante mediante corpus anotados y revisión competente.

## 4. Identidad, coreferencia y resolución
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


### Subentregable de NAR-005 — sujeto implícito de primera persona y relaciones de cláusulas (2-NAR-005-IMPLICIT-SUBJECT-01)

- **Responsable:** Área 2.
- **Versión de entrega:** paquete/adaptador 0.12.1; extractor 0.1.6.
- **Estado:** PARCIAL / IMPLEMENTACIÓN; 63 pruebas definidas; ejecución de suite pendiente.
- **Entrada:** instantánea textual del documento en español o portugués y presupuestos de longitud/candidatos.
- **Salida:** candidatos de primera persona singular/plural al inicio, tras coordinantes y tras marcadores subordinantes; evidencia literal del marcador y predicado; metadatos de tramo subordinado; comparación morfológica de predicados principal/subordinado.
- **Trazabilidad:** offsets UTF-16 exactos; variantes NFC/NFD del marcador sin alterar el texto fuente; identificadores deterministas.
- **Abstención:** formas no enumeradas, pronombres explícitos entre marcador y verbo, idiomas no soportados, homógrafos ambiguos y principal no reconocida. Los marcadores semánticamente ambiguos se mantienen ambiguos.
- **Límite central:** comparación de primera persona/número no resuelve correferencia, identidad de narrador ni cambio de personaje. El límite de cláusula es una heurística de coma/final de oración y no una sintaxis completa.
- **Pendiente de cierre:** ejecutar typecheck/build/tests sobre un mismo snapshot, medir precisión/recobrado con corpus anotado ES/PT y conectar solo con análisis sintáctico validado.

## 5. Modelo de mundo y grafo
- [ ] Esquema versionado para personajes, entidades, objetos, lugares, eventos, escenas, relaciones, estados, afirmaciones, ideas, pistas y evidencias.
- [ ] Aristas temporales, causales, espaciales, posesión, conocimiento, participación, parentesco y dependencia.
- [ ] Intervalos de validez, estado anterior/posterior, contradicciones y versiones.
- [ ] Evidencia múltiple por afirmación, origen, perspectiva, confianza y tipo de soporte.
- [ ] Grafo incremental, índices, consultas por entidad/evento/tiempo/lugar/escena y serialización.
- [ ] No sobrescribir candidatos ni resolver automáticamente conflictos de canon.
- [ ] Aislamiento de grafos por proyecto/documento/revisión.

## 6. Planificador y orquestación narrativa
- [ ] Registro de extractores y capacidades con ID/versión, idiomas, dependencias, entradas/salidas, coste, presupuesto, límites y evidencia.
- [ ] DAG con dependencias, ciclos, prerequisitos, prioridades y subplanes por solicitud.
- [ ] Ejecutar solo módulos necesarios para la solicitud explícita.
- [ ] Cache keys por proyecto/documento/revisión/segmento/perfil/versión/recursos/parámetros.
- [ ] Invalidación descendente ante cambios de texto, perfil, extractor o recursos.
- [ ] Presupuestos de texto, tokens/modelo, memoria, tiempo, concurrencia, hallazgos y tamaño de grafo.
- [ ] Cancelación, timeout, reintentos idempotentes, recuperación y fallos parciales.
- [ ] Informe de cobertura: módulos ejecutados/no, señales buscadas/no buscadas, razones, incertidumbre y coste.

## 7. Idiomas y evaluación
- [ ] Perfil específico de los 30 idiomas y variantes; morfología, sintaxis, segmentación, nombres y coreferencia.
- [ ] Fixtures por idioma, escritura, dialecto, texto mixto, diálogo y nombres propios.
- [ ] Medir precisión/recall por tipo de entidad, referencia, evento, relación, temporalidad y conocimiento.
- [ ] Evaluación de calibración y abstención; falsos merges y falsos splits.
- [ ] Equivalencias interlingüísticas con corpus y revisión humana; no asumir transferencia.

## 8. Adaptadores e integración
- [ ] Adaptador de entrada para libro canónico de 1.
- [ ] Adaptador de salida para grafo/contexto consumible por 3.
- [ ] Serialización estable y contratos compatibles con v1.0.0 hasta acuerdo tripartito.
- [ ] Fixtures de extremo a extremo y casos de resultados parciales/fallos.
- [ ] Informe explicable: qué se leyó, qué se detectó, qué relaciones se propusieron, qué quedó sin resolver y por qué.

## 9. Criterios de aceptación de área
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


### ### Subentregable NAR-002 — registro estático versionado de módulos (2-NAR-002-EXTRACTOR-REGISTRY-01)

- **Responsable:** Área 2.
- **Estado:** PARCIAL / IMPLEMENTACIÓN; 10 pruebas definidas, no ejecutadas.
- **Versión:** paquete/adaptador 0.12.4; registro 0.2.0.
- **Archivos:** `src/extractor-registry.ts`, `tests/extractor-registry.test.mjs`, `docs/REGISTRO_EXTRACTORES_Y_DEPENDENCIAS-0.12.2.md`.
- **Cobertura:** 11 módulos (8 extractores narrativos y 3 adaptadores de entrada): ID, rol, versión, operación/capacidad, entradas, salidas, idioma/perfil, dependencias, presupuestos y archivo/pruebas.
- **Comportamiento:** metadata estática, congelada y exportada desde la entrada pública; versiones y presupuestos importados de constantes vigentes. Se separan imports/helpers de prerrequisitos de ejecución y se declaran artefactos requeridos/producidos con IDs estables.
- **Hallazgo:** el proveedor de `ExplicitPronounReference[]` es externo; `pronoun-antecedents` no detecta pronombres en texto crudo.
- **Pendiente:** completar inventario de consumidores y dependencias de anfitrión; añadir costes medidos y validación runtime.

### Subentregable NAR-002 — planificador DAG por artefactos (2-NAR-002-EXECUTION-PLANNER-01)

- **Responsable:** Área 2.
- **Estado:** PARCIAL / PLAN SOLO; 25 pruebas definidas, no ejecutadas.
- **Versión:** paquete/adaptador 0.12.4; planificador 0.2.0; registro 0.2.0.
- **Archivos:** `src/execution-planner.ts`, `tests/execution-planner.test.mjs`, `docs/PLANIFICADOR_DAG_Y_ARTEFACTOS-0.12.3.md`.
- **Entrada:** requestId, projectId, documentIds y revisiones exactas; módulos solicitados; artefactos con projectId y documento→revisión; dependencias externas declaradas; topes y overrides de presupuesto.
- **Salida:** orden topológico determinista, etapas schedulable/blocked, aristas de artefactos, prerrequisitos, faltantes, proveedores ambiguos, presupuestos efectivos y omisiones.
- **Reglas:** imports/helpers no crean etapas; un proveedor único seleccionado crea arista automática; múltiples proveedores bloquean hasta selección explícita mediante artifactBindings; productores no solicitados no se ejecutan ni se añaden automáticamente.
- **Aislamiento:** rechaza artefactos de otro proyecto, cobertura documental incompleta y revisiones diferentes. Valida metadata declarada, no payload ni procedencia real.
- **Límite:** no ejecuta módulos, no persiste resultados, no mide coste, cancelación, concurrencia, caché ni invalidación.
- **Pendiente de cierre:** ejecutar typecheck/build/tests en un mismo snapshot; integrar un ejecutor separado que valide payload/procedencia y reporte estados reales.

Subentregable NAR-002 — ejecutor secuencial del DAG y contrato de handlers (2-NAR-002-EXECUTION-RUNNER-01)

- **Responsable:** Área 2.
- **Estado:** PARCIAL / EJECUCIÓN CONTROLADA POR HANDLERS EXPLÍCITOS; 35 pruebas definidas para el ejecutor; no ejecutadas.
- **Versión:** paquete/adaptador 0.12.7; ejecutor 0.1.0; planificador 0.2.0; registro 0.2.0.
- **Archivos:** `src/execution-runner.ts`, `tests/execution-runner.test.mjs`, `docs/EJECUTOR_SECUENCIAL_DAG_Y_HANDLERS-0.12.4.md`; handlers nativos: `src/built-in-handlers.ts` y `docs/HANDLERS_NATIVOS_Y_CONTRATOS-0.12.5.md`.
- **Entrada:** plan versionado; artefactos iniciales con payload; dependencias externas reconfirmadas; mapa moduleId→handler; reloj monotónico; callback de cancelación; presupuestos.
- **Salida:** ejecución secuencial con estados por etapa/run, duración, artefactos producidos/descartados, advertencias y omisiones. Incluye runner/registry versions.
- **Seguridad de plan:** valida versiones, contratos/IDs, orden topológico, prerrequisitos y correspondencia artefacto→productor; crea snapshot profundo inmutable antes de llamar handlers.
- **Seguridad de artefactos:** payload JSON se copia y congela; rechaza proyecto/revisión incorrectos, getters, símbolos, prototipos, arrays dispersos, ciclos y valores no JSON; valida cada salida y solo almacena lotes completos.
- **Propagación:** outputs de etapas parciales/fallidas/canceladas se descartan; las etapas downstream requieren cada prerrequisito completado. Los artefactos iniciales solo satisfacen entradas sin productor asignado.
- **Cancelación/presupuesto:** duración global a partir de reloj caller monotónico; `shouldStop()` es cooperativo; el deadline se detecta al volver si handler no coopera. Payload máximo, profundidad/nodos JSON y diagnósticos agregados acotados.
- **Dependencias externas:** la presencia del proveedor se reconfirma en ejecución, no solo en el plan. Los handlers reciben la lista confirmada.
- **Límites:** no selecciona/importa handlers automáticamente; hay 11 handlers nativos; todos los IDs del registro tienen handler. Los módulos libro/EPUB exigen artefactos del productor de Área 1; los pronombres consumen asignaciones narrator-reported con contrato wire 1.0.0; perfiles revisados requieren aprobación humana y snapshots fuente. No hay persistencia, reanudación, concurrencia, caché, invalidación ni interrupción forzada de handlers no cooperativos. Valida metadatos y payload JSON, no certifica la semántica/procedencia real del contenido.
- **Pendiente de cierre:** typecheck/build/tests sobre TypeScript 5.9.x; validar los 11 handlers con TypeScript 5.9.x y fixtures reales; autenticar/versionar en el host los productores de asignaciones pronominales y perfiles revisados; medir coste y definir persistencia/caché/cancelación según el host.


Subentregable NAR-002 — handlers nativos de primera parte (2-NAR-002-BUILTIN-HANDLERS-01)

- **Responsable:** Área 2.
- **Estado:** PARCIAL / 11 HANDLERS NATIVOS DISPONIBLES; 29 pruebas de integración definidas, no ejecutadas.
- **Versión:** paquete/adaptador 0.12.7; conjunto de handlers 0.3.0; runner 0.1.0; planner 0.2.0; registry 0.2.0.
- **Archivos:** `src/built-in-handlers.ts`, `tests/built-in-handlers.test.mjs`, `docs/HANDLERS_NATIVOS_Y_CONTRATOS-0.12.7.md`, `docs/INTEROPERABILIDAD_DIALOGO_Y_ANTECEDENTES_PRONOMINALES-0.12.7.md`, `docs/PERFILES_DESCRIPTIVOS_REVISADOS_HANDLER-0.12.7.md`.
- **API:** `getBuiltInNarrativeHandlerModuleIds()`, `getBuiltInNarrativeHandlers(ids)`, `getUnavailableBuiltInNarrativeHandlerModuleIds()`.
- **Módulos conectados:** adaptador canónico documental, adaptador de libro, adaptador EPUB, menciones de entidades, menciones descriptivas, perfiles descriptivos revisados, antecedentes pronominales desde asignaciones de participantes, cláusulas relativas, sujeto compartido, elipsis verbal y sujeto implícito.
- **Libro:** `canonical.book-model` + `canonical.text-document-models-by-reference` → `adaptCanonicalBook` → snapshots en readingOrder, estructura de libro y metadatos de orden.
- **EPUB:** envelope `{status, result}` de Área 1 → `adaptCanonicalEpubImport` → snapshot set, spine, referencias XHTML y page breaks. Verifica status, projectId, orden documental y revisiones.
- **Pronombres:** consume `narrative.dialogue-participant-assignments` del productor `narrative-dialogue-participant-resolution`, contrato wire 1.0.0. Solo acepta referencias unresolved de asignaciones `participantSource: narrator-reported`; valida envelope, proyecto/revisión, spans UTF-16 y estado `limit-reached`. Devuelve candidatos, nunca coreferencia confirmada.
- **Atomicidad:** cualquier lote parcial/obsoleto o con cobertura incompleta se descarta íntegramente y no se propaga a consumidores.
- **Perfiles revisados:** `reviewed-descriptive-references` consume etiquetas aprobadas, reviewId/reviewedAt y snapshots históricos exactos; no crea aprobaciones ni confirma las referencias del texto objetivo.
- **Pendiente:** TypeScript 5.9.x, build y suite runtime; ejecutar productor real de asignaciones→Área 2→Área 3 y pipeline libro/EPUB con Área 1; autenticar identidad/versionado de productores en el host.



Subentregable NAR-002 — interoperabilidad libro/EPUB/pronombres (2-NAR-002-BOOK-EPUB-PRONOUN-01)

- **Responsable:** Área 2; contrato de producción EPUB en Área 1.
- **Estado:** PARCIAL / HANDLERS CONECTADOS; 5 pruebas específicas libro/EPUB adicionales y 4 escenarios de proveedor pronominal dentro de la suite de handlers; todos sin ejecutar.
- **Versión:** paquete/adaptador 0.12.7; handlers 0.3.0; canonical book/EPUB adapters 0.1.0.
- **Libro:** payload de `canonical.book-model` más `canonical.text-document-models-by-reference`; dependencias externas `Area-1 canonical book and document producers`; salidas de snapshots editoriales y estructura versionada.
- **EPUB:** artefacto `canonical.epub-import-result` con la salida discriminada exacta de `buildCanonicalEpubImport`: `{ status: "complete" | "partial", result: CanonicalEpubImportResult }`. La operación de Área 2 no vuelve a abrir ZIP/XHTML; verifica que envelope y result coinciden y llama a `adaptCanonicalEpubImport`.
- **EPUB outputs:** `narrative.document-snapshot-set`, `narrative.epub-spine-document-snapshots`, `narrative.epub-source-references`, `narrative.epub-page-breaks`. Conserva offsets locales por documento y declara separadores con scope combined-epub-text.
- **Pronombres:** artefacto `narrative.dialogue-participant-assignments`, productor `narrative-dialogue-participant-resolution`, contrato wire 1.0.0. Solo se consumen referencias unresolved de asignaciones `narrator-reported`; se verifica producer, version, project/document/revision, estado, spans y evidencia UTF-16. El runner reconfirma la dependencia pero no autentica criptográficamente al productor.
- **Aislamiento:** cada documento del libro/spine debe coincidir exactamente con documentIds y revisiones del plan; el orden debe coincidir con readingOrder/spine.
- **Pendiente de cierre:** ejecutar buildCanonicalEpubImport de Área 1 + adaptCanonicalEpubImport de Área 2 sobre el mismo fixture/snapshot; conectar y evaluar detector de pronombres y no confundirlo con el linker de referencias; no elevar outputs parciales a completos.



Subentregable NAR-002 — handler de perfiles descriptivos revisados (2-NAR-002-REVIEWED-DESCRIPTIVE-HANDLER-01)

- **Responsable:** Área 2.
- **Estado:** HANDLER NATIVO IMPLEMENTADO; integración y validación runtime pendientes.
- **Versión:** paquete/adaptador 0.12.7; conjunto de handlers 0.3.0; enlazador de perfiles 0.2.0.
- **Entrada:** snapshots objetivo, catálogo de entidades, `review.reviewed-descriptive-profiles` y `narrative.source-snapshots`; dependencia externa `human-review-records-and-source-snapshots`.
- **Validación:** solo `review.status=approved`, reviewId y reviewedAt válidos; evidencia literal de origen; documento/revisión del snapshot histórico; entidad character del mismo proyecto; variante morfológica con aprobación/evidencia independientes.
- **Presupuestos:** perfiles, etiquetas por perfil y agregadas, variantes por etiqueta, cantidad/texto de snapshots fuente, longitud por etiqueta y tamaño de patrón escapado/separadores.
- **Salida:** `narrative.reviewed-descriptive-reference-candidates`, agrupada por documento; la asociación actual permanece candidate y conserva ambigüedad entre perfiles compartidos.
- **Atomicidad:** cualquier partial de un documento impide emitir el artefacto completo para todo el lote.
- **Pruebas:** 4 escenarios nuevos dentro de `tests/built-in-handlers.test.mjs`; el archivo tiene 29 declaraciones y la suite 419 en 15 archivos. Conteo estático, no ejecutado.
- **Límites:** el handler no aprueba perfiles ni autentica el proveedor humano; el host debe garantizar origen, permisos e integridad del registro de revisión.
- **Documentación:** `docs/PERFILES_DESCRIPTIVOS_REVISADOS_HANDLER-0.12.7.md`.




### Subentregable NAR-002 — adaptador de documento canónico TXT/Markdown (2-NAR-002-CANONICAL-DOCUMENT-ADAPTER-01)

- **Responsable:** Área 2; interoperabilidad de entrada con Área 1.
- **Estado:** IMPLEMENTACIÓN PARCIAL; 42 pruebas definidas, ejecución pendiente.
- **Dependencia:** modelo canónico estructural v1.0.0 de Carpeta 1 y contrato común v1.0.0.
- **Implementación autónoma:** `src/canonical-document-adapter.ts`; no importa ni ejecuta código del paquete 1.
- **Entrada:** modelo serializable con identity, source TXT/MD, texto literal, offsetMap, structure.nodes/readingOrder, integrity, issues y provenance.
- **Salida:** DocumentSnapshot local más índice estructural y metadatos de fuente/procedencia completos; los rangos UTF-16 y el mapa byte↔UTF-16 se conservan.
- **Validación:** schema/contract, identidad y revisión, límites, Unicode, puntos de control, árbol, rangos y extractos, parent/child, atributos, lectura terminal, contadores e incidencias.
- **Idioma:** explícito por el consumidor o `und` con advertencia; no se deduce. Contrato local 1.0.0 permite es/pt/en/und; ampliar el enum requiere acuerdo coordinado.
- **Límites:** el adaptador rechaza >2.000.000 unidades UTF-16, >50.000 nodos por defecto (máximo 100.000), más de 10.000 incidencias o >262.146 checkpoints. No trunca ni elimina elementos para encajar.
- **Aceptación:** adaptar fixture canónico completo/parcial; rechazar schema/contrato incompatibles e integridad falsa; mantener identidad/proyecto/revisión, source literal y salida inmutable; probar con el generador real de 1.
- **Pendiente:** typecheck/build/suite del paquete 0.10.0 y prueba de integración cruzada sobre un snapshot compartido.


### Subentregable NAR-002 — adaptador de libro canónico multi-documento (2-NAR-002-CANONICAL-BOOK-ADAPTER-01)

- **Responsable:** Área 2; interoperabilidad con el modelo canónico de Carpeta 1.
- **Estado:** IMPLEMENTACIÓN PARCIAL; adaptador 0.1.0 y 42 pruebas definidas, no ejecutadas. Sin fixture cruzado aún.
- **Dependencias:** adaptador documental local `adaptCanonicalTextDocument` y wire schema de libro/documento v1.0.0; contrato común 1.0.0.
- **Entrada implementada:** modelo de libro v1.0.0 y todos los modelos documentales referenciados; cada entrada acepta idioma de contrato (`es/pt/en/und`) o queda en `und` con advertencia.
- **Salida implementada:** identidad/revisión, título, árbol inmutable, procedencia, `readingOrder`, documentos adaptados en orden y contadores agregados.
- **Validación implementada:** conjunto documental exacto; proyecto y `documentRef` (id/revision/root/schema/status/formato/bytes/UTF-16); árbol padre/hijo, jerarquía, IDs versionados, preorden, órdenes hermanos ascendentes y únicos, `readingOrder`, procedencia y evidencia UTF-16 literales, integridad, contadores y propagación parcial.
- **Presupuestos:** 1.000 docs / 10.000 máximo; 10.000 contenedores / 250.000 máximo; 50.001 nodos / 260.001 máximo; 25 M unidades UTF-16 agregadas / 100 M máximo. Rechaza sin truncar.
- **Límite:** no inferir capítulos/partes desde encabezados. Solo aceptar contenedores explicitados por metadatos o usuario.


- **Pruebas definidas:** 41 casos. Pendiente ejecución de TypeScript/build/suite real y fixture cruzado contra el constructor de libro de Área 1; no declarar integración final antes de esa verificación.


### Subentregable NAR-002 — adaptador de resultado EPUB canónico (2-NAR-002-CANONICAL-EPUB-IMPORT-ADAPTER-01)

- **Responsable:** Área 2; interoperabilidad de entrada con Área 1.
- **Estado:** IMPLEMENTACIÓN PARCIAL; adaptador 0.1.0 y 26 pruebas definidas, no ejecutadas. El fixture wire no ejecuta el constructor real.
- **Dependencia:** CanonicalEpubImportResult 1.0.0 de Carpeta 1 y adaptadores documentales/libro locales.
- **Entrada:** bundle EPUB serializable con book, documents, spineDocuments, metadatos EPUB, referencias XHTML, page breaks, separadores, omisiones y advertencias.
- **Salida:** libro adaptado y documentos ordenados por spine, metadatos de fuente, títulos/evidencias, referencias XHTML, page breaks y separadores con ámbitos de offset diferenciados.
- **Validación:** documentos/spine/book con mismo conjunto y orden; root ID/bytes/longitud; rangos globales y locales; título y evidencia (coincidencia de línea completa exacta); offsets markup UTF-16 reiniciados por recurso; referencias textuales exactas; page breaks; separadores que cubren exactamente las brechas entre recursos; estados/omisiones.
- **Idioma:** etiqueta global exacta si pertenece a es/pt/en/und; de otro modo und con advertencia. Overrides por documentId explícitos.
- **Presupuestos:** máximos del esquema actual: 2.000 documentos, 250.000 refs, 100.000 page breaks y 2.000 separadores; texto agregado UTF-16 25 M por defecto y 100 M máximo.
- **Abstención:** no lee EPUB, ZIP ni XHTML. Rechaza datos inconsistentes y no fabrica texto, títulos, offsets o evidencia.
- **Límite importante:** el importador EPUB puede marcar el libro como partial por recursos no lineales omitidos aunque todos los documentos lineales estén complete. El adaptador conserva el estado y registra que la causa no se detalla por documento; no eleva el estado.
- **Pendiente:** typecheck/build/tests del paquete 0.12.0 y prueba runtime cruzada con buildCanonicalEpubImport de Carpeta 1 en un snapshot compartido.


### Subentregable NAR-002 — handlers nativos de primera parte y proveedor pronominal (2-NAR-002-BUILTIN-HANDLERS-02)

- **Responsable:** Área 2.
- **Versión:** paquete/adaptador 0.12.6; conjunto de handlers 0.2.0; registry/planner 0.2.0; runner 0.1.0; contrato común 1.0.0 sin cambios.
- **Estado:** DIEZ HANDLERS NATIVOS DISPONIBLES; suite de runtime pendiente.
- **Módulos:** canonical-document-adapter, canonical-book-adapter, canonical-epub-import-adapter, entity-mentions, descriptive-mentions, pronoun-antecedents, relative-clause-candidates, shared-subject-candidates, verbal-ellipsis-candidates e implicit-subject-candidates. El único módulo del registro sin handler nativo es reviewed-descriptive-references.
- **Entrada pronominal:** artefacto `narrative.explicit-pronoun-references`, particionado por documentId, con rol speaker/addressee, forma pronominal, evidence {documentId, revision, start, end, excerpt} y resolutionStatus unresolved.
- **Dependencia externa:** `explicit-pronoun-reference-provider`; el plan queda blocked si falta y el runner la reconfirma en ejecución. El handler no detecta spans pronominales en texto crudo.
- **Validación:** cobertura documental exacta, IDs únicos, rol/estado admitidos, revisión vigente, offsets UTF-16 enteros y excerpt idéntico al slice de la instantánea; el extractor vuelve a validar idioma y forma admitida.
- **Salida:** candidatos por documento. single-candidate, ambiguous y unresolved no equivalen a correferencia confirmada; compatibilidad gramatical continúa not-assessed.
- **Atomicidad:** presupuesto de referencias o valoraciones excedido produce partial y suprime el artefacto del lote incompleto.
- **Pruebas:** 20 declaraciones en tests/built-in-handlers.test.mjs; 410 declaraciones en 15 archivos bajo tests/, verificadas por conteo estático. No ejecutadas como suite.
- **Documentación:** docs/HANDLERS_NATIVOS_Y_CONTRATOS-0.12.6.md.
- **Pendiente:** TypeScript 5.9.x, build y suite completa sobre un mismo commit; prueba cruzada de los productores reales Área 1→2 y consumidor Área 3; contrato/versionado del proveedor de spans pronominales.
- **Bloqueo CI:** el workflow existente no filtra rutas 2/** y su working-directory apunta a Área 1. No se modificó fuera de la carpeta permitida.


### Subentregable NAR-002 — asignaciones de participantes → antecedentes pronominales y once handlers nativos (2-NAR-002-BUILTIN-HANDLERS-03)

- **Versión:** paquete/adaptador 0.12.7; conjunto nativo 0.3.0; registry/planner 0.2.0; runner 0.1.0; contrato común 1.0.0 sin cambios.
- **Estado:** once módulos registrados con handler nativo; typecheck/build y suite 0.12.7 aprobados en CI específica de Áreas 2–3.
- **Inventario:** canonical-document-adapter, canonical-book-adapter, canonical-epub-import-adapter, entity-mentions, descriptive-mentions, reviewed-descriptive-references, pronoun-antecedents, relative-clause-candidates, shared-subject-candidates, verbal-ellipsis-candidates e implicit-subject-candidates.
- **Handler de perfiles revisados:** consume perfiles aprobados por revisión humana y snapshots históricos fuente; valida evidencia de origen y produce candidatos en documentos objetivo. No fabrica aprobación ni descripciones.
- **Productor pronominal auditado:** `resolveNarrativeDialogueParticipants` genera asignaciones con `participantSource`, `reviewStatus` y `unresolvedPronounReferences` con rol/evidencia. Área 2 no importa ni copia su implementación; recibe un payload serializable.
- **Artefacto:** `narrative.dialogue-participant-assignments`, productor declarado `narrative-dialogue-participant-resolution`, contrato wire `1.0.0`; incluye documento/revisión, estado complete/limit-reached, processedInterventions y asignaciones.
- **Filtro:** solo se consumen referencias de asignaciones `participantSource: narrator-reported`. Las de direct-dialogue o unresolved no aportan roles. El rol speaker/addressee procede del productor; Área 2 no lo infiere por la forma pronominal.
- **Validación:** productor/versión exactos, cobertura documental, revisión vigente, processedInterventions igual a cantidad de asignaciones, IDs únicos, proyecto/documento/revisión, reviewStatus candidate, participantSource permitido, rol admitido, estado unresolved, excerpt UTF-16 exacto y no duplicación de spans.
- **Dependencia DAG:** `narrative-dialogue-participant-resolution`; el planificador requiere artefacto documental y dependencia, y el runner reconfirma su nombre. Los artefactos iniciales aún tienen `producedBy: caller`; no existe autenticación criptográfica del productor.
- **Atomicidad:** status upstream limit-reached, presupuesto de referencias excedido o truncamiento de valoraciones devuelve partial sin artefacto completo.
- **Límite agregado:** el presupuesto absoluto `MAX_PRONOUN_REFERENCES` se suma entre todas las asignaciones del documento; dividir referencias en múltiples asignaciones no reinicia el contador.
- **Salida:** `narrative.pronoun-antecedent-candidates`; estados single-candidate/ambiguous/unresolved siguen siendo candidatos; compatibilidad not-assessed y resolución not-confirmed.
- **Pruebas:** 31 declaraciones en `tests/built-in-handlers.test.mjs`; 421 pruebas en 15 archivos de `tests/`. La suite real pasó 421/421 en CI (commit `f5d12af7deb6496942974ff73440e561cf688de4`).
- **Documentación:** `docs/HANDLERS_NATIVOS_Y_CONTRATOS-0.12.7.md` y `docs/INTEROPERABILIDAD_DIALOGO_Y_ANTECEDENTES_PRONOMINALES-0.12.7.md`.
- **Pendiente:** integración end-to-end que invoque `resolveNarrativeDialogueParticipants` y proyecte su salida al envelope wire 1.0.0 antes de ejecutar handler Área 2 y adaptador Área 3 con el mismo snapshot; atestación de identidad/versionado del productor en el host; prueba cruzada libro/EPUB con productores reales de Área 1.
- **CI:** `.github/workflows/area-2-3-integration.yml` incluye `2/**` y `3/**`; `.github/workflows/areas-1-2-3-integration.yml` incluye `1/**`, `2/**` y `3/**`. El workflow 2–3 pasó. El workflow global 1–2–3 tuvo fallo en la suite de Área 1, aunque compilación, suite Área 2, suite Área 3 e integración cruzada pasaron.


### Subentregable NAR-002 — proyección del productor de participantes a wire contract (2-NAR-002-DIALOGUE-PARTICIPANT-PROJECTION-01)

- **Versión:** paquete/adaptador 0.12.8; `NARRATIVE_DIALOGUE_PARTICIPANT_ASSIGNMENT_ADAPTER_VERSION` 0.1.0; wire contract 1.0.0; contrato común 1.0.0 sin cambios.
- **Estado:** IMPLEMENTACIÓN EN CÓDIGO; 13 pruebas definidas; CI de 0.12.8 pendiente.
- **API:** `adaptNarrativeDialogueParticipantResolution({documents:[{snapshot,result}]})`.
- **Entrada:** resultado serializable de `resolveNarrativeDialogueParticipants` por documento más el snapshot exacto que consumió el productor.
- **Salida:** `narrative.dialogue-participant-assignments` con producer ID/version wire, documento/revisión, status, processedInterventions y assignments reducidas a los campos que usa el extractor pronominal.
- **Validación:** plain records, claves de entrada del producer, contadores, ID de asignación/intervención únicos, proyecto/documento/revisión, origen, reviewStatus, evidencia y offsets UTF-16, spans duplicados, estado unresolved, cobertura y budgets por documento/lote.
- **Política:** no proyectar refs desde `direct-dialogue` ni `unresolved`; solo conservar refs de `narrator-reported`. `limit-reached` se mantiene y conduce a salida partial sin artefacto completo.
- **Presupuestos:** 1.000 documentos, 5.000 assignments por documento, 50.000 total assignments, 5.000 refs por documento, 50.000 total refs, 10.000 candidates por colección/asignación.
- **Pruebas:** 13 en tests/dialogue-participant-assignments-adapter.test.mjs, incluyendo evidencia stale/alterada, origen no permitido, duplicados, límites agregados, getters/arrays sparse e inmutabilidad.
- **Límite de procedencia:** el módulo no invoca el productor; el host debe llamarlo y pasar el resultado. El runner no autentica el módulo productor y conserva `producedBy: caller`.
- **Pendiente:** typecheck/build/suite de 0.12.8; prueba end-to-end real productor→proyector→handler Área 2→adaptador Área 3 con mismo snapshot; atestación del productor en host.
- **Documentación:** docs/ADAPTADOR_ASIGNACIONES_PARTICIPANTES-0.12.8.md.


## ORQ-012 — compatibilidad de tramos del productor anfitrión (2-ORQ-012-PARTICIPANT-SPANS-01)

- **Responsable:** Área 2; el import y la atestación del símbolo productivo real siguen bajo propiedad del host.
- **Versión:** paquete/adaptador 0.12.12; adaptador de asignaciones 0.2.2; wire 1.0.0; contrato común 1.0.0 sin cambios.
- **Estado:** implementación en código; validación CI pendiente.
- **Entrada:** snapshot canónico y producerInput síncrono con proyecto/documento/revisión/texto, listas de intervenciones/segmentos/entidades y baseOffset opcional.
- **Regla:** offset omitido exige el texto completo. Con offset explícito, el input debe coincidir literalmente con el slice del snapshot y los límites no pueden partir un par sustituto UTF-16. El productor usa el offset como base local y devuelve spans absolutos.
- **Seguridad:** la proyección final vuelve a cotejar todas las evidencias con el snapshot completo; no normaliza texto, no traduce offsets y no permite revisión cruzada.
- **Aceptación:** tramo válido con astral previo, evidencia absoluta en artefacto y finding, y rechazo pre-invocación de offsets alterados, fuera de rango, no enteros, negativos o límites de surrogate.
- **Límites:** complete cubre las intervenciones suministradas, no demuestra exhaustividad del detector upstream. No se autentica criptográficamente el callback. E2E con el símbolo real sigue externo.


### Subentregable NAR-002 — etapa DAG para menciones objeto–acción (2-NAR-002-OBJECT-EVENT-MENTIONS-DAG-01)

- **Responsable:** Área 2.
- **Paquete:** 0.12.18; registro 0.3.0; contrato común 1.0.0 sin cambios.
- **Estado:** IMPLEMENTADO Y VALIDADO POR CI sobre cc7018cfb42b48c1d11c37a054d12386d660fe96.
- **Módulo/operación:** `object-event-mentions` / `narrative-object-event-mentions`; handler nativo de primera parte.
- **Entradas:** `narrative.document-snapshot-set` (document scope), `narrative.object-catalog`, `narrative.object-action-lexicon` y `narrative.object-event-context-markers` (project scope).
- **Contratos de entrada:** catálogo `{contractVersion:"1.0.0",objects:[...]}`; léxico `{contractVersion:"1.0.0",entries:[...]}`; marcadores `{contractVersion:"1.0.0",markers:[...]}`. El proyecto de cada objeto debe coincidir; IDs únicos; arrays densos; el productor valida nombres/alias, enumeraciones, duplicados y límites.
- **Salida:** `narrative.object-event-mention-discoveries`, contrato `1.0.0`, payload por documento/revisión con discovery completo/parcial, candidatos, warnings, omissions y `processedSentences`.
- **Presupuesto:** máximo 5.000 candidatos por invocación; límite acumulado sobre los documentos del plan. Truncamiento o documentos no procesados devuelve `partial` y no publica el lote.
- **Política:** todos los hallazgos permanecen `review-required` o `ambiguous`; el handler no crea eventos `supported`, no acepta decisiones humanas ni altera el canon.
- **Pruebas:** handler real, exactitud de evidencia, plan schedulable/blocked, aislamiento de proyecto, contratos/versiones inválidas, truncamiento y mapa runtime.
- **Pendiente:** integrar revisión explícita con un artefacto de decisiones versionado; estudiar la etapa de relaciones agente–acción–objeto como capacidad separada; medir precisión/recobrado con corpus anotado.


- **Conjunto de handlers:** 0.4.0, incrementado porque `getBuiltInNarrativeHandlerModuleIds` agrega `object-event-mentions`.
- **Registro:** permanece en 0.3.0; solo se amplían los datos del descriptor y no cambia la forma del contrato del registry.
- **Suite específica:** cinco casos de ejecución del handler, incluido agotamiento del presupuesto entre documentos, con supresión del artefacto parcial.



### Subentregable NAR-002 — revisión de eventos objeto–acción en DAG (2-NAR-002-OBJECT-EVENT-REVIEW-DAG-01)

- **Responsable:** Área 2.
- **Paquete/adaptador:** 0.12.19; handlers 0.5.0; registro 0.3.0; contrato común 1.0.0 sin cambios.
- **Módulo:** `object-event-review`; operación `narrative-object-event-review`.
- **Prerequisito:** `object-event-mentions`, obligatorio. La etapa recalcula los candidatos en la misma ejecución y el handler rechaza un discovery cuyo `producedBy` no sea `object-event-mentions`.
- **Entrada:** `narrative.object-event-review-decisions`, scope documents, contrato 1.0.0: `reviewId`, `reviewerId`, `reviewedAt`, y `documents[{documentId,revision,decisions[] }]`.
- **Salida:** `narrative.object-event-reviews`, scope documents, contrato 1.0.0, con los lotes `NarrativeObjectEventBatch`, contadores, candidatos pendientes/rechazados y decisiones originales.
- **Validación:** proyecto, cobertura documental, revisiones exactas, IDs candidatos, decisiones duplicadas, campos permitidos, ISO timestamp con zona, cronología, ambiguity gate y roles obligatorios para transferred/moved. Las listas vacías son válidas.
- **Presupuesto/atomicidad:** 5.000 decisiones acumuladas por ejecución; exceso o discovery parcial devuelve `partial` y no publica el artefacto de revisión.
- **Frontera de confianza:** el runner exige `producedBy=caller` para decisiones y `producedBy=object-event-mentions` para descubrimientos. `reviewerId`/timestamp son caller-attested, no identidad autenticada; el host debe autenticar la sesión humana fuera de este paquete.
- **Pruebas:** planificación ready/blocked, revisión approved, empty/pending, rejected, candidate ID obsoleto/desconocido, ambiguous, caller-supplied discovery, stale revision, timestamp inválido y presupuesto de decisiones excedido. Transferencias/movimientos mantienen pruebas directas del validador compartido.
- **Validación CI:** validado sobre 2ad18ba135ade7e0e4ae2e5b4e5764d5ecca4fa4. Área 2 555/555, Área 3 1004/1004, E2E 2→3 15/15; matriz global Área 1 631/631, Área 2 555/555, Área 3 1004/1004, E2E 21/21. Ambos workflows success.
- **Pendiente:** autenticación del revisor por el host; métricas de precisión/recobrado anotadas y validación multilingüe.


### Subentregable NAR-007/NAR-008 parcial — relaciones agente–acción–objeto en DAG (2-NAR-007-ACTION-RELATION-DAG-01)

- **Responsable:** Área 2.
- **Paquete/adaptador:** 0.12.20; extractor de relaciones 0.2.0; handlers 0.6.0; registro 0.3.0; contrato común 1.0.0.
- **Módulo/operación:** `action-relation-candidates` / `narrative-action-relations`.
- **Prerequisitos:** `object-event-mentions` y `shared-subject-candidates`; ambos producen artefactos por documento/revisión en la misma ejecución.
- **Entrada adicional:** `narrative.shared-subject-discoveries` 1.0.0, paralelo al artefacto histórico de findings para no romper su contrato; contiene status, warnings, omissions y processedAnchors.
- **Salida:** `narrative.action-relation-candidates` 1.0.0. Cada finding enlaza a `objectEventCandidateId` y `sharedSubjectFindingId`, además de evidencia del agente, predicado y objeto.
- **Regla de composición:** igualdad exacta del tramo de predicado y contención en la evidencia objeto–acción. No se atribuye sujeto por proximidad ni entre oraciones.
- **Estados y confianza:** candidate/review-required o ambiguous, nunca supported. La coincidencia no demuestra estructura argumental, causalidad ni verdad narrativa.
- **Presupuesto/atomicidad:** 1.000 default, 5.000 máximo acumulado. Upstream partial o truncamiento devuelve stage partial sin artefacto.
- **Idiomas:** el productor de sujeto compartido usa inventario léxico cerrado es/pt/en. No extrapolar a otros idiomas.
- **Pruebas:** ejecución positiva, trazabilidad de IDs, spans UTF-16, agente en otra oración, ambigüedad heredada, truncamiento individual y multidocumento, plan, registro y ruta runtime.
- **Validación CI:** 887e37e5df93aafda4d3d55b7f95f5b7a202eb76; Área 2 562/562, Área 3 1016/1016, Área 1 659/659, E2E 2→3 15/15 y global 21/21; ambos workflows success.
- **Pendiente:** parsing sintáctico/roles semánticos, múltiples agentes, voz pasiva, discurso referido, pruebas corpus anotado, precisión/recobrado, calibración y coste real. Esto es un subentregable; no cierra NAR-007 ni NAR-008.

## 2-NAR-007-ACTION-RELATION-REVIEW-DAG-01 — Revisión humana versionada de relaciones

**Prioridad:** P1 · **Área:** 2 · **Dependencia:** 2-NAR-007-ACTION-RELATION-DAG-01.

**Resultado técnico:** nueva etapa DAG `action-relation-review`, con entrada `narrative.action-relation-review-decisions` v1.0.0 y salida `narrative.action-relation-reviews` v1.0.0.

**Criterios verificables:**
1. Descubrimiento de relaciones debe proceder del handler upstream durante la misma ejecución y coincidir con el documento/revisión.
2. El caller debe enviar metadatos válidos y exactamente una fila por documento del plan; decisiones únicas y dirigidas a IDs de candidatos existentes.
3. `accept` solo es válido en una propuesta `candidate`/`review-required` con un único agente; candidatos ambiguos no pueden aceptarse.
4. `reject` se registra sin promover el hallazgo. Sin decisión, el candidato queda `pending`.
5. Se validan evidencias exactas sobre el snapshot UTF-16 y no se altera el finding original.
6. Upstream parcial, presupuesto excedido, revisión antigua o IDs ajenos no pueden generar artefacto de revisión aparentemente completo.
7. El revisor sigue siendo caller-attested: implementar autenticación/verificación de firma es un trabajo posterior.

**Estado de esta iteración:** implementación y casos de prueba añadidos; la ejecución de CI sobre el commit publicado aún no se ha confirmado. No se declara cerrado NAR-007/NAR-008.

## 2-NAR-021-ACTION-RELATION-GRAPH-PROJECTION-01 — primera proyección documental (0.12.22)

**Prioridad:** P1 · **Área:** 2 · **Estado:** parcial; solo cubre la proyección de relaciones agente–acción–objeto que ya fueron revisadas.

- **Módulo/operación:** `action-relation-graph-projection` / `narrative-action-relation-graph-projection`.
- **Dependencia de ejecución:** `action-relation-review`; el artefacto de revisión debe proceder de esa etapa en el mismo DAG y coincidir con la revisión documental.
- **Entrada:** `narrative.action-relation-reviews` 1.0.0.
- **Salida:** `narrative.action-relation-graph-projections` 1.0.0 por documento/revisión.
- **Contenido:** nodos de referencia opaca de persona/objeto; aristas `reviewed-action-object-association` con frase, eventKind, IDs upstream, metadatos de revisión y spans probatorios.
- **Inclusión:** solo `accepted` con decisión `accept`, candidato no ambiguo, exactamente una persona y tres evidencias vigentes.
- **Exclusión:** rejected/pending quedan fuera, pero se mantienen como contadores/omisiones.
- **Presupuesto:** 1.000 aristas por defecto, 5.000 máximo; exceso genera etapa partial sin artefacto.
- **Pruebas:** proyección positiva; exclusión de rejected/pending; determinismo; aislamiento por proyecto; revisión antigua; contadores inconsistentes; evidencia alterada; aceptación ambigua manipulada; planificación, handler y runtime.
- **Límites:** vista documental efímera, no persistencia ni grafo unificado, no resolución adicional de identidad, no roles semánticos/sintácticos, causalidad, canon ni cobertura lingüística nueva.

**Pendiente de NAR-021:** incorporar eventos/estados/relaciones de otras familias, intervalos, contradicciones, historial/versionado, persistencia, consultas e invalidación incremental. Esta proyección no cierra NAR-021.

### Validación CI final de la proyección NAR-021 — 0.12.22

SHA validado: `52f1c6269ec0e69b2ae6f20148f2a096f734e1de`.

- **Typecheck/build:** aprobados en las matrices Área 2→3 y global 1→2→3.
- **Área 2→3:** [run #46514401857](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46514401857), success. Área 2 **587/587**, Área 3 **1030/1030**, integración **15/15**, fail 0, skipped 0.
- **Matriz global:** [run #46514401499](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46514401499), success. Área 1 **687/687**, Área 2 **587/587**, Área 3 **1030/1030**, integración global **21/21**, fail 0, skipped 0.
- **Incidencias corregidas:** fixture inicial mezclaba dos verbos/objetos en la misma oración y el extractor los marcaba como ambiguos; se separaron en dos cláusulas coordinadas independientes. Se actualizaron las expectativas de versión/contratos a 0.12.22. El reader del grafo rechazaba la fecha porque su patrón ISO 8601 estaba doblemente escapado; se corrigió para reconocer dígitos y conservar la exigencia de zona horaria.
- **Estado:** validado por CI; no se ejecutó npm localmente.

**Alcance no cerrado:** NAR-021 sigue parcial. Esta entrega no persiste ni consolida el grafo, no modela todas las familias de eventos/relaciones/estados/tiempo/conocimiento y no deduce roles sintácticos, causalidad ni canon.

### Subentregable NAR-021 — agregación de proyecciones revisadas multi-documento (0.12.23)

**ID:** 2-NAR-021-ACTION-RELATION-GRAPH-AGGREGATION-01 · **Estado:** PARCIAL, implementación y CI validadas; NAR-021 general continúa abierto.

- **Entrada:** snapshot set exacto y narrative.action-relation-graph-projections 1.0.0 producido por action-relation-graph-projection durante el mismo DAG.
- **Salida:** narrative.action-relation-graphs 1.0.0, scope documents, con el proyecto y mapa completo de revisiones seleccionadas.
- **Normalización estructural:** nodos agrupados por proyecto, tipo (person-reference / object-reference) e ID opaco; distinto tipo significa distinto nodo aunque el texto del ID coincida. No se fusionan alias ni nombres.
- **Preservación de datos:** cada arista sigue identificada por documento/revisión y conserva spans, IDs de candidatos fuente, tipo de evento y metadatos caller-attested de revisión.
- **Validación:** cobertura de documentos y revisiones exacta; proyecto homogéneo; IDs deterministas/únicos; referencias de arista a nodos existentes del tipo correcto; evidencias literales revalidadas sobre el snapshot de su documento; contadores y omisiones consistentes.
- **Presupuesto:** 1.000 aristas, 2.000 nodos y 1.000 documentos por defecto; máximos 5.000 aristas, 10.000 nodos y 1.000 documentos. Un exceso produce estado parcial y no propaga el artefacto agregado.
- **Límite:** no persiste, no consulta revisiones históricas de versiones distintas, no deduce que dos IDs distintos designen la misma persona/objeto, y no amplía las relaciones aceptadas más allá de asociaciones agente–acción–objeto con aprobación humana explícita.

Faltan persistencia y actualización incremental, estados temporales, otras clases de nodo/arista, resolución de contradicciones, consultas reproducibles y evaluación semántica con corpus anotado.

**Evidencia CI del subentregable (2026-11-30):** commit `42668c3c9b5b9120171d492e0467151bdaf86283`; Área 2→3: Área 2 604/604, Área 3 1036/1036, integración 15/15; matriz global: Área 1 745/745, Área 2 604/604, Área 3 1036/1036, E2E 21/21; cero fallos y cero omitidas. Typecheck/build aprobados. [Run A2→3](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46523658075) · [Run global](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46523658072).


## 10. Avance NAR-021 — historial de grafos

Desde 0.12.24, Área 2 expone el contrato `narrative.action-relation-graph-history` 1.0.0: estado serializable por proyecto, snapshots append-only, secuencia, deltas de aristas/nodos y clasificación separada de revisión humana frente a revisión textual. El planificador exige un estado anterior explícito aportado por el caller y un grafo agregado por el DAG de la misma ejecución.

La función pura no realiza persistencia. La integración del host debe usar transacción/compare-and-swap sobre `lastSequence`, mantener la política de retención y permisos, y probar concurrencia y recuperación. No hay poda automática ni se declara completitud del grafo narrativo: las demás familias NAR-021 siguen pendientes. Ver `docs/NAR-021-GRAFO-HISTORIAL-APPEND-0.12.24.md`.


## 11. Puerto host-injected de almacenamiento del historial (0.12.25)

`src/narrative-action-relation-graph-history-store.ts` define `NarrativeActionRelationGraphHistoryStoragePort` 1.0.0. El host aporta `read(projectId)` y `compareAndSwap` con token opaco; Área 2 restaura/valida el estado, agrega el grafo y recalcula ante conflicto CAS. El adaptador limita intentos, reconoce duplicados y falla de forma explícita ante respuestas de protocolo inválidas.

El puerto exige que el host aísle proyectos, autorice al caller, haga la comparación/escritura en una transacción y solo devuelva `committed` después de durabilidad. Un error después de un CAS puede tener resultado incierto: el caller debe recargar; replay del mismo grafo es idempotente.

La carga devuelve un estado vacío si el registro no existe y no escribe automáticamente. El estado persistido se revalida por completo (secuencia, grafos, revisiones, deltas y budgets). No se auto-repara ni se descartan datos corruptos. El retry ante conflicto tiene default 8 y máximo 32.

**No constituye backend real:** no se implementa IndexedDB, SQLite ni FS en Área 2. La integración, auth, cifrado, cuotas, backups, retención y pruebas de caída/restauración física pertenecen al anfitrión. La evidencia de concurrencia con fake CAS solo valida el protocolo del coordinador. Ver `docs/NAR-021-HISTORIAL-PERSISTENCIA-PUERTO-0.12.25.md`.


### Validación CI final del puerto (0.12.25)

- Área 2→3 [#46535853723](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46535853723): typecheck/build y suites correctos, Área 2 635/635, Área 3 1054/1054, integración 15/15.
- Global [#46536089437](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46536089437): typecheck/build; Área 1 842/842, Área 2 635/635, Área 3 1054/1054, E2E 21/21. Ambos workflows success; fallos 0 y omitidas 0.
- El resultado no certifica backend físico: CAS y recuperación se validaron con un puerto de prueba en memoria; integración durable real sigue correspondiendo al anfitrión.


## 12. Suite negra para conformidad del puerto de almacenamiento NAR-021

La carpeta incluye `tests/helpers/narrative-action-relation-graph-history-storage-port-conformance.mjs`. Su API `runNarrativeActionRelationGraphHistoryStoragePortConformance({ createClient, projectIdPrefix })` permite probar cualquier adaptador del host sin importarlo a producción. Requiere una factory que entregue handles independientes sobre el mismo backing store y usa projectId de prueba con prefijo controlado.

La suite verifica ocho propiedades: lectura de proyectos nuevos, CAS inicial y readback íntegro, visibilidad desde un cliente independiente, aislamiento de proyectos, rotación de token, rechazo de token obsoleto, exactamente un ganador en dos CAS simultáneos y rechazo de estado cuyo projectId no coincide. Las respuestas se comprueban con claves exactas y objetos de datos planos, sin getters, Symbols o campos extra.

Los tests de la suite ejercitan un fake correcto y comprueban que se detectan un CAS que ignora el token y una factory que crea almacenes independientes. Esto acredita el runner y sus criterios, no la durabilidad de producción. Para cerrar la integración, el host debe ejecutarlo contra su backend real, repetirlo tras reiniciar el proceso y probar permisos, caída abrupta, pérdida de ACK, restauración y cuotas. Ver `docs/NAR-021-HOST-STORE-CONFORMANCE-0.12.25.md`.


### Validación CI del kit de conformidad (2026-11-30)

SHA de código, tests y documentación: `1fdd65f824523ae70b893c09d49e5a0803614578`.

- Área 2→3 [#46538026641](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46538026641): typecheck/build; Área 2 **638/638**, Área 3 **1058/1058**, integración **15/15**; success, fail 0, skipped 0.
- Global [#46538026615](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46538026615): typecheck/build 1–3; Área 1 **850/850**, Área 2 **638/638**, Área 3 **1058/1058**, integración E2E **21/21**; success, fail 0, skipped 0.



## 13. Grafo separado de eventos de objetos revisados — NAR-021 (0.12.26)

**Módulo:** `narrative-object-event-graph.ts`; proyección y agregación con contratos separados 1.0.0.

### Cadena de ejecución
1. `object-event-mentions` propone coocurrencias objeto–acción; no confirma eventos.
2. `object-event-review` consume las propuestas del mismo run y las decisiones humanas por documento/revisión. Solo un candidato no ambiguo confirmado, con `timelineId` y `chronologyOrder` explícitos y roles requeridos para `moved`/`transferred`, produce evento `supported`.
3. `object-event-graph-projection` solo consume el artefacto de revisión producido por el handler anterior en el mismo DAG.
4. `object-event-graph-aggregation` integra todas y solo las proyecciones del conjunto documental solicitado.

### Modelo
- Event node: `id`, `projectId`, `eventId`, `eventKind`, `timelineId`, `chronologyOrder`, documento/revisión, evidencia y reviewId/reviewerId/reviewedAt.
- Reference nodes: `object-reference`, `character-reference`, `location-reference`, con IDs opacos sin resolver alias o identidad semántica.
- Participant edges: `object-event-participant` con rol `object`, `holder`, `location`, `from-holder`, `to-holder`, `from-location` o `to-location`.
- Projection artifact: `narrative.object-event-graph-projections` 1.0.0, scope documents.
- Aggregate artifact: `narrative.object-event-graphs` 1.0.0, scope documents; cada resumen conserva recuentos de confirmados/rechazados/pendientes y metadata de revisión.

### Invariantes
- Solo evento confirmado produce nodo; la evidencia se comprueba literalmente con offsets UTF-16 sobre revisión exacta.
- Cada evento debe tener exactamente un vínculo `object`; roles y tipos de nodo deben coincidir.
- IDs de evento incluyen proyecto, documento, revisión y eventId; IDs de referencia incluyen proyecto, tipo e ID opaco.
- Proyección/agregado verifican contadores, nodos usados, aristas, cobertura de documentos/revisiones y procedencia de revisión.
- Budget excedido produce etapa partial sin artefacto de grafo aparentemente completo.

### No mezclar con el historial existente
El grafo/historial CAS anterior conserva solo asociaciones agente–acción–objeto revisadas. El nuevo grafo de objetos es una familia separada y aún efímera. No se cambia el contrato del historial ni se persiste este agregado en el puerto actual. Se requiere diseñar un sobre transversal versionado antes de unir familias.

### Límites
El orden `chronologyOrder` no se compara entre distintos documentos ni timelines. No se infieren fechas, simultaneidad, intervalos, causas, identidad, alias, estado físico no expresado, ni canon. El descubrimiento sigue limitado al léxico de objetos/acciones configurado y no demuestra cobertura integral de idiomas.


### Validación CI final NAR-021 — grafo de eventos de objetos 0.12.26

SHA probado: `3e67918b95845c32374717546cdd6686ca056cf8`.

- Área 2→3 [#46541567563](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46541567563): typecheck/build; Área 2 656/656, Área 3 1069/1069, E2E 2→3 15/15; success, fallos 0, omitidas 0.
- Global [#46541567686](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46541567686): typecheck/build; Área 1 856/856, Área 2 656/656, Área 3 1069/1069, E2E 21/21; success, fallos 0, omitidas 0.

El resultado certifica implementación, suite y ejecución DAG en CI; no certifica persistencia física de la nueva familia ni integración a un backend de producción.


## 14. Sobre transversal versionado de NAR-021 — 0.12.27

**ID:** `2-NAR-021-CROSS-FAMILY-ENVELOPE-01`. **Estado:** implementación y casos de prueba añadidos; CI del SHA final pendiente.

- **API:** `createNarrativeGraphEnvelope` / `validateNarrativeGraphEnvelope`, módulo `src/narrative-graph-envelope.ts`, export público.
- **Scope:** `known-reviewed-families`; por ahora solo `action-relation` y `object-event`.
- **Entrada:** proyecto, lista ordenada de documentos, mapa completo de revisiones y uno o ambos agregados 1.0.0.
- **Salida:** envelope 1.0.0 discriminado por `familyId`, `artifactId`, `contractVersion` y grafo íntegro; arrays de familias presentes/ausentes, status `complete`/ `partial`, omisiones y limitaciones.
- **Validación:** orden y unicidad de familias/documentos; mismo proyecto/revisión; summaries y contadores por documento; enlaces de aristas a nodos/roles admitidos; referencias tipadas deduplicadas dentro de la propia familia; evidencia estructural UTF-16; clone JSON limitado y profundamente inmutable.
- **Seguridad y límites:** getters, setters, Symbols, propiedades extra, arrays dispersos, ciclos y tipos no serializables se rechazan. Las citas no se verifican contra el texto de origen dentro del sobre; ese control permanece en los agregadores que reciben snapshots.
- **Integración:** la capacidad del adaptador es programática. No se añade operación al `validateRequest`, handler ni etapa DAG y no se modifica el puerto CAS.
- **Pruebas:** 10 escenarios en `tests/narrative-graph-envelope.test.mjs`; ejecución pendiente de CI.
- **No cierra NAR-021:** persistencia durable, auth, estados, conocimiento, tiempo/intervalos, contradicciones, consultas, identidad interlingüística, evaluación sobre corpus y 30 idiomas/870 pares siguen pendientes.


**Enmienda de aceptación DATA-EVAL-30:** validación de tag BCP 47 ahora se realiza tanto en el manifiesto gold como en cada snapshot; ambos deben coincidir exactamente (sin distinguir mayúsculas/minúsculas). Los mínimos de corpus se aplican dentro de cada variante. Se añadieron pruebas negativas para desacuerdo de tag y para mínimos incompletos por variante. Total final: 12 grupos sintéticos.


## Enmienda DATA-EVAL-30 — trazabilidad del archivo y revisión por variante

La versión de código final 0.1.0 añade dos controles obligatorios:

1. Cada documento del manifiesto gold debe identificar `sourceResourceId` y `sourceSha256` (64 caracteres hexadecimales) del recurso binario original auditado por Área 1. Cada snapshot test debe traer los mismos valores y ambos deben coincidir con el manifiesto. El evaluador no recalcula ni autentica el hash; el SHA-256 debe provenir del intake/auditor de Área 1.
2. La revisión del gold deja de ser global: el manifiesto incluye un registro de revisión por cada tag BCP 47. Cada registro requiere dos referencias distintas de revisores, fecha, evidencia y adjudicación. Una variante sin su propia revisión se rechaza. La competencia de los revisores y la autenticidad de contratos son referencias caller-attested.

La suite final alcanza **14 grupos de pruebas sintéticas**, incluidos desacuerdo de tag/variante, falta de revisión por variante y mismatch de resource ID/SHA-256. Estos tests verifican los controles del evaluador; no sustituyen datos reales ni una evaluación lingüística.


## DATA-09 — secuencias numéricas literales (P0 / implementación parcial)

**ID:** 2-DATA-09-NUMERIC-SEQUENCES-30-001.

- [x] Implementar extractor propio para ocho bloques decimales explícitos, separadores internos conservadores y offsets UTF-16 exactos.
- [x] Preservar sistemas mezclados, límites, procedencia del snapshot, presupuestos y estados parciales.
- [x] Integrar la salida al observador combinado 0.4.0 y al evaluador gold 0.2.0 como familia numeric-sequence.
- [x] Añadir pruebas sintéticas positivas, negativas, de mezcla, Unicode, presupuesto, 30 códigos declarados y exactitud de spans.
- [x] Documentar API, límites, versión, criterios de evaluación y estado no validado.
- [x] Ejecutar typecheck, build, suite completa y CI 2→3/global sobre el commit 2a891497; workflows #46562843172 y #46562842963 concluyeron success.
- [ ] Incorporar corpus propios/encargados con derechos y anotación gold adjudicada por cada idioma y variante; medir FP/FN/precisión/recobrado/F1 por separado.
- [ ] Ampliar bloques Unicode y convenciones numéricas solo con inventario, procedencia, muestras propias y revisión; no interpretar valores hasta abrir las puertas P0.

**Aceptación:** ningún código o fixture de prueba cuenta como cobertura real. DATA-09 es una subcapacidad parcial y no modifica G-DATA-30, G-EXTRACT-30 ni el bloqueo de interpretación.


## DATA-10 — observación de lotes auténticos (P0)

**ID:** `2-DATA-10-SOURCE-ACQUISITION-BATCH-001`.

- [x] Definir entrada estricta con proyecto, 30 códigos objetivo en tags BCP 47, snapshots y evidencia de procedencia/derechos/privacidad/originalidad/autoría humana/revisión.
- [x] Separar las 97 variantes objetivo y publicar filas `not-received` cuando no exista documento.
- [x] Implementar SHA-256 UTF-8 propio, recalcular el hash del texto canónico y verificar su longitud en bytes.
- [x] Exigir 3 documentos, 3 fuentes, 2 creadores, 2 géneros y tres particiones por variante para habilitar el inicio de anotación gold.
- [x] Evitar que una fuente cruce particiones; excluir el texto del informe y mantener estado parcial por familia/documento/variante.
- [x] Añadir 17 tests de lote y 5 tests del algoritmo SHA-256.
- [ ] Ejecutar typecheck/build/suite y CI Área 2→3/global del paquete 0.12.37.
- [ ] Recibir archivos originales y expedientes privados con derechos aprobados; ejecutar staging/auditoría de Área 1.
- [ ] Enviar los snapshots reales, los tags tomados de los manifiestos y la evidencia verificada al batch; solo después preparar gold independiente y ejecutar DATA-EVAL-30.

**Límite:** fixtures y referencias de test son sintéticas. La función no contacta autores ni crea datos. Sus referencias de derechos/revisión son caller-attested y el SHA del original corresponde a Área 1. DATA-10 no abre ninguna puerta.


## Cierre de CI DATA-10 — commit `eaa533d08be38ed61a743b6d5a1d928de185c9f9`

Validación completada el 2026-12-01 UTC sobre el código DATA-10:
- [Área 2→3, workflow #46565471336](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46565471336): **success**; typecheck/build; Área 2 777/777, Área 3 1152/1152, integración 2→3 15/15; fallos 0, omitidas 0.
- [Matriz global 1→2→3, workflow #46565471194](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46565471194): **success**; typecheck/build de las tres áreas; Área 1 923/923, Área 2 777/777, Área 3 1152/1152, integración global 21/21; fallos 0, omitidas 0.

**Interpretación correcta del resultado:** queda validada la compilación y la suite de software del receptor de lotes. No queda validada la obtención de corpus. Los tests de DATA-10 emplean fixtures sintéticas para verificar el programa y no son corpus reales. El CI no cambia ningún contador de recursos.

**Estado real al cierre:** manifiestos Área 1 con `resources: []` en 30/30; originales aceptados 0/97 variantes; G-DATA-30 0/30; G-EXTRACT-30 integral 0/30; interpretación bloqueada. El avance técnico no debe comunicarse como avance de adquisición.

**Próxima tarea P0:** incorporar material fuente original y autorizado al intake privado de Área 1 y registrar su evidencia real. No crear más extractores ni promover fixtures para hacer subir contadores. Una prueba técnica aprobada no sustituye un recurso de origen.


## DATA-11 — conexión local con recursos staged (P0)

**ID:** `2-DATA-11-AREA1-AREA2-LOCAL-INGESTION-001`.

- [x] Añadir `sha256Bytes(Uint8Array)` a la implementación SHA-256 propia para volver a verificar bytes originales del JSONL.
- [x] Añadir `ingestSourceCorpusJsonlResource`: validar recurso y documentos JSONL, procedencia original, derechos/privacidad, variantes, scripts, particiones, hashes y métricas.
- [x] Crear un CLI local que recorra automáticamente los 30 manifiestos y sus tags objetivo; lea solamente JSONL staged y procese literatura, diálogo y gold.
- [x] Generar recibos y conteos sin devolver texto del manuscrito; separar recurso pending, aprobado y bloqueado.
- [x] Añadir tests del ingestor JSONL, SHA-256 de bytes y recorrido local de manifiestos.
- [x] Documentar comandos de staging de Área 1 y ejecución de Área 2, límites, privacidad y significado de estados.
- [ ] Ejecutar typecheck/build/suite/CI Área 2→3/global del paquete 0.12.38 y corregir cualquier regresión.
- [ ] Ejecutar localmente el comando contra los recursos privados staged; revisar las filas y errores reales sin subir informe/manuscritos a GitHub.
- [ ] Completar las otras once familias de recursos reales por cada variante y luego gold con doble anotación/adjudicación.

**Límite:** solo las tres familias JSONL corpus se procesan en esta primera conexión. Los otros recursos no se cuentan ni se interpretan. El programa no descarga, crea ni traduce corpus.


## PROPIO-02 — Enmienda obligatoria: contenido 100 % original, sin terceros (2026-11-30)

**Decisión del propietario:** no incorporar contenido de terceros bajo ninguna finalidad, incluidos corpus, textos, datos abiertos, dominio público, obras licenciadas, scraping, traducciones ajenas, fixtures, validación, test o evaluación. Solo se admiten textos escritos originalmente dentro del proyecto y con titularidad del proyecto. DATA-10 acepta únicamente `project-created`; DATA-11 únicamente `project-authored`; JSONL solo `rightsBasis: author-owned`. El texto generado por IA debe marcarse como tal y no puede suplantar autoría humana ni corpus empírico. Área 1 aún permite históricamente `project-commissioned` en su CLI; se registra como pendiente de alineación en su área propietaria. Ver `docs/PROPIO_02_CONTENIDO_100_ORIGINAL.md`.

**Código actualizado en esta área:** DATA-10 y DATA-11 rechazan `project-commissioned` y licencias/permisos directos de terceros; se añadieron pruebas negativas específicas. La secuencia no cambia: adquisición propia en 30 idiomas primero, interpretación después.


## DATA-13 — Ingesta de orthography-unicode original (P0)

**API:** ingestSourceOrthographyUnicodeJsonlResource  
**Módulo:** src/source-orthography-unicode-jsonl-ingestion.ts  
**CLI:** scripts/ingest-own-language-data.mjs  
**Estado técnico:** implementado en 0.12.46; CI de Área 2 818/818 aprobadas en commit f3d440f.

El intake verifica los 30 recursos declarados en los manifiestos de Área 1, seis muestras y seis tipos obligatorios por recurso. Valida SHA-256, byteLength, UTF-8, procedencia, idioma/variante base, escritura/dirección, IDs, revisión pending y coincidencia exacta entre texto literal y secuencia de codePoints. El reporte no publica texto, notas, IDs de muestra ni arrays de puntos de código.

Los datos publicados son ejemplos originales asistidos por IA (assistant-generated-original-sample), no corpus humano ni gold. Inventario actual junto con DATA-12: 60 recursos lexicon/1.440 entradas y 30 recursos orthography-unicode/180 muestras. Todos pending-native-speaker-review; 30/97 tags de variante y 2/14 familias. G-DATA-30 y G-EXTRACT-30 siguen 0/30 completas; interpretación bloqueada.

**Pendiente P0:** revisar competentemente todos los borradores, crear recursos originales para las 67 variantes restantes y 12 familias pendientes, recibir corpus literarios/dialogales humanos con procedencia y derechos del proyecto, y validar extracción gold por variante. No convertir fixtures o borradores AI-assisted en corpus humano ni aumentar contadores de aprobación por tests sintéticos.


## DATA-13.1 — auditoría de coherencia de muestra multi-escritura

Se amplía DATA-13 para no limitarse a comprobar la presencia de una etiqueta. El intake analiza la muestra etiquetada `mixed-script-sample` con un clasificador determinista propio y rangos internos acotados para 13 escrituras. Exige como señal mínima reconocible dos escrituras de letras distintas; números, puntuación, marcas y espacios no cuentan como segunda escritura. Si no detecta dos escrituras, registra una advertencia de calidad, conserva el recurso en `pending-review` y no cambia `gateEffect: none`.

La auditoría viva de los 30 recursos ortográficos encuentra 16 advertencias en el snapshot actual: `cs, da, de, en, es, fr, id, it, nl, no, pl, pt, ro, sv, tr, vi`. El reporte solo incluye scripts reconocidos, recuento y código de advertencia; no expone texto, notas, sampleId ni puntos de código. Los otros 14 recursos muestran al menos dos escrituras reconocibles en su muestra mixta. El clasificador es parcial y no equivale a cobertura Unicode completa.


## Cierre CI DATA-13.1 — paquete 0.12.47 (2026-12-01)

Commit de código: [dc5d1c658b6cde326ea87e7ea3055e0a7c167ac5](https://github.com/jmpixelapp-jpg/desarrollo/commit/dc5d1c658b6cde326ea87e7ea3055e0a7c167ac5).

- Workflow Área 2→3 [#46577247197](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46577247197): typecheck/build correcto; Área 2 **821/821**, 0 fallidas; integración real 2→3 **15/15**. El workflow completo queda fallido por 2 pruebas de la suite de Área 3.
- Workflow cruzado [#46577247148](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46577247148): typecheck/build correcto; Área 2 **821/821**, 0 fallidas; integración real 1→2→3 **21/21**. El workflow completo queda fallido por 4 pruebas de Área 1 y 2 de Área 3.
- Resultado atribuible a Área 2: verde en compilación, pruebas e integración; los errores del workflow se encuentran en las suites de otras áreas. No se modificó ninguna ruta fuera de `2/`.
- La auditoría viva confirma 16 advertencias de señal mixta en el snapshot actual, y los tests verifican que las salidas no exponen texto, IDs ni arrays U+.
- Sin cambio de cobertura ni puertas: 30/97 tags en las dos familias estructurales; 2/14 familias; corpus humano literario/dialogal recibido por este intake = 0; G-DATA-30 = 0/30 y G-EXTRACT-30 integral = 0/30. Borradores asistidos por IA siguen pending; interpretación BLOQUEADA.


## Corrección DATA-14.1 — separar el contrato de adquisición del motor legacy (2026-12-01)

La primera implementación DATA-14 amplió `DocumentSnapshot.language` a los 30 códigos. La CI mostró que ese tipo es compartido por extractores de interpretación legacy limitados a es/pt/en/und, lo que produjo errores de compilación al exigir tablas para 30 idiomas. Esa ampliación se corrige en paquete 0.12.54:

- `DocumentSnapshot.language` y `validateDocumentSnapshot` vuelven a permanecer en el contrato legacy `es/pt/en/und`.
- Se introduce `SourceDocumentSnapshot` como tipo separado y explícito para los 30 códigos base.
- `NarrativeSourceSnapshot` y el observador de superficie usan ese tipo específico; su validador de límite de adquisición ya comprueba los 30 códigos declarados.
- La suite viva `source-surface-observations.test.mjs` contiene una muestra por cada uno de los 30 códigos y valida observación de superficie, escritura declarada, preservación literal y capas estructurales.
- Se retira el caso turco de la prueba de `entity-mentions`: ese extractor sigue usando el snapshot legacy y todavía no declara compatibilidad con todos los idiomas. La prueba de case-fold turco permanece en la unidad Unicode propia, separada de la capacidad de interpretación del motor.

Esta corrección habilita **la observación de superficie de fuentes declaradas en los 30 idiomas**, no los extractores semánticos completos. No acredita adquisición de corpus humano, morfología, sintaxis ni interpretación multilingüe. Las puertas G-DATA-30 y G-EXTRACT-30 siguen cerradas.


## DATA-14.1 — resultado CI del contrato separado (commit f0b0395, 2026-12-01)

- Typecheck/build de Áreas 1, 2 y 3: correcto en workflow cruzado.
- Suite de Área 2: **835/835**, 0 fallidas, 0 omitidas.
- Integración real Área 2→3: **15/15**, 0 fallidas.
- Integración cruzada 1→2→3: **21/21**, 0 fallidas.
- Suite Área 3 en los workflows: **1185/1190**, 5 fallidas por validaciones de su catálogo de regiones/variantes (tests 595, 600, 601, 602 y 617).
- Suite Área 1 en flujo cruzado: **934/937**, 3 fallidas en verificación local XML/UCD/hash/licencia (tests 320, 907 y 909).

Los workflows completos siguen en rojo por los fallos de las suites propietarias de Área 1 y Área 3; la compilación, suite e integración de Área 2 quedan verdes. No se modificó ningún archivo fuera de `2/` en DATA-14.1.

**Lectura de cobertura:** el test vivo de la capa de observación de superficie cubre los 30 códigos base, pero esa señal no equivale a corpus humano ni a extracción semántica completa. G-DATA-30 sigue 0/30 y G-EXTRACT-30 sigue 0/30; interpretación BLOQUEADA.


## DATA-15 — Auditoría de expansión léxica no registrada v0.3.0 (P0 de integridad de inventario)

- [x] Validar el índice de Área 1 y los 30 JSONL fuera de manifest.resources.
- [x] Comprobar exactamente 32 filas por idioma, 960 totales, UTF-8 estricto, byteLength, Git blob SHA-1 y SHA-256.
- [x] Mantener etiquetas assistant-generated-original-draft, no-third-party-dataset-used y pending-native-speaker-review.
- [x] Exponer desde DATA-12 solo conceptIds validados para comparar con los léxicos activos, sin exponer palabras.
- [x] Comparar 48 conceptos activos por cada uno de los 30 idiomas; bloquear duplicados y declarar complete solo con 30 comparaciones completas.
- [x] Conectar la auditoría al informe CLI como sección separada, sin promocionar los borradores ni alterar métricas activas.
- [ ] Obtener revisión lingüística competente de las 960 entradas y evidencia por variante antes de proponer su registro/activación coordinada con Área 1.

**Límite:** verificación estructural/de integridad no equivale a validez léxica. Los 960 borradores son asistidos por IA, no corpus humano ni gold. La adquisición narrativa literaria/dialogal sigue sin documentos humanos; no abrir interpretación. Ver docs/DATA_15_UNREGISTERED_LEXICON_DRAFT_AUDIT_0.1.0.md.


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
