# Perfil de escritura y dirección Unicode por bloque

**Capacidad:** LNG-007  
**Módulo:** \`src/unicode-script-profile.ts\`  
**API:** \`profileUnicodeScriptAndDirection\`  
**Estado:** implementación inicial parcial; 17 pruebas focalizadas aprobadas, integración completa pendiente.

## 1. Objetivo

Describir qué escrituras aparecen en un bloque de texto canónico, cómo se mezclan y qué dirección fuerte aportan sus letras. El módulo trabaja bloque a bloque y conserva la identidad de proyecto/documento/revisión, el \`blockId\` y el rango UTF-16 absoluto.

La salida separa explícitamente **escritura** de **idioma**. Un texto en Latin puede ser español, portugués, inglés, francés, alemán, italiano, neerlandés, turco, polaco, sueco, indonesio, vietnamita, rumano, checo, danés o noruego. Arabic se comparte entre árabe, urdu y persa; Han puede pertenecer a chino o aparecer en japonés/coreano. Por ello, esta API devuelve siempre idioma \`und\` y no produce candidatos lingüísticos.

## 2. Scripts identificados

Se reconocen mediante propiedades Unicode \`Script\` las siguientes escrituras y códigos ISO 15924:

| Código | Escritura | Dirección fuerte usada |
|---|---|---|
| Latn | Latin | LTR |
| Cyrl | Cyrillic | LTR |
| Grek | Greek | LTR |
| Arab | Arabic | RTL |
| Hebr | Hebrew | RTL |
| Hani | Han | LTR |
| Hira | Hiragana | LTR |
| Kana | Katakana | LTR |
| Hang | Hangul | LTR |
| Deva | Devanagari | LTR |
| Beng | Bengali | LTR |
| Thai | Thai | LTR |
| Taml | Tamil | LTR |

La tabla cubre las escrituras principales del catálogo inicial de 30 idiomas. No es un detector de idiomas ni un inventario exhaustivo de todos los scripts Unicode. Las letras de otras escrituras se cuentan como no clasificadas; no se convierten en la escritura conocida más cercana.

Se usa \`Script\` (no \`Script_Extensions\`) para no asignar automáticamente caracteres compartidos o comunes a múltiples escrituras. Marcas combinantes y puntuación se conservan en el texto fuente, pero no se contabilizan como letras base.

## 3. Estados de escritura

- \`single-script\`: todas las letras pertenecen a una sola escritura conocida.
- \`mixed-script\`: aparecen dos o más escrituras conocidas, o una conocida junto con letras no clasificadas.
- \`unclassified\`: hay letras, pero ninguna pertenece a las 13 escrituras reconocidas.
- \`no-letters\`: el bloque contiene solo números, puntuación, espacios, símbolos, controles o está vacío.

La salida incluye el conteo de letras por script, las letras no clasificadas, el total de letras y el total de puntos de código. Los conteos se basan en puntos de código clasificados como Unicode Letter; no son conteos de grafemas ni de palabras.

## 4. Dirección y bidi
### Auditoría estructural de controles explícitos — actualización 2026-12-02

El resultado `direction.controlAudit` complementa el conteo `bidiControlCount` sin modificar ni reordenar el texto. Revisa exclusivamente el balance estructural de controles explícitos:

- aperturas de embedding/override: LRE, RLE, LRO y RLO;
- cierre PDF asociado al embedding superior disponible;
- aperturas de isolate: LRI, RLI y FSI;
- cierre PDI del isolate más reciente, cerrando también embeddings anidados sobre ese isolate;
- marcas direccionales LRM, RLM y ALM, que se cuentan pero no requieren pareja.

La auditoría expone `balanced`, cantidad de controles, marcas, parejas y contadores/offsets UTF-16 de PDF/PDI sin pareja y aperturas que quedan abiertas. Los offsets son absolutos respecto al bloque canónico. Un resultado no balanceado es una advertencia estructural revisable, no una corrección automática ni un rechazo del manuscrito.

**Límite:** esta auditoría no implementa las reglas completas UAX #9, no calcula niveles bidi, no resuelve runs, no reordena texto y no certifica renderizado. No usarla para presentación visual ni normalización. Se mantiene `method=first-strong-script-heuristic` y su limitación original.

#### Detección adicional de sobreescrituras — motor 0.2.1

El perfil identifica de forma separada los controles `LRO` (U+202D) y `RLO` (U+202E), que fuerzan una sobreescritura direccional explícita:

- `overrideControlCount`: cantidad total de LRO/RLO encontrados.
- `overrideControls`: hasta 256 ubicaciones absolutas UTF-16, con el tipo de sobreescritura.
- `omittedOverrideControls`: ubicaciones adicionales no retenidas para acotar la salida; el conteo total no se pierde.

`balanced` sigue indicando únicamente si los embeddings/overrides e isolates tienen cierres estructurales. Un par LRO/RLO balanceado puede seguir siendo un riesgo de presentación o suplantación, por lo que los overrides se informan por separado y no convierten automáticamente `balanced` en falso. Esta señal no ejecuta UBA, no decide si el contenido es malicioso y no modifica el manuscrito.



Cada letra de Arabic/Hebrew contribuye a RTL; las otras escrituras reconocidas contribuyen a LTR. Se informa:
- \`flow\`: \`ltr\`, \`rtl\`, \`mixed\` o \`neutral\`;
- \`firstStrong\`: dirección de la primera letra reconocida por este perfil;
- conteos LTR/RTL;
- cantidad de controles Unicode Bidi_Control presentes.

**Límite deliberado:** \`firstStrong\` es una heurística basada en la primera letra perteneciente a un script clasificado. No implementa el algoritmo completo Unicode Bidirectional Algorithm (UBA), no resuelve el orden visual de cada run y no deduce dirección vertical de maquetación. No se debe usar esta salida para reordenar texto o dibujar el bloque; solo describe señales para que un renderizador bidi adecuado pueda actuar.

## 5. Contrato de procedencia y límites

Entrada requerida:
- \`projectId\`, \`documentId\`, \`revision\`;
- \`blockId\`;
- \`startUtf16\` absoluto e inclusivo en el texto canónico;
- \`text\` literal del bloque.

Se admite \`documentTextLengthUtf16\` opcional para verificar que el bloque cabe en la instantánea. La salida devuelve rango \`[startUtf16,endUtf16)\` y longitudes UTF-16, sin modificar ni normalizar el texto.

Presupuesto máximo predeterminado: 256 Ki unidades UTF-16 por bloque; puede reducirse, nunca elevarse. Se rechazan identidad/offsets inválidos, rango fuera del documento cuando se declara su longitud, overflow y UTF-16 malformado. No hay salida parcial.

## 6. Pruebas focalizadas

\`tests/unicode-script-profile.test.mjs\` cubre 17 casos:
- Latin con diacríticos, Cyrillic y Greek;
- Arabic y Hebrew RTL;
- Han sin decidir si el idioma es chino o japonés;
- mezcla Hani/Hira/Kana para japonés y Hang/Hani para coreano;
- Devanagari, Bengali, Thai y Tamil;
- mezcla LTR/RTL, primera letra fuerte y controles bidi;
- texto neutral, números y emoji;
- escritura no clasificada y mezcla reconocida/no reconocida;
- marcas combinantes, offsets absolutos, bloque fuera de rango y overflow;
- identidad inválida, UTF-16 malformado, presupuestos, determinismo e inmutabilidad.

**Resultado de la ejecución focalizada previa a la auditoría de controles:** Node.js 22.16.0, ICU 77.1, TypeScript global 5.8.3; \`tsc --noEmit -p tsconfig.json\`, \`tsc -p tsconfig.json\` y \`node --test tests/*.test.mjs\` sobre un harness aislado de este módulo: 17/17 aprobadas. No equivale a \`npm test\` del paquete completo ni certifica TypeScript \`^5.9.3\`.

## 7. No cubierto / siguientes pasos

- No detecta idioma, variante regional, dialecto, citas o cambios de lengua.
- No distingue chino simplificado/tradicional, variedades árabes, portugués BR/PT ni variantes regionales del español/inglés.
- No implementa detección de idioma por modelo estadístico ni confianza calibrada.
- No implementa UBA completo, layout vertical, tokenización o segmentación de palabras/oraciones.
- No demuestra cobertura de OCR ni de las operaciones completas de los 30 idiomas.
- Se deben crear fixtures legales por idioma, variante y formato, y registrar diferencias de runtime/Unicode.
- Un orquestador de ingesta debe invocar esta operación por bloque estructural de TXT/MD/EPUB/PDF/DOCX, conservando sus localizadores. Esta etapa de conexión no se incluye en el módulo inicial.

El resultado es un perfil de escritura reproducible por runtime, no una etiqueta de idioma ni una certificación de soporte lingüístico.


## Pruebas de auditoría estructural añadidas — 2026-12-02

Se añadieron cuatro casos a `tests/unicode-script-profile.test.mjs` para pares embedding/isolate anidados, PDF/PDI sin apertura, aperturas no cerradas, cierre implícito por PDI y marcas LRM/RLM. La suite focalizada pasa de 17 a 21 casos declarados. El commit de la implementación es `1c3f558e761dcb70d6cdee29f4ae2bd7afff572c`; el commit de pruebas es `ebcb42bc9da0e935220959d68705e9b3be871f2b`.

**CI del cambio:** [Cross-area contract integration #46801123633](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46801123633) — en ejecución al documentar esta actualización. No marcar las cuatro pruebas como aprobadas hasta que el workflow termine y se inspeccione el paso de suite de Carpeta 1.


## Resultado CI de la auditoría bidi — 2026-12-02

El workflow [Cross-area contract integration #46801357232](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46801357232), ejecutado sobre la revisión 2bd2f93b042d7a2640296337af37582f49469ea6, completó con éxito los pasos **Type-check and build Folder 1 independently** y **Run Folder 1 unit suite**. Por tanto, la compilación del módulo y los cuatro casos añadidos de auditoría quedaron incluidos en una suite de Área 1 aprobada.

El workflow completo no terminó en éxito: falló el typecheck de Carpeta 3 y, por su dependencia, se omitieron interpretación e integración posterior. No atribuir ese fallo a Carpeta 1 ni describir el workflow global como verde.

En la misma revisión se corrigió el verificador anterior de relativas/completivas: sus plantillas JavaScript tenían escapes literales de backtick/interpolación que impedían cargar su suite. El arreglo está en el commit 5d4108dff73ede1f5cccbefaebb938f21e6dcc77; la suite de Carpeta 1 aprobada ya incluye esa corrección.

## Integración al pipeline canónico — controles bidi (2026-12-02)

Se amplió el test runtime-30-integration.test.mjs con un recorrido que construye el documento canónico a partir de una nota inglesa con una inserción hebrea:
- isolate RTL cerrado correctamente: controlAudit.balanced=true, una pareja y cero incidencias;
- isolate sin cierre: unclosedIsolateCount=1, con offset UTF-16 absoluto en la posición de apertura;
- se conserva el texto fuente y el final de bloque coincide con la longitud UTF-16 original.

**CI:** [Cross-area contract integration #46801614344](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46801614344), commit de prueba faeac7968ca93625ef4c60aa913bba55de807785. Typecheck/build de Carpeta 1: **success**. Suite de Carpeta 1: **success**, incluyendo esta prueba integrada y los cuatro casos unitarios de auditoría bidi.

El workflow global volvió a fallar en el typecheck de Carpeta 3; pruebas posteriores de Área 3 e integración entre áreas quedaron omitidas. Esto no cambia el resultado observado de Área 1 ni cierra RUNTIME-30.


## Motor bidi 0.2.1 — controles de sobreescritura e incidencias acotadas

La salida `direction.controlAudit` distingue los controles de sobreescritura explícita de la validez estructural de la pila:

- `overrideControlCount` cuenta todos los LRO (U+202D) y RLO (U+202E).
- `overrideControls` conserva como máximo `MAX_UNICODE_BIDI_OVERRIDE_OCCURRENCES = 256` ubicaciones con tipo y rangos absolutos UTF-16.
- `omittedOverrideControls` cuenta las ubicaciones no retenidas; el total no se pierde.
- `balanced` describe solo el emparejamiento de embeddings e isolates. Un LRO/RLO equilibrado sigue siendo una sobreescritura explícita que merece advertencia.

El runtime público propaga `bidi-directional-overrides:<nodeId>` al nivel del documento. No se reordena ni modifica el texto. No implementa UAX #9, niveles, runs, renderizado ni veredicto de intención maliciosa.

Las incidencias estructurales también están acotadas por `MAX_UNICODE_BIDI_CONTROL_ISSUES = 1_024`: `issues` conserva hasta 1.024 ubicaciones, `issueCount` conserva el total exacto y `omittedIssueCount` informa cuántas ubicaciones no se retuvieron. `balanced` se calcula con el total, nunca con la lista truncada. Así, miles de PDF/PDI sin pareja o aperturas sin cierre no producen una salida ilimitada ni aparentan estar equilibrados.

También se verifica `source-offset-overflow` antes de producir spans en los analizadores que aceptan offsets absolutos. El perfil base, puntuación, candidatos léxicos y evidencia por oración rechazan rangos que excedan `Number.MAX_SAFE_INTEGER`.

CI: [Área 1 #47207828215](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47207828215) y [integración #47207828220](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47207828220), `af1e0f65dabc5beee87cec9e3923051a6ef97331`: Área 1 2.119/2.119, Área 2 1.167/1.167, Área 3 2.498/2.498 e integración 23/23; todas las etapas en success.


CI de la ampliación 0.2.1 y API pública 0.6.4: [Área 1 #47208706712](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47208706712) y [Cross-area #47208706693](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47208706693), revisión `68e359c0f7c31654a8812d828943b81b0a71f05e`, ambas en **success**. Área 1 2.120/2.120, Área 2 1.172/1.172, Área 3 2.499/2.499 e integración real 23/23, cero fallos.


### Propiedad Bidi_Control fijada a UCD Unicode 18.0.0 — motor 0.2.3

La auditoría ya no consulta `\\p{Bidi_Control}` del motor JavaScript. Usa cuatro rangos propios generados desde `PropList.txt` versionado: U+061C, U+200E–U+200F, U+202A–U+202E y U+2066–U+2069 (**12 code points**). La función `isUnicodeBidiControlCodePoint` y la auditoría estructural comparten esa tabla exacta. Los offsets absolutos UTF-16 y los contadores de embedding/isolate se conservan.

Esta fijación asegura la misma identificación de controles en Node, navegador, WebView y Electron; no añade UAX #9, niveles bidi ni reordenamiento visual.
