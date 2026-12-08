# DATA-207 — secuenciación de capítulos multilingües en el corpus narrativo

**Fecha:** 8 de diciembre de 2026  
**Área:** 3 — integración de continuidad de Área 2 con el motor narrativo  
**Rama:** `data30/multilingual-chapter-sequencing-20261208`  
**Estado:** parser y pruebas añadidos; CI pendiente.

## Problema

El manifiesto de continuidad agrupaba capítulos mediante un conjunto limitado de marcadores: chapter, capítulo, chapitre, capitolo, kapitola y розділ. Las nuevas fuentes de DATA-206 usan `Bölüm` (turco) y `Bab` (indonesio); sin reconocimiento, capítulos de una misma obra podían quedar separados en identidades de trabajo distintas y perder la continuidad secuencial.

## Corrección

`3/scripts/create-wikisource-sequence-manifest.mjs` amplía los marcadores para:
- Turco: Bölüm
- Indonesio: Bab
- Árabe: الفصل / فصل / باب
- Alemán, danés y sueco: Kapitel
- Neerlandés: hoofdstuk
- Finlandés: luku
- Griego: κεφάλαιο
- Hindi: अध्याय
- Ruso: глава
- Polaco: rozdział
- Rumano: capitol
- Mantiene portugués/español, inglés, francés, italiano, checo y ucraniano.
- Añade numeración ordinal simple japonesa `第N章` y coreana `제N장`.
- Acepta dígitos arábigo-índicos y persas en los marcadores numéricos.

El título de obra se normaliza después de retirar el marcador y el índice de capítulo; las partes se asignan a un único `workId` con offsets ordenados. Se conserva la política train-only y la separación por obra de DATA-77.

## Pruebas

Se añade una prueba con pares de capítulos turcos, indonesios, árabes, japoneses y coreanos. Verifica que cada pareja comparta `workId`, que los índices sean 1 y 2 y que los offsets de continuidad sean crecientes. La prueba existente de capítulo español sigue cubriendo la ruta latina y los números romanos.

## Impacto esperado

Cuando DATA-206 se integre y COMPRENSIÓN-30 adquiera las dos nuevas obras, el secuenciador reconocerá los marcadores `Bölüm 1` y `Bab 1` en futuros lotes multicapítulo. Esta mejora evita fragmentar obras por diferencias de idioma en la etiqueta de capítulo; no incrementa por sí sola el número de documentos ni declara competencia lingüística.

## Privacidad y particiones

Los capítulos de una misma obra continúan compartiendo el mismo split `train`. No se introducen textos nuevos ni se altera DATA-77. Los reportes públicos permanecen agregados y sin contenido fuente.
