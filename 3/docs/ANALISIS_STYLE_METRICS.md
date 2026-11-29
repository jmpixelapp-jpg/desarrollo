# Capacidad style-metrics — diseño y límites

## Propósito

Producir métricas descriptivas reproducibles sobre una instantánea textual cuando el anfitrión invoca expresamente `analyzeStyleMetrics`. Esta capacidad no emite juicios de calidad ni recomendaciones de reescritura.

## Métricas

- `characterUnits`: longitud JavaScript de la cadena, en unidades UTF-16.
- `wordCount`: tokens que contienen letras, marcas Unicode o números; admite apóstrofos rectos y tipográficos internos.
- `paragraphCount`: grupos de líneas no vacías separados por una o más líneas vacías. Los saltos de línea simples dentro de un párrafo no lo dividen.
- `sentenceCount`: segmentos no vacíos delimitados por punto, interrogación, exclamación o puntos suspensivos.
- `sentenceWords`: mínimo, máximo, media, mediana y cantidad de segmentos con más de 30 palabras.

## Contrato y límites

La entrada extiende `DocumentSnapshot` y añade `requestId`. Exige identidad de proyecto/documento/revisión, idioma admitido y texto string. El máximo es 2.000.000 unidades UTF-16.

La salida cumple `OperationResult<StyleMetricsReport>`, declara la operación `style-metrics`, versión propia y contrato 1.0.0.

## Interpretación prudente

- Una oración larga no es automáticamente mala: puede ser una elección estilística deliberada.
- La media y mediana describen distribución, no ritmo percibido.
- La segmentación por signos es aproximada; abreviaturas, diálogos y puntuación expresiva pueden producir límites imperfectos. Los puntos decimales entre dígitos se excluyen como límite de oración.
- Los recuentos no infieren voz, tono, género, tensión, calidad, intención ni función narrativa.
- El cálculo no modifica, persiste ni normaliza el manuscrito.

## Pruebas previstas

Incluyen distribución conocida, palabras Unicode con marcas/apóstrofos, texto vacío, umbral de oración larga, no mutación y validación de identidad/presupuesto. La ejecución de la suite queda pendiente hasta disponer de un entorno Node con las dependencias del paquete.
