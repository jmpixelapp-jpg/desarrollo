# Normalización canónica Unicode propia — NFC/NFD

**Módulo:** `src/unicode-canonical-normalization.ts`  
**Tablas generadas:** `src/unicode-normalization-data.ts`  
**Versión de datos:** Unicode 18.0.0  
**Formas admitidas:** NFC y NFD. No se implementan NFKC/NFKD.

## Propósito

El runtime no debe delegar la equivalencia canónica en `String.prototype.normalize` del host: versiones diferentes de Node, ICU o navegadores pueden aportar tablas distintas. Este módulo calcula NFC/NFD con código propio y tablas UCD 18.0.0 ya versionadas en el repositorio. La cadena fuente no se modifica.

## Datos propios y generación

`scripts/generate-unicode-normalization-data.mjs` compone sus tablas a partir de:

- `data/reference/ucd/18.0.0/UnicodeData.txt`: 2.081 descomposiciones canónicas y 1.002 clases combinantes no nulas.
- `CompositionExclusions.txt` y `DerivedNormalizationProps.txt`: exclusiones de composición.
- 961 pares de composición canónica se generan para la composición; Hangul se resuelve algorítmicamente. Las filas y las tablas exteriores se congelan en runtime para proteger el orden y los mapeos frente a mutaciones de consumidores.

Las 2.081 filas de descomposición, 1.002 de CCC y 961 de composición, además de las tablas exteriores, son inmutables en runtime y se prueban con `Object.isFrozen`. La tabla generada es reproducible y se comprueba con `npm run verify:unicode-normalization`. El comando ejecuta el generador en modo `--check`, audita los accesos ejecutables a `normalize` y `toLocaleLowerCase` en TypeScript de producción y entrenamiento n-grama mediante el AST de TypeScript (ignora comentarios y literales; admite notación de punto e indexada), compila y ejecuta las suites focalizadas. La auditoría tiene regresiones propias en `tests/unicode-normalization-audit.test.mjs`.

## Algoritmo

1. Descomposición canónica recursiva mediante UnicodeData, con descomposición Hangul algorítmica.
2. Orden canónico estable de marcas combinantes por su Canonical Combining Class.
3. Para NFC, composición canónica con las exclusiones oficiales y las reglas de bloqueo; Hangul L/V/T también se compone algorítmicamente.
4. Construcción de cadenas por bloques para evitar expansiones de argumentos de tamaño excesivo.

El ordenado de segmentos no iniciales agrupa por CCC y conserva el orden relativo de elementos con la misma clase, evitando el coste cuadrático ante secuencias largas de marcas. Las búsquedas de descomposición, CCC y composición usan tablas ordenadas.

## API

`normalizeUnicodeCanonical(value, "NFC" | "NFD")` devuelve una cadena normalizada. La API se exporta desde `src/index.ts` y también se utiliza internamente por el plegado Unicode y la proyección reversible.

- `foldUnicodeCase`: normaliza con NFC propio antes y después de aplicar Full Case Folding 18.0.0.
- `normalizeTextWithOffsetMap`: proyecta NFC/NFD por grafema y mantiene límites UTF-16 emparejados con el texto fuente. El motor reversible es 0.3.0.
- Entrenador/scorer n-grama: el esquema 1.1.0 usa el mismo NFC + Full Case Folding, con overrides Turkic cuando corresponde.

La normalización por grafema se verifica además contra el resultado de todo el bloque; si el mapa de límites por grafema no coincide con la normalización global, se rechaza la proyección y no se emiten offsets aproximados.

## Conformance y pruebas

`tests/unicode-canonical-normalization.test.mjs` recorre las 20.171 filas de `NormalizationTest.txt` Unicode 18.0.0. Para cada fila se verifican las relaciones normativas NFC/NFD de las cinco columnas, con diez comprobaciones por fila (**201.710 aserciones de conformance**). También se prueban Hangul, orden combinante, bloqueo de composición, idempotencia, ausencia de transformación de compatibilidad y regeneración exacta de tablas.

La normalización de producción no utiliza `String.prototype.normalize`. Esa API puede aparecer únicamente en pruebas como oráculo comparativo; el test normativo principal usa las salidas de `NormalizationTest.txt`.

## Límites

- No se aplica normalización de compatibilidad ni transliteración.
- No se elimina diacrítica ni se reescribe el texto fuente.
- NFC/NFD no equivale a análisis morfológico, ortográfico o semántico.
- La conformance UCD no constituye validación lingüística gold de los 30 idiomas o sus variantes.
- Los hosts todavía deben demostrar paridad total para sus otras operaciones; esta mejora solo fija la normalización canónica y el plegado de claves.
