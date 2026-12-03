# Estado de Fase 3 — Interpretación de datos originales en 30 idiomas

**Corte de auditoría:** 2026-12-01. **Estado:** pendiente de datos base de Fase 2.

## Evidencia inspeccionada
- Carpeta 3 contiene analizadores y adaptadores para calidad textual, métricas de estilo y análisis narrativo.
- Sus fixtures sintéticos incluyen cobertura técnica para 97 etiquetas BCP-47; el README advierte que no constituyen corpus humano ni validación lingüística.
- El README describe que algunos handlers aún no están conectados y que varias integraciones requieren validación adicional.
- La existencia de analizadores, fixtures y pruebas no demuestra que se hayan interpretado lotes persistidos de la nueva Fase 2 en los 30 idiomas.

## Próximo trabajo al abrir la fase
1. Consumir únicamente los lotes base de 30 idiomas ya almacenados en Carpeta 2.
2. Ejecutar análisis por idioma y persistir resultados trazables al ID y hash del texto fuente.
3. Registrar versión de analizador, métricas, hallazgos, errores y limitaciones.
4. Probar el recorrido completo archivo → lectura → interpretación → resultado.
5. Publicar una matriz con los 30 idiomas y ejecuciones reales; cero si no existe resultado.

No declarar interpretación completada a partir de código compilado, fixtures ni ejemplos desconectados.


## Directiva vigente del propietario — objetivo de cierre 2026-12-03

El propietario ha ordenado priorizar el desarrollo directo y terminar COMPRENSIÓN-30 hoy. La ejecución debe concentrarse en interpretación funcional de escritos completos, integración y pruebas; no en planes o cambios periféricos. La instrucción operativa completa está al inicio de `PLAN_DE_TRABAJO.md`. Esta fecha objetivo no permite falsear el estado: la aceptación integral requiere evidencia válida, pruebas ejecutadas y cobertura real; los bloqueos externos se reportarán de forma explícita.


## Actualización de interpretación textual — 2026-12-03

La vertical inicial español/portugués ahora produce candidatos de proposición a nivel de oración y enlaza evidencia local de predicado, negación y modalidad. Las estructuras con varios candidatos verbales se marcan ambiguas; no se inventan roles semánticos. Esta capacidad es experimental y de inventario limitado, con pruebas sintéticas aún pendientes de ejecución/CI. No representa cobertura completa de los 30 idiomas.


## Auditoría ejecutada — 2026-12-03 (CI, commit 07238dc30992e4a33bb8b7d0bad873c8105b0f4a)

La ejecución de GitHub Actions **Area 3 Literary Analysis Quality** terminó correctamente en el run [47070501591](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47070501591). Pasaron instalación, build y pruebas unitarias de Áreas 1 y 2, type-check de Área 3, build y suite de Área 3, análisis de muestras originales y pruebas de integración entre áreas.

El artefacto `own-language-sample-analysis` fue inspeccionado. Su informe identifica el origen exacto:
- Archivo: `1/data/own-language-packs/drafts/own-original-language-samples-30-v0.1.0.jsonl`
- SHA-256: `2d8873d067cfc80d1df3ad8a04246da4915e5fa209b52891f42483b291b1cc6e`

**Resultados reproducibles del informe:**
- 30 códigos de idioma, 3 muestras sintéticas originales por idioma: 90 muestras.
- 90/90 muestras pasaron análisis superficial.
- 9/90 muestras recibieron análisis inicial de candidatos proposicionales; 81/90 se abstuvieron por idioma sin soporte.
- Los idiomas con análisis de candidatos son inglés (`en`), español (`es`) y portugués (`pt`); 27 idiomas quedaron en abstención.
- 18 candidatos proposicionales y 27 candidatos predicativos; 3 hallazgos de interpretación.
- 0 construcciones modales contabilizadas en este lote.

**Límite de validez:** el propio informe clasifica las muestras como borradores originales generados por el asistente, no corpus empírico, no revisadas por humanos, sin anotación gold y sin texto de terceros copiado. Por tanto, este resultado prueba ejecución técnica del pipeline sobre muestras sintéticas, no comprensión validada, ni cobertura interpretativa de 30 idiomas, ni rendimiento sobre corpus real.

**Próximo trabajo prioritario:**
1. Conectar la ingestión de lotes empíricos licenciados de Área 1/2 con el intérprete y el ledger de Área 3, preservando ID, idioma y hash de origen.
2. Ampliar la interpretación de escritos completos más allá de candidatos de predicado: alcance de negación/modalidad, relaciones entre proposiciones, participantes, correferencia y causalidad con evidencia trazable.
3. Mantener abstención explícita en idiomas sin cobertura; no convertir fixtures de 30 idiomas en afirmaciones de soporte.
4. Añadir evaluación gold adjudicada por revisores competentes por idioma antes de calcular métricas de comprensión.

El estado de cierre continúa **parcial**: CI técnica aprobada para el commit citado; comprensión empírica multilingüe no validada.


## Corrección del alcance de la auditoría — 2026-12-03

La inspección del informe y del código detectó que el script de análisis de muestras solo invocaba el intérprete para `en`, `es` y `pt`, aunque el motor y sus pruebas ya incluían candidatos de predicado/proposición y negación discontinua francesa `ne...pas`. Se corrigió `3/scripts/analyze-own-language-sample-drafts.mjs` para incluir también `fr` y actualizar las listas de idiomas con análisis y de abstención.

- Commit de corrección: `9383da040e3a28b31bc1caeb129bb50f43096983`.
- El resultado previo (9/90 muestras, 3 idiomas) sigue siendo la evidencia del run anterior, no se presenta como resultado de esta corrección.
- La nueva cifra de análisis francés queda pendiente de la ejecución CI disparada por este commit y de la inspección de su artefacto.
- Esta ampliación solo aprovecha las reglas francesas explícitas existentes; no amplía el soporte a los otros 26 idiomas ni convierte las muestras sintéticas en corpus empírico.


## Resultado confirmado tras incluir francés — CI run 47071317007

Se inspeccionó el artefacto `own-language-sample-analysis` generado por el commit `62c02751774f3af998f314e0da181110c27f4e69`. Este resultado sustituye las cifras provisionales del run anterior para el análisis actual de borradores:

- 90/90 muestras procesadas superficialmente; 30 idiomas con 3 muestras sintéticas por idioma.
- 12/90 muestras pasaron por análisis de candidatos en inglés, español, portugués y francés.
- 30 candidatos predicativos y 21 candidatos de proposición distribuidos en 11 muestras.
- 3 hallazgos negativos interpretativos; 0 construcciones modales detectadas en este lote.
- 26 idiomas permanecen en abstención explícita.
- El lote continúa clasificado como borradores sintéticos no empíricos, no revisados por humanos y sin anotación gold.

Desglose del artefacto por idioma con soporte inicial:
- Inglés: 10 candidatos predicativos, 6 proposiciones.
- Español: 9 candidatos predicativos, 6 proposiciones.
- Portugués: 8 candidatos predicativos, 6 proposiciones.
- Francés: 3 candidatos predicativos, 3 proposiciones.

## Segunda tanda de implementación — 2026-12-03

Se detectó que `have/has/had` podía contabilizarse como predicado separado delante de participios pasados ingleses inventariados, produciendo ambigüedades espurias en ejemplos como `had stopped` y `had used`. Se añadió una lista cerrada de participios ingleses para evitar duplicar el auxiliar perfecto como candidato léxico, conservando el participio como candidato predicativo y dejando sin resolver el tiempo/aspecto.

- El cambio incrementa el intérprete a versión `0.13.0` y publica un identificador de cobertura actualizado.
- Se añadieron pruebas para `had stopped`, `had used` y `had a folded map`, para evitar suprimir el uso léxico de `have`.
- Se actualizó el informe de muestras para que los idiomas soportados y las abstenciones declaradas sean coherentes, y para contabilizar candidatos auxiliares de soporte `do`.
- La CI de esta tanda está en curso; los commits anteriores que contenían el cambio de motor antes de actualizar la expectativa de una prueba antigua fallaron precisamente por esa expectativa obsoleta. No se declara aprobada la nueva tanda hasta revisar el run del HEAD.

## Integración de corpus y ledger — auditoría de arquitectura

La ruta de admisión de material humano exige referencias de derechos directos, originalidad, privacidad aprobada, verificación independiente de bytes, dos revisiones independientes y autorización registrada en un ledger encadenado con anclaje externo. El adaptador de Área 1 exige el alcance completo de variantes de los 30 idiomas y verifica que el lote incremental no sustituya ese alcance. La importación controlada falla de forma cerrada si faltan bytes, revisiones, autorización o anclaje.

El ledger de interpretación documental de Área 3 compone anotaciones de proposiciones, entidades, participantes y relaciones con evidencia de offsets exactos; explícitamente no genera interpretaciones semánticas ni rellena vacíos. La integración real con corpus empírico requiere superar admisión y producir anotaciones revisadas, no basta con los 90 borradores sintéticos.


## Cierre de la segunda tanda — CI aprobada

La ejecución completa de GitHub Actions **Area 3 TypeScript build and tests**, run `47073754311`, terminó con `success` para el commit `9f65260823e26d587875806d8213d5adff17cc04`. Se aprobaron, en el mismo flujo:
- instalación y build de Área 1, sus pruebas unitarias y benchmark;
- build y pruebas unitarias de Área 2;
- instalación, type-check, build y pruebas unitarias de Área 3;
- análisis de las 90 muestras originales sintéticas;
- integración entre áreas.

El artefacto nuevo `own-language-sample-analysis` (`15702781983`) fue descargado e inspeccionado. Resultados del intérprete `0.13.0`:
- 90/90 muestras con análisis superficial.
- 12/90 muestras procesadas por el intérprete inicial (3 muestras en cada uno de en/es/pt/fr); 26 idiomas continúan en abstención.
- 28 candidatos predicativos, 21 candidatos de proposición en 11 muestras y 1 candidato auxiliar `do` de soporte.
- 3 hallazgos de negación; 0 construcciones modales detectadas en este lote.
- Desglose de candidatos predicativos/proposiciones: en 8/6, es 9/6, pt 8/6, fr 3/3.
- La corrección de perfecto inglés reduce los candidatos predicativos de 30 a 28 y evita contar `had` como predicado separado en `had stopped` y `had used`; la oración con dos cláusulas sigue marcada como ambigua cuando corresponde.

**Resultado de cierre de esta tanda:** CI técnica aprobada para el commit citado y artefacto reproducible inspeccionado. No implica comprensión empírica validada: las 90 muestras siguen siendo borradores sintéticos sin revisión humana ni anotación gold. El soporte interpretativo sigue limitado a reglas iniciales en cuatro idiomas; no se declara cobertura de comprensión en 30 idiomas.


## Tercera tanda de implementación — 2026-12-03

Se amplió el inventario francés con candidatos modales de `pouvoir` y `devoir` (formas presentes, imperfecto y condicional enumeradas) y un inventario inicial explícito de infinitivos. La regla conserva lecturas alternativas —posibilidad/permiso u obligación/inferencia— sin escoger una fuerza modal. Se añadieron pruebas para `peut venir`, `pourraient travailler`, `doit partir`, `devraient répondre` y la combinación negativa `ne peut pas venir`.

- Versión del intérprete: `0.14.0`.
- Cobertura declarada: se añade detección inicial de candidatos modales franceses; no se afirma comprensión general del francés ni resolución de alcance.
- Pendiente de esta tanda: ejecución de build, pruebas unitarias, integración y análisis actualizado de muestras en CI. Los resultados anteriores no se reutilizan como validación de este cambio.


## Cuarta tanda de implementación — cláusulas coordinadas

El intérprete `0.15.0` incorpora una segmentación conservadora de unidades coordinadas en inglés, español, portugués y francés. Solo divide una oración cuando encuentra una conjunción enumerada y existen candidatos predicativos reconocidos a ambos lados. Cada unidad conserva offsets UTF-16 del documento original; los hallazgos negativos y modales se enlazan por ubicación dentro de la unidad, no por compartir únicamente la oración ortográfica.

Pruebas añadidas:
- Español: `Ana no viene y Pedro trabaja` produce dos candidatos y mantiene `no` únicamente en la primera unidad.
- Portugués: coordinación con `e` y negación `não`.
- Francés: coordinación con `et` y negación discontinua `ne...pas`.
- No se divide si no hay candidato reconocido a ambos lados.

Límites explícitos: esta regla no resuelve subordinadas, elipsis de sujeto, coordinación de predicados con sujeto compartido, conjunciones dentro de citas ni estructuras coordinadas complejas. Por tanto, no constituye un analizador sintáctico general. La primera ejecución de CI para esta tanda confirmó el typecheck, pero falló en seis expectativas de regresión: tres conservaban el comportamiento anterior de una única proposición ambigua y tres incluían puntuación final fuera del segmento. Se actualizaron esas expectativas para validar la separación coordinada y los offsets efectivos; la nueva ejecución CI queda pendiente.


### Validación CI de la segmentación coordinada

La ejecución `47077115125` sobre el commit `cae797ecf0798f763cffb65b2476bde725cf5bca` terminó con `success`. Pasaron la compilación y pruebas de las Áreas 1, 2 y 3, el análisis de las 90 muestras originales y las pruebas de integración transversal. La documentación de este resultado no convierte las 90 muestras sintéticas en corpus empírico ni amplía por sí sola los idiomas con análisis sintáctico.

Se amplió después la batería de regresión para conjunciones adversativas en inglés, español, portugués y francés, y para una secuencia española de tres cláusulas con negación local. Esta extensión de pruebas requiere su propia ejecución CI; no se atribuye todavía a la validación anterior.


## Quinta tanda de implementación — subordinadas pospuestas (0.16.0)

Se añadió una primera segmentación de subordinadas pospuestas para inglés, español, portugués y francés. La regla solo divide cuando un conector subordinante explícitamente enumerado aparece entre candidatos predicativos reconocidos a ambos lados. Cada candidato posterior expone `clauseRelation: subordinate` y `connectiveEvidence` con offsets exactos; el primer segmento conserva `independent`. Los conectores incluidos en esta tanda son `because/although/if/since`, `porque/aunque/si`, `porque/embora/se` y `quand/lorsque/si`.

Se incorporaron pruebas para los cuatro idiomas, para negación dentro de la subordinada sin filtrarla a la principal y para abstención cuando falta un candidato predicativo en uno de los lados. El contrato sube a `0.16.0`.

Límites: solo se cubren subordinadas pospuestas con conectores de una palabra de los inventarios; no se resuelven subordinadas antepuestas, conectores pluriverbales (`parce que`, `bien que`), relativas, interrogativas indirectas, adjuntos no finitos, ni el alcance semántico de la relación. `clauseRelation` identifica la señal léxica, no el significado causal, condicional o concesivo completo.


### Validación y métricas de 0.16.0

La ejecución CI `47078690483` terminó con `success` sobre el commit `dd2fe0e82a1d49c1e4cb713441028812879ef00a`. Pasaron el typecheck, las pruebas unitarias y de muestras de Área 3, el análisis de las 90 muestras y la integración transversal con Áreas 1 y 2. El analizador ahora agrega los candidatos por relación (`independent`, `coordinated`, `subordinate`) en el resumen global del informe. Las cifras se calculan solo sobre las muestras con interpretación disponible; los 26 idiomas restantes continúan en abstención explícita. Las muestras siguen siendo borradores sintéticos no revisados por humanos, no un corpus empírico ni una validación de comprensión.


## Sexta tanda de implementación — subordinantes pluriverbales franceses (0.17.0)

Se amplía el inventario francés de subordinación pospuesta con los conectores pluriverbales `parce que` y `bien que`. La detección conserva la frase conectiva completa como evidencia con offsets exactos, en lugar de dividirla en palabras independientes. Se añaden regresiones para ambas construcciones y para negación francesa `ne...pas` dentro de una subordinada causal, verificando que la polaridad no se propague a la cláusula principal.

Esta tanda sigue siendo segmentación léxica conservadora: no demuestra que la subordinada sea causal o concesiva en todos los contextos, no analiza subordinación antepuesta ni resuelve ambigüedades, citas, elipsis o sintaxis francesa general. La evidencia registra el conector literal y la relación subordinada candidata, no una interpretación semántica adjudicada.

La validación de la revisión 0.17.0 queda pendiente de CI sobre el HEAD actualizado. Las cifras históricas de los borradores sintéticos no se reutilizan como evidencia de esta ampliación.


## Séptima tanda de implementación — subordinación antepuesta conservadora (0.18.0)

El intérprete ahora reconoce un patrón limitado de subordinación antepuesta en inglés, español, portugués y francés: conector subordinante al inicio de la oración, cláusula con candidato predicativo antes de una coma y cláusula principal con candidato predicativo después de la coma. La cláusula inicial recibe `clauseRelation: "subordinate"`; la posterior, `"independent"`. La evidencia del conector conserva offsets exactos. Se añaden regresiones multilingües y una prueba de alcance local de negación en una subordinada antepuesta española.

No se generaliza esta regla a conectores en posición media, subordinadas sin coma, citas, elipsis, relativas, ni análisis sintáctico completo. El etiquetado sigue siendo una hipótesis léxica/estructural candidata, no una interpretación semántica adjudicada. La validación de 0.18.0 depende de CI sobre el commit final.


## Octava tanda de implementación — prioridad de conectores y regresiones negativas (0.19.0)

Se endureció la selección de conectores al construir patrones de segmentación: las alternativas se ordenan por longitud descendente antes de crear las expresiones regulares. Esto prioriza conectores pluriverbales frente a alternativas más cortas cuando sus formas comparten prefijo, tanto en límites de cláusula como en la detección de subordinadas antepuestas. Los inventarios actuales son literales alfabéticos y con espacios; esta modificación no añade nuevos conectores ni amplía idiomas.

Se añadieron regresiones negativas para dos casos que no deben producir una subordinada antepuesta: falta un predicado reconocido después de la coma, o falta uno antes de ella. La integración ahora exige el identificador de cobertura 0.19.0. El analizador de las 90 muestras expone además `preposedMultiwordSubordinateConnectiveCandidateCount`, separando conectores pluriverbales antepuestos del total de conectores pluriverbales.

**Límites:** el orden de alternativas reduce colisiones por prefijo, pero no resuelve homografía ni ambigüedad contextual; tampoco añade gramática productiva. Se mantiene la cobertura interpretativa inicial en cuatro idiomas y la abstención en los otros 26. La CI del HEAD `30c1728` terminó correctamente (ejecución 47082914080): compilación y pruebas de las Áreas 1 y 2, typecheck y pruebas del Área 3, análisis de las 90 muestras y pruebas de integración transversal. El artefacto `own-language-sample-analysis` quedó publicado. El informe registra 90/90 análisis de superficie, 12 muestras con análisis candidato, 25 candidatos de proposición (21 independientes, 3 coordinados y 1 subordinado), 28 candidatos predicativos, 3 hallazgos de interpretación y 0 construcciones modales. En ese conjunto no aparecieron subordinadas antepuestas ni conectores pluriverbales. Solo 4 idiomas tienen análisis proposicional; 26 se abstienen. Estos datos describen borradores sintéticos creados por el asistente, no un corpus empírico ni validación humana.

## Validación integral 2026-12-03

La ejecución `47156582561` del commit `50d275ca571ecebf8b4b69b60425c51795481f60` finalizó con éxito: builds y pruebas de las tres áreas, 90 muestras, 1.940 escritos e integración transversal. El informe de corpus registra 1.940 documentos distribuidos en 97 tags (20 por tag). El intérprete proposicional actual produjo análisis candidato para 340 documentos de inglés, español, portugués y francés; los otros 1.600 documentos de 26 idiomas quedaron en abstención explícita. Se contabilizaron 745 candidatos predicativos, 676 proposicionales, 24 hallazgos negativos, 12 construcciones modales y 62 proposiciones ambiguas. Estos conteos no son métricas de precisión ni validación de comprensión: el corpus es sintético, no revisado por humanos y no gold.

Artefactos: [informe de muestras](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47156582561) y [ejecución integral](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47156582561).


## Novena tanda de implementación — candidatos conservadores en alemán e italiano (0.22.0)

Se amplió el intérprete proposicional experimental de cuatro a seis idiomas. Se incorporan inventarios finitos explícitos para alemán e italiano, inventarios acotados de infinitivos y modales, conectores coordinantes/subordinantes y patrones de negación limitados: alemán con la partícula nicht inmediatamente posverbal y negación local entre modal e infinitivo; italiano con non/mai ante formas enumeradas y modales enumerados.

Las reglas producen únicamente candidatos. No constituyen cobertura gramatical general, no resuelven alcance semántico, caso, orden libre alemán, clíticos italianos, tiempos compuestos, concordancia, voz, argumentos ni desambiguación contextual. La ausencia de coincidencia no es evidencia de ausencia de predicado. Se añadieron pruebas para negación alemana posverbal, modal alemán negado, negación preverbal italiana, modal italiano, coordinación y conservación exacta de offsets/evidencias con Unicode.

**Estado de validación:** los commits da20a9a, eabf011 y 1963b4c contienen la ampliación y sus regresiones; la ejecución integral del HEAD con las pruebas nuevas debe terminar antes de declarar la versión 0.22.0 validada. Los recuentos del corpus de 1.940 escritos deben recalcularse con ese HEAD: no se deben reutilizar como si fueran de seis idiomas los resultados previos de cuatro idiomas. El soporte interpretativo permanece en seis de treinta idiomas; los otros veinticuatro deben continuar en abstención explícita.


## Décima tanda — límites Unicode en conectores italianos (0.23.0)

Se sustituyeron los límites de palabra ASCII de la detección de conectores por límites explícitos de letras y marcas Unicode. La corrección evita perder conectores italianos acentuados al final, como «perché», y aplica la misma frontera en conectores pospuestos y antepuestos. Se incorporan pruebas de subordinación italiana en ambas posiciones, verificación de offsets literales y un caso negativo para impedir coincidencias dentro de palabras mayores.

La ampliación no convierte la regla en un analizador sintáctico italiano general: sigue exigiendo candidatos predicativos reconocidos a ambos lados, puntuación en subordinación antepuesta y conectores del inventario cerrado. La evaluación de esta revisión queda sujeta a la ejecución integral de CI.


### Corrección complementaria 0.23.1 — infinitivos modales alemanes

La regresión de CI identificó que ciertos infinitivos alemanes incluidos tanto en el inventario verbal como en el inventario de infinitivos (por ejemplo, «kommen») podían duplicarse como candidatos finitos dentro de una construcción modal. Se ajustó la clasificación para no volver a emitir el infinitivo como verbo finito cuando sigue a un modal reconocido, directamente o tras la partícula negativa admitida. La prueba exige un único candidato auxiliar modal y conserva el infinitivo como predicado de la construcción. La corrección queda pendiente de la siguiente CI integral.


## Validación integral de la revisión 0.23.1 — 2026-12-03

La ejecución `47162736597` del commit `180a9c170aefd62832e1ad01a84256c3420e0207` finalizó con `success`. Pasaron build y pruebas de las Áreas 1, 2 y 3, typecheck de Área 3, análisis de las 90 muestras, análisis de los 1.940 escritos y pruebas de integración transversal.

La cobertura experimental del intérprete proposicional queda en seis de treinta idiomas: inglés, español, portugués, francés, alemán e italiano. En el corpus de Área 2, 480 documentos recibieron análisis candidato y 1.460 quedaron en abstención explícita; los 24 idiomas restantes no se interpretan. En las 90 muestras, 18 recibieron análisis candidato y 72 se abstuvieron. Los resultados se recalcularon en la misma ejecución integral y están documentados en los artefactos publicados.

La versión 0.23.1 corrige además los límites Unicode de conectores italianos acentuados y evita duplicar infinitivos alemanes como verbos finitos dentro de construcciones modales. La CI valida el código y las regresiones, pero no sustituye la revisión humana ni la evaluación gold. No debe declararse comprensión de los 30 idiomas.


## Validación integral de la revisión 0.24.0 — 2026-12-03

La ejecución `47165344237` del commit `1b7eaf763850f61be7ba742f72f6faed3e20869b` finalizó con `success`. Pasaron build y pruebas de Áreas 1, 2 y 3, typecheck de Área 3, análisis de las 90 muestras, análisis de los 1.940 escritos e integración transversal.

La cobertura experimental del intérprete proposicional queda en siete de treinta idiomas: inglés, español, portugués, francés, alemán, italiano y neerlandés. En el corpus de Área 2, 540 documentos recibieron análisis candidato y 1.400 quedaron en abstención explícita; los otros 23 idiomas no se interpretan. En las 90 muestras, 21 recibieron análisis candidato y 69 se abstuvieron.

La revisión 0.24.0 añade inventarios cerrados de verbos, modales e infinitivos neerlandeses; negación posverbal con `niet/nooit`; coordinación y subordinación con conectores enumerados; y regresiones para construcciones modales, alcance limitado y abstención ante adverbios intermedios. La CI valida código y regresiones, no comprensión general ni evaluación humana. No debe declararse comprensión de los 30 idiomas.


## Validación integral de la revisión 0.25.0 — 2026-12-03

La ejecución GitHub Actions `47226782882`, sobre el commit `fc36f28dcadb261c051d557837c64846b7bbd233`, finalizó con `success`. Se corrigió una aserción de integración que seguía contando siete idiomas interpretables aunque el intérprete ya incluía sueco (`sv`); la corrección actualiza las particiones de muestra admitida/abstenida a ocho idiomas y no modifica el motor ni las carpetas 1/2 en este commit.

**Puertas técnicas superadas en la misma ejecución:** build y pruebas de Área 1; build y pruebas de Área 2; type-check, build y pruebas unitarias/de muestras de Área 3; análisis de las 90 muestras; análisis de los 1.940 escritos; publicación de ambos informes; y pruebas de integración transversal.

**Informe de 90 muestras sintéticas:** 30 idiomas, 3 muestras por idioma; 90/90 análisis superficial; 24/90 con análisis candidato en los ocho idiomas admitidos (en, es, pt, fr, de, it, nl, sv) y 66/90 con abstención explícita. Se registraron 36 candidatos predicativos, 33 candidatos proposicionales y 92 candidatos de conectores. El origen es `1/data/own-language-packs/drafts/own-original-language-samples-30-v0.1.0.jsonl`, SHA-256 `2d8873d067cfc80d1df3ad8a04246da4915e5fa209b52891f42483b291b1cc6e`.

**Informe de corpus escrito de Área 2:** 1.940 documentos en 30 idiomas y 97 tags (20 documentos por tag); 600 documentos con análisis candidato y 1.340 con abstención; 1.289 candidatos predicativos, 1.186 candidatos proposicionales, 40 hallazgos negativos, 19 construcciones modales y 95 proposiciones ambiguas. Los idiomas sin soporte permanecen en abstención explícita.

Artefactos de la ejecución: `own-language-sample-analysis` y `area2-written-corpus-interpretation`, publicados en [GitHub Actions run 47226782882](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47226782882).

**Límite de validez:** ambas fuentes se clasifican como textos originales generados para el proyecto, no corpus humano, no revisados por personas y no gold. Los conteos demuestran ejecución reproducible y cobertura candidata limitada; no demuestran comprensión semántica validada ni calidad lingüística general en los 30 idiomas. La aceptación integral del objetivo COMPRENSIÓN-30 continúa pendiente de datos empíricos adecuados y evaluación gold por idioma.
