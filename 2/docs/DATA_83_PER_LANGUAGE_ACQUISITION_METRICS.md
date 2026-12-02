# DATA-83 — métricas agregadas de adquisición por idioma y variante

**Área:** 2 — adquisición del corpus original DATA-30  
**Implementación:** `scripts/prepare-written-corpus-30.mjs`  
**Estado:** implementación, pruebas y CI de Área 2→3 confirmados. Run [46881460117](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46881460117), HEAD probado `9b02bf44b00ba5ed3af26462ed626fe4b2655f81`: build/typecheck de las áreas, suite de Área 2 **1.057/1.057**, auditoría QA 30/97, suite de Área 3 **2.243/2.243** e integración 2→3 **16/16**, todo en success. El informe de ese lote sumó 539.444 puntos de código, 516.411 clusters de grafema, 2.910 párrafos, 8.073 candidatos de oración, 183.815 unidades de texto, 3.996 tramos no resueltos, 323 spans citados, 1.426 candidatos numéricos y 14.600 marcas de puntuación.

## Brecha que se cierra

El preparador ya ejecutaba cada documento mediante `acquireSourceText` y conservaba un resumen técnico por documento, pero el agregado por idioma exponía principalmente cantidades y estados. Eso impedía comparar de manera objetiva qué señales se estaban extrayendo en cada escritura y variante.

## Salidas nuevas

El informe de preparación ahora incluye `acquisitionSignals` en tres niveles: conjunto completo (1.940 escritos), cada uno de los 30 idiomas base y cada uno de los 97 tags. Cada resumen contiene:

- **Fuente:** puntos de código, unidades UTF-16, sustitutos malformados, distribución de escrituras, categorías Unicode y direcciones fuertes.
- **Grafemas:** estado, cantidad de clusters y puntos de código procesados.
- **Estructura:** líneas, párrafos, candidatos de oración, límites de sección, terminales, colas no terminadas, saltos de línea, líneas vacías y huecos de espacio.
- **Unidades de texto:** unidades, candidatos de palabra, eojeol, tramos sin resolver, puntuación, espacios, estrategia y tipo de cobertura algorítmica.
- **Citas:** spans entrecomillados, aperturas sin pareja, delimitadores, cierres sin apertura y profundidad máxima.
- **Números:** dígitos, numerales ideográficos, símbolos numéricos, candidatos y sistema numérico.
- **Puntuación:** cantidad de marcas y estado de la capa.
- **Control:** documentos completos/parciales, advertencias y omisiones.

Todos los contadores se suman desde los resultados de cada documento. Los mapas se suman por clave y se ordenan para que el informe sea determinista. La profundidad máxima de anidamiento se conserva como máximo, no como suma.

## Privacidad y trazabilidad

Los agregados no incluyen texto fuente, spans, IDs de documentos ni hashes. El informe detallado por documento conserva identificadores y hashes para trazabilidad, igual que antes, pero tampoco expone la superficie del manuscrito. Los agregados no incluyen textos de los documentos.

## Pruebas añadidas

El test de los 1.940 escritos verifica que los totales de puntos de código, unidades UTF-16, grafemas, párrafos, tramos sin resolver, delimitadores, candidatos numéricos y puntuación coincidan con la suma de los registros individuales. También comprueba:

- 1.940 documentos en el agregado global; 30 resúmenes por idioma y 97 por tag.
- Todos los estados de las capas medidos se contabilizan, sin parciales en el lote actual.
- Los 97 tags tienen 20 registros cada uno y sus agregados coinciden con la suma global.
- Los agregados no serializan IDs, superficies ni texto fuente.

El informe persistente guarda además `unresolvedRunsPer1000Graphemes` en cada agregado global, de idioma y de tag. La salida de CI imprime un resumen compacto de los 30 idiomas y los diez tags con mayor tasa de tramos no resueltos por cada 1.000 grafemas. Esta tasa es un indicador de localización de trabajo, no una puntuación de error: en escrituras sin espacios o con léxicos provisionales pequeños, una proporción alta puede ser esperable. Cada hotspot debe inspeccionarse en el idioma/escritura y validarse con regresiones antes de añadir reglas.

Las métricas expresan volumen y comportamiento de los extractores actuales. No miden exactitud semántica, naturalidad, competencia de hablante nativo, cobertura dialectal, comprensión o calidad literaria; tampoco transforman escritos asistidos por IA en corpus humano o gold.

## Puerta y prioridad

DATA-83 mejora el diagnóstico del recorrido real de adquisición, pero su efecto sobre los gates es `none`. G-DATA-30, G-EXTRACT-30, RUNTIME-30 y la validación humana/gold permanecen independientes. La siguiente mejora debe seleccionarse a partir de discrepancias concretas visibles en los mapas por idioma/tag, no de aumentar recuentos sin una brecha demostrada.

