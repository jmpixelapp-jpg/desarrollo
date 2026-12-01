# LNG-011B.10 — Unicode Character Database 18.0.0 adquirida como referencia

**Fuente:** `unicode-org/unicodetools`  
**Commit fijado:** `013a5971c6dd7b2129a4048a58a0db38d289f2dd`  
**Release:** Unicode Character Database 18.0.0  
**Fecha oficial del release:** 2026-09-16  
**Manifiesto:** `data/reference/ucd/18.0.0/MANIFEST.json`  
**Licencia:** Unicode License V3, texto oficial preservado en `data/reference/ucd/18.0.0/LICENSE`  
**Estado:** 29 archivos originales adquiridos, 13.392.795 bytes; verificador y prueba incorporados.

## 1. Adquisición efectiva

Se incorporaron los 28 archivos de texto enumerados en el manifiesto, descargados del commit Git inmutable y copiados como blobs al snapshot del repositorio del proyecto. Se conservan sus rutas relativas originales, longitud en bytes UTF-8, SHA-256 y Git blob SHA de origen.

Los recursos comprenden:
- Escrituras, extensiones de escritura, bloques y alias de propiedades.
- Datos detallados de caracteres y propiedades derivadas.
- Propiedades de ancho East Asian y categorías posicional/silábica índicas.
- Propiedades de corte de línea y `auxiliary/LineBreakTest.txt`.
- Datos de normalización y sus pruebas de conformidad.
- Case folding y special casing.
- Conformación de formas árabes y propiedades bidireccionales.
- Propiedades y pruebas de segmentación de grafemas, palabras y oraciones.
- Propiedades Emoji.

El total de **10.214.045 bytes** es la suma exacta de los 28 archivos de datos, no incluye el manifiesto, README ni LICENSE.

## 2. Integridad y procedencia

El manifiesto fija:
- Release 18.0.0 y fecha.
- Repositorio y commit fuente.
- Ruta original por archivo.
- SHA-1 del Git blob de origen.
- SHA-256 calculado sobre los bytes UTF-8.
- Longitud exacta en bytes.
- Familia de información y licencia declarada.

El verificador propio `scripts/verify-ucd-reference-data.mjs` comprueba:
1. Identidad del manifiesto, release, commit y rol reference-only.
2. Exactamente 28 descriptores únicos y 10.214.045 bytes.
3. Rutas confinadas a este snapshot, archivos regulares y ausencia de symlinks.
4. ByteLength, SHA-256 y Git blob SHA por archivo.
5. Avisos de procedencia/términos en los archivos fuente (excepto `UnicodeData.txt`, cuyo formato no usa cabecera de comentarios).
6. Presencia de la licencia Unicode License V3 preservada.

Comando reproducible desde la raíz:

```sh
npm --prefix 1 run verify:ucd-reference
```

La suite ejecuta el mismo verificador mediante `tests/ucd-reference-data.test.mjs`.

## 3. Cobertura útil para los 30 idiomas

Esta selección sirve como base transversal de referencia para:
- Identificar escrituras por puntos de código y sus extensiones.
- Diferenciar script, bloque y propiedades de caracteres, sin inferir idioma automáticamente.
- Preservar diacríticos, marcas combinantes y comportamiento Unicode.
- Evaluar normalización y equivalencia canónica/compatibilidad.
- Estudiar ancho de caracteres y reglas de salto de línea.
- Consultar comportamiento Unicode de grafemas, límites de palabra y oración.
- Manejar propiedades bidi relevantes a árabe, urdu, persa y hebreo.
- Cubrir categorías índicas de posición y sílaba, entre otras propiedades de escritura.

**Límite fundamental:** Unicode asigna propiedades a caracteres; no determina por sí solo qué idioma natural está escrito. Árabe, urdu y persa comparten script; ruso y ucraniano comparten cirílico; muchas lenguas comparten Latin. Los datos UCD no sustituyen detección lingüística, diccionarios, lemas, paradigmas morfológicos, sintaxis, semántica, pragmática ni variación dialectal.

## 4. Exclusiones transparentes

Este snapshot es una selección curada, no la UCD completa. Se registran como no adquiridos:
- `Unihan.zip` y la base Unihan completa.
- `BidiTest.txt`, conjunto integral de conformidad del algoritmo bidi.
- Gráficos PDF, fuentes tipográficas y recursos visuales.
- Software, algoritmos, implementaciones, parsers o bibliotecas de Unicode.

Las pruebas `GraphemeBreakTest`, `WordBreakTest` y `SentenceBreakTest` son datos de conformidad Unicode; no son corpus literarios ni anotaciones lingüísticas propias.

## 5. Clasificación de licencia y uso

La UCD es un conjunto de datos externo. La licencia Unicode License V3 se conserva íntegra desde el repositorio fuente. Esta adquisición está aislada en `data/reference/` y no se importa desde `src/`; no se convierte en dato propietario del Motor Literario ni habilita runtime, traducción o interpretación lingüística.

## 6. Estado global sin promoción

El snapshot Unicode amplía la referencia técnica común para las 30 lenguas, pero no cambia el avance de los paquetes funcionales propios:

- Paquetes propios completos: **0/30**.
- Variantes con recursos propios aprobados: **0/97**.
- Pares familia × variante aprobados: **0/1358**.
- G-DATA-30: **BLOQUEADA**.
- LNG-012 (interpretación): **BLOQUEADA por prioridad**.

El siguiente trabajo debe continuar con datos léxicos, morfológicos, sintácticos, corpus narrativos/dialogados y gold revisado, creados o encargados con derechos documentados al proyecto. No usar CLDR ni UCD como sustitutos de esos recursos.
