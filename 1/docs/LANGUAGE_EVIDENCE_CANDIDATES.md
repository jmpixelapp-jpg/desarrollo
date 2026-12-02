# LNG-003A — preclasificación conservadora de evidencia lingüística

**Módulo:** `src/language-evidence-candidates.ts`  
**API:** `collectLanguageEvidenceCandidates(input)`  
**Versión:** 1.1.0  
**Estado:** evidencia candidata parcial; no detector calibrado.

## Objetivo y frontera

Recoger señales reproducibles para orientar una futura detección de idioma: compatibilidad de escritura con el catálogo LNG-001 y coincidencias exactas con una lista inicial de marcadores léxicos curados por el proyecto. La salida conserva offsets UTF-16 absolutos y fragmentos literales por bloque.

La operación **nunca asigna un idioma**: `language.tag` permanece en `und`, incluso cuando la escritura o los marcadores parecen distintivos. Los conteos de marcadores no son probabilidades ni confianza. Esta capa prepara candidatos para evaluación y calibración; no cumple por sí sola LNG-003 completo.

## Señales

1. **Compatibilidad de escritura:** compara los scripts observados del bloque con las escrituras declaradas en LNG-001. Una escritura compartida genera varios candidatos: Hani puede ser chino/japonés/coreano; Arab puede ser árabe/urdu/persa; Cyrl puede ser ruso/ucraniano; Latn es compartido por numerosas lenguas.
2. **Marcadores léxicos de token completo:** busca palabras completas para idiomas que suelen delimitar palabras mediante espacios.
3. **Marcadores internos por subcadena:** para chino, japonés y tailandés, busca secuencias propias dentro de tramos continuos de letras, donde los espacios no delimitan de forma fiable las palabras. Para tamil añade marcadores internos que pueden aparecer en formas aglutinadas. El resultado marca `matchKind: "substring"` y `evidenceKinds: "substring-marker"`; no afirma que el fragmento sea una palabra ni una frontera lingüística.
4. **Procedencia:** cada coincidencia guarda el texto literal, el tipo de coincidencia y sus offsets UTF-16 absolutos. La clave de comparación se normaliza por separado; el texto fuente nunca se reescribe.
5. **Orden de candidatos:** número de marcadores distintos, ocurrencias, compatibilidad de escritura y etiqueta base en orden determinista. No representa una estimación probabilística.
3. **Procedencia:** cada coincidencia guarda el texto literal y sus offsets UTF-16 absolutos. Se conserva proyecto, documento, revisión y bloque.
4. **Orden de candidatos:** número de marcadores distintos, ocurrencias, compatibilidad de escritura y etiqueta base en orden determinista. No representa una estimación probabilística.

## Estados y abstención

- `complete`: se examinó el bloque dentro del presupuesto.
- `partial`: se alcanzó un límite de tokens, spans o candidatos; la salida declara las omisiones.
- `rejected`: identidad, límites, offsets o UTF-16 inválidos.
- El campo de idioma permanece `und/undetermined`; la variante queda `not-evaluated`.

## Cobertura y límites

La lista de marcadores es una primera semilla manual para las 30 lenguas; no se incorporan diccionarios, corpus ni dependencias de terceros. La versión 1.1.0 añade búsqueda por subcadena para chino, japonés y tailandés, que suelen presentar tramos escritos sin espacios entre palabras, y para tamil, cuyas formas pueden aglutinar morfemas. Cada unidad normalizada conserva un mapa a su rango UTF-16 exacto en la fuente. Los fragmentos encontrados son evidencia heurística y pueden coincidir con partes de palabras; no equivalen a segmentación. Las demás lenguas conservan coincidencia de tokens completos. Los idiomas con escrituras compartidas permanecen como candidatos simultáneos. La puntuación no ha sido calibrada con corpus representativos ni revisión humana.

La asignación de cambios de idioma dentro de un bloque, el idioma de citas y nombres propios, la transliteración y las variantes regionales siguen pendientes. LNG-003E añade evidencia candidata por oración, pero no atribuye un idioma a cada una ni calcula probabilidades. La próxima fase debe añadir corpus de evaluación legales, matriz de precisión/recall por idioma y longitud, umbrales por lengua y una política de abstención que preserve falsos positivos bajos.

## Presupuestos y pruebas

- Texto: máximo 256 Ki UTF-16.
- Tokens examinados: 16.384 por defecto, máximo 32.768.
- Evidencia retenida: 16 spans distintos por candidato por defecto, máximo 64.
- Candidatos retenidos: 30 como máximo.
- Pruebas: entradas positivas, negativas, ambiguas, offsets absolutos, escrituras del catálogo, presupuestos, serialización e inmutabilidad.


### Ajuste del fixture léxico tras CI

La primera CI encontró que el fixture español contenía cuatro marcadores distintos de la lista curada, mientras el test esperaba cinco. Se corrigió la expectativa a cuatro, manteniendo el texto y las señales. Este ajuste no convierte el conteo en confianza ni promueve una decisión de idioma. La revalidación debe aprobar el paquete completo.


### Validación CI — 2026-11-30

CI [#46361396493](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46361396493): typecheck/build de las tres áreas; Área 1 **477/477**, Área 2 **473/473**, Área 3 **841/841** e integración cruzada **18/18**. LNG-003A queda validada como capa de evidencia candidata, no como detección de idioma. El resultado permanece und; las variantes continúan no evaluadas.


## Extensión LNG-003E — evidencia candidata por oración

La API `collectLanguageEvidenceBySentence(input)` divide un bloque en segmentos de oración con `Intl.Segmenter` y ejecuta la recopilación LNG-003A por separado para cada segmento. Cada oración conserva el texto literal, el rango UTF-16 absoluto, su perfil de escritura/dirección y los candidatos con sus spans de evidencia. Las evidencias siguen apuntando a `documentSnapshot.text`; no se normaliza ni modifica el manuscrito.

La extensión mantiene `language.tag = "und"` en el resultado global y no asigna un idioma a las oraciones. Los contadores y el orden de candidatos tampoco son probabilidades. Las escrituras compartidas siguen mostrando candidatos simultáneos.

Se aplican presupuestos agregados para texto, cantidad de oraciones, tokens, registros de candidatos y spans de evidencia. El primer rango que no se procesa se documenta como omisión con offsets y cantidad de oraciones. La salida es serializable e inmutable.

**Locale del segmentador:** se solicita `und`. Si el runtime devuelve un locale concreto (por ejemplo, el locale predeterminado del dispositivo), el resultado y las oraciones procesadas quedan en `partial` y exponen `requestedLocale`, `resolvedLocale` y `localeResolution`. No se presenta esa segmentación como neutral.

**Límites:** la frontera de oración depende de ICU/CLDR del runtime; no localiza cambios de idioma dentro de una misma oración, no distingue citas/nombres, no evalúa variantes y no sustituye corpus gold ni calibración. Ningún idioma de la matriz asciende de estado por esta capacidad.

- Módulo: `src/language-evidence-sentence-segmentation.ts`.
- Pruebas: `tests/language-evidence-sentence-segmentation.test.mjs` (11 escenarios definidos).
- Estado al registrar este cambio: implementación y pruebas escritas; typecheck/build/CI pendientes.



## Validación integrada de la extensión por oración — 2026-11-30

CI [#46479959504](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46479959504): typecheck/build de áreas 1/2/3 aprobados, Área 1 **571/571**, Área 2 **502/502**, Área 3 **941/941**, integración real **20/20**. Los 11 escenarios específicos de LNG-003E pasaron.

La validación es técnica: evidencia candidata, spans y offsets, límites, abstención, serialización e integración. La salida mantiene `und`; no valida detección lingüística ni variantes. LANG-02/LANG-03 y la matriz de 30 idiomas/870 pares no cambian.



## Extensión LNG-003A.1 — marcadores internos para secuencias continuas y formas aglutinadas

La versión 1.1.0 añade listas propias de marcadores de subcadena para `zh`, `ja`, `th` y `ta`. En chino, japonés y tailandés, el recolector recorre tramos de escritura continua; en tamil, también permite encontrar secuencias internas dentro de formas aglutinadas. Normaliza temporalmente cada secuencia base+marcas y conserva una tabla que relaciona cada unidad normalizada con el rango UTF-16 exacto del texto original.

Cada evidencia nueva expone `matchKind: "substring"`, la clave de proyecto `normalizedToken`, el fragmento literal `text` y sus offsets absolutos. Se distingue de `whole-token` mediante `evidenceKinds: ["substring-marker"]`. El contador `substringMarkerOccurrences` también se conserva en el análisis por oración LNG-003E. La salida continúa en `und`; no genera confianza ni asignación de idioma.

### Casos y límites

Las pruebas propias cubren tramos continuos en chino/japonés/tailandés y formas aglutinadas en tamil, spans absolutos, reconstrucción literal y abstención. Los marcadores no son un diccionario, no calculan límites de palabra, pueden coincidir con subcadenas compartidas y requieren corpus independiente para medir precisión/recall. El trabajo no valida variantes regionales ni asciende LANG-02.
