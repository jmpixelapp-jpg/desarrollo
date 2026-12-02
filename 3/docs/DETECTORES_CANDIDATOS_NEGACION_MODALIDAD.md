# Detectores léxicos de negación y modalidad

## Alcance real

Los módulos `multilingual-negation-candidates.ts` y `multilingual-modality-candidates.ts` buscan formas de un inventario inicial por idioma. Sus resultados son candidatos con offsets y evidencia literal; no son análisis sintácticos ni interpretaciones semánticas. El contexto adjunto es un segmento ortográfico aproximado, no una oración analizada.

## Colisiones entre categorías modales

Una misma forma puede estar en varias listas de modalidad. Por ejemplo, `may` puede ser posibilidad o permiso; `puede` puede recibir etiquetas de posibilidad y permiso en el inventario español. Antes, el detector emitía dos candidatos sin marcar en el objeto que compartían la misma evidencia.

Ahora cada candidato incluye `categoryAmbiguity`:

- `cross-category-ambiguous`: el mismo tramo literal fue detectado en más de una categoría. Se conservan las alternativas y no se elige una.
- `single-category-lexical-cue`: solo una categoría del inventario coincide con ese tramo; tampoco equivale a una interpretación confirmada.

Las pruebas comprueban los dos casos anteriores y un ejemplo de obligación sin colisión. Esta marca evita confundir duplicidad de etiquetas con dos operadores distintos.

## Limitaciones pendientes

- No se resuelve ambigüedad mediante sintaxis, sujeto, tiempo, aspecto o contexto discursivo.
- No hay etiquetado humano ni validación por hablantes incorporada en estos fixtures.
- Los inventarios son pequeños y no exhaustivos; las formas morfológicas productivas y variantes regionales requieren trabajo específico.
- La segmentación de contexto por puntuación es aproximada.
- Los ejemplos de pruebas son sintéticos y no demuestran comprensión efectiva en los 30 idiomas.

## Negación discursiva frente a proposicional (señal heurística)

El detector de negación añade `contextSignal`:

- `sentence-initial-discourse-marker-possible`: la coincidencia está al inicio del segmento y va seguida de puntuación compatible con una respuesta o marcador discursivo (por ejemplo, `No, gracias.`).
- `propositional-context-unresolved`: no se activa esa señal superficial. Este valor no confirma que la negación sea proposicional.

La señal se propaga por el linker. El auditor de operadores excluye provisionalmente las pistas marcadas como posible marcador discursivo de sus combinaciones negación-modalidad y las cuenta en `discourseMarkedNegationCues`. El enlace aún puede mostrarlas para revisión. La regla es deliberadamente conservadora y no es un clasificador discursivo: puede excluir casos legítimos de negación proposicional con puntuación enfática, y puede no detectar respuestas discursivas sin puntuación.

## Morfemas negativos unidos a la palabra

Se amplió la detección superficial para dos fenómenos concretos:

- Inglés: `n't` se busca como clítico unido a la forma verbal (por ejemplo, `isn't`). La coincidencia se devuelve con sus offsets propios; no se reconstruye ni clasifica el verbo auxiliar.
- Coreano: se permite localizar los elementos negativos del inventario dentro de una forma verbal (por ejemplo, `않` en `않았다`). El hallazgo sigue siendo un candidato morfológico superficial, no una segmentación morfémica validada.

Se agregaron pruebas para las formas positivas y para una palabra inglesa que no contiene el clítico. Esto no equivale a cobertura morfológica completa: no se generaliza la regla a todos los idiomas ni se resuelve alomorfía, segmentación, alcance o ambigüedad.

## Sufijos modales turcos: detección acotada

El inventario turco incluía marcadores escritos como `-ebilir`, `-meli` y `-malı`, pero el detector los buscaba literalmente con el guion. Ese guion representa un límite morfológico, no un carácter presente en el texto; por tanto, la búsqueda anterior no encontraba formas como `yapabilir` o `gitmeli`.

Ahora el detector:
- busca `-ebilir` y `-abilir` al final de una palabra para posibilidad/capacidad;
- busca `-meli` y `-malı` al final de una palabra para obligación;
- devuelve solo el tramo del sufijo como evidencia y marca `cueMorphology: "suffix-form"`;
- marca las formas léxicas ordinarias como `cueMorphology: "lexical-form"`.

La condición de final de palabra reduce coincidencias internas como `yapılabilirlik`, pero no valida raíz, armonía vocálica, morfemas intermedios ni lectura modal. Es un detector de candidatos acotado, no un analizador morfológico turco.

## Límites de palabra frente a prefijos negativos (checo y coreano)

La revisión de coincidencias internas encontró que permitir cualquier posición dentro de palabra para checo y coreano era demasiado permisivo: la forma checa `ne` podía aparecer dentro de palabras como `konečně`, y la forma coreana `안` podía aparecer en `동안` sin funcionar como negación.

Se restringió el comportamiento:
- Checo: `ne` puede detectarse como prefijo solo al comienzo de una palabra; las demás formas checas conservan límites ordinarios.
- Coreano: se eliminó la búsqueda interna general. Solo `않` conserva una regla acotada de prefijo de palabra para formas flexionadas como `않았다`; las demás pistas deben respetar límites ordinarios.
- Chino, japonés y tailandés conservan búsqueda interna por sus convenciones de segmentación escrita, pero eso sigue siendo una fuente potencial de falsos positivos y requiere revisión por idioma.

Se añadieron pruebas adversariales para `konečně`, `nepřišel`, `동안` y `않았다`. Estas reglas reducen dos falsos positivos concretos; no constituyen segmentación morfológica ni validación lingüística humana.

## Coincidencias internas de palabra: chino, japonés y tailandés

La auditoría de homógrafos confirmó que habilitar coincidencias internas puede devolver secuencias que no funcionan como negación: `不` en `不但` (construcción correlativa «no solo… sino también») y `ない` dentro de `危ない` («peligroso»). En tailandés, la ausencia habitual de espacios entre palabras también hace necesaria una búsqueda interna, pero la coincidencia por sí sola no prueba la función de la secuencia.

Para no ocultar esas coincidencias ni presentarlas como interpretación, cada candidato ahora declara `matchContext`:

- `word-boundary-or-prefix`: la coincidencia está en un límite ortográfico o corresponde a un prefijo acotado.
- `word-internal-context-required`: la coincidencia queda adyacente a letras/marcas/números en al menos uno de sus lados y exige análisis léxico contextual, salvo prefijos declarados explícitamente.

El linker de proposiciones conserva la misma marca. La etiqueta no resuelve el homógrafo ni cambia `interpretationStatus: not-interpreted`. Se añadieron fixtures sintéticos para `不但`, `危ない`, una forma tailandesa y un control español. No se eliminan coincidencias internas automáticamente porque eso también descartaría negaciones productivas legítimas.


## Coincidencias internas en detectores de modalidad

La misma cautela aplicada a negación se extiende ahora a modalidad. En chino, japonés y tailandés la búsqueda dentro de secuencias continuas puede localizar formas modales sin que el detector haya establecido su segmentación o función. Ejemplos de fixtures: `可以` dentro de `他可以来`, `可能` dentro del compuesto `可能性`, y `ได้` unido a `ทำ` en `เขาทำได้`.

Cada candidato modal incorpora `matchContext`:

- `word-boundary-or-prefix`: forma separada según los límites observables o sufijo turco explícitamente acotado.
- `word-internal-context-required`: forma adyacente a letras/marcas/números; requiere análisis contextual y no se considera lectura modal confirmada.

El linker propaga la marca. No se suprimen estas coincidencias, pues algunas construcciones válidas unen gráficamente los elementos modales; tampoco se interpretan como modalidad confirmada. Las pruebas añadidas son sintéticas.


## Prioridad de expresiones modales completas

La revisión detectó que una expresión compuesta podía producir además candidatos espurios por sus subcadenas. En francés, `peut-être` se encontraba como posibilidad, pero la secuencia `peut` contenida en ella también podía activar la categoría de permiso. El detector ahora conserva la coincidencia léxica más larga cuando varias formas empiezan exactamente en el mismo offset. Esta regla no resuelve ambigüedad de la expresión completa: `peut` independiente continúa marcado como posibilidad/permiso cuando corresponde al inventario. Se añadieron pruebas sintéticas para ambos escenarios.


## Colisiones de expresiones compuestas en otros inventarios

La regla de coincidencia más larga también se documenta con dos casos adicionales: tailandés `ได้รับอนุญาต` frente a su secuencia inicial `ได้`, y vietnamita `được phép` frente a `được`. En ambos se conserva la expresión completa como permiso, sin emitir el fragmento inicial como candidato separado. Un control chino confirma que `可以` mantiene las dos categorías en el mismo tramo: esa es una colisión real de categorías y no una subcadena de una expresión más larga. Son pruebas sintéticas, no validación humana.


## Subcandidatos contenidos en expresiones más largas

La prioridad ya no se limita a candidatos que empiezan en el mismo offset. Si una coincidencia está completamente contenida en el tramo de una expresión léxica más larga, se suprime como subcandidato. Esto corrige el tailandés `ได้รับอนุญาต`, que contenía tanto `ได้` al inicio como `อนุญาต` más adelante. Las pruebas también verifican que pistas diferentes y adyacentes, como `may` y `must`, se conservan. La regla es ortográfica: no reemplaza un análisis morfosintáctico ni una revisión humana.


## Auditoría adicional de expresiones contenidas

La comparación de inventarios generó nuevas regresiones sintéticas: danés `må gerne` debe prevalecer sobre la coincidencia contenida `må`, y tailandés `เป็นไปได้` debe prevalecer sobre `ได้`. Un control con danés `måske` comprueba que una secuencia que solo comparte prefijo no se detecta dentro de una palabra. La comparación de cadenas es una herramienta de auditoría, no una prueba de que las expresiones sean semánticamente equivalentes ni de que el inventario sea exhaustivo.


## Homógrafos no modales conocidos

El detector modal añade `lexicalContextRisk`. En el inventario inglés marca `can`, `may` y `must` como `known-nonmodal-homograph-possible`, porque pueden aparecer también como sustantivos u otros usos no modales. No interpreta el contexto ni elige una lectura: el candidato permanece léxico y requiere revisión. Las demás formas reciben `no-specific-homograph-flag`, que significa únicamente que no hay una regla específica implementada, no que estén libres de ambigüedad. El linker propaga la marca. Las pruebas son sintéticas y no equivalen a evaluación lingüística humana.


## Corrección de integración de `lexicalContextRisk`

Una auditoría posterior detectó y corrigió dos omisiones: el mapa inglés de homógrafos ahora está declarado en el detector, y el linker copia `lexicalContextRisk` a cada enlace emitido. Las pruebas existentes incluyen comprobaciones para `can`, `may`, `must` y para la propagación de `can`. Estas pruebas están escritas pero no se han ejecutado en este entorno.


## Conservación de morfología modal en el enlace proposicional

La auditoría de consumidores encontró que `ModalityCandidate` ya distinguía `suffix-form` y `lexical-form`, pero `PropositionCueLink` no exponía esa propiedad. El linker ahora conserva `cueMorphology` en cada enlace; para candidatos de negación se usa `not-applicable`. Se añadieron regresiones sintéticas para el sufijo turco `-meli` y la forma léxica `gerekir`. La propagación solo conserva la clasificación superficial del detector: no valida segmentación ni interpreta modalidad.
