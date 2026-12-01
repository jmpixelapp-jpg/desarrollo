# Unicode Character Database 18.0.0 — datos de referencia

**Versión:** Unicode 18.0.0  
**Fecha de publicación oficial:** 2026-09-16  
**Fuente de datos:** `unicode-org/unicodetools`, commit inmutable `013a5971c6dd7b2129a4048a58a0db38d289f2dd`.  
**Ruta fuente:** `unicodetools/data/ucd/18.0.0/`  
**Rol en el proyecto:** referencia externa de evaluación/documentación; no runtime ni dato propio.

## Alcance de esta selección

Se adquirieron 28 archivos de texto oficiales, con **10.214.045 bytes** en total (valor exacto en `MANIFEST.json`). La selección cubre:
- Identidad de escrituras, extensiones, bloques, nombres/propiedades y valores.
- Propiedades básicas y derivadas de caracteres.
- Ancho East Asian, categorías silábicas/posicionales de escrituras índicas y conformación de formas árabes.
- Puntuación/line-break, bidi classes, brackets y mirroring.
- Segmentación Unicode de grafemas, palabras y oraciones, con sus datos de conformance test.
- Propiedades de normalización, exclusiones de composición, casing y folding.
- Propiedades Emoji.

## Exclusiones explícitas

Esta selección no es una copia completa de UCD:
- No incluye `Unihan.zip` ni todos los datos específicos de Han.
- No incluye charts PDF ni fonts.
- No incluye `BidiTest.txt` (archivo de conformidad bidi completo de gran tamaño; la transferencia no se completó).
- No incluye programas, implementaciones, bibliotecas, parsers ni motores del proyecto Unicode.

La presencia de propiedades de escritura o caracteres no equivale a identificar correctamente el idioma de un texto; los scripts pueden ser compartidos por varios idiomas. Estos archivos no son diccionarios, corpus literarios, treebanks ni gold lingüístico.

## Integridad y licencia

Cada archivo tiene `sourcePath`, tamaño UTF-8, SHA-256 y Git blob SHA en `MANIFEST.json`. El verificador recalcula bytes y SHA-256 desde la copia local y verifica release, commit y avisos de derechos.

La licencia oficial Unicode License V3 se conserva en este directorio como `LICENSE`. Los archivos fuente remiten a los términos oficiales: https://www.unicode.org/terms_of_use.html y https://www.unicode.org/license.txt.

## Reproducción

Desde la raíz del repositorio:

```sh
npm --prefix 1 run verify:ucd-reference
```

Los datos permanecen separados de `src/` y no deben importarse desde el runtime del Motor Literario. La implementación de parsers y algoritmos sigue siendo propia y sin dependencias de terceros.
