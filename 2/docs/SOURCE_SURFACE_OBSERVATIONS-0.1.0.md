# DATA-02/03 — Observador propio de superficie textual 0.1.0

> **Documento histórico.** El contrato integrado vigente es `docs/SOURCE_SURFACE_OBSERVATIONS-0.2.0.md`, que añade `textUnits` a los puntos de código, grafemas y estructura de fuente. Este documento describe el contrato inicial anterior a DATA-03 y no debe usarse como referencia del resultado actual.


**ID:** \`2-SURFACE-30-OBS-001\`  
**Estado:** IMPLEMENTACIÓN INICIAL / PARCIAL  
**Área:** 2 — Inteligencia narrativa y base de conocimiento  
**Prioridad:** P0 — obtención de señales en 30 idiomas  
**Código:** \`src/source-surface-observations.ts\`  
**Pruebas:** \`tests/source-surface-observations.test.mjs\`

## 1. Objetivo

Construir una primera adquisición propia y reproducible de señales de superficie directamente desde el texto fuente. La operación recorre el contenido literal, sin recurrir a programas, bibliotecas ni servicios de terceros, y devuelve observaciones por punto de código, grafemas y estructura superficial, todas con offsets UTF-16; también clasifica escritura probable, categoría y dirección fuerte aproximada.

El idioma de entrada es un dato declarado por el llamador. Este módulo **no detecta idioma ni variante** y no deduce que un código admitido esté validado lingüísticamente.

## 2. API pública

\`observeNarrativeSourceSurface(snapshot, options?)\`

Entrada:

- \`projectId\`, \`documentId\`, \`revision\`.
- \`language\`: uno de los 30 códigos declarados por el propietario.
- \`text\`: texto original exacto.
- \`sourceFormat\`: formato declarado de origen.
- \`maxCodePoints\`: opcional; por defecto 100.000, máximo 250.000.
- Límite de texto: 2.000.000 unidades UTF-16.

Salida:

- Puntos de código con \`start\` inclusivo, \`end\` exclusivo, \`surface\` literal, valor Unicode y validez de sustitutos.
- Escritura probable: latino, griego, cirílico, han, hiragana, katakana, hangul, árabe, hebreo, devanagari, bengalí, tailandés, tamil, común, heredado u otra.
- Categoría aproximada: letra, marca combinante, número, espacio, puntuación, símbolo, control u otra.
- Dirección fuerte aproximada: LTR, RTL o neutral.
- Tramos contiguos de escritura, contadores, advertencias y omisiones.
- Estado \`complete\` o \`partial\`; en parcial devuelve el rango UTF-16 exacto que no se procesó.

## 3. Algoritmo propio

1. Validar el objeto de entrada mediante inspección de descriptores de propiedades; no ejecutar getters.
2. Recorrer el string con \`codePointAt\`, calculando ancho UTF-16 de uno o dos códigos.
3. Conservar el fragmento original mediante \`slice(start, end)\`; no normalizar ni reemplazar caracteres.
4. Clasificar con tablas de rangos internas versionadas incluidas en el módulo.
5. Contabilizar por escritura/categoría/dirección y construir tramos por escritura.
6. Aplicar el presupuesto de puntos de código y declarar exactamente la cola omitida.
7. Congelar las estructuras de salida para evitar mutaciones accidentales.

## 4. Alcance lingüístico de esta versión

La tabla inicial contiene rangos para las escrituras principales de los 30 idiomas. Las pruebas verifican muestras sintéticas propias para los 30 códigos y sus escrituras principales. Esto prueba que el módulo acepta los códigos y clasifica esas muestras; no demuestra adquisición correcta sobre corpus reales, variantes regionales, dialectos o libros.

La clasificación de rangos es intencionalmente conservadora y parcial. Los puntos fuera de tabla permanecen como \`common\` u \`other\`, y se informa la limitación. No se afirma cobertura completa del Unicode Character Database ni equivalencia con ISO 15924.

## 5. Lo que no hace

- No detecta idioma, locale, variante, mezcla de idiomas ni confianza.
- No segmenta palabras ni tokens. `sourceStructure` crea candidatos por puntuación, pero no confirma oraciones ni analiza cláusulas. La segmentación inicial de grafemas se encuentra en `src/grapheme-segmentation.ts` y tiene cobertura Unicode parcial; no debe tratarse como UAX #29 completo.
- No implementa UAX #9 completo ni resuelve el orden visual bidi.
- No hace normalización Unicode reversible, transliteración, lematización, POS, morfología o sintaxis.
- No reconoce menciones, entidades, referentes, hablantes, acciones, eventos ni relaciones.
- No interpreta, infiere ni confirma datos narrativos.
- No obtiene por sí solo recursos lingüísticos ni corpus gold.

Estas carencias se mantienen como trabajo P0. No convertir la salida de este módulo en evidencia de G-EXTRACT-30 integral.

## 6. Evidencia y límites

La evidencia emitida es la posición exacta del texto fuente en unidades UTF-16. Para cada observación se cumple \`excerpt = text.slice(start, end)\` por construcción de \`surface\`. Los sustitutos aislados se conservan como unidades UTF-16 literales y se marcan como Unicode mal formado; no se reemplazan por U+FFFD.

La señal de dirección es aproximada por escritura, no un análisis bidireccional Unicode. El campo \`declaredDirection\` deriva del código de idioma proporcionado y no se deduce de la mezcla real del documento; para idioma mixto se debe consultar la distribución de señales y no tratarlo como decisión final.

## 7. Pruebas y validación

\`tests/source-surface-observations.test.mjs\` contiene ocho grupos:

1. Los 30 códigos y las escrituras principales de cada muestra.
2. Offsets UTF-16 con carácter suplementario y marca combinante.
3. Números, puntuación, espacios y dirección RTL aproximada.
4. Resultado parcial y rango omitido exacto.
5. Sustitutos UTF-16 aislados.
6. Rechazo de getters, código no admitido y presupuestos inválidos.
7. Texto vacío sin observaciones fabricadas.
8. Vocales tailandesas separadas de marcas combinantes y signos de multiplicación/división separados de letras latinas.

Las muestras son fixtures sintéticos propios. No son corpus representativo ni gold anotado.

## 8. Relación con las puertas 30/30

- G-DATA-30 (Área 1): sigue dependiendo de paquetes de recursos lingüísticos reales, adquiridos/autorizados y verificables.
- DATA-02/03 en Área 2: existe ahora un prototipo de adquisición de superficie/puntos de código/escritura para los 30 códigos declarados, con pruebas sintéticas propias.
- G-EXTRACT-30: continúa **0/30 integral validado**. El observador no cubre todas las familias DATA-01…DATA-12, variantes/corpus gold ni evaluación humana por idioma. La estructura superficial se documenta en `docs/SOURCE_STRUCTURE_OBSERVATIONS-0.1.0.md` y no es interpretación sintáctica.
- Interpretación: permanece **BLOQUEADA**.

## 9. Próximos pasos técnicos

1. Crear corpus propios revisados por hablantes competentes, por idioma y variante; registrar versión, autoría, permisos y particiones.
2. Comparar el clasificador de rangos con ese corpus y medir cobertura de escritura, caracteres desconocidos, offsets y falsos positivos/negativos.
3. Ampliar perfiles de escritura de forma incremental, con versión de tablas y pruebas de regresión.
4. Construir nuestro segmentador de grafemas y reglas internas de Unicode; no depender de \`Intl.Segmenter\` como sustituto de algoritmo propio.
5. Añadir segmentación lingüística por idioma después de los recursos y anotaciones propios necesarios.
6. No pasar a interpretación hasta cerrar G-DATA-30 y G-EXTRACT-30.

**Desarrollo propio:** módulo, algoritmo de recorrido, tablas iniciales y fixtures fueron escritos para este proyecto. No introduce paquetes ni servicios externos.
