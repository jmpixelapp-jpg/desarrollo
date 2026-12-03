# Normalización Unicode reversible con offsets de origen

**Módulo:** \`src/reversible-unicode-normalization.ts\`  
**API pública:** \`normalizeTextWithOffsetMap\`, \`mapSourceOffsetToNormalized\`, \`mapNormalizedOffsetToSource\`, \`mapSourceRangeToNormalized\`, \`mapNormalizedRangeToSource\`, \`restoreReversibleNormalizationProjection\`  
**Identificador:** ING-015  
**Estado:** motor 0.3.0; normalización reversible con segmentación UAX #29 propia, validación de procedencia y compatibilidad condicionada con mapas 0.1.0.

## 1. Propósito y principio de preservación

Algunas operaciones lingüísticas necesitan comparar texto en forma NFC o NFD. No se debe reemplazar el texto recibido ni destruir su evidencia. ING-015 crea una **proyección derivada** y mantiene la instantánea fuente como original canónico.

Se admiten únicamente formas de normalización canónica:
- **NFC:** composición canónica cuando corresponde.
- **NFD:** descomposición canónica.

No se admiten NFKC/NFKD porque las formas de compatibilidad pueden reemplazar distinciones tipográficas o semánticas (por ejemplo, caracteres encerrados, ligaduras y variantes de ancho). Una operación que requiera compatibilidad deberá ser otra proyección con intención, evidencias y contrato específicos.

## 2. Mapa paired-boundary

La segmentación se realiza con el motor propio `segmentExtendedGraphemes`, basado en UAX #29 y las tablas fijadas de Unicode 18.0.0. No depende de `Intl.Segmenter`, ICU ni CLDR para decidir límites de grafema. Cada grafema fuente se normaliza por separado y se crean dos tablas paralelas:

- \`sourceBoundariesUtf16[i]\`: límite en el texto original.
- \`normalizedBoundariesUtf16[i]\`: el límite equivalente en la proyección normalizada.

El índice \`i\` representa el mismo límite lógico en los dos textos. Los offsets son UTF-16, con inicio inclusivo y final exclusivo.

Ejemplo conceptual, fuente \`e + U+0301\`:
- longitud fuente: 2 unidades UTF-16;
- proyección NFC: \`é\`, longitud 1;
- tabla fuente: \`[0, 2]\`;
- tabla NFC: \`[0, 1]\`.

El offset fuente 1 no se convierte en un offset normalizado exacto: está dentro del grafema y se rechaza. Lo mismo ocurre con offsets dentro de grafemas descompuestos bajo NFD. No se elige un offset aproximado ni se expone una correspondencia falsa.

## 3. Verificación conservadora

La concatenación de grafemas normalizados se compara con \`normalizeUnicodeCanonical(text, form)\` sobre el texto completo. Si ambos resultados difieren, la operación responde \`unavailable\` con \`normalization-boundary-mismatch\`; no fabrica una tabla de offsets.

Esta comprobación protege ante cualquier interacción de normalización que atraviese los límites que el segmentador haya entregado. El texto fuente malformado en UTF-16 se rechaza antes de normalizar.

## 4. API y persistencia

\`normalizeTextWithOffsetMap({ projectId, documentId, revision, text, form?, limits? })\` devuelve una proyección inmutable con:
- identidad de proyecto/documento/revisión y snapshot fuente obligatorio al restaurar;
- forma NFC/NFD y texto normalizado;
- longitud UTF-16 de fuente y proyección;
- límites UTF-16 emparejados;
- cantidad de grafemas y descriptor del segmentador.

Las funciones \`mapSourceOffsetToNormalized\` y \`mapNormalizedOffsetToSource\` convierten solo límites exactos. Las dos funciones de rango convierten intervalos \`[start,end)\` solo cuando ambos extremos son límites válidos.

Las tablas devueltas están congeladas y las consultas utilizan búsqueda binaria, O(log número de grafemas). Si el mapa se serializa a JSON, la deserialización elimina la inmutabilidad. En ese caso se debe llamar primero a `restoreReversibleNormalizationProjection(serializedProjection, sourceSnapshot)`. La instantánea fuente original es obligatoria: se valida la identidad de proyecto/documento/revisión, longitud y UTF-16; se recalculan los límites de grafema fuente y normalizado y se comprueba que el snapshot produce exactamente el texto normalizado y ambas tablas de límites. También se validan el orden y la cobertura completa; devuelve una copia congelada para búsquedas posteriores.

**Obligación del anfitrión:** recuperar y entregar la instantánea canónica exacta de proyecto, documento y revisión al restaurar. La función rechaza identidad, revisión, longitud, contenido normalizado o límites que no coincidan; no se debe sustituir por un documento de otra revisión, incluso si su longitud es igual. La garantía de que el repositorio anfitrión asigna una revisión a un texto inmutable sigue perteneciendo al anfitrión.

## 5. Límites y recursos

- Fuente: máximo predeterminado 1 Mi unidades UTF-16.
- Proyección normalizada: máximo 4 Mi unidades UTF-16.
- Grafemas: máximo 1.000.000.
- Los tres límites se pueden reducir; no se pueden elevar por encima de los máximos del módulo.
- No se devuelve un mapa parcial cuando se agota un presupuesto.
- El módulo no modifica archivos ni depende de red, modelos remotos o paquetes npm externos.

La operación trabaja sobre el texto que recibe. Para libros grandes, el anfitrión debe decidir la unidad de trabajo (por ejemplo, capítulo o bloque canónico) y conservar el desplazamiento base del bloque para volver a componer offsets absolutos. No se debe cortar una secuencia de grafema entre bloques antes de normalizarla.


## 6. Runtime y reproducibilidad

La normalización NFC/NFD utiliza `normalizeUnicodeCanonical` y tablas propias generadas desde `UnicodeData.txt`, `CompositionExclusions.txt` y `DerivedNormalizationProps.txt` de Unicode 18.0.0. El resultado 0.3.0 registra el motor propio UAX #29 y locale `und`; ya no delega la normalización a `String.prototype.normalize`, ICU ni CLDR. La restauración recalcula ambos lados del mapa contra la instantánea fuente usando el mismo normalizador determinista. Los mapas 0.1.0 y 0.2.0 históricos pueden restaurarse solo si el texto y sus límites coinciden exactamente con el normalizador y segmentador propios actuales; si no coinciden, se rechazan para no desplazar evidencia.

La versión del motor de normalización se elevó a 0.3.0 para reflejar la normalización canónica propia fijada en UCD 18.0.0. Para reproducir una proyección persistida, conservar la instantánea original, la revisión, la forma, la versión del paquete y el descriptor Unicode registrado. La matriz de los 30 idiomas permanece sin certificar por el hecho de que esta API funcione con determinadas escrituras.

## 7. Pruebas

\`tests/reversible-unicode-normalization.test.mjs\` contiene 18 pruebas focalizadas para:
- composición NFC y descomposición NFD;
- correspondencia en ambos sentidos y rangos fuente/normalizados;
- rechazo de offsets interiores a un grafema;
- marcas combinantes, emoji ZWJ, banderas y Hangul;
- CRLF, texto RTL/mixto y muestras CJK, tailandés, devanagari, bengalí y tamil;
- texto vacío, UTF-16 malformado y rechazo de NFKC;
- límites de fuente/salida/grafemas;
- mapas corruptos y mapas congelados falsificados, restauración tras JSON y de mapas heredados 0.1.0, identidad, determinismo e inmutabilidad;
- ejecución y restauración con `Intl.Segmenter` desactivado, demostrando que el camino 0.3.0 usa UAX #29 y normalización canónica propios.
- conformidad del normalizador propio contra las 20.171 filas de `NormalizationTest.txt` Unicode 18.0.0.
- pruebas de extremo a extremo de `processLanguageDocument` con `Intl.Segmenter` desactivado: 27 bases con motor ortográfico propio sin léxico añadido y las 30 bases con fixtures de léxico propio controlados; se verifican grafemas/oraciones propias, reconstrucción y spans UTF-16 contiguos. Los fixtures léxicos son contractuales/sintéticos, no gold ni aprobaciones lingüísticas reales.

**Resultado CI verificable (commit `2f954fed7263f1b1e10a8ea66265457f67ab0b81`):** compilación y comprobación de tipos de Área 1 aprobadas; suite completa de Área 1 con **2.072/2.072 pruebas aprobadas y cero fallidas** (workflow [#47190621622](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47190621622)); las 18 pruebas de este módulo y las nuevas pruebas end-to-end están incluidas en esa suite. La auditoría de paquetes lingüísticos, las muestras originales de los 30 idiomas y el preflight de corpus también terminaron correctamente en el workflow de Área 1.

## 8. Lo que todavía no certifica

- La calidad lingüística de los 30 idiomas, sus variantes regionales ni sus 870 direcciones de traducción; las 30 muestras aquí solo comprueban normalización, cobertura de grafemas y offsets.
- Segmentación de palabras, oraciones, diálogo o cláusulas.
- Traducción, morfología, sintaxis, detección de idioma o identificación de escritura.
- Normalización de compatibilidad, transliteración ni limpieza tipográfica.
- La autoridad de que el snapshot suministrado pertenece a la revisión canónica sigue en el anfitrión; el módulo verifica que el contenido entregado coincide con la proyección y las tablas, pero no consulta el repositorio de revisiones.
- La normalización NFC/NFD se fija a Unicode 18.0.0 y se valida contra las 20.171 filas de `NormalizationTest.txt`. `String.prototype.normalize` solo aparece en tests de comparación, no en el pipeline de producción.
- La suite integrada del paquete completo.

La matriz de cobertura por idioma debe seguir reflejando los estados reales por operación, sin extrapolar estas pruebas a idiomas no evaluados.
