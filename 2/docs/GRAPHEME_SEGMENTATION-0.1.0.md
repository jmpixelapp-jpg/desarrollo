# DATA-02 — Segmentador propio de grafemas 0.1.0

**ID:** \`2-GRAPHEME-30-SEG-001\`  
**Área:** 2 — Inteligencia narrativa y base de conocimiento  
**Prioridad:** P0 — adquisición antes de interpretación  
**Código:** \`src/grapheme-segmentation.ts\`  
**API:** \`segmentNarrativeGraphemes(snapshot, options?)\`  
**Integración:** \`observeNarrativeSourceSurface(snapshot, options?)\` agrega el resultado en \`graphemeSegmentation\`.  
**Pruebas:** \`tests/grapheme-segmentation.test.mjs\`

## 1. Objetivo

Obtener límites iniciales de grafemas directamente desde el texto original, sin llamar a \`Intl.Segmenter\`, ICU, CLDR, parsers o paquetes de terceros. Cada clúster conserva el fragmento exacto y sus offsets UTF-16.

El código base del idioma se valida contra los 30 códigos declarados por el propietario. No se infiere idioma ni variante a partir de la escritura. Una entrada admitida no equivale a un idioma validado.

## 2. Reglas implementadas

El algoritmo propio aplica un subconjunto explícito de reglas de límites de grafema compatibles con la estructura de UAX #29:

- CR × LF y separación de controles.
- Secuencias Hangul L/V/T y sílabas LV/LVT.
- No separación antes de Extend, ZWJ y SpacingMark incluidos en las tablas.
- No separación después de Prepend incluido en las tablas.
- Secuencias Extended_Pictographic + Extend* + ZWJ + Extended_Pictographic dentro de rangos aproximados.
- Emparejamiento de indicadores regionales (banderas), con longitud de corrida precomputada para evitar recorridos cuadráticos.
- Subconjunto de GB9c para enlaces/viramas frecuentes de devanagari, bengalí y tamil.

Las propiedades se clasifican mediante tablas internas versionadas incluidas en el propio módulo. El código recorre puntos de código con \`codePointAt\` y calcula el ancho UTF-16 de cada unidad. No normaliza, no cambia mayúsculas, no translitera y no modifica la fuente.

## 3. Contrato de salida

Cada grafema contiene:

- \`start\`: offset UTF-16 absoluto inclusivo.
- \`end\`: offset UTF-16 absoluto exclusivo.
- \`surface\`: \`text.slice(start, end)\` literal.
- \`codePointCount\`: puntos de código dentro del clúster.
- \`malformedSurrogateCount\`: unidades sustitutas aisladas preservadas dentro del clúster.

La respuesta conserva \`projectId\`, \`documentId\`, \`revision\` e idioma declarado, junto con contadores, advertencias y omisiones. Los presupuestos son configurables y acotados: hasta 250.000 grafemas, 500.000 puntos de código y 2.000.000 unidades UTF-16 por instantánea.

Al alcanzar el límite de puntos de código, el algoritmo no emite el último clúster incompleto: mueve el comienzo de \`unprocessedRange\` al inicio de ese clúster. Al alcanzar el límite de grafemas, el rango comienza en el siguiente clúster. Así no se inventa un límite que los datos todavía no permiten confirmar.

## 4. Integración con la observación de superficie

\`observeNarrativeSourceSurface\` ahora entrega dos niveles complementarios de adquisición:

1. \`observations\`: punto de código, span literal, escritura/categoría y dirección aproximada.
2. \`graphemeSegmentation.clusters\`: unidades de grafema, con sus spans UTF-16.

La operación conjunta informa parcialidad si cualquiera de las dos capas no pudo procesar el documento completo. La API de grafemas también se puede invocar por separado.

## 5. Límites que permanecen abiertos

**Esta versión no es una implementación completa de UAX #29 ni de Unicode GraphemeBreakProperty.** Las tablas internas son parciales y algunos rangos Extended_Pictographic son aproximaciones. No se cubren todas las marcas, todas las escrituras Unicode, todos los modificadores, todas las reglas de conjunción Indic ni todas las versiones de Unicode.

En particular:

- No se ha demostrado conformidad con los archivos oficiales de pruebas de segmentación Unicode.
- No se ofrece garantía completa para escrituras o variantes fuera de los rangos implementados.
- Las reglas de conjunción Indic solo cubren enlaces declarados en las tablas.
- La agrupación de emoji fuera de los rangos conocidos puede ser parcial.
- La segmentación de grafemas no segmenta palabras. Chino, japonés y tailandés requieren una etapa lingüística de unidades/palabras propia posterior.
- No detecta idioma, script completo, locale ni variante.
- No interpreta morfología, sintaxis, entidades ni significado narrativo.

No presentar \`status: complete\` como «cobertura Unicode completa»: el estado indica que el texto fue procesado bajo este algoritmo y sus rangos, no que el algoritmo cubra toda la especificación Unicode.

## 6. Pruebas incluidas

\`tests/grapheme-segmentation.test.mjs\` contiene doce grupos de pruebas:

1. Muestras de los 30 códigos: reconstrucción literal y offsets.
2. Marcas combinantes y caracteres suplementarios.
3. CR/LF y controles.
4. Emoji ZWJ, modificadores y banderas.
5. Hangul L/V/T.
6. Signos vocálicos y conjunciones de devanagari, bengalí y tamil.
7. Marcas diacríticas hebreas y árabes.
8. Presupuesto de grafemas y rango parcial.
9. Presupuesto de puntos de código sin emitir un clúster incompleto.
10. Sustitutos UTF-16 aislados.
11. Rechazo de idioma, getters y presupuestos inválidos.
12. Texto vacío.

La prueba del observador de superficie también comprueba que ambos niveles reconstruyen literalmente muestras de los 30 códigos. Las muestras son fixtures internos sintéticos; no constituyen corpus auténticos ni gold revisado.

## 7. Relación con las puertas 30/30

- G-DATA-30 permanece pendiente: los 30 manifiestos de Área 1 siguen siendo plantillas sin recursos (\`resources: []\`) al último corte inspeccionado.
- DATA-02: hay extracción inicial de puntos de código, escritura/categoría y grafemas para muestras de los 30 códigos declarados.
- G-EXTRACT-30 permanece **0/30 integral validado**: faltan corpus auténticos propios, variantes, gold, revisión lingüística, métricas y evaluación sobre libros.
- Fase 2 de interpretación permanece **BLOQUEADA**.

## 8. Siguiente trabajo

1. Ampliar las tablas internas de propiedades Unicode con procedencia y revisión, sin integrar datos o ejecutables de terceros.
2. Construir una batería propia y exhaustiva de casos de frontera y secuencias adversarias.
3. Crear corpus auténticos propios por idioma y variante con derechos del proyecto y revisión lingüística competente.
4. Medir exactitud de límites, falsos cortes, fusiones indebidas y cobertura desconocida por idioma/variante/escritura.
5. Desarrollar segmentación propia de palabras/unidades para escrituras con y sin espacios.
6. Integrar los resultados por spans en la adquisición general y en sus métricas, sin adelantar interpretación.

