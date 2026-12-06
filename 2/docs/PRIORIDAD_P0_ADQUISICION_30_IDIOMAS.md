> **AVISO DE PRECEDENCIA — 2026-12-06:** este documento conserva una prioridad histórica de DATA-30 que asignaba interpretación a Área 2 y la condicionaba a G-DATA-30/G-EXTRACT-30. Esa secuencia queda supersedida por [DESARROLLO_PARALELO_3_AREAS.md](../../DESARROLLO_PARALELO_3_AREAS.md): DATA-30 se ocupa de adquisición/preparación y COMPRENSIÓN-30 desarrolla interpretación en paralelo. Los gates condicionan aceptación e integración dependiente, no el inicio o continuidad del desarrollo independiente. Las cifras de cobertura que siguen son snapshots de sus fechas.

> **MANDATO VIGENTE DEL PROPIETARIO — 2026-12-02:** no esperar ni depender de corpus humano certificado. El proyecto debe crear por sí mismo los escritos originales en los 30 idiomas y utilizarlos para desarrollar, alimentar, preparar y probar el recorrido DATA-30. Todo escrito se marca con su procedencia real de creación asistida por IA; jamás se presenta como humano o gold. La ausencia de certificación humana NO bloquea la producción, el almacenamiento ni el procesamiento técnico de estos datos originales. Los contadores que representan evidencia humana/gold mantienen su significado y no se elevan falsamente. Prioridad diaria: crear más escritos originales independientes por idioma y ejecutar el procesamiento real sobre ellos.

**DATA-91 japonés validado:** ocho candidatos minados en 40 escritos (`ja`/`ja-JP`, 29 train / 11 holdout); código 0.6.8. En 1.940 documentos completos, `ja` bajó 3.193→2.943 grafemas desconocidos (−250; 646,88→596,23/1.000); tramos 1.056→1.045. CI [47003171217](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47003171217) y [47003171281](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47003171281), Área 2 1.073/1.073, Área 3 2.243/2.243, integración 16/16. Ficha `docs/DATA_91_JAPANESE_RESIDUAL_LEXICON_CANDIDATES.md`. Corpus no gold; no cambia gates.

**DATA-92 — cobertura de muestra del handler DAG confirmada:** los 97 escritos del suplemento (30 idiomas y 97 tags) atravesaron `source-surface-acquisition` en siete lotes acotados; CI [47005849456](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47005849456) y workflow conjunto [47005849381](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47005849381), ambos success: Área 2 1.078/1.078, Área 3 2.243/2.243 e integración 16/16. Se comprobaron perfiles, grafemas, estructura, unidades, citas, números, puntuación, spans exactos y reconstrucción total, sin mismatch. Cobertura por muestra; no se modifica RUNTIME-30 ni G-EXTRACT-30, que mantienen criterios globales propios. Ficha `docs/DATA_92_ORIGINAL_DIARY_SUPPLEMENT_30_LANGUAGES.md`.

**Continuidad activa DATA-89 — chino validado:** 35 candidatos provisionales derivados de 180 escritos en nueve tags (148 train / 32 holdout); código 0.6.6, CI success, Área 2 1.067/1.067, Área 3 2.243/2.243 e integración 16/16. En 1.940 escritos completos, `zh` bajó 15.252→13.486 grafemas desconocidos (−1.766; 817,49→722,84/1.000); tramos 2.288→2.591. Global 22.432 desconocidos, 4.311 tramos. Ficha `docs/DATA_89_CHINESE_PROVISIONAL_LEXICON_CANDIDATES.md`. Los escritos son asistidos por IA, no humanos/gold. No cambia ningún gate ni abre interpretación.

**Estado vigente DATA-88 — tailandés medido y CI confirmada:** cinco candidatos (`ตรวจ`, `เวลา`, `บันทึก`, `เอกสาร`, `ข้อมูล`) minados en 40 escritos propios `th`/`th-TH` (32 train / 8 holdout FNV-1a). Código `source-text-units.ts` 0.6.5; tres regresiones unitarias/DAG pasan. En la adquisición de 1.940/1.940 documentos completos, `th` bajó de 6.177 a 5.753 grafemas desconocidos (−424; 819,99→763,71/1.000); los tramos pasaron 622→664. Global: 24.622→24.198 grafemas desconocidos y 3.966→4.008 tramos. CI [Área 2→3 47001626089](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47001626089) y [cross-area 47001626254](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47001626254), ambos success: Área 2 1.064/1.064, Área 3 2.243/2.243, integración 16/16. Los textos son originales asistidos por IA; no humanos ni gold. No cambia ningún gate ni habilita interpretación.

---

# PRIORIDAD P0 — OBTENER DATA EN LOS 30 IDIOMAS ANTES DE INTERPRETARLA

**Área propietaria:** Carpeta 2 — Inteligencia narrativa y base de conocimiento.  
**ID estable:** 2-MULTI-30-DATA-FIRST-01.  
**Estado:** ACTIVA / BLOQUEANTE.  
**Orden del usuario:** primero garantizar la obtención de datos en los 30 idiomas; después pasar a interpretar correctamente esos datos en los mismos 30 idiomas.

## ORDEN PRIORITARIA DEL PROPIETARIO — HACER QUE EL PROGRAMA TRABAJE DE VERDAD EN LOS 30 IDIOMAS

El propietario ordenó expresamente: **«quiero que sumes los 30 idiomas de verdad de forma tangible, que realmente el programa trabaje con los 30 idiomas»**. Esta orden tiene prioridad diaria sobre tareas secundarias.

La prioridad inmediata de Área 2 es construir capacidades ejecutables e integradas para procesar entradas reales en cada idioma, no seguir aumentando principalmente auditorías de intake, metadatos, versionados, plantillas o documentación auxiliar. Debe cumplirse el mandato técnico definido en `docs/PRIORIDAD_REAL_INCLUSION_FUNCIONAL_30_IDIOMAS.md`.

Se introduce el contador de ingeniería **RUNTIME-30**, separado de G-DATA-30 y G-EXTRACT-30:
- RUNTIME-30 solo suma un idioma si existe un recorrido integrado del programa que procesa texto de ese idioma y obtiene las señales de superficie/estructura/unidades pertinentes, con reglas y pruebas específicas, trazabilidad UTF-16, manejo de Unicode y omisiones explícitas.
- La mera aceptación del código, un perfil, manifest, fixture, función aislada o lista de idiomas no suma.
- Corte de esta directriz: **RUNTIME-30 = 0/30 aceptados**. Inglés, español y portugués tienen prototipos parciales; no están aceptados como operativos completos.
- G-DATA-30 y G-EXTRACT-30 permanecen en sus contadores propios y no se modifican por llegar a RUNTIME-30. La validación empírica completa y la interpretación conservan sus puertas independientes.

En cada sesión de «continúa», seleccionar la siguiente brecha funcional de uno o varios idiomas, implementar el recorrido real, añadir pruebas individuales e integración, ejecutar CI si está disponible y actualizar la matriz/contador. No dedicar una tanda completa a auditorías auxiliares salvo que un defecto bloquee la operación real. No esperar ni depender de corpus externo para la adquisición DATA-30: los escritos del corpus principal, reglas, recursos funcionales y código son originales del proyecto. Se mantiene la excepción autorizada DATA-78: texto externo con licencia verificada solo para entrenamiento auxiliar en `2/.private-training-corpus/`, aislado y no reutilizable como DATA-30, QA, gold ni contenido del producto. Los fixtures técnicos propios solo comprueban comportamiento y nunca cuentan como corpus/gold.

## Regla transversal del propietario — capacidades de desarrollo propio

La adquisición DATA-30 y todo el contenido incorporado al producto serán 100 % originales y creados dentro del proyecto; no se incorporarán escritos de terceros como corpus principal, ejemplos, QA o gold. Cada documento principal declarará creación propia y titularidad del proyecto, con procedencia IA/no gold cuando corresponda. **Excepción separada DATA-78, autorizada el 2026-12-02:** se admite texto externo con licencia verificada únicamente en `2/.private-training-corpus/` para entrenamiento de perfiles auxiliares privados; nunca se mezcla con DATA-30, QA, gold o contenido distribuido del producto. Los extractores, segmentadores, reglas, perfiles, importador y entrenador son código propio, sin delegar capacidades a software, modelos preentrenados, APIs o servicios externos. Consultar `docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md`. La regla no altera el orden P0: primero adquisición original 30/30 y después interpretación.

## 1. Regla que debe seguir cada nueva sesión

Cuando se trabaje en 2/, leer este documento antes de seleccionar una tarea. No invertir el orden:

1. **FASE 1 — OBTENCIÓN:** adquirir y recuperar datos del texto fuente en los 30 idiomas, conservando forma literal, estructura, variantes, evidencias, offsets, procedencia, cobertura y omisiones. Esta es la prioridad P0 actual.
2. **PUERTA DE ADQUISICIÓN 30/30:** demostrar con datos, corpus, métricas, pruebas y CI que la obtención funciona en cada uno de los 30 idiomas. No usar promedios para ocultar un idioma pendiente.
3. **FASE 2 — INTERPRETACIÓN:** solo cuando la puerta 30/30 esté superada, interpretar lingüística y narrativamente los datos obtenidos en esos mismos 30 idiomas.

Un idioma aceptado por un contrato, un locale registrado, un detector, un perfil metadata-only, Intl.Segmenter, un diccionario o fixtures sintéticos no demuestra que la aplicación obtenga sus datos correctamente. Tampoco la cobertura parcial de tres idiomas permite declarar cobertura 30/30.

## 2. Lista canónica solicitada por el usuario

Se mantiene este orden y estos nombres. Los códigos son identificadores técnicos base; las fichas deben declarar locales BCP 47 y variantes probadas.

| N.º | Código | Idioma |
|---:|---|---|
| 1 | en | Inglés |
| 2 | zh | Chino mandarín |
| 3 | es | Español |
| 4 | fr | Francés |
| 5 | de | Alemán |
| 6 | ru | Ruso |
| 7 | ja | Japonés |
| 8 | pt | Portugués |
| 9 | it | Italiano |
| 10 | ar | Árabe |
| 11 | ko | Coreano |
| 12 | nl | Neerlandés (holandés) |
| 13 | hi | Hindi |
| 14 | bn | Bengalí |
| 15 | ur | Urdu |
| 16 | tr | Turco |
| 17 | pl | Polaco |
| 18 | sv | Sueco |
| 19 | fa | Persa (farsi) |
| 20 | id | Indonesio |
| 21 | vi | Vietnamita |
| 22 | el | Griego |
| 23 | he | Hebreo |
| 24 | uk | Ucraniano |
| 25 | ro | Rumano |
| 26 | cs | Checo |
| 27 | th | Tailandés |
| 28 | da | Danés |
| 29 | no | Noruego |
| 30 | ta | Tamil |

## 3. Dos dependencias distintas: recursos lingüísticos y datos extraídos

Para evitar confusiones, el trabajo tiene dos entregables complementarios:

**A. Paquetes de recursos lingüísticos (responsabilidad principal de Área 1).** Diccionarios, lemas, paradigmas morfológicos, corpus y gold anotados, referencias de segmentación/sintaxis, convenciones ortográficas, variantes, datos de escritura y otros recursos necesarios. Deben tener fuente, versión, licencia, checksum, cobertura, privacidad y disponibilidad local/offline. Área 2 debe registrar qué recursos consume y su compatibilidad. La puerta maestra de Área 1 se denomina G-DATA-30.

**B. Datos obtenidos del manuscrito (responsabilidad de Área 2).** Al procesar un libro en cada idioma, Área 2 debe recuperar las señales observables descritas en la sección siguiente, preservando su origen. La disponibilidad de recursos de Área 1 es una dependencia; no sustituye la prueba de que Área 2 efectivamente extrae datos del libro. La puerta propia de esta área se denomina G-EXTRACT-30.

**La interpretación de Área 2 queda bloqueada hasta que estén superadas ambas puertas:** G-DATA-30 para los paquetes de recursos requeridos y G-EXTRACT-30 para la extracción real de señales en 30/30 idiomas. Cualquier excepción debe quedar aprobada y no puede ocultar una familia de datos que no se obtuvo.

## 4. Qué datos debe obtener Área 2 en cada idioma

El objetivo es obtener señales textuales y estructurales, todavía no decidir su significado narrativo. Como mínimo:

1. **Cobertura de fuente:** documentos, capítulos, secciones, bloques, párrafos, líneas, oraciones y orden de lectura recibidos del libro canónico; recuentos esperados, procesados, duplicados, omitidos e ilegibles.
2. **Idioma y escritura:** idioma, locale/variante, escritura/script, dirección, mezcla de idiomas, confianza, regiones no clasificadas y razones de abstención.
3. **Unidades textuales:** límites de grafema, palabra o unidad léxica pertinente, token, segmento, expresión multipalabra, puntuación y caracteres combinantes, sin alterar el original.
4. **Información léxica:** forma de superficie, candidatos de lema, categoría/POS, frecuencia o recurso de origen si existe, expresiones, locuciones y alternativas.
5. **Información morfológica:** flexión, derivación, rasgos gramaticales y segmentación morfológica que el recurso pueda sostener; señalar falta de cobertura.
6. **Estructuras lingüísticas candidatas:** límites de frase/cláusula, constituyentes/dependencias cuando exista analizador, orden, marcadores y alternativas; guardar errores y abstenciones.
7. **Menciones:** cadenas de nombres propios, nombres comunes, nominales, pronombres, vocativos, descripciones, grupos, instituciones, animales, objetos y lugares, como spans/candidatos sin resolver identidad.
8. **Diálogo y discurso:** límites de citas, turnos visibles, marcadores de habla/pensamiento, verbos de habla, atribución explícita y señales de discurso indirecto; no decidir aún quién es el hablante si no está explícito.
9. **Acciones y eventos observables:** verbos/predicados, perífrasis, nominalizaciones, marcadores de acción/cambio y candidatos de participantes; no confirmar todavía eventos ni roles semánticos.
10. **Tiempo y espacio:** fechas, horas, duraciones, expresiones deícticas, topónimos, direcciones y relaciones espaciales como spans/candidatos sin construir cronología o mapa narrativo definitivo.
11. **Discurso y perspectiva:** negación, modalidad, aspecto, evidencialidad, condición, duda, rumor, cita, atribución, intensidad y marcadores de perspectiva disponibles en cada idioma.
12. **Evidencia y procedencia:** fragmento literal, offsets UTF-16 absolutos del snapshot original, proyecto/documento/revisión, bloque/página/segmento, idioma/variante, recurso/algoritmo/versión y configuración.
13. **Cobertura y omisiones:** señales no buscadas, módulos no ejecutados, variantes no cubiertas, falta de recurso, ambigüedad, errores, truncamiento y límites de presupuesto. Una omisión nunca se convierte en «no existe».

Los dominios específicos deben ampliarse cuando la auditoría de módulos o los corpus demuestren señales adicionales. No limitar el alcance a los ejemplos anteriores.

## 5. Límite entre obtención e interpretación

En la Fase 1 se recopilan formas, spans, marcadores, alternativas y estructuras candidatas. **No** se resuelve definitivamente:

- si dos menciones corresponden a la misma persona/entidad;
- la correferencia pronominal, nominal, descriptiva o elíptica;
- los roles semánticos agente/paciente/beneficiario u otras asignaciones no expresas;
- si una coocurrencia constituye un evento confirmado;
- causalidad, intención, conocimiento, creencias, engaño, canon o contradicción narrativa;
- una cronología consolidada o un estado verdadero del mundo narrativo.

Estas operaciones pertenecen a la Fase 2. Obtener un dato no equivale a interpretarlo; interpretar no equivale a confirmar canon.

## 6. Fichas, recursos, corpus y pruebas por idioma

Por cada código base y variante objetivo se deberá mantener docs/languages/{code}.md en Área 2. Debe indicar:

- BCP 47, script ISO 15924, dirección, variantes, regiones y mezcla de idiomas probada;
- qué recursos externos de Área 1 consume, IDs/versiones/checksums/licencias y compatibilidad;
- familias de señales que obtiene y cuáles aún no obtiene;
- módulos/algoritmos, configuración, límites, dependencias y presupuestos;
- corpus legalmente utilizable, versión, particiones, etiquetas gold y revisión lingüística;
- fixtures positivos, negativos, ambiguos, dialectales, adversariales, Unicode y texto mixto;
- precisión, recall/cobertura, F1 cuando aplique, exactitud de límites/spans, errores Unicode, falsos positivos/negativos y abstención;
- omisiones, limitaciones, incidencias, commit, versión de código/recursos y resultados de CI.

No crear 30 fichas con metadatos vacíos para aparentar avance. La ficha puede existir en estado pendiente, pero el estado validado requiere evidencia real.

## 7. Puerta G-EXTRACT-30 — aceptación global de obtención de datos en Área 2

Se abre únicamente cuando los 30 idiomas, sin excepción, cumplan:

1. Entrada de libro/documento y cobertura estructural verificadas para los formatos comprometidos.
2. Perfil/variante/escritura/dirección y recursos requeridos identificados y compatibles.
3. Extracción funcional de las familias de señales acordadas para ese idioma, con salidas reales derivadas de texto fuente, no solo fixtures.
4. Fragmentos y offsets UTF-16 exactos comprobados contra el snapshot original; Unicode y segmentación apropiados a la escritura.
5. Corpus de evaluación legal y representativo, con anotación/gold revisada para las señales evaluadas y sin fuga entre particiones.
6. Métricas por familia de señales, variante y corpus; umbrales acordados antes de validar. No se define un umbral universal ni se promedian idiomas.
7. Pruebas positivas, negativas, ambiguas, dialectales, de mezcla de idiomas, Unicode, límites, regresión y libros extensos.
8. Typecheck, build, suite e integración/reproducibilidad aprobados en el mismo snapshot de código y recursos.
9. Informe de cobertura y omisiones: todo lo no obtenido queda declarado; no se presenta como completo ni como ausencia narrativa.

**Criterio global:** 30/30 idiomas con adquisición validada por familia de datos y variantes acordadas. Un resultado 29/30 mantiene cerrada la puerta. La garantía se refiere a los dominios, formatos, variantes y corpus definidos y medidos; no promete detectar infaliblemente toda expresión posible en cualquier libro.

## 8. Fase 2 — interpretación correcta de los 30 idiomas (bloqueada)

Solo después de G-DATA-30 y G-EXTRACT-30, abordar por idioma:

- resolución de entidades, alias, homónimos y coreferencia;
- interpretación gramatical, sintáctica y semántica;
- hablantes, destinatarios, narrador, pensamiento y discurso indirecto;
- roles de participantes y clasificación/vinculación de acciones, eventos y relaciones;
- estados, cambios, posesión, tiempo, intervalos, simultaneidad, espacio y causalidad;
- conocimiento, creencias, dudas, secretos, revelaciones, intención y perspectiva;
- contradicciones, continuidad y grafo narrativo versionado.

Cada capacidad necesitará corpus anotados y evaluación independiente por idioma/variante. La extracción correcta no prueba interpretación correcta.

## 9. Próxima secuencia concreta de trabajo

**Precedencia vigente:** aplicar primero el mandato funcional RUNTIME-30 descrito al inicio de este documento y en `PRIORIDAD_REAL_INCLUSION_FUNCIONAL_30_IDIOMAS.md`. La secuencia de implementación debe maximizar idiomas que ya procesan entradas reales; no sustituirla por nuevas auditorías auxiliares.

1. Auditar código, extractores, handlers, registro, adaptadores y capacidades anfitrionas; mapear qué señales recupera cada módulo, en qué idiomas, con qué recursos y qué pruebas.
2. Construir matriz de brechas idioma × variante × familia de datos × formato × módulo × recurso × corpus × métrica.
3. Coordinar con Área 1 el consumo de paquetes G-DATA-30; registrar IDs, versiones, licencias y lagunas. No duplicar OCR, decodificación o adquisición de recursos que pertenecen a Área 1.
4. Definir el contrato interno de dato obtenido: texto literal/span, tipo de señal, idioma/variante, proyecto/documento/revisión, offsets, procedencia, estado, confianza calibrada si existe y omisiones.
5. Implementar y medir extractores de adquisición para cubrir progresivamente los 30 idiomas, priorizando brechas demostradas: CJK, tailandés, RTL (árabe/urdu/persa/hebreo), scripts índicos, morfología rica, diacríticos y texto mixto.
6. Superar G-EXTRACT-30 con evidencia 30/30.
7. Solo entonces reordenar el backlog para la interpretación de la Fase 2.

## 10. Qué no debe desplazar esta prioridad

Mientras las puertas de adquisición estén cerradas, no priorizar nuevas familias de interpretación del grafo, causalidad, conocimiento, contradicciones, análisis de trama, resolución avanzada de identidad ni traducción literaria. Se conservan documentadas como trabajo posterior. Sí se corrigen defectos de build, evidencia, seguridad, integración o regresión que impidan obtener y verificar datos.

Los 870 pares direccionales de traducción son una matriz distinta y posterior; no demuestran adquisición de datos ni desbloquean la interpretación narrativa.

## 11. Estado inicial honesto

A la fecha de esta decisión, Área 2 no ha demostrado adquisición integral en ningún idioma: **G-EXTRACT-30 = 0/30 validados integralmente**. Hay prototipos/patrones experimentales parciales en inglés, español y portugués; no equivalen a soporte integral de esos idiomas. Los otros 27 no tienen adquisición integral demostrada en esta área. El estado global de recursos de Área 1 debe verificarse en su directriz maestra G-DATA-30; no se debe asumir que está superada. La Fase 2 permanece **BLOQUEADA** hasta que ambas puertas se abran.


## 12. Dependencias y hallazgos inter-áreas confirmados

### 12.1 Recursos lingüísticos de Área 1 — G-DATA-30

El inventario de fuentes de Área 1 se encuentra en 1/docs/INVENTARIO_FUENTES_DATOS_30_IDIOMAS.md. Identifica fuentes candidatas —Universal Dependencies 2.19, Unicode CLDR 49, Open Multilingual Wordnet, OPUS-100 y Mozilla Common Voice— y una ruta de creación propia/encargada. **Son fuentes candidatas, no recursos ya incorporados.** El propio inventario declara 0/30 paquetes completos, ninguno descargado/incorporado en esa fase y revisión de licencia pendiente por recurso/treebank. La presencia de treebanks candidatos en los 30 idiomas no autoriza a marcarlos como adquiridos ni a asumir derechos sobre sus textos.

Antes de consumir un recurso, Área 2 debe registrar su resourceId, idioma/variante, familia, versión, licencia/permiso, origen, checksum, tamaño, formato, cobertura y limitaciones. No copiar recursos externos ni datos de corpus dentro de 2/ sin coordinación y permiso documentado.

### 12.2 Integración de Área 3 — no confundir snapshot con extracción narrativa

Área 3 agregó una prueba E2E de snapshot para los 30 códigos base, usando un TXT UTF-8 y el lector/modelo canónico, pero su registro indica que la E2E quedó pendiente de ejecución por el fallo de compilación del sobre de grafo de Área 2. Incluso cuando esa prueba pase, demostrará la preservación/consumo del snapshot en ese recorrido; **no** demostrará que Área 2 haya extraído DATA-01…DATA-12 ni superado G-EXTRACT-30.

### 12.3 Bloqueo de formato que afecta adquisición

Área 3 documentó que el lector de Área 1 reconoce UTF-32LE/BE, pero el modelo canónico y el adaptador de documento de Área 2 todavía no completan ese recorrido. Área 2 debe auditar y coordinar la ampliación de sus tipos/validadores, offsets UTF-16 y BOM de 4 bytes con Área 1. No declarar UTF-32 compatible hasta que el flujo Reader → modelo canónico → adaptador Área 2 → snapshot/consumidor pase pruebas con caracteres suplementarios, combinantes, CJK y RTL. Registrar el bloqueo sin modificar las carpetas ajenas.

## 13. Estado de puertas al registrar esta actualización

- G-DATA-30 (Área 1): **0/30 paquetes completos acreditados** según el inventario de fuentes; candidatos localizados no equivalen a paquetes adquiridos o licenciados.
- G-EXTRACT-30 (Área 2): **0/30 idiomas con adquisición integral de señales validada**. Prototipos experimentales parciales en EN/ES/PT.
- Fase 2 de interpretación de Área 2: **BLOQUEADA**.
- E2E de snapshots de Área 3: añadida y pendiente de ejecución en la CI afectada; aun aprobada, no abre G-EXTRACT-30.

La próxima sesión de Área 2 debe comenzar por la auditoría de cobertura real y recursos, atender los bloqueos de entrada que impidan adquirir datos y después implementar extracción medible. No iniciar nuevas familias de interpretación.


## 14. Primer extractor propio de superficie DATA-02/03 — 2026-11-30

Se añadió `src/source-surface-observations.ts` 0.1.0 como primer paso de adquisición propia para los 30 códigos declarados. Recupera puntos de código, fragmentos literales, offsets UTF-16, escritura/categoría/dirección aproximadas, tramos y contadores con presupuestos. La API está exportada desde `src/index.ts`; ocho grupos de pruebas sintéticas propios cubren una muestra por cada código y casos Unicode/RTL/límites.

**No es validación integral 30/30:** no detecta idioma ni variante, no segmenta grafemas/palabras, no obtiene lemas/POS/morfología/sintaxis y no ha sido evaluado con corpus gold reales por idioma. G-DATA-30 continúa 0/30 y G-EXTRACT-30 continúa 0/30 integralmente validado. La Fase 2 sigue bloqueada. Ficha técnica: `docs/SOURCE_SURFACE_OBSERVATIONS-0.1.0.md`.

La auditoría de propiedad OWN-02-01 se registró parcialmente cerrada en `docs/AUDITORIA_PROPIEDAD_Y_RECURSOS_OWN-02-01.md`. Los módulos inspeccionados no muestran delegación a paquetes/servicios externos, pero el árbol transitivo, la procedencia de tablas embebidas y la sustitución de APIs Unicode del runtime por algoritmos propios siguen pendientes (OWN-02-02).


## 15. Segmentación propia de grafemas DATA-02 — 2026-11-30

Se incorporó `src/grapheme-segmentation.ts` 0.1.0, con tablas internas y reglas seleccionadas de límites de grafema. Conserva superficie literal y offsets UTF-16; cubre inicialmente marcas combinantes, CR/LF, Hangul, ZWJ/emoji, pares de indicadores regionales y conjunciones Indic seleccionadas. La API se integra en `observeNarrativeSourceSurface`, que devuelve tanto puntos de código como clusters de grafema.

**Estado:** IMPLEMENTACIÓN PARCIAL; no equivale a UAX #29 completo ni cubre todo Unicode. Incluye doce grupos de pruebas sintéticas, una muestra por cada uno de los 30 códigos, sin corpus gold auténtico. La operación admite los 30 códigos declarados, pero no demuestra soporte real validado por idioma o variante.

La auditoría de Área 1 más reciente inspeccionó las plantillas propias de los 30 idiomas: cada manifiesto revisado conserva `resources: []`; su README declara expresamente 0/30 paquetes completos. Por tanto, G-DATA-30 permanece 0/30. G-EXTRACT-30 sigue 0/30 integral, aunque ya existan extractores parciales. La interpretación sigue BLOQUEADA hasta superar ambas puertas 30/30.

Ficha: `docs/GRAPHEME_SEGMENTATION-0.1.0.md`. Próximo trabajo: ampliar propiedades/rangos propios, segmentación de palabras, corpus originales propios por variante, revisión humana, métricas y regresión.


## 16. Estructura superficial DATA-01 — 2026-11-30

Se añadió `src/source-structure-observations.ts` 0.1.0. Recupera líneas, saltos, párrafos, líneas vacías y candidatos de segmento por puntuación (incluyendo signos terminales de varias escrituras) con spans UTF-16 y preservación literal. Se integra en `observeNarrativeSourceSurface`, que ahora reúne estructura, puntos de código y grafemas.

La puntuación produce candidatos, no oraciones confirmadas. No se resuelven abreviaturas, cláusulas, hablantes ni sintaxis. Los tests son sintéticos y no cuentan como corpus gold. G-DATA-30 y G-EXTRACT-30 continúan 0/30 integral; interpretación bloqueada.

Ficha técnica: `docs/SOURCE_STRUCTURE_OBSERVATIONS-0.1.0.md`.


## 17. Unidades textuales DATA-03 — 2026-11-30

Se incorporó `src/source-text-units.ts` 0.1.0, como capa propia integrada en `observeNarrativeSourceSurface`. Extrae unidades ortográficas delimitadas por espacios/puntuación, candidatos de sílaba para vietnamita, unidades eojeol candidatas para coreano y coincidencias de un léxico interno provisional para zh/ja/th. Las secuencias sin coincidencia se conservan completas como `unresolved-script-run`; no se inventan fronteras.

El resultado conserva el span literal, offsets UTF-16, documento/revisión, estrategia, base de segmentación, límites, advertencias y omisiones. Las coincidencias son candidatos, no palabras confirmadas. El léxico inicial CJK/Thai es pequeño y requiere procedencia/revisión/medición. Los fixtures de los 30 códigos no cuentan como corpus gold.

G-DATA-30 y G-EXTRACT-30 siguen sujetos a evidencia real 30/30; esta subcapacidad no cambia sus estados. Ficha: `docs/SOURCE_TEXT_UNITS-0.1.0.md`.


## 15. DATA-08 — observación propia de límites de cita (2026-11-30)

Se incorpora `src/source-quote-observations.ts` 0.1.0 para adquirir delimitadores y spans literales de cita desde el snapshot fuente. Conserva offsets UTF-16, contenido, estilo tipográfico, anidamiento, aperturas incompletas y cierres huérfanos; los presupuestos producen estado parcial y rango pendiente. La API pública es `observeNarrativeQuoteBoundaries`.

La primera implementación cubre un subconjunto explícito de comillas ASCII/fullwidth, curvas, guillemets, japonesas y una regla inicial de guillemets invertidos para el código declarado `da`. El catálogo es parcial y no detecta locale/variante. No confirma que un span sea diálogo, pensamiento o cita editorial; tampoco resuelve hablantes, destinatarios ni turnos.

Se añadieron diez grupos de pruebas técnicas con fixtures sintéticas, incluyendo una muestra por cada código base, anidamiento, UTF-16 suplementario, límites y casos ambiguos. **No son corpus gold ni validación lingüística real.** Se documentan requisitos pendientes de corpus originales, revisión competente y métricas en `docs/SOURCE_QUOTE_BOUNDARIES-0.1.0.md`.

**Estado de puertas:** G-DATA-30 0/30; G-EXTRACT-30 0/30 integral validado; DATA-08 sin validación 30/30; interpretación BLOQUEADA. La nueva subcapacidad no cambia ningún estado global.


## 16. Integración DATA-08 con el observador principal — 0.3.0 (2026-11-30)

El productor `observeNarrativeQuoteBoundaries` se expone ahora como `quoteBoundaries` dentro de `observeNarrativeSourceSurface`. Se conserva también su API independiente. El agregado incorpora estado parcial, offset UTF-16 pendiente y advertencias de citas a las cuatro capas anteriores. Se sube a observador 0.3.0 y paquete 0.12.34.

Se añaden dos pruebas de integración de la señal combinada: anidamiento preservado y parcialidad conjunta. No se ha evaluado calidad con corpus gold ni revisores por variante; el cambio mejora disponibilidad técnica, no cobertura lingüística demostrada. G-DATA-30 y G-EXTRACT-30 siguen 0/30.


## 17. DATA-INT-30 — contrato compartido y ejecución canónica 30/30 (2026-12-01)

La auditoría de Área 2 verificó el límite actual `EngineLanguage = "es" | "pt" | "en" | "und"`. Aunque el observador directo admite 30 códigos locales, no puede considerarse integrado en el camino canónico de documentos ni en el DAG porque no hay descriptor ni handler registrado. Una función local no convierte la entrada compartida en multilingüe.

Se documentó una propuesta coordinada en `docs/PROPUESTA_CONTRATO_ENTRADA_30_IDIOMAS.md`: versión mayor del contrato, 30 códigos + `und`, tag BCP 47 explícito para variantes, actualización de las copias de las tres áreas, migración de adaptadores/consumidores, registry, handler, artefacto y CI cruzada. No se modificaron unilateralmente las otras carpetas.

### Verificación CI del observador integrado 0.3.0 / paquete 0.12.34

Commit: `d5f70936521b78e61b24a5f8e912c1e2355dba2e`.

- [CI global #46556755637](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46556755637): success; typecheck/build 1/2/3; 892 pruebas de Área 1, 727 de Área 2, 1130 de Área 3 e integración global 21.
- [Integración Área 2→3 #46556755625](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46556755625): success; typecheck/build; 727 de Área 2, 1130 de Área 3 e integración 15.

**No es validación gold 30/30:** las pruebas nuevas son sintéticas; G-DATA-30 = 0/30 y G-EXTRACT-30 = 0/30 integral. Interpretación BLOQUEADA.


## 18. DATA-EVAL-30 — evaluador propio de adquisición con gold 0.1.0 (2026-11-30)

Se añadió `evaluateSourceAcquisitionGold` en `src/source-acquisition-gold-evaluation.ts`. La API compara el observador de superficie con anotaciones gold aprobadas, solo sobre partición test separada. Requiere corpus creado/encargado con derechos, procedencia, autoría, al menos tres documentos, dos fuentes independientes y dos géneros, más dos revisores y adjudicación. Cada familia debe tener cobertura explícita por documento; una ausencia exige adjudicación como vacío.

La salida mide spans y etiquetas exactas, offsets UTF-16, TP/FP/FN, precisión, recobrado y F1 por idioma/tag BCP 47/familia. No promedia entre lenguas y no incluye manuscrito. Un límite agotado produce estado parcial. `measured` no significa `validated`, no define umbrales y no abre G-EXTRACT-30.

Se añadieron diez grupos de pruebas sintéticas. **No se ha evaluado ningún corpus real con este módulo.** La revisión de los 30 manifiestos de Área 1 en el mismo HEAD muestra `resources: []` para todos; G-DATA-30 0/30 y G-EXTRACT-30 0/30 integral. La Fase 2 sigue BLOQUEADA. Ficha: `docs/SOURCE_ACQUISITION_GOLD_EVALUATION-0.1.0.md`.


### Control adicional de variante en DATA-EVAL-30

El snapshot de evaluación debe declarar `languageTag` y coincidir con el tag de variante del manifiesto gold. El corpus debe cumplir mínimos de tamaño, fuentes y géneros dentro de cada variante por separado. Esta política no permite que un volumen alto de `es-ES` compense una muestra insuficiente de `es-MX`, ni que se midan ambas como una sola. La suite final contiene 12 grupos sintéticos; G-DATA-30 y G-EXTRACT-30 siguen 0/30.


## Enmienda DATA-EVAL-30 — trazabilidad del archivo y revisión por variante

La versión de código final 0.1.0 añade dos controles obligatorios:

1. Cada documento del manifiesto gold debe identificar `sourceResourceId` y `sourceSha256` (64 caracteres hexadecimales) del recurso binario original auditado por Área 1. Cada snapshot test debe traer los mismos valores y ambos deben coincidir con el manifiesto. El evaluador no recalcula ni autentica el hash; el SHA-256 debe provenir del intake/auditor de Área 1.
2. La revisión del gold deja de ser global: el manifiesto incluye un registro de revisión por cada tag BCP 47. Cada registro requiere dos referencias distintas de revisores, fecha, evidencia y adjudicación. Una variante sin su propia revisión se rechaza. La competencia de los revisores y la autenticidad de contratos son referencias caller-attested.

La suite final alcanza **14 grupos de pruebas sintéticas**, incluidos desacuerdo de tag/variante, falta de revisión por variante y mismatch de resource ID/SHA-256. Estos tests verifican los controles del evaluador; no sustituyen datos reales ni una evaluación lingüística.


## 19. DATA-09 — adquisición de secuencias numéricas literales (2026-11-30)

Se añadió el extractor propio observeNarrativeNumericSequences en src/source-numeric-observations.ts 0.1.0 y se integró en observeNarrativeSourceSurface 0.4.0. Recupera spans candidatos de dígitos y separadores internos conservadores de ocho bloques explícitos: ASCII, árabe-índico, árabe-índico extendido, devanagari, bengalí, tamil, tailandés y ancho completo. Conserva sistemas mezclados, superficie y offsets UTF-16 exactos; un presupuesto agotado queda visible como partial.

El evaluador gold se amplía a 14 familias en 0.2.0 y calcula numeric-sequence por variante con coincidencia estricta de documento/etiqueta/span. Los tests nuevos son sintéticos. No se ha incorporado ni evaluado corpus auténtico para esta familia.

**Límite:** ocho bloques no equivalen a todos los dígitos Unicode, a cobertura por lengua/variante ni a interpretación numérica. No se interpretan fechas, horas, edades, cantidades, medidas ni importes.

**Puertas sin cambio:** G-DATA-30 0/30; G-EXTRACT-30 0/30 integral validado; Fase 2 BLOQUEADA. Próximo paso: corpus propio/encargado con derechos y gold revisado por idioma y variante; extender recursos/algoritmos desde brechas medidas, sin promover fixtures a cobertura real.



### Cierre de validación CI — DATA-09 / paquete 0.12.36

Commit validado: [2a89149714732656038989e309433f241b827146](https://github.com/jmpixelapp-jpg/desarrollo/commit/2a89149714732656038989e309433f241b827146).

- [x] Integración Área 2→3: [workflow #46562843172](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46562843172), **success**. Typecheck/build de Áreas 2 y 3, suites de ambas áreas e integración real 2→3 completadas.
- [x] Matriz global 1→2→3: [workflow #46562842963](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46562842963), **success**. Typecheck/build de las tres áreas, suites de Áreas 1/2/3 e integración cruzada completadas.

Esto acredita la validación técnica del snapshot 0.12.36, no corpus auténtico ni precisión lingüística 30/30. Los tests DATA-09 son sintéticos. G-DATA-30 = 0/30 y G-EXTRACT-30 = 0/30 integral validado; la Fase 2 continúa BLOQUEADA.


## DATA-10 — recepción verificable y observación por lotes (2026-11-30)

Se incorporan `observeSourceAcquisitionBatch` y SHA-256 UTF-8 propio para procesar documentos auténticos después de su recepción autorizada en Área 1. La entrada recibe expresamente los tags objetivo tomados de los manifiestos (97 en el corte auditado), documentos canónicos y referencias de procedencia, derechos, privacidad, originalidad, autoría humana y revisión. El informe produce las 30 filas base y todas las variantes esperadas, incluidas las no recibidas.

El módulo valida estructura y referencias, calcula/recalcula el hash del texto canónico UTF-8, comprueba byteLength, evita fuga de particiones por fuente, exige dos revisores distintos y aplica mínimos por variante (3 documentos, 3 fuentes, 2 creadores, 2 géneros, development/validation/test). No incluye texto del manuscrito en el informe.

**Límite de confianza:** Área 2 no autentica contratos/revisores ni rehash del binario original porque no recibe sus bytes. El hash del original debe proceder del intake/auditor de Área 1. La API es directa y aún no handler DAG ni ampliación del contrato compartido.

**Auditoría del corte:** los 30 manifiestos de Área 1 tienen packageVersion 0.0.0 y resources []; el registro operativo de Área 3 muestra 0/97 originales aceptados. G-DATA-30 0/30, G-EXTRACT-30 0/30 integral. El módulo prepara la recepción, pero no inventa ni crea corpus. Ficha: `docs/SOURCE_ACQUISITION_BATCH_0.1.0.md`.


## Cierre de CI DATA-10 — commit `eaa533d08be38ed61a743b6d5a1d928de185c9f9`

Validación completada el 2026-12-01 UTC sobre el código DATA-10:
- [Área 2→3, workflow #46565471336](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46565471336): **success**; typecheck/build; Área 2 777/777, Área 3 1152/1152, integración 2→3 15/15; fallos 0, omitidas 0.
- [Matriz global 1→2→3, workflow #46565471194](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46565471194): **success**; typecheck/build de las tres áreas; Área 1 923/923, Área 2 777/777, Área 3 1152/1152, integración global 21/21; fallos 0, omitidas 0.

**Interpretación correcta del resultado:** queda validada la compilación y la suite de software del receptor de lotes. No queda validada la obtención de corpus. Los tests de DATA-10 emplean fixtures sintéticas para verificar el programa y no son corpus reales. El CI no cambia ningún contador de recursos.

**Estado real al cierre:** manifiestos Área 1 con `resources: []` en 30/30; originales aceptados 0/97 variantes; G-DATA-30 0/30; G-EXTRACT-30 integral 0/30; interpretación bloqueada. El avance técnico no debe comunicarse como avance de adquisición.

**Próxima tarea P0:** incorporar material fuente original y autorizado al intake privado de Área 1 y registrar su evidencia real. No crear más extractores ni promover fixtures para hacer subir contadores. Una prueba técnica aprobada no sustituye un recurso de origen.


## DATA-11 — entrada ejecutable local de corpus JSONL (paquete 0.12.38)

Se implementa el puente ejecutable Área 1 → Área 2 para los recursos reales ya recibidos localmente. `npm --prefix 2 run ingest:own-data -- --project-id ID` recorre el registro de 30 paquetes, abre sus manifiestos y procesa recursos staged `literary-corpus`, `dialogue-corpus` y `gold-evaluation` en JSONL. Lee bytes originales, valida rutas/archivos regulares, SHA-256 y byteLength, decodifica UTF-8 de manera estricta y vuelve a calcular digest por documento. Cada documento pasa por las 14 familias propias de observación de superficie.

El informe entrega filas por idioma y tag objetivo, recibos por documento sin texto, familia, hashes, fuentes, titulares, géneros, particiones, contadores, recursos pendientes/aprobados/bloqueados y omisiones. Los 97 tags se obtienen de los manifiestos en tiempo de ejecución; no se hardcodean como lista fija. Recursos `pending` pueden ser observados para depuración pero no suman cobertura aprobada. No se modifica Área 1, no se suben corpus ni contratos, no se descargan textos y no se generan ejemplos.

**Comando:** `npm --prefix 2 run ingest:own-data -- --project-id motor-literario --output /tmp/motor-literario-ingestion-report.json`. El reporte debe guardarse fuera del repositorio porque puede incluir IDs y referencias privadas, aunque excluye el texto del manuscrito.

**Estado al registrar:** implementación y pruebas añadidas; typecheck/build/CI del paquete 0.12.38 pendientes de ejecución. El repositorio sigue sin paquetes locales staged con recursos. El comando es la entrada efectiva; hasta que haya archivos originales locales autorizados su salida seguirá indicando 0 documentos. G-DATA-30 y G-EXTRACT-30 no cambian.


## DATA-11 0.2.0 — señal de salida no exitosa para intake vacío/incompleto (2026-11-30)

La CLI de Área 2 ahora distingue claramente `observed`, `blocked`, `empty` y `partial` mediante códigos 0, 2, 3 y 4 (desconocido=5). Antes, un escaneo vacío o parcial podía terminar con código 0. Ahora el informe se conserva, pero automatizaciones reciben un fallo explícito mientras falten recursos o variantes. Esto mejora observabilidad; no altera el estado de cobertura, ni abre G-DATA-30/G-EXTRACT-30.

La actualización se limita a `2/`, paquete 0.12.39, sin dependencias nuevas y sin fabricar corpus. Las pruebas temporales son sintéticas. La revisión individual de los 30 manifiestos en el HEAD consultado encuentra 97 tags objetivo, `resources: []` en 30/30 y cero recursos corpus. G-DATA-30 = 0/30, G-EXTRACT-30 integral = 0/30; interpretación BLOQUEADA.


## 2026-11-30 — DATA-11 0.2.0: CLI no exitosa para recepción vacía o parcial

El código de salida deja de ocultar una adquisición faltante: `observed=0`, `blocked=2`, `empty=3`, `partial=4`, desconocido=5. El informe se genera igualmente y contiene el código asignado. Pruebas nuevas validan el mapeo y los recorridos empty/partial en directorios temporales. Ninguna fixture asciende a corpus.

Auditoría actual de los 30 manifiestos: 30/30 sin recursos, 97 variantes objetivo, cero documentos disponibles. G-DATA-30 y G-EXTRACT-30 permanecen 0/30; la Fase 2 sigue bloqueada. El avance es de operación/diagnóstico, no de adquisición lingüística.


## Corrección de auditoría — semilla léxica LNG-011B.5 / DATA-12 (2026-11-30)

La auditoría original describía el estado anterior a la publicación de la semilla; queda sustituida como descripción del HEAD actual. Área 1 incorporó después 30 recursos `lexicon`, uno por idioma base. Área 2 comprobó remotamente 30 archivos JSONL con 16 filas cada uno: **480 borradores léxicos**. Todas las filas declaran `project-original-ai-assisted-draft` y `pending-native-speaker-review`; los 30 manifiestos conservan revisión `pending`.

Cobertura actual: 30/30 idiomas base, 30/97 variantes y 30/1.358 pares familia × variante; solo 1/14 familias. No es corpus de escritura humana ni gold. G-DATA-30 y G-EXTRACT-30 siguen bloqueadas; interpretación BLOQUEADA.

DATA-12 en Área 2 realiza validación estructural de estos archivos y mantiene los datos separados del corpus. La validación no sustituye la revisión lingüística humana ni certifica los lemas.


## Actualización P0 — segunda familia recibida estructuralmente (DATA-13, 2026-12-01)

El intake de Área 2 ya valida orthography-unicode como flujo separado: 30 JSONL, uno por idioma base, seis muestras por recurso y 180 muestras. Cada fila declara autoría assistant-generated-original-sample, política no-third-party-dataset-used y revisión pending-native-speaker-review. La validación comprueba SHA-256/byteLength, procedencia, tags, seis tipos y secuencia de puntos de código; el reporte no publica contenido.

Con DATA-12, el inventario estructural del intake es de 90 recursos en 2/14 familias: 60 JSONL léxicos (1.440 entradas) y 30 JSONL ortográficos (180 muestras). Todos son borradores AI-assisted pendientes. Los recursos solo cubren tags base de 30/97; 67 variantes siguen sin cobertura en estas familias. No hay corpus literario/dialogal humano recibido por este intake.

G-DATA-30 completo = 0/30 y G-EXTRACT-30 integral = 0/30. La revisión estructural de muestras no convierte datos en gold ni habilita interpretación. La prioridad continúa siendo conseguir datos originales, revisar competentemente cada variante/familia y demostrar extracción integral antes de iniciar la fase siguiente.

CI commit f3d440f: 818/818 pruebas de Área 2 aprobadas; build/typecheck y prueba real 2→3 correctos. Los fallos del workflow global permanecen en Área 1 (CLDR/UCD) y Área 3 (zh-Hans); no se modificaron esas áreas.


## DATA-13.1 — auditoría de coherencia de muestra multi-escritura

Se amplía DATA-13 para no limitarse a comprobar la presencia de una etiqueta. El intake analiza la muestra etiquetada `mixed-script-sample` con un clasificador determinista propio y rangos internos acotados para 13 escrituras. Exige como señal mínima reconocible dos escrituras de letras distintas; números, puntuación, marcas y espacios no cuentan como segunda escritura. Si no detecta dos escrituras, registra una advertencia de calidad, conserva el recurso en `pending-review` y no cambia `gateEffect: none`.

La auditoría viva de los 30 recursos ortográficos encuentra 16 advertencias en el snapshot actual: `cs, da, de, en, es, fr, id, it, nl, no, pl, pt, ro, sv, tr, vi`. El reporte solo incluye scripts reconocidos, recuento y código de advertencia; no expone texto, notas, sampleId ni puntos de código. Los otros 14 recursos muestran al menos dos escrituras reconocibles en su muestra mixta. El clasificador es parcial y no equivale a cobertura Unicode completa.

**Estado de control:** la auditoría de etiqueta mixta es una señal de coherencia mínima, no validación lingüística ni promoción de los ejemplos AI-assisted. Las 16 advertencias requieren corrección/revisión en el área propietaria de los recursos; Área 2 no modifica esos archivos.


## Cierre CI DATA-13.1 — paquete 0.12.47 (2026-12-01)

Commit de código: [dc5d1c658b6cde326ea87e7ea3055e0a7c167ac5](https://github.com/jmpixelapp-jpg/desarrollo/commit/dc5d1c658b6cde326ea87e7ea3055e0a7c167ac5).

- Workflow Área 2→3 [#46577247197](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46577247197): typecheck/build correcto; Área 2 **821/821**, 0 fallidas; integración real 2→3 **15/15**. El workflow completo queda fallido por 2 pruebas de la suite de Área 3.
- Workflow cruzado [#46577247148](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46577247148): typecheck/build correcto; Área 2 **821/821**, 0 fallidas; integración real 1→2→3 **21/21**. El workflow completo queda fallido por 4 pruebas de Área 1 y 2 de Área 3.
- Resultado atribuible a Área 2: verde en compilación, pruebas e integración; los errores del workflow se encuentran en las suites de otras áreas. No se modificó ninguna ruta fuera de `2/`.
- La auditoría viva confirma 16 advertencias de señal mixta en el snapshot actual, y los tests verifican que las salidas no exponen texto, IDs ni arrays U+.
- Sin cambio de cobertura ni puertas: 30/97 tags en las dos familias estructurales; 2/14 familias; corpus humano literario/dialogal recibido por este intake = 0; G-DATA-30 = 0/30 y G-EXTRACT-30 integral = 0/30. Borradores asistidos por IA siguen pending; interpretación BLOQUEADA.


## DATA-14 — aceptación del idioma declarado en el límite documental

El snapshot general ahora acepta exactamente los 30 códigos base definidos por el proyecto y `und`. Se eliminó la divergencia con el observador de superficie, que ya utilizaba esos 30 códigos. La aceptación es solo de entrada y etiqueta declarada: no infiere idioma ni habilita por sí misma interpretaciones o extractores no implementados. Las pruebas sintéticas no se contabilizan como datos reales.

**Puertas sin cambio:** G-DATA-30 = 0/30 y G-EXTRACT-30 = 0/30. La interpretación sigue BLOQUEADA. El siguiente requisito de procedencia es sustituir `caller-attested-not-authenticated` por evidencia de autor y revisores verificable mediante un registro de claves de primera parte, sin secretos en Git ni dependencias/proveedores externos.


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


## DATA-14.2 — recibos de corpus distinguen aprobación declarada de revisión autenticada

El importador de corpus JSONL conserva la declaración `resource.review.status`, pero ahora añade `reviewAssurance: caller-attested-not-authenticated` a todos sus recibos. Incluso cuando el manifiesto declara `approved`, el importador advierte explícitamente que no autentica las referencias ni firmas de autor/revisores. `gateEffect` permanece `none`.

Se añade una prueba que entrega un manifiesto con revisión declarada aprobada y verifica que la salida conserve el estado declarado, informe que no está autenticado y no filtre el contenido de los documentos. Esto evita elevar una declaración de manifiesto a evidencia criptográficamente validada. La función Ed25519 existente de `source-acquisition-batch` sigue siendo una API distinta; conectarla al formato de corpus JSONL es una tarea posterior, no se declara realizada.

Paquete 0.12.55. Pendiente CI.


## DATA-14.3 — ingesta firmada del corpus JSONL y CLI de 30 paquetes (2026-12-01)

Paquete actualizado a 0.12.56. La capa Ed25519 de primera parte ya está conectada al recurso JSONL y al recorrido local de los 30 manifiestos. El importador firmado recalcula SHA-256 y longitud de los bytes originales, vincula los metadatos del recurso al payload firmado y exige firma del creador y de todos los revisores declarados. Las claves privadas permanecen fuera de Git; el trust store solo contiene claves públicas y debe administrarse por separado.

La CLI ingest:own-data incorpora --trust-store y --attestations-dir como pareja obligatoria. Sin ambos parámetros, una revisión approved del manifiesto sigue como caller-attested-not-authenticated y no suma a approvedCorpusResourceCount. Con ambos, cada recurso aprobado necesita su sobre de firmas; si falta o no verifica, se bloquea sin fallback. El informe separa declaredApprovedCorpusResourceCount, approvedCorpusResourceCount y pendingCorpusResourceCount, y pasa a partial si quedan recursos sin autenticación.

Validación de código en CI (commit de código anterior a la actualización de versión): typecheck/build de Áreas 2 y 3 correctos; suite de Área 2 853/853; integración real Área 2→3 15/15. Workflow: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46581905187. La suite de Área 3 en ese workflow mantuvo cinco fallos de catálogo regional (tests 595, 600, 601, 602 y 617); no se modificó Área 3. Los workflows disparados por la versión 0.12.56 deben confirmarse por separado.

Cobertura no alterada: G-DATA-30 = 0/30; G-EXTRACT-30 integral = 0/30; documentos literarios/dialogales humanos recibidos = 0; interpretación de fase 2 = BLOQUEADA. Los fixtures con texto sintético y claves efímeras verifican el software, no se consideran corpus ni anotación gold.

Siguiente paso: cargar el trust store público que administre el proyecto, obtener sobres reales firmados por los creadores y revisores competentes, recibir recursos originales de forma privada y ejecutar la CLI por idioma/variante. No se debe abrir la fase de interpretación hasta cerrar las puertas de adquisición reales.


## DATA-14.4 — verificación antes de extraer el corpus (2026-12-01)

La siguiente mejora separa la validación del sobre de entrada de la extracción documental. La ruta firmada primero valida manifiesto, idioma, bytes, longitud, SHA-256, equivalencia UTF-8, variantes y titularidad sin parsear líneas; después verifica al creador y a todos los revisores esperados contra el trust store; solo entonces ejecuta la extracción completa. La vía sin firmas continúa marcada como `caller-attested-not-authenticated`.

La prueba usa una firma de revisor ausente junto con un límite de extracción inválido: debe fallar por la atestación antes de llegar al límite. Se prevé paquete 0.12.56; la CI de esta iteración debe confirmarse. El cambio no añade corpus, no abre `gateEffect` y no promueve pruebas sintéticas a datos reales. G-DATA-30 = 0/30, G-EXTRACT-30 = 0/30; interpretación BLOQUEADA.


### Auditoría del registro de idiomas y variantes

La inspección de los manifiestos reales de Área 1 confirma 30/30 paquetes y 97 variantes declaradas. También confirma cero recursos literary-corpus, dialogue-corpus o gold-evaluation en los 30 manifiestos. Esta es la razón material por la que la adquisición de corpus permanece en 0: no se puede extraer texto que aún no se ha recibido ni contar borradores léxicos/ortográficos como corpus narrativo.


## Validación CI de DATA-14.3/14.4 — paquete 0.12.56

En el commit de código 3c960d2, typecheck/build de Áreas 2 y 3: correcto; Área 2: 855/855; integración Área 2→3: 15/15; integración cruzada 1→2→3: 21/21. Workflow: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46582335679.

El flujo completo reportó tres fallos en pruebas de referencia de Área 1 (320, 941, 943) y cinco fallos de variantes regionales de Área 3 (595, 600, 601, 602, 617). Ninguno corresponde a Área 2; la integración cruzada pasó. Registro real: 30 paquetes, 97 variantes y cero recursos de corpus literario/dialogal/gold. G-DATA-30 y G-EXTRACT-30 permanecen 0/30.


## DATA-15 — auditoría separada de lexicon v0.3.0 (2026-12-01)

Área 2 incorpora una auditoría propia de 30 archivos/960 borradores léxicos no registrados. El parser verifica estructura, UTF-8, byteLength, SHA-1 de objeto Git, SHA-256 y no solapamiento frente a los 48 conceptos activos por idioma. El lote sigue fuera de manifest.resources, con revisión nativa pendiente y sin aumentar recursos activos, corpus humano ni gold. No sustituye la adquisición narrativa P0: el corpus literario/dialogal real y la revisión lingüística siguen pendientes para los 30 idiomas y 97 variantes. La fase de interpretación continúa bloqueada.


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


## Enmienda de transparencia DATA-17 — material de QA asistido por IA (2026-12-01)

Área 2 puede crear internamente muestras originales asistidas por IA para probar el código cuando el propietario lo solicite. El paquete actual `2/data/assistant-generated-corpus-pilot/` contiene 291 borradores para 30 idiomas y 97 tags. Todos se clasifican `assistant-generated-original-draft`, no humanos, pendientes de revisión nativa, no gold y no empíricos. Sus tags regionales usan textos neutrales de idioma base y no constituyen validación dialectal.

Este material queda fuera del intake productivo y no cuenta para G-DATA-30 ni G-EXTRACT-30. Sirve únicamente para QA mecánico de integridad, offsets, escritura/dirección y routing por tag. Ningún texto sintético, generado por IA o fixture puede abrir las puertas oficiales. La recepción empírica y la revisión humana requeridas siguen pendientes y no se falsifican.


## Enmienda DATA-18 — pruebas de adquisición superficial sin elevar cobertura empírica (2026-12-01)

El paquete de QA asistido por IA ejecuta también candidatos numéricos en ocho sistemas de dígitos (ASCII, fullwidth, arabic-indic, extended-arabic-indic, devanagari, bengali, thai y tamil). El auditor verifica el sistema esperado por idioma en cada documento y spans de grafemas, citas, delimitadores y números. La CI del paquete 0.12.65 procesó 291/291 documentos, 30 idiomas y 97 tags; 80.472 spans UTF-16 comprobados y 291/291 candidatos numéricos con sistema esperado.

Esto es evidencia de regresión técnica de extractores propios sobre muestras AI-assisted neutrales. No acredita escritura humana, dialectos, revisión nativa, gold ni adquisición integral. El reporte se conserva en `2/reports/assistant-generated-corpus-pilot-30-97-2026-12-01.json`. G-DATA-30 permanece 0/30; G-EXTRACT-30 integral 0/30; interpretación BLOQUEADA.


## Enmienda DATA-18.1 — dígitos mezclados y límites de presupuesto (2026-12-01)

Las pruebas propias de adquisición numérica verifican secuencias con sistemas de dígitos mezclados sin convertir su superficie y offsets, incluso después de un emoji que ocupa dos unidades UTF-16. También comprueban que agotar `maxCandidates` deja un estado `partial` y un `unprocessedRange` exacto, sin contabilizar el resto.

La CI de Área 2 0.12.66 pasó 893/893, auditoría QA success, integración 2→3 15/15 y cruzada 21/21. Esto es regresión técnica sintética, no adquisición empírica ni validación lingüística. G-DATA-30 = 0/30; G-EXTRACT-30 integral = 0/30; interpretación BLOQUEADA.


## Enmienda DATA-19 — sondas adversariales por variante sin elevar cobertura (2026-12-01)

El auditor QA incorpora 97 sondas en memoria que comprueban combinantes, grafemas, escrituras, Hangul Jamo, conjunciones índicas, dakuten japoneses, emoji ZWJ, indicadores regionales, keycap, citas, saltos de línea, controles bidi, números y surrogate mal formado. El reporte verifica particiones exactas en offsets UTF-16 y conserva un resultado complete/partial por variante.

CI Área 2 del paquete 0.12.67: build success, suite 893/893, auditor success, 97/97 sondas complete y 0 partial. La ficha y el reporte están en `2/docs/DATA_19_ADVERSARIAL_UNICODE_STRESS_30_97.md` y `2/reports/DATA-19-adversarial-unicode-stress-97-2026-12-01.json`.

Esto sigue siendo QA sintético original asistido por IA, no validación lingüística/dialectal, corpus humano ni gold. G-DATA-30 = 0/30; G-EXTRACT-30 = 0/30; interpretación BLOQUEADA.


## Enmienda DATA-20 — estrategias de unidades candidatas por variante (2026-12-01)

Se incorpora QA de unidades textuales en 97 tags. La batería confirma rutas de lexicón provisional zh/ja/th, unidades eojeol coreanas, sílabas candidatas vietnamitas y candidatos ortográficos por espacios en otros idiomas. Exige conservar intactas las secuencias no resueltas. CI: 97/97 complete, 0 partial, 1.709 candidatos, 11 unresolved y 3.607 spans.

Las coincidencias no son un léxico completo ni palabras gold; las unidades ortográficas, sílabas y eojeol mantienen sus etiquetas candidatas. Este avance mide comportamiento técnico; no cubre calidad ni adquisición empírica. G-DATA-30 = 0/30; G-EXTRACT-30 integral = 0/30; interpretación BLOQUEADA.


## Enmienda DATA-21 — integridad de colas parciales (2026-12-01)

Cada variante ejecuta una prueba limitada del extractor de unidades con \`maxUnits: 1\`. Exige que el extractor informe \`partial\`, preserve el primer span, inicie el rango pendiente en su final y mantenga la cola literal completa. CI del paquete 0.12.69: 97/97 estados partial esperados, 9.672 unidades UTF-16 pendientes, 97 spans de prefijo validados; la pasada completa se mantiene 97/97 complete.

Esto valida la integridad del límite de recursos, no añade cobertura de corpus humano ni calidad lingüística. G-DATA-30 = 0/30; G-EXTRACT-30 integral = 0/30; interpretación BLOQUEADA.


## Enmienda DATA-22 — presupuesto verificable de todas las capas de superficie (2026-12-01)

Las 97 variantes ejecutan límites de presupuesto para grafemas, citas y números; cada extractor debe conservar el prefijo y dejar cola literal exacta como \`unprocessedRange\`. La CI registra 97 cortes por capa, con 14.578 unidades UTF-16 pendientes para grafemas, 9.215 para citas y 194 para números. Las colas son parciales intencionales y nunca se contabilizan como procesadas.

Esto valida robustez y límites del software, no adquisición lingüística empírica. G-DATA-30 = 0/30; G-EXTRACT-30 = 0/30; interpretación BLOQUEADA.

## Enmienda DATA-24 — límites complejos de extracción por variante (2026-12-01)

La suite propia de Área 2 recorre los 97 tags y comprueba CRLF, variation selectors, ZWJ, pares RI, enlaces Indic, citas anidadas, múltiples secuencias numéricas y textos largos. Exige offsets UTF-16 estables y colas literales cuando el presupuesto produce `partial`.

CI 0.12.72: build y suite de Área 2 aprobados, auditor 30/97 aprobado e integración 2→3 aprobada. Los fixtures son QA sintético, no adquisición empírica. G-DATA-30 = 0/30, G-EXTRACT-30 = 0/30, documentos humanos = 0, interpretación BLOQUEADA.

## Enmienda DATA-25 — auditoría de signos y custodia de borradores (2026-12-01)

Área 2 audita tres lotes originales propios no registrados de puntuación: 180 muestras base, 372 para 62 variantes compatibles y 30 Hant independientes. Son **582 muestras / 97 tags / 30 idiomas**. El auditor valida integridad y metadatos (UTF-8, byteLength, SHA-256, JSONL, codePoints, IDs, scripts, dirección, seis tipos y procedencia) y ejecuta un observador tipográfico de roles candidatos. El informe no reproduce texto ni notas.

CI #46711320115: build Área 2 success; suite **909/909**; auditor success; Área 3 1259/1259; integración 2→3 15/15.

Esto es una mejora técnica del control de borradores, no adquisición humana/empírica. Los lotes siguen AI-assisted, revisión nativa pending y derechos pending; no se registran ni promueven. G-DATA-30 = 0/30; G-EXTRACT-30 = 0/30; corpus humano recibido = 0; interpretación BLOQUEADA.

## Enmienda DATA-26 — recepción privada antes de registro y extracción (2026-12-01)

Área 2 ahora puede preparar un staging privado a partir de los manifiestos vigentes: 30 idiomas, 97 tags y dos familias por tag (literary/dialogue), **194 slots vacíos**. El generador no crea documentos ni textos. El preflight verifica archivos locales, UTF-8, byteLength, SHA-256, metadatos y JSONL y ejecuta el importador real de Área 2 para medir señales estructurales por variante, sin emitir contenido manuscrito.

Comandos: `npm --prefix 2 run prepare:original-intake` y `npm --prefix 2 run audit:original-intake -- --project-id ID`. El workspace `2/.private-source-intake/` no se versiona. Estados pending-human-review/pending-signature-verification no equivalen a aprobado/autenticado; la ingesta Ed25519 existente sigue siendo obligatoria después del registro del recurso por Área 1.

CI #46714559310: Área 2 918/918, Área 3 1275/1275, integración 2→3 15/15 y auditor QA success. Cruzada #46714559329: builds 1/2/3 success, Área 2 918/918, Área 3 1275/1275 e integración 1→2→3 21/21; Área 1 1029/1032 (fallos 320/1002/1004 en verificación de XML/UCD/hash/licencias).

Los 194 slots de staging no son datos recibidos. Corpus humano recibido 0; G-DATA-30 0/30; G-EXTRACT-30 0/30; interpretación BLOQUEADA. No usar textos sintéticos ni terceros para rellenar.

## Enmienda DATA-27 — evitar doble conteo entre variantes (2026-12-01)

El preflight ahora compara el lote completo y detecta `sourceId` o SHA-256 de texto literal reutilizados en más de un tag BCP 47. Todos los slots afectados quedan `blocked`; no se considera que dos variantes han recibido adquisición independiente si comparten la misma fuente/forma textual. El informe 0.2.0 expone solo contadores de grupos y slots, sin identificadores, hashes de texto ni manuscritos.

Esto endurece la integridad de cobertura, pero no detecta paráfrasis/traducciones y no sustituye revisión nativa, procedencia, derechos ni firmas. No se incrementa G-DATA-30 ni G-EXTRACT-30. Corpus humano recibido sigue dependiendo de originales internos, no de QA.

CI DATA-27 [#46717402787](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46717402787): Área 2 **920/920**, auditor QA success, Área 3 **1294/1294**, integración 2→3 **15/15**. CI cruzada #46717402704: builds 1/2/3 success, Área 2 920/920, Área 3 1294/1294 e integración cruzada 21/21; Área 1 1035/1039 (tests 320/870/1009/1011, fuera del alcance de Área 2).
## DATA-28 — unicidad de identidad del recurso entre variantes (2026-12-01)

El preflight de recepción privada exige ahora `resourceId` no vacío y compara esta identidad a través de los tags BCP 47. Si un mismo ID aparece en más de un tag, todos los slots involucrados quedan `blocked`. Se añade `crossVariantDuplicateResourceGroupCount` y el contador de slot `crossVariantDuplicateResourceCount`; el informe pasa a 0.3.0 y nunca expone el ID ni el texto. Se conservan los controles DATA-27 sobre sourceId y SHA-256 de texto literal. Pruebas: duplicación de resourceId con sourceIds/textos independientes y resourceId vacío.

Auditoría read-only de los manifiestos de Área 1: 30 paquetes, 97 tags, 3 recursos por paquete (lexicon core, lexicon expanded y orthography-unicode), 90 recursos en total. Los 90 mantienen revisión pending y declaran solamente el tag base en variantTags. No se encontró una nueva familia. La auditoría no altera Área 1 ni acredita los recursos como corpus humano/gold o como soporte regional validado.

CI del HEAD DATA-28 pendiente de verificación; no se atribuye aprobación a la nueva versión hasta comprobar la ejecución. Las puertas siguen cerradas: G-DATA-30 0/30, G-EXTRACT-30 integral 0/30, corpus humano 0, interpretación BLOQUEADA. La siguiente acción útil ya no es crear más borradores técnicos: es recibir originales auténticos creados dentro del proyecto por tag/familia, completar procedencia/derechos/privacidad, revisión humana independiente, registrar en Área 1 y verificar ingesta Ed25519 en Área 2. Nunca rellenar con contenido sintético o de terceros.
## DATA-29 — identidad de recurso registrada antes de validar payload (2026-12-01)

El preflight registra resourceId inmediatamente después de leer resource.json y comprobar que el ID no esté vacío, antes de validar JSONL/bytes/hash o invocar el importador. Esto corrige un hueco de DATA-28: un recurso con hash incorrecto quedaba blocked, pero su ID no entraba al mapa; otra variante podía reutilizar ese ID con payload válido y no ser bloqueada. Ahora ambos slots se bloquean. La regresión usa hashes/textos/sourceId distintos y comprueba que el informe no filtre identificadores o contenido.

El importador principal ya exige byteLength y SHA-256 completos y exactos; DATA-29 no rebaja ni reemplaza esas comprobaciones. Ficha: docs/DATA_29_RESOURCE_ID_CLAIM_BEFORE_VALIDATION.md. Paquete 0.12.77. CI del HEAD todavía no verificada; no declarar typecheck/build/tests aprobados.

Sin adquisición real nueva: G-DATA-30 = 0/30; G-EXTRACT-30 integral = 0/30; corpus literario/dialogal humano = 0; interpretación BLOQUEADA. Los slots vacíos permanecen not-received. No crear corpus sintético para aparentar cobertura ni incorporar contenido de terceros.
## DATA-30 — unicidad de resourceId en todos los slots (2026-12-01)

El preflight ya no limita la unicidad de resourceId a tags diferentes: bloquea también un mismo ID usado por literatura y diálogo del mismo tag. La identidad del recurso debe ser global entre slots del staging. Se introducen duplicateResourceIdGroupCount/duplicateResourceIdCount como nombres canónicos y se mantienen los campos crossVariantDuplicateResource* como alias. Informe v0.4.0; prueba específica con fuente/recurso/textos distintos excepto el resourceId compartido.

Esto no amplía cobertura ni recibe datos humanos. G-DATA-30 0/30, G-EXTRACT-30 integral 0/30, corpus literario/dialogal humano 0, interpretación BLOQUEADA. No cerrar la prioridad técnica con más fixtures: siguiente paso útil sigue siendo originales internos reales por tag/familia, revisión humana independiente, registro en Área 1 e ingesta firmada Ed25519 en Área 2. No utilizar contenido ni software de terceros.
### DATA-30.1 — identidad declarada sin payload (2026-12-01)

Cuando documents.jsonl está vacío, el preflight ahora inspecciona resource.json. Si no existe, el slot continúa not-received; si existe y contiene resourceId no vacío, lo bloquea por falta de payload y registra la identidad para evitar su reutilización en cualquier otro slot. No se confunde una plantilla vacía con una fuente recibida. Nueva regresión que combina slot vacío declarado y segundo slot con el mismo resourceId y payload válido: ambos quedan blocked. Informe 0.5.0; paquete 0.12.79.

No se recibe corpus ni cambian los gates. G-DATA-30 0/30, G-EXTRACT-30 integral 0/30, corpus humano 0, interpretación BLOQUEADA. CI del nuevo HEAD todavía pendiente de verificación.
### DATA-30.2 — salida bloqueada para declaraciones sin payload (2026-12-01)

Se evita que un lote con resource.json declarado, documents.jsonl vacío y cero documentos recibidos figure como empty/CLI 3. Ahora se clasifica blocked/CLI 2. Solo la ausencia real de declaraciones y payload conserva empty/CLI 3; con documentos en otros slots y problemas se informa partial. Prueba específica cubre 1 blocked + 193 not-received y ausencia de filtración del ID.

Paquete 0.12.80, preflight 0.6.0. Sin cambio empírico: G-DATA-30 0/30, G-EXTRACT-30 integral 0/30, corpus humano 0, interpretación BLOQUEADA. CI pendiente de verificación.
## DATA-31 — declarar resourceId sin archivo JSONL (2026-12-01)

El preflight comprueba resource.json incluso cuando documents.jsonl no existe. Una declaración con resourceId no vacío se marca blocked por ausencia de payload y entra en la unicidad global entre slots. Sin resource.json (solo la plantilla), el slot continúa not-received. Nuevas regresiones cubren reutilización del ID declarado y la ausencia legítima de ambos archivos. Informe 0.7.0; paquete 0.12.81. Ficha: docs/DATA_31_MISSING_JSONL_RESOURCE_DECLARATION.md.

Esto no es adquisición empírica. G-DATA-30 0/30, G-EXTRACT-30 integral 0/30, corpus humano 0, interpretación BLOQUEADA. CI del HEAD no verificada.
## DATA-32 — reclamos de sourceId/texto antes de importar (2026-12-01)

El auditor ahora conserva sourceId y SHA-256 de textos recuperables de líneas JSONL parseables antes de validar resource.json, hash/bytes o llamar al importador. Un recurso bloqueado por metadata ausente o hash incorrecto ya no puede ocultar las identidades que contenía y permitir que otra variante reutilice la fuente/texto. Los IDs/hashes permanecen en memoria; no se exponen. Se prueban ambos fallos con duplicados en un segundo tag. Paquete 0.12.83, preflight 0.9.0. Ficha: docs/DATA_32_PREIMPORT_SOURCE_TEXT_IDENTITY_CLAIMS.md.

No cambia adquisición empírica: G-DATA-30 0/30, G-EXTRACT-30 integral 0/30, corpus humano 0, interpretación BLOQUEADA. CI pendiente. La prioridad útil sigue siendo recibir originales internos propios, no más muestras sintéticas.


## DATA-34 — registrar la puntuación en todas las salidas de adquisición (2026-12-01)

La señal `punctuation` del observador conjunto debe mantenerse hasta los tres resultados del pipeline: recibo de lote, recibo de corpus JSONL y evaluación gold. La familia `punctuation-mark` cuenta spans por rol tipográfico, se agrega por variante y puede medirse con anotación gold exacta. Presupuestos por lote/documento deben propagar `partialFamilies` y estado parcial.

No usar el número de signos para inferir normas o calidad. No sumar idiomas ni puertas por estas fixtures. Los expedientes técnicos DATA-34 registran implementaciones, límites y pruebas; la CI del commit de integración sigue siendo obligatoria. RUNTIME-30 0/30, G-DATA-30 0/30, G-EXTRACT-30 0/30 integral, corpus humano 0, interpretación BLOQUEADA.


## DATA-34 — validación posterior al merge (2026-12-02)

Commit integrado en `main`: `874932223b305a3733e95682601fbfc0aea5b31f`. Paquete 0.12.85; lote 0.2.0; ingesta JSONL 0.2.0; evaluador gold 0.3.0.

**Resultados verificados en CI del commit integrado:**
- Typecheck/build de Áreas 1, 2 y 3: success.
- Suite de Área 2: **942/942 aprobadas, 0 fallidas**.
- Auditoría de paquetes originales de idiomas y verificación de muestras base: success.
- Ingesta local de recursos originales en Área 2: success.
- Auditoría de QA sintético (30 idiomas / 97 variantes): success; sus muestras siguen siendo sintéticas/no empíricas.
- Integración real Área 2 → Área 3: **16/16 aprobadas**.
- Integración cruzada Área 1 → Área 2 → Área 3: **23/23 aprobadas**.
- La suite de Área 3 queda **1413/1414**: un único fallo externo a esta carpeta en `3/tests/narrative-temporal-relation-candidates.test.mjs`, test `classifies explicit simultaneity markers for all 30 target languages`, marcador `ta` (tailandés), esperado 1 y actual 0. No se modificó Área 3 en DATA-34.

Workflows: [Área 2–3 #46783889830](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46783889830) y [contratos cruzados #46783889798](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46783889798). Ambos workflows aparecen globalmente `failure` exclusivamente por esa prueba de Área 3; sus etapas de Área 2 y las integraciones indicadas finalizaron en success.

**Puertas y evidencia empírica sin cambio:** RUNTIME-30 0/30 aceptados; G-DATA-30 0/30; G-EXTRACT-30 integral 0/30; corpus humano literario/dialogal recibido 0; interpretación BLOQUEADA. DATA-34 traza signos ya extraídos; no convierte fixtures sintéticas en corpus humano/gold ni valida normas de puntuación por variante.


## DATA-35 — recepción de borradores regionales y brecha de script (2026-12-02)


## DATA-35 — ingesta de candidatos léxicos regionales no registrados (2026-12-02)

Se añade `source-regional-lexical-draft-ingestion.ts` y se conecta a `scanArea1Packages` en `scripts/ingest-own-language-data.mjs`. El flujo local lee `1/data/own-language-packs/drafts/own-regional-lexical-variation-67-v0.1.0.jsonl`, deriva los 67 tags esperados de los 30 manifiestos y valida bytes exactos, SHA-256, UTF-8, JSONL, esquema, unicidad, alias nb/nn → no, script ISO 15924 y dirección. La salida pública del CLI está sanitizada y no contiene lemas ni ejemplos.

**Corte inspeccionado del lote real de Área 1:** 67 tags presentes / 30 códigos base representados; 65 candidatos con metadata de escritura/dirección utilizable; 2 filas bloqueadas (`nb-NO`, `nn-NO`) porque omiten `languageName` y contienen `scriptCodes: [null]`. El importador conserva las dos razones (`missing-or-invalid-language-name`, `invalid-script-codes`) sin inventar metadata ni reescribir la fuente. Estado esperado: `partial-unregistered-draft`.

Todos los registros siguen siendo borradores asistidos por IA: revisión nativa/regional, derechos y privacidad pendientes; no gold ni corpus empírico. El importador no modifica `manifest.resources`, mantiene `packageIntegration: false` y `gateEffect: none`. No se incrementa DATA-30, G-DATA-30, G-EXTRACT-30 ni RUNTIME-30.

Pruebas incorporadas: 8 pruebas del contrato regional y una integración del CLI sobre staging actual; además se comprueba `not-present` cuando el archivo regional falta. **CI del commit que incorpora DATA-35: pendiente de ejecución.**


## DATA-35 — registro de candidatos regionales y estado de puertas

## DATA-35 — validación posterior al merge (2026-12-02)

**Commit integrado:** `344862aae0103b2c2e7fff0085cae95a63a090b4`  
**Versión Área 2:** 0.12.86  
**PR:** [#87](https://github.com/jmpixelapp-jpg/desarrollo/pull/87)

### Evidencia de CI del commit en main

- Build/typecheck Área 1: success.
- Build/typecheck Área 2: success.
- Suite Área 1: **1131/1131**, 0 fallidas.
- Suite Área 2: **951/951**, 0 fallidas.
- Auditoría de los 30 paquetes originales, comprobación de muestras base e ingesta de recursos locales: success.
- Auditoría de QA sintético (30 idiomas / 97 variantes): success. Sigue siendo evidencia técnica sintética, no corpus empírico.
- Build/typecheck Área 3: failure ajeno a DATA-35, con cuatro errores TypeScript en archivos de Área 3:
  - `3/src/narrative-document-continuity.ts:148` — TS2345, el tipo de destino se resuelve como `never`.
  - `3/src/narrative-pronoun-continuity-context.ts:63` — TS7006, parámetro `candidate` sin tipo.
  - `3/src/narrative-pronoun-dialogue-bridge.ts:90` — TS7006, parámetro `c` sin tipo.
  - `3/src/narrative-pronoun-dialogue-bridge.ts:100` — TS7006, parámetro `candidate` sin tipo.
- Por el fallo de compilación de Área 3, CI omite la suite e integración de esa área en estos dos workflows; no se presenta esa frontera como verificada en este commit.

### Resultado comprobable del lote regional recibido desde Área 1

- 67/67 tags regionales recibidos; 30/30 códigos base representados.
- 65 registros conservados como candidatos no registrados.
- 2 registros bloqueados: `nb-NO` y `nn-NO`; ambos omiten `languageName` y traen `scriptCodes: [null]`. Se informan ambas razones por fila; no se adivina ni corrige metadata fuente.
- Estado global: `partial-unregistered-draft`.
- La CLI no expone lemas, glosas, ejemplos ni texto fuente.

### Restricciones preservadas

Todos los registros siguen siendo borradores propios asistidos por IA, con revisión nativa/regional, derechos y privacidad pendientes; no son gold ni corpus empírico y no se integran en `manifest.resources`. `packageIntegration: false`; `gateEffect: none`.

**Puertas sin cambio:** RUNTIME-30 0/30; G-DATA-30 0/30; G-EXTRACT-30 integral 0/30; corpus humano recibido 0; interpretación BLOQUEADA. El siguiente trabajo continúa en adquisición/recepción y validación original por idioma/variante. No iniciar interpretación por haber recibido estos candidatos.
