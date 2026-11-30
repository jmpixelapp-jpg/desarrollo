# Capacidad text-quality — diseño y límites

## Propósito

Ejecutar, bajo una solicitud explícita, un conjunto acotado de reglas deterministas de calidad superficial del texto. La operación devuelve candidatos y evidencias; nunca modifica el manuscrito.

## Entrada

`TextQualityInput` extiende `DocumentSnapshot` y requiere:

- `requestId`: identidad de la solicitud del usuario/anfitrión.
- `projectId`, `documentId`, `revision`: ámbito de aislamiento y versión exacta.
- `language`: `es`, `pt`, `en` o `und`.
- `text`: texto exacto del snapshot o fragmento.
- `sourceFormat`: formato declarado por el anfitrión.
- `baseOffset` opcional: offset UTF-16 absoluto del primer carácter del fragmento.
- `maxFindings` opcional: límite de resultados.

## Reglas incluidas en la versión 0.2.0

| Regla | Detección | Naturaleza |
|---|---|---|
| `repeated-word` | Dos tokens léxicos consecutivos iguales, separados por espacios horizontales, tabulaciones y/o coma, punto y coma o dos puntos; no cruza saltos de línea. Se abstiene ante partículas enfáticas breves repetidas con coma (no, no; sí, sí; muy, muy; não, não; sim, sim; muito, muito; tão, tão; no, no; yes, yes; yeah, yeah; very, very; so, so), que suelen ser construcciones discursivas válidas. | Candidato; puede ser repetición deliberada. |
| `space-before-punctuation` | Espacios horizontales antes de signos de puntuación. | Señal tipográfica; no cubre todas las convenciones editoriales. |
| `missing-space-after-punctuation` | Coma, punto y coma o dos puntos seguidos inmediatamente por un carácter no blanco; omite el caso en que el signo separa dos dígitos (decimal u hora). Si siguen signos de cierre, comprueba el espacio después de ellos y ancla allí la inserción; una comilla ASCII inmediatamente después de dos puntos se trata como apertura y recibe el espacio antes de la comilla. | Ancla de inserción; no inserta espacios dentro de comillas. |
| `multiple-spaces` | Dos o más espacios horizontales consecutivos en una línea. | Señal tipográfica; no colapsa tabulaciones ni saltos de línea. |
| `lowercase-sentence-start` | Letra minúscula tras inicio de texto o puntuación terminal y espacios. | Heurística conservadora; omite algunas abreviaturas frecuentes (Sr., Sra., Dr., Dra., etc., p. ej., EE. UU., U.S., U.K., e.g., i.e., a.m., p.m.); puede señalar elecciones estilísticas, diálogo o convenciones. |
| `es-article-number-agreement` | Determinantes plurales españoles `los/las/unos/unas` seguidos de una palabra incluida en un vocabulario explícito de sustantivos singulares frecuentes. | Candidato de posible discordancia de número; no infiere género, categoría gramatical ni contexto sintáctico. |
| `pt-article-number-agreement` | Determinantes plurales portugueses `os/as/uns/umas` seguidos de una palabra incluida en un vocabulario explícito de sustantivos singulares frecuentes. | Candidato de posible discordancia de número; no infiere género, categoría gramatical ni contexto sintáctico. |

## Evidencia y offsets

- Todos los offsets son unidades UTF-16, inicio inclusivo y final exclusivo.
- `excerpt` se obtiene del texto exacto mediante `slice(start - baseOffset, end - baseOffset)`.
- En una posible falta de espacio, la evidencia señala el signo de puntuación existente y la sugerencia conserva por separado el offset UTF-16 exacto donde se insertaría un espacio. Así la evidencia no tiene un rango vacío y la coma/punto y coma/dos puntos nunca se confunde con el texto que se reemplazaría.
- La evidencia incluye siempre proyecto, documento y revisión.
- Los IDs son deterministas y están delimitados por proyecto, documento, revisión, regla y rango; dos proyectos pueden reutilizar documentId sin colisionar.

## Límites y comportamiento

- Máximo 2.000.000 unidades UTF-16 por solicitud.
- Máximo 5.000 hallazgos devueltos.
- El resultado informa el total de candidatos y si hubo truncamiento.
- Si se alcanza `maxFindings`, el estado es `partial` y se informa el número omitido.
- No se calcula confianza numérica: no existe calibración estadística.
- No se corrige automáticamente ni se escribe en almacenamiento.
- El paquete no realiza descubrimiento autónomo ni tareas en segundo plano.

## Exclusiones deliberadas

No se afirma que esta versión detecte faltas ortográficas generales, errores morfológicos completos, sintaxis general, semántica, ambigüedad, voz autoral ni coherencia de trama. Las reglas de concordancia nominal y sujeto-verbo son experimentales y de alcance léxico cerrado. Esas capacidades requieren analizadores dedicados, corpus de pruebas multilingües y tratamiento de falsos positivos.


## Ajustes de robustez — segunda tanda

- La regla de repetición admite separadores de coma, punto y coma y dos puntos; por ejemplo, «No, no». Sigue siendo un candidato y no una corrección automática.
- La regla de espacio tras puntuación comprueba mediante la propiedad Unicode `\p{N}` que el carácter anterior y el posterior al separador sean dígitos; así no marca formatos numéricos como «3,14» o «12:30».
- La batería de pruebas añade repeticiones separadas por puntuación, decimales/horas y offsets después de un carácter astral (emoji), verificando que se usan unidades UTF-16.
- Los offsets de las evidencias siguen apuntando a texto literal; el punto de inserción sugerido se conserva en un campo independiente.
- La ejecución de estas pruebas continúa pendiente en un entorno Node con dependencias instaladas. La validación runtime también rechaza formatos de origen fuera del conjunto admitido por `DocumentSnapshot`.


## Presupuesto de memoria y truncamiento

La detección de palabras repetidas recorre los tokens de manera secuencial, sin construir una lista completa de todos los tokens. Cada regla conserva como máximo tantos candidatos como el límite de hallazgos solicitado. Después se combinan y ordenan esas listas acotadas para seleccionar los primeros hallazgos globales.

La retención acotada no sacrifica los totales: el motor sigue recorriendo el texto y contabiliza exactamente el número total de candidatos y los conteos por regla. Por ello, totalCandidates y ruleCounts incluyen también los candidatos no retenidos. Si el total supera el máximo devuelto, el estado es partial y omissions indica cuántos candidatos no se incluyeron.

El presupuesto reduce la memoria auxiliar de candidatos, pero no evita recorrer todo el texto ni garantiza un tiempo máximo. La entrada continúa limitada a 2.000.000 unidades UTF-16.


## Primera regla gramatical contextual (alcance limitado)

Se incorporan dos reglas experimentales y conservadoras de concordancia de número, activas únicamente cuando el snapshot declara español (`es`) o portugués (`pt`). Buscan determinantes plurales frecuentes seguidos inmediatamente por una palabra incluida en un vocabulario local explícito de sustantivos singulares frecuentes. La evidencia abarca literalmente el determinante y la palabra siguiente; el estado siempre es `candidate`.

El vocabulario es deliberadamente limitado y no constituye un etiquetador morfosintáctico ni un diccionario general. La regla no detecta sustantivos fuera de esa lista, no resuelve género, no trata concordancia entre sujeto y verbo y todavía puede producir falsos positivos con nombres propios, títulos, elipsis o usos especiales de las palabras incluidas. Las pruebas negativas comprueban que secuencias verbales como «los quiero» y «os vejo» no se marquen por simple terminación vocálica. Tampoco se ejecuta para inglés ni para idioma desconocido. La ausencia de hallazgos no prueba corrección gramatical.

Las pruebas cubren un ejemplo candidato por idioma, un plural concordante y el no funcionamiento de estas reglas en inglés. La batería está definida pero no ejecutada en esta sesión.


### Revisión de falsos positivos del detector de concordancia

La primera implementación utilizaba una terminación vocálica como aproximación a sustantivo singular. La revisión mostró que esa condición también acepta verbos y adverbios. Se sustituyó por vocabularios locales explícitos y limitados de sustantivos singulares frecuentes en español y portugués. Esta decisión reduce cobertura, pero evita afirmar una categoría gramatical solo por la última letra. Se añadieron pruebas negativas con «Los quiero y las veo», «Os vejo e as quero» y una palabra fuera del vocabulario. La lista es una heurística de alta precisión esperada, no una cobertura lingüística completa ni una validación lingüística externa.


## Concordancia sujeto-verbo experimental: pronombre explícito + forma finita

Se añaden dos reglas experimentales: `es-subject-verb-agreement` y `pt-subject-verb-agreement`. La regla reconoce únicamente un pronombre sujeto explícito seguido inmediatamente por una forma verbal finita presente en un inventario cerrado de formas frecuentes. Compara la persona/número asignada al pronombre con la asignada a la forma verbal. Solo produce un candidato si ambas asignaciones existen y difieren.

### Alcance exacto

- Español: pronombres explícitos seleccionados (yo, tú, él, ella, usted, nosotros/as, vosotros/as, ellos/as, ustedes) y un inventario limitado de formas presentes de verbos frecuentes.
- Portugués: pronombres explícitos seleccionados (eu, ele, ela, você, nós, vós, eles, elas, vocês) y un inventario limitado de formas presentes de verbos frecuentes. `tu` está excluido deliberadamente porque este inventario no cubre sus variantes regionales.
- La evidencia cubre desde el inicio del pronombre hasta el final del verbo; offsets UTF-16 sobre el texto literal. Los límites de token se comprueban con propiedades Unicode de letras/marcas/números, no con `\\b` ASCII, para admitir tokens acentuados.
- El hallazgo es candidate; no se calcula confianza ni se propone reescritura.
- Las reglas solo se ejecutan para el idioma declarado es o pt.

### Lo que deliberadamente no resuelve

No es un parser sintáctico ni un conjugador general. No detecta sujetos tácitos, sujetos nominales, sujetos compuestos, sujetos pospuestos, concordancia con distancia o incisos, verbos no incluidos, tiempos distintos del inventario, perífrasis, coordinaciones, tratamiento regional completo ni construcciones literarias. La coincidencia exige adyacencia directa entre pronombre y verbo; una palabra intermedia impide el análisis. Algunas formas sincréticas se excluyen para evitar asignaciones ambiguas. Se excluyen deliberadamente «vos» español y «tu» portugués porque sus paradigmas varían regionalmente y el inventario no cubre sus variantes; también se excluye «nos» portugués para no confundir el clítico de objeto con un sujeto. El inventario puede contener otros límites dialectales y no debe tratarse como norma universal.

Las pruebas definidas cubren discordancia evidente en ambos idiomas, concordancia correcta, una palabra intermedia y exclusión de idiomas no soportados. Son pruebas escritas, no ejecutadas en esta sesión. La ausencia de hallazgos no acredita concordancia general.

### Criterio de evolución

Antes de ampliar el inventario, se debe validar esta primera regla con ejemplos reales de distintas variedades del español y portugués, revisar falsos positivos y conseguir ejecutar typecheck/build/tests. El paso posterior no debe ampliar la regla a sujetos nominales hasta contar con un analizador sintáctico explícito o una fuente estructurada equivalente.


### Revisión de consistencia del inventario portugués — 2026-11-29

Se comprobó que la implementación reflejara la exclusión dialectal declarada para `tu` portugués. Se retiró del mapa de pronombres sujeto; la expresión regular se construye a partir de ese mapa, por lo que no se evalúa una forma `tu` mediante esta regla. La prueba de regresión existente con «Tu fala comigo» cubre la exclusión. Las explicaciones de concordancia nominal también se ajustaron para indicar que el token siguiente debe pertenecer al vocabulario explícito y limitado de sustantivos frecuentes, sin describir una condición de terminación vocálica que ya no existe.


### Límites Unicode para concordancia nominal — 2026-11-29

La detección de determinantes y sustantivos ya no utiliza `\\b` de JavaScript. En su lugar usa límites negativos de lookbehind/lookahead con `\\p{L}`, `\\p{M}`, `\\p{N}` y guion bajo, para tratar letras acentuadas y marcas combinantes como parte del mismo token. Esto permite reconocer sustantivos incluidos en el vocabulario como `árbol` y `árvore` sin aceptar coincidencias dentro de tokens mayores. Se añadieron regresiones con «Los árbol» y «As árvore» para comprobar evidencia literal y conteo por idioma. Los ejemplos son deliberadamente discordantes y solo validan la detección del token acentuado, no la cobertura completa de concordancia.

### Equivalencia Unicode canónica en la consulta léxica — 2026-11-29

La búsqueda del sustantivo en el vocabulario normaliza únicamente la copia temporal del token a NFC antes de comparar, después aplica minúsculas según el idioma. Esto permite reconocer equivalencias canónicas (por ejemplo, `á` precompuesta frente a `a` + marca combinante) que pueden aparecer en texto extraído de distintas fuentes. **No se normaliza el snapshot original:** offsets, `excerpt` y evidencia conservan exactamente la secuencia UTF-16 recibida. Se añadió una regresión para español y portugués con vocal acentuada descompuesta, que exige tanto el reconocimiento como la conservación literal del fragmento y sus offsets.

### Equivalencia Unicode canónica en concordancia sujeto-verbo — 2026-11-29

La regla de concordancia sujeto-verbo ahora captura pares de tokens Unicode y consulta los mapas lingüísticos con cada token normalizado a NFC y minúsculas según el idioma. Esto evita omitir pronombres o formas verbales acentuadas que llegan descompuestos (por ejemplo, `Você`/`são` codificados con marcas combinantes). La captura es sobre el texto original: el rango y el `excerpt` se calculan con los índices de la cadena recibida y no se normaliza el manuscrito. La regla sigue siendo estrictamente heurística: solo emite candidato si ambos tokens aparecen en los inventarios cerrados y sus persona/número no coinciden. Se añadió una regresión portuguesa que comprueba el caso descompuesto y la conservación exacta de la evidencia.

### Límites de línea y corrección de la expresión sujeto-verbo — 2026-11-29

La concordancia nominal y la concordancia sujeto-verbo no deben inferirse entre líneas o párrafos: un salto de línea puede separar versos, bloques o fragmentos y no equivale a una relación sintáctica local. Ambos patrones usan ahora espacios horizontales Unicode, excluyendo CR, LF, separadores de línea/párrafo U+2028/U+2029, tabulación vertical y salto de página. Se conserva el tabulador horizontal como separación admisible.

Durante la auditoría se detectó además un defecto en la expresión regular sujeto-verbo: las barras inversas de las propiedades Unicode y del cuantificador de espacio habían quedado duplicadas dentro de un literal regex, por lo que el patrón no interpretaba `\\p{L}` y `\\s` como clases Unicode/espacio. Se corrigió a escapes regex simples. Esto significa que las pruebas previas de esa regla, aunque estaban definidas, no habían sido ejecutadas y no acreditaban que la implementación compilada detectara los casos. Se añadió una regresión para impedir cruces de LF, CRLF y U+2028, y confirmar que un tabulador horizontal sí permite evaluar dos tokens adyacentes. La validación del paquete sigue pendiente.

### Regresiones de sujetos nominales y separadores de puntuación — 2026-11-29

Se amplió la batería de la regla sujeto-verbo para comprobar que no trate nombres propios o sujetos nominales como pronombres explícitos reconocidos, y que una coma o una raya no se eliminen conceptualmente para formar una pareja adyacente. Los casos incluyen `María comen temprano`, `Maria falam cedo`, `Yo, comen temprano` y `Yo—comen temprano`. La regex puede recorrer tokens adyacentes posteriores, pero solo genera candidato cuando el primer token pertenece al mapa explícito de pronombres y el segundo al inventario cerrado de formas verbales. Estos casos reducen el riesgo de inferencias espurias sin ampliar inventarios lingüísticos.

La batería queda en 43 pruebas definidas: 35 de `text-quality` y 8 de `style-metrics`. No se ha ejecutado la suite del paquete.

### Abstención ante homógrafos nominales y verbales — 2026-11-29

La regla de concordancia nominal ya no emite candidato cuando el token consultado pertenece al vocabulario de sustantivos singulares y, a la vez, está registrado en `AMBIGUOUS_NOUN_VERB_FORMS`. El primer caso incorporado es `casa` en español y portugués: además de sustantivo singular, puede ser forma verbal de tercera persona en construcciones con clítico antepuesto, como `Las casa el juez` / `As casa o padre`. En esos contextos, la secuencia superficial no demuestra que el determinante sea artículo ni que el token siguiente sea sustantivo.

Se elige abstención conservadora para reducir falsos positivos. El coste es una posible omisión cuando `casa` sí se use como sustantivo singular en una construcción incorrecta; el analizador no tiene contexto sintáctico suficiente para resolver ambos análisis. El conjunto de ambigüedades es explícito y deliberadamente pequeño, no pretende ser un inventario exhaustivo de homógrafos. Se añadió una prueba negativa en ambos idiomas. Batería: 44 pruebas definidas (36 `text-quality`, 8 `style-metrics`); ejecución de paquete pendiente.

### Homógrafos frecuentes camino/caminho — 2026-11-29

La auditoría del vocabulario nominal encontró dos formas frecuentes que también son verbos finitos en primera persona singular: español `camino` (sustantivo y presente de `caminar`) y portugués `caminho` (sustantivo y presente de `caminhar`). Ambas ya estaban en `SINGULAR_NOUNS`; mantenerlas sin una excepción podía marcar falsamente construcciones con clítico de objeto antepuesto, por ejemplo `Cuando los camino, recuerdo el viaje` y `Quando os caminho, lembro da viagem`.

Se incorporaron `camino` y `caminho` a `AMBIGUOUS_NOUN_VERB_FORMS`. La regla se abstiene cuando el token coincide con el inventario, porque su análisis superficial no permite asegurar que sea un sustantivo. El coste es que también se omiten algunos errores genuinos de concordancia que contengan esas palabras como sustantivos. La abstención se limita a homógrafos identificados; no se aplica a todos los nombres terminados en una secuencia verbal.

Se añadió una prueba bilingüe para ambos casos. La batería pasa a 45 pruebas definidas (37 `text-quality`, 8 `style-metrics`). Suite, typecheck y build continúan pendientes.

### Posición de inserción tras signos de cierre — 2026-11-29

La regla de espacio tras puntuación contempla ahora signos de cierre inmediatamente posteriores a la coma, el punto y coma o los dos puntos. Si encuentra una comilla o cierre admitido, la evidencia incluye el signo de puntuación y los cierres consecutivos; la inserción se ancla después del último cierre. Así evita proponer un espacio dentro de un fragmento entrecomillado. Si después del cierre ya hay espacio o termina el texto, no emite candidato. La regresión usa una coma dentro de comillas y comprueba el extracto literal y el offset UTF-16 exacto. Esta modificación no convierte la regla tipográfica en un corrector contextual completo.


### Comilla ASCII de apertura tras dos puntos — 2026-11-29

Se detectó una ambigüedad de dirección: la comilla ASCII (`"` o `'`) no distingue por sí sola apertura y cierre. En una secuencia como `Ella dijo:"Hola"`, tratar la comilla posterior a los dos puntos como cierre colocaba el espacio después de toda la cita, en lugar de antes de su apertura. La regla ahora interpreta una comilla ASCII inmediatamente después de dos puntos como apertura y ancla la inserción justo después de los dos puntos. La regresión comprueba el excerpt, el offset y el sufijo literal. Esta convención es una heurística local; no intenta resolver todos los usos de comillas ASCII.


### Abreviaturas compuestas y falsos inicios de oración — 2026-11-29

La auditoría encontró que el detector podía interpretar el punto final de abreviaturas compuestas como `EE. UU.` o `U.S.` como cierre de oración y marcar la palabra minúscula siguiente. Se amplió la lista local de abreviaturas omitidas con `EE. UU.`, `U.S.`, `U.K.`, `e.g.`, `i.e.`, `a.m.` y `p.m.`. La lista es una protección heurística compartida, no un inventario normativo exhaustivo ni específico de cada idioma. Se añadieron pruebas negativas para español e inglés y un control positivo para un punto que sí cierra una oración.


### Puntos suspensivos ambiguos — 2026-11-29

El detector de comienzos de oración ya no interpreta `…` ni el último punto de `...` como cierre suficiente para recomendar mayúscula. Los puntos suspensivos pueden expresar vacilación, interrupción o continuidad dentro de la misma oración; sin análisis discursivo no es fiable decidirlo. Se conserva la detección tras punto, interrogación y exclamación simples, y se añade una regresión para `No sé… quizá mañana.` y `No sé... quizá mañana.`. La regla prefiere abstenerse ante este límite contextual.


### Acotaciones de diálogo después de una cita — 2026-11-29

Se añadió una abstención estrecha para el patrón de puntuación terminal dentro de una comilla de cierre seguido inmediatamente por un verbo de habla frecuente en español, portugués o inglés (por ejemplo, `«No voy.» dijo Ana.`). En ese contexto la minúscula introduce una acotación de diálogo y no un nuevo inicio de oración. La excepción exige simultáneamente cierre de cita y verbo de habla reconocido; no se extiende a cualquier palabra minúscula tras una cita. Se documenta como lista heurística, no como análisis sintáctico completo. Pruebas: acotaciones en los tres idiomas y un control positivo de nueva oración.


### Iniciales personales antes de nombres — 2026-11-29

Se amplió el contexto local de inspección y se añadió una abstención cuando el punto previo forma una o varias iniciales personales consecutivas (`J. tolkien`, `J. R. tolkien`, `A. B. C. tolkien`). Sin reconocimiento de entidades o contexto biográfico, el motor no debe asumir que la minúscula posterior inicia una oración: puede ser un apellido escrito incorrectamente o una decisión de estilo que requiere revisión contextual. Se conserva un control positivo para una oración ordinaria tras punto. Esta protección puede omitir un error real en fragmentos como `A. luego...`; la decisión es deliberadamente conservadora.


### Tratamientos personales y abreviaturas profesionales — 2026-11-29

Se amplió la abstención del detector de inicios tras abreviaturas de tratamiento y profesión: español (`Sr.`, `Sra.`, `D.`, `Dña.`, `D.`, `Prof.`, `Ing.`, `Lic.`), portugués (`Sr.`, `Sra.`, `Dr.`, `Dra.`, `Prof.`, `Eng.`, `Arq.`) e inglés (`Mr.`, `Mrs.`, `Ms.`, `Miss.`, `Dr.`, `Prof.`, `Rev.`, `Gen.`, `Sen.`, `Rep.`). La lista es deliberadamente compartida y conservadora: no pretende validar el uso correcto de cada tratamiento ni sustituye un diccionario regional. Se añadieron casos agrupados por idioma.


### Protección de esquemas URI y rutas Windows — 2026-11-29

La regla de espacio tras puntuación ahora se abstiene ante los dos puntos que introducen esquemas URI seguidos de `//` (por ejemplo, `https://` y `ftp://`). También se documenta la protección de la sintaxis de rutas Windows. Estas secuencias no son puntuación de prosa y no deben recibir sugerencias de inserción. Se añadió una prueba combinada con URL y ruta local. La regla sigue siendo heurística y no sustituye un analizador de marcado o de direcciones.


### Orientación de comillas y cierres anidados — 2026-11-29

La regla de espacio tras puntuación diferencia ahora las comillas tipográficas de apertura (`“`, `«`) de las de cierre (`”`, `»`), y resuelve comillas ASCII dobles/simples mediante el balance contextual de delimitadores previos. Los signos de cierre como paréntesis y corchetes se conservan en el mismo grupo de cierre, de modo que la inserción queda después de toda la secuencia de cierre. Se añadieron regresiones para comilla tipográfica de apertura y cierre ASCII anidado. La heurística de comillas ASCII sigue siendo aproximada en textos con comillas sin pareja intencionales.


### Signos interrogativos/exclamativos consecutivos y puntos suspensivos — 2026-11-29

El detector de mayúscula inicial reconoce ahora secuencias de signos `?!`, `!!`, `???` y combinaciones consecutivas como cierre de enunciado. Mantiene la abstención ante puntos suspensivos ASCII (`...`) y el carácter de elipsis (`…`): estos pueden expresar vacilación, interrupción o continuidad y no se toman automáticamente como fin de oración. Se añadió una regresión con cierres `?!`, `!!!` y control de elipsis. Esta mejora no intenta normalizar la puntuación expresiva del autor.


### Rayas de diálogo e incisos — 2026-11-29

El detector de mayúscula inicial admite ahora una raya larga (—) después de un cierre de oración, por ejemplo `—¿Vienes? —luego...`. Para no confundir una acotación con una oración nueva, se abstiene cuando la palabra tras la raya es uno de los verbos de habla reconocidos por idioma (`preguntó`, `respondió`, `disse`, `respondeu`, `said`, etc.). No señala rayas que aparecen sin un cierre terminal previo, como en `La mujer —que llegó tarde— pidió disculpas` o `Ella abrió la puerta —y entró`. La distinción es deliberadamente conservadora: no se añade un parser de diálogo ni se infiere la función de toda raya por sí sola.

### Rayas de diálogo e incisos — 2026-11-29

El detector de comienzos de oración acepta ahora una raya larga después de puntuación terminal. Para evitar falsos positivos en acotaciones, reconoce verbos de habla en español, portugués e inglés. Los límites de esos verbos usan propiedades Unicode en lugar de `\b`, porque la frontera de palabra ASCII de JavaScript puede fallar después de letras acentuadas (`preguntó`, `respondió`). Se añadieron regresiones para atribuciones, una oración nueva tras raya, una continuación y un inciso. La heurística solo actúa cuando hay puntuación terminal previa; no intenta clasificar todas las funciones de la raya.


### Interrupciones de diálogo y guion corto — 2026-11-29

Se añadió una regresión negativa para tres límites que deben permanecer conservadores: acotación unida a una intervención interrumpida (`—No puedo—dijo Ana.`), continuación tras puntos suspensivos en diálogo (`—No lo sé... —quizá mañana.`) y guion corto dentro de una palabra compuesta (`medio-abierto`). Ninguno debe convertirse en un supuesto inicio de oración. No se infiere que toda raya larga sea un cierre: la regla requiere un signo terminal reconocido antes de la raya.


### Cierres tipográficos anidados — 2026-11-29

Se amplió la cobertura de regresión para secuencias mixtas de cierre tipográfico: comilla curva interna, comilla angular externa y paréntesis de cierre. La inserción de espacio debe quedar después de toda la secuencia (`,”»))`), no dentro de la cita ni entre delimitadores. Esta prueba confirma el comportamiento existente del recorrido de cierres; no introduce una gramática general de comillas.


### Puntuación interior seguida de puntuación exterior — 2026-11-29

El detector de espacio tras coma, punto y coma o dos puntos ahora se abstiene si, después de los delimitadores de cierre de una cita/inciso, aparece otro signo de puntuación. Esto evita proponer un espacio antes del punto exterior en secuencias como `(«No,»).`. La puntuación exterior posterior conserva su propia oportunidad de detección: en `(«No,»);después`, la sugerencia corresponde al punto y coma, no a la coma interior. Es una protección local de secuencias contiguas, no un parser sintáctico completo.


### Atribuciones tras cierres de cita anidados — 2026-11-29

La heurística de atribución de diálogo reconoce ahora una secuencia de uno o más delimitadores de cierre después de la puntuación terminal, antes del verbo de habla. Así puede abstenerse ante formas como `«No.») dijo Ana.` o `“Não.”» respondeu Ana.`, sin asumir que cada cierre aislado representa una estructura sintáctica completa. La cobertura incluye español, portugués e inglés. La lista de verbos sigue siendo limitada y la regla no sustituye un analizador de diálogo.


### Turnos alternos y verbos de atribución — 2026-11-29

Se amplió de forma acotada el vocabulario de atribuciones reconocidas en español, portugués e inglés para incluir verbos de orden, advertencia, intervención y continuación. Se añadió una regresión con dos turnos alternos por idioma y un control negativo: una oración narrativa nueva tras la raya debe seguir detectándose. Este vocabulario es una lista explícita y conservadora, no un modelo lingüístico ni una clasificación semántica general.


### Diálogo interrumpido y reanudación narrativa — 2026-11-29

Se añadieron regresiones para separar intervenciones que continúan mediante una coma tras una acotación entre rayas de una oración narrativa que comienza después de un cierre terminal completo. Los ejemplos verifican que no se marque una intervención todavía abierta y que sí se detecte una minúscula después de `. luego...`, incluso si la acotación termina con raya de cierre antes del punto. Esta cobertura comprueba límites locales de puntuación; no determina por sí sola quién habla ni reconstruye turnos de personajes.


### Puntos suspensivos como suspensión, no cierre automático — 2026-11-29

Se fijó explícitamente la política conservadora de `lowercase-sentence-start`: ni `...` ni `…` bastan por sí solos para afirmar que comienza una oración nueva. Se añadieron regresiones en español, portugués e inglés para atribuciones de diálogo y continuaciones expresivas. La regla no intenta decidir si una pausa equivale a un cierre estilístico; ante esa ambigüedad se abstiene. Una futura regla específica requerirá evidencia contextual y pruebas que separen continuación, abandono e inicio deliberado.


### Fragmentos literarios y límites de diagnóstico — 2026-11-29

Se añadieron pruebas de abstención para nueve fragmentos breves en español, portugués e inglés: aperturas suspendidas, subordinadas sin oración principal y frases preposicionales. No se clasifican automáticamente como errores: pueden ser recursos de ritmo, elipsis narrativa, títulos, respuestas contextuales o texto deliberadamente fragmentario. La operación `text-quality` no incorpora todavía un detector de completitud sintáctica ni puede determinar la intención del autor. Un diagnóstico futuro deberá apoyarse en contexto discursivo y evidencia explícita, y presentarse como candidato revisable, nunca como corrección automática.


### Repetición enfática de partículas — 2026-11-29

La regla `repeated-word` se vuelve más prudente ante partículas discursivas breves repetidas con coma: negaciones y afirmaciones enfáticas frecuentes en español, portugués e inglés. La abstención es deliberadamente estrecha y no se extiende a cualquier palabra repetida. Se conserva la detección de la misma repetición sin coma, como control negativo. No se interpreta el tono ni se determina si una repetición larga es retórica.


### Intensificadores repetidos con coma — 2026-11-29

La abstención léxica también cubre algunos intensificadores frecuentes: `muy`, `muito`, `tão`, `very` y `so`. Se limita a la repetición inmediata separada por coma. Una repetición de un sustantivo u otra palabra no incluida continúa siendo candidata. La lista vive como constante de módulo para evitar reconstruir conjuntos durante el recorrido de cada par de tokens. Esta heurística no decide si la repetición es elegante ni si conviene conservarla.


### Repetición literal de frases breves — 2026-11-29

Se incorpora `repeated-phrase`: compara secuencias idénticas de 2 a 5 tokens consecutivos separadas por coma y espacio. El hallazgo señala la segunda aparición exacta y conserva evidencia literal con offsets UTF-16. Su severidad es informativa; no propone borrar ni sustituir texto. No compara paráfrasis, no detecta redundancia semántica entre frases distintas y no determina si una repetición es un estribillo, énfasis, recapitulación o defecto. La decisión queda al escritor. La búsqueda es acotada por longitud de frase y por el tamaño máximo de texto ya validado por el analizador.



### Límites de secuencia en la repetición de frases — 2026-11-29

La comparación de `repeated-phrase` se restringe ahora a secuencias donde las palabras de cada frase están separadas exclusivamente por espacios horizontales y las dos apariciones se separan por coma y espacios horizontales. Se abstiene si hay puntuación interna, salto de línea o cambio de párrafo. Esto evita comparar tokens que solo coinciden en el orden pero pertenecen a estructuras distintas. Se añadieron regresiones negativas para comas/puntos internos y saltos de línea, además de una positiva para una secuencia de cinco palabras. El hallazgo sigue siendo informativo y no determina intención retórica.



### Repetición retórica y diálogo — 2026-11-29

Se añadieron regresiones en español, portugués e inglés para confirmar que una repetición de frase usada como fórmula narrativa, insistencia o diálogo se conserva como candidato informativo, sin reemplazo ni inserción sugeridos. La regla no intenta clasificar la intención retórica: expone la coincidencia literal para que el escritor decida. Esta separación evita que una detección de repetición se convierta en una orden de supresión.



### Repetición literal entre oraciones consecutivas — 2026-11-29

La regla `repeated-phrase` también reconoce secuencias literales de 2 a 5 palabras repetidas inmediatamente después de un cierre de oración (`.`, `!` o `?`) y espacios horizontales. El hallazgo apunta solo a la segunda aparición y explica que puede tratarse de recapitulación, énfasis, anáfora o redundancia. No interpreta paráfrasis ni coincidencias separadas por otras oraciones; tampoco trata puntos suspensivos ni saltos de línea como límites equivalentes. Se añadieron pruebas positivas y negativas. La detección sigue siendo informativa y no recomienda suprimir texto.
