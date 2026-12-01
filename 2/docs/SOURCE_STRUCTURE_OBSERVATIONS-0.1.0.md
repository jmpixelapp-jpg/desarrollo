# DATA-01 — Observador propio de estructura de fuente 0.1.0

**ID:** \`2-SOURCE-STRUCTURE-30-OBS-001\`  
**Área:** 2 — Inteligencia narrativa y base de conocimiento  
**Prioridad:** P0 — adquisición, antes de interpretación  
**Código:** \`src/source-structure-observations.ts\`  
**API:** \`observeNarrativeSourceStructure(snapshot, options?)\`  
**Integración:** \`observeNarrativeSourceSurface(snapshot, options?)\` incluye \`sourceStructure\`.  
**Pruebas:** \`tests/source-structure-observations.test.mjs\`

## 1. Objetivo

Recuperar estructura superficial directamente del texto original: líneas, saltos, párrafos, espacios y candidatos de segmento terminados en puntuación. Todos los resultados conservan offsets UTF-16 absolutos y fragmentos literales.

El módulo no lee binarios ni reconstruye el orden visual de EPUB/PDF/DOCX; recibe el texto canónico ya entregado a Área 2. No corrige, normaliza, reescribe o elimina contenido.

## 2. Señales extraídas

- **Líneas:** separa por CRLF, LF, CR, U+2028 y U+2029. La secuencia de terminación se emite separadamente en \`lineBreaks\`.
- **Párrafos:** agrupa líneas consecutivas que no están vacías. Una línea compuesta solo por espacios se conserva en \`blankLines\` como separador.
- **Candidatos de oración:** corta después de puntuación terminal incluida en la tabla interna: punto, pregunta, exclamación, puntos suspensivos, danda, puntuación árabe/hebreo, puntuación japonesa/china, signos de ancho completo y algunos rangos adicionales.
- **Colas sin puntuación:** el contenido no vacío al final del texto se devuelve como \`unterminated-tail\`; no se inventa un punto final.
- **Espacios y separadores:** conserva espacios posteriores a la puntuación en \`whitespaceGaps\` y no los mezcla con la evidencia del candidato anterior.

Cada señal incluye \`start\` inclusivo, \`end\` exclusivo, \`surface = text.slice(start, end)\` y ordinal dentro de su familia.

## 3. Límites de interpretación

Una frontera de puntuación es solo un **candidato de segmento**, no una oración sintáctica confirmada. Esta versión:

- no reconoce abreviaturas, decimales, iniciales ni convenciones tipográficas por variante;
- no determina cláusulas, sujeto, predicado, hablante, cita o discurso;
- no infiere omisiones por ausencia de signo;
- no decide idioma ni variante, aunque valida que el código declarado pertenezca a los 30 códigos objetivo;
- no pretende identificar todas las convenciones de puntuación de cada lengua o género.

La tabla de puntuación es una primera señal conservadora. Puede producir falsos cortes y fusiones; esas tasas se deben medir en corpus propios auténticos y revisados.

## 4. Presupuestos y omisiones

- Máximo de texto: 2.000.000 unidades UTF-16.
- Máximo de elementos: 250.000 por familia de salida.
- Valores por defecto: 2.000.000 unidades y 100.000 elementos.
- Si se alcanza un límite, el resultado es \`partial\` y devuelve \`unprocessedRange\` con inicio y final exactos.
- Las líneas de la cola parcial y los candidatos incompletos no se emiten como si fueran completos.

La instantánea debe incluir \`projectId\`, \`documentId\`, \`revision\`, un idioma declarado admitido y el texto original. Los getters y las entradas hostiles no se ejecutan.

## 5. Integración con adquisición de superficie

La API \`observeNarrativeSourceSurface\` reúne tres niveles:

1. puntos de código, script/categoría y dirección aproximada;
2. clusters de grafemas obtenidos por el segmentador interno parcial;
3. estructura superficial de línea/párrafo y candidatos por puntuación.

Si cualquier capa no termina, el agregado informa el menor offset UTF-16 completamente procesado. Las omisiones se mantienen visibles; una región no procesada nunca se convierte en ausencia de datos.

## 6. Pruebas

\`tests/source-structure-observations.test.mjs\` contiene diez grupos:

1. muestras de los 30 códigos y signos representativos;
2. líneas, CRLF/LF/CR y párrafos;
3. puntuación multiescritura y comillas;
4. cola sin puntuación;
5. línea vacía final;
6. presupuesto de texto;
7. presupuesto de líneas;
8. presupuesto de candidatos de oración;
9. texto vacío;
10. rechazo de idioma, getters y límites inválidos.

La integración del observador de superficie verifica que las muestras de los 30 códigos reconstruyan el texto también en los candidatos de oración. Todos estos son fixtures sintéticos, no corpus gold.

## 7. Relación con las puertas 30/30

- DATA-01: existe una primera adquisición propia de líneas, saltos, párrafos y segmentos por puntuación.
- DATA-02/03: el observador general combina script/puntos de código, grafemas y estructura superficial.
- G-DATA-30 permanece 0/30: los paquetes propios de Área 1 continúan vacíos al último corte inspeccionado.
- G-EXTRACT-30 permanece 0/30 integral: faltan corpus reales autorizados/propios, variantes, gold, revisión humana, métricas y cobertura de las familias de señales.
- La Fase 2 de interpretación permanece BLOQUEADA.

