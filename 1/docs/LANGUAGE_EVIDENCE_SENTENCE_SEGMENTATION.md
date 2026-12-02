# LNG-003E — evidencia candidata lingüística por oración

**Módulo:** `src/language-evidence-sentence-segmentation.ts`  
**API pública:** `collectLanguageEvidenceBySentence(input)`  
**Esquema:** 1.1.0 · **Contrato común:** 1.0.0  
**Dependencias internas:** LNG-003A (evidencia por bloque), LNG-004A (`Intl.Segmenter`)  
**Estado al redactar:** IMPLEMENTADA_SIN_VALIDAR; la CI del snapshot debe confirmar compilación, suite y compatibilidad.

## Propósito

LNG-003A recoge evidencia de una unidad textual completa. LNG-003E añade un nivel de granularidad: divide un bloque en oraciones y ejecuta LNG-003A de forma independiente en cada una. Su finalidad es que un libro que contiene fragmentos de idiomas distintos no pierda toda la evidencia de una oración porque el bloque completo contiene varias escrituras o vocabularios.

No es un detector de idioma. La etiqueta de idioma global permanece `und`, y cada oración publica candidatos, no una asignación. Los contadores de marcadores no son probabilidades ni confianza calibrada.

## Entrada y procedencia

La entrada conserva la identidad de la fuente: `projectId`, `documentId`, `revision`, `blockId`, `startUtf16`, texto original y, opcionalmente, longitud UTF-16 del documento canónico. Se valida primero el bloque completo mediante el perfil Unicode existente. La salida utiliza offsets UTF-16 absolutos de la misma revisión.

Cada oración incluye `startUtf16`, `endUtf16` y `text`. El texto de todas las oraciones procesadas, más el rango de omisión cuando lo haya, permite auditar la cobertura del bloque. Cada span candidato conserva el extracto literal y apunta a posiciones dentro de la oración y de la fuente canónica.

No se normaliza, reescribe, concatena ni altera el manuscrito. La normalización NFC de una clave de marcador es temporal y no sustituye el texto de origen.

## Algoritmo

1. Validar identidad, rango, longitud, Unicode y presupuesto del bloque.
2. Crear `Intl.Segmenter("und", { granularity: "sentence" })`.
3. Recorrer sus segmentos en orden y comprobar que sean no vacíos, contiguos y cubran todo el texto.
4. Ejecutar `collectLanguageEvidenceCandidates` sobre cada oración, usando su offset absoluto y el presupuesto restante de tokens.
5. Aplicar límites globales de registros candidatos y spans de evidencia; no retener más contenido del permitido.
6. Emitir perfiles de escritura/dirección y candidatos por oración, con métricas, advertencias y rango de omisión.
7. Congelar la salida para evitar que el consumidor altere accidentalmente los resultados.

El motor de oración solicita `und`. Si `resolvedOptions().locale` devuelve un locale concreto, se informa `localeResolution: "runtime-default"`; el resultado se marca parcial. Esto evita presentar como neutral una segmentación que depende del locale predeterminado del dispositivo.

## Límites

| Recurso | Predeterminado | Máximo |
|---|---:|---:|
| Texto UTF-16 del bloque | 256 Ki | 256 Ki |
| Oraciones | 512 | 2.048 |
| Tokens examinados en total | 16.384 | 32.768 |
| Registros candidatos agregados | 8.192 | 32.768 |
| Spans de evidencia agregados | 8.192 | 32.768 |
| Spans por candidato y oración | 4 | 64 |

El agotamiento de oraciones o registros candidatos omite la continuación y conserva un único rango de omisión. Los límites de tokens y spans se acumulan entre oraciones. Los límites inválidos o claves de opción desconocidas se rechazan.

## Estados

- `complete`: todas las oraciones y evidencias procesadas, sin omisiones ni fallback de locale.
- `partial`: fallback desde `und`, límite alcanzado o evidencia/candidatos omitidos.
- `rejected`: identidad, rango, UTF-16, opciones o presupuesto inválidos.
- `unavailable`: `Intl.Segmenter` no existe, no se puede construir o falla al recorrer el texto.

## Pruebas

`tests/language-evidence-sentence-segmentation.test.mjs` contiene 11 escenarios para:
- evidencia distinta en oraciones consecutivas;
- RTL y candidatos de escrituras compartidas;
- reconstrucción literal y offsets UTF-16 con caracteres astrales;
- presupuestos de oraciones, tokens, registros y spans;
- texto vacío;
- identidad, UTF-16 y opciones inválidas;
- determinismo, serialización, inmutabilidad y fallback del locale.

Estas pruebas de contrato no acreditan exactitud lingüística real. Para un detector posterior hacen falta corpus legales y representativos, etiquetas gold, métricas por idioma/variante/escritura/formato/género y evaluación humana competente. LNG-003E no cambia el estado LANG-02 ni LANG-03 y no valida ninguna ficha de los 30 idiomas o los 870 pares.


## Primer resultado de CI y corrección

El workflow [Cross-area contract integration #46478345111](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46478345111), sobre `1352e33139b0adfb678cfc3901ad4038e51867f7`, instaló las dependencias y falló en el typecheck de Área 1. TypeScript 5.9.3 no estrechó `LanguageEvidenceResult` a la variante exitosa con la comparación OR de estados; por eso rechazó los accesos a `metrics`, `warnings`, `writingSystem` y `direction`. Las suites y la integración se omitieron.

La corrección cambia la discriminación a `"error" in candidateResult`, usando la propiedad exclusiva de la variante fallida y sin casts. La nueva CI debe confirmar la corrección; no se atribuye validación de pruebas a la ejecución anterior.


## Segunda ejecución integrada

La CI [#46478732751](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46478732751), sobre `241d6a1adf52419f1276a36b18f31bff2602d168`, aprobó typecheck/build en las tres áreas, Área 2 (495/495), Área 3 (937/937) e integración (20/20). Área 1 obtuvo 570/571: el único fallo fue una aserción sobre la advertencia global del locale de reserva. La advertencia se encontraba en cada oración, pero no en `result.warnings`.

La implementación añade ahora esa advertencia al resumen global, además de conservar las advertencias por oración. Nueva CI pendiente; el estado continúa sin validar.



## LNG-003E — validación integrada final

CI integrada [#46479959504](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46479959504), sobre el snapshot `cf20659e3ee37cc46f73d20cccc231c417a92b3b`, finalizó **SUCCESS**:

- Typecheck/build Áreas 1/2/3: aprobados.
- Área 1: **571/571**; Área 2: **502/502**; Área 3: **941/941**.
- Integración real: **20/20**.
- Los 11 escenarios propios de LNG-003E quedaron aprobados dentro de la suite de Área 1.

**Benchmark de lectura incremental en el runner:** ASCII 16 MiB 15,15 MiB/s; ASCII 64 MiB 15,72 MiB/s; UTF-8 mixto 16 MiB 63,45 MiB/s; consumidor lento 1 MiB 10,29 MiB/s. Los cuatro terminaron completos, con rangos contiguos, máximo un bloque pendiente y cero al final. Son muestras del runner, no compromisos generales.

**Estado:** VALIDADA como operación técnica y contrato del paquete en el runtime probado. No valida detección de idioma: la etiqueta global permanece `und`; variantes no evaluadas; los idiomas del catálogo y los pares direccionales mantienen sus estados previos.



## Integración LNG-003A.1 — evidencia por subcadena

La recopilación por oración consume el esquema 1.1.0 de LNG-003A y conserva `matchKind` para cada fragmento literal. Sus métricas añaden `substringMarkerOccurrences` tanto por oración como en la cobertura agregada. Las pruebas incluyen chino, japonés, tailandés y tamil, con comprobación de que los rangos absolutos siguen apuntando al texto original.

Esta extensión no modifica la segmentación de oraciones ni asigna un idioma: la salida continúa en `und`. Los marcadores internos pueden coincidir con partes de palabras y no representan límites de token. Se requiere evaluación independiente para medir precisión y falsos positivos.


### Alcance por escritura de LNG-003A.1

Los marcadores internos se distribuyen en dos grupos: secuencias continuas de chino/japonés/tailandés, donde el espacio no ofrece un límite fiable entre palabras, y marcadores morfológicos internos de tamil, que pueden aparecer dentro de formas aglutinadas. Esta distinción no cambia la segmentación de oraciones ni convierte los fragmentos en tokens lingüísticos.
