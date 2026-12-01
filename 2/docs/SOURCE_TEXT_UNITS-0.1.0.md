# DATA-03 — Unidades ortográficas y candidatos léxicos propios 0.1.0

**ID:** \`2-SOURCE-TEXT-UNITS-30-001\`  
**Área:** 2 — Inteligencia narrativa y base de conocimiento  
**Prioridad:** P0 — adquisición, antes de interpretación  
**Código:** \`src/source-text-units.ts\`  
**API:** \`observeNarrativeTextUnits(snapshot, options?)\`  
**Integración:** \`observeNarrativeSourceSurface(snapshot, options?)\` incluye \`textUnits\`.  
**Pruebas:** \`tests/source-text-units.test.mjs\`

## 1. Objetivo y alcance

Obtener unidades textuales candidatas desde el texto fuente con fragmentos literales y offsets UTF-16 absolutos. El módulo no normaliza ni modifica texto y no utiliza segmentadores, diccionarios, modelos o paquetes externos.

**Una unidad ortográfica no es necesariamente una palabra lingüística.** La salida distingue candidatos de palabra, sílaba ortográfica, unidad ortográfica de escritura, puntuación, espacios y tramos aún no resueltos.

## 2. Estrategias explícitas

| Idiomas/códigos | Estrategia | Significado de la salida | Límite |
|---|---|---|---|
| Idiomas con separación por espacios, salvo excepciones indicadas | \`whitespace-orthographic\` | Grupo ortográfico entre espacios y puntuación | Clíticos, compuestos, apóstrofos, morfología y palabras multipalabra necesitan revisión |
| Vietnamita (\`vi\`) | \`space-delimited-syllabic\` | Candidatos de sílaba ortográfica separados por espacios | Un espacio no garantiza un límite de palabra léxica |
| Coreano (\`ko\`) | \`space-delimited-orthographic-unit\` | Candidato de unidad eojeol | No segmenta morfemas ni resuelve la palabra morfológica |
| Chino (\`zh\`), japonés (\`ja\`), tailandés (\`th\`) | \`provisional-longest-match-with-unresolved-runs\` | Coincidencias de un léxico interno pequeño; lo desconocido queda como \`unresolved-script-run\` | No es segmentación completa; la ambigüedad léxica y la cobertura del diccionario siguen abiertas |

Los códigos de los 30 idiomas se aceptan como identidad declarada, pero ello no acredita que las palabras se segmenten correctamente en esos idiomas.

## 3. Léxico interno provisional para zh/ja/th

El módulo contiene listas pequeñas creadas para esta primera implementación. Aplica coincidencia más larga sobre puntos de código, respetando las fronteras de los grafemas de entrada:

- Chino: vocabulario básico inicial, palabras frecuentes, pronombres y partículas declaradas.
- Japonés: vocabulario básico inicial, partículas y algunas formas funcionales.
- Tailandés: vocabulario básico inicial y algunas formas funcionales.

Toda coincidencia se etiqueta \`lexicon-word-candidate\` con base \`internal-provisional-lexicon\`. **No se trata como una palabra confirmada**, porque las coincidencias pueden ser homógrafas o formar parte de secuencias más largas. Los tramos sin coincidencia se emiten completos como \`unresolved-script-run\`; no se fragmentan carácter por carácter para fingir palabras.

El léxico es un bootstrap del proyecto, no un corpus, diccionario exhaustivo ni recurso lingüístico validado. Necesita autoría/procedencia, variantes, ampliación, revisión competente y evaluación de precisión/recobrado. No cubre dialectos ni formas flexionadas de manera sistemática.

## 4. Contrato de salida y evidencia

Cada unidad conserva:

- \`kind\`: whitespace, punctuation, orthographic-token-candidate, syllable-candidate, lexicon-word-candidate o unresolved-script-run.
- \`basis\`: límite visible de espacio/puntuación, coincidencia del léxico interno o tramo sin coincidencia.
- \`start\`: offset UTF-16 inclusivo; \`end\`: exclusivo.
- \`surface\`: fragmento literal igual a \`text.slice(start, end)\`.
- \`ordinal\`: orden dentro de la secuencia.
- \`candidate\`: indica que es un candidato, no una decisión confirmada.

La respuesta también preserva \`projectId\`, \`documentId\`, \`revision\`, idioma declarado, estrategia, algoritmo y versión, cantidades, advertencias, omisiones y rango no procesado.

## 5. Presupuestos

- Texto: hasta 2.000.000 unidades UTF-16.
- Puntos de código: 500.000 máximo configurable.
- Unidades emitidas: 250.000 máximo configurable.
- Valores por defecto: 100.000 unidades y 250.000 puntos de código.

Al alcanzar un límite, el resultado declara \`partial\` e informa \`unprocessedRange\`. No corta un grafema ni declara como procesada la cola omitida.

## 6. Pruebas previstas en 0.1.0

Dieciséis grupos de pruebas:
1. Muestras de los 30 códigos y reconstrucción exacta.
2. Unidades ortográficas por espacios y puntuación.
3. Apóstrofos y guiones internos.
4. Coincidencia provisional china y tramo no resuelto.
5. Coincidencia provisional japonesa.
6. Coincidencia tailandesa con marcas que forman grafemas.
7. Secuencias desconocidas preservadas.
8. Vietnamita como candidatos de sílaba.
9. Coreano como unidades ortográficas.
10. Marcas árabes/hebreas.
11. Puntos suplementarios y offsets UTF-16.
12. Presupuesto de unidades.
13. Presupuesto de texto sin cortar grafemas.
14. Presupuesto de puntos de código.
15. Texto vacío.
16. Rechazo de idioma, getters y presupuestos inválidos.

Las fixtures son sintéticas y solo prueban contratos/ejemplos. No constituyen corpus gold ni evaluación real por idioma.

## 7. Integración

\`observeNarrativeSourceSurface\` devuelve ahora cuatro capas: puntos de código/escritura, grafemas, estructura de líneas/párrafos y unidades textuales. Si cualquiera de las capas queda parcial, la salida agregada también conserva el estado parcial y el menor offset no procesado.

## 8. Límites y siguientes pasos

- No hay lematización, POS, análisis morfológico ni sintáctico.
- No se resuelven expresiones multipalabra ni nombres.
- Los candidatos ortográficos por espacios no garantizan palabras.
- El léxico CJK/Thai es pequeño y provisional; puede producir candidatos incorrectos u omitir palabras.
- No se ha evaluado con libros auténticos, variantes regionales ni corpus revisado.
- Para cada idioma/variante hay que adquirir corpus propios legítimos, generar anotaciones gold revisadas y medir exactitud de límites, precisión/recobrado de candidatos, tramos sin resolver y ambigüedad.
- Ampliar el léxico por familia y variante solo con documentación de autoría y revisión.
- Priorizar segmentación CJK/Thai con datos propios y métricas; no aumentar vocabularios a ciegas.
- Añadir detección explícita de conectores, clíticos y puntuación interna por idioma después de contar con pruebas.
- DATA-04/05 (léxico completo y morfología) requieren recursos y evaluación propios; no se derivan de esta segmentación.

## 9. Puertas 30/30

G-DATA-30 permanece 0/30 paquetes completos acreditados. G-EXTRACT-30 permanece 0/30 adquisición integral validada: esta versión es una primera capa parcial, y sus muestras sintéticas no prueban que los datos se obtengan correctamente de libros reales. La interpretación continúa BLOQUEADA hasta que ambas puertas alcancen 30/30.
