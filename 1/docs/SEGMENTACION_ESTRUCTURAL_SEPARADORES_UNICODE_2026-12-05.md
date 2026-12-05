# Segmentación estructural de separadores Unicode

## Cambio

El segmentador estructural de TXT y Markdown reconoce U+2028 LINE SEPARATOR y U+2029 PARAGRAPH SEPARATOR como finales de línea físicos, además de LF, CRLF y CR.

## Contrato preservado

- No normaliza ni reescribe el texto de origen.
- Conserva offsets UTF-16 y números de línea.
- Distingue el tipo de final de línea mediante `StructuralLineEnding`.
- Exige reconstrucción exacta de bloques y separadores.

## Regresiones añadidas

- Tres líneas delimitadas por U+2028/U+2029.
- Párrafos separados por U+2028 repetido.
- Verificación de offsets, fragmentos y reconstrucción exacta.

## Próximos pasos

1. Ejecutar la suite completa de RUNTIME-30 y la matriz de runtimes.
2. Revisar consumidores de `StructuralLineEnding` para asegurar compatibilidad de tipos.
3. Verificar la integración con DATA-30 y COMPRENSIÓN-30.
