# LNG-004C — motor propio de grafemas UAX #29

**Motor:** 0.1.1 · **Datos Unicode:** 18.0.0 · **Área:** 1 / RUNTIME-30  
**API integrada:** `auditGraphemeBoundaries` y granularidad `grapheme` de `segmentLanguageText`

## Propósito

Eliminar la dependencia de `Intl.Segmenter` / ICU-CLDR para localizar límites de grafema extendido. El motor se usa tanto por la segmentación pública como para validar que los spans lingüísticos no corten un grafema. No modifica, normaliza ni translitera la fuente; todos los offsets se expresan en unidades UTF-16.

## Datos fijados y procedencia

Las tablas numéricas de `src/unicode-grapheme-data.ts` se generan exclusivamente a partir de los archivos locales Unicode Character Database (UCD) 18.0.0:

- `data/reference/ucd/18.0.0/auxiliary/GraphemeBreakProperty.txt`: clases Grapheme_Cluster_Break.
- `data/reference/ucd/18.0.0/emoji/emoji-data.txt`: propiedad Extended_Pictographic.
- `data/reference/ucd/18.0.0/DerivedCoreProperties.txt`: propiedad Indic_Conjunct_Break (InCB).

El generador `scripts/generate-unicode-grapheme-data.mjs` analiza los rangos, los ordena, fusiona intervalos consecutivos con la misma propiedad y emite arrays compactos de búsqueda binaria. La prueba `tests/unicode-grapheme-data-generation.test.mjs` vuelve a generar el módulo y exige igualdad exacta con el archivo versionado.

Los archivos UCD conservan sus avisos de copyright y términos de Unicode: https://www.unicode.org/terms_of_use.html. La regla aplicada corresponde a UAX #29, revisión 49 (Unicode 18.0.0, 2026-09-01): https://www.unicode.org/reports/tr29/tr29-49.html. Se incorporan datos de referencia y reglas técnicas del estándar; no se incorpora código fuente de implementación de terceros ni una dependencia de ejecución.

## Reglas extendidas

El algoritmo aplica las reglas de fronteras extendidas de UAX #29 con datos fijados, entre ellas:

- CR × LF y separaciones alrededor de controles.
- Composición de sílabas Hangul L/V/T.
- Unión de Extend, ZWJ y SpacingMark; tratamiento de Prepend.
- Conjunciones índicas GB9c según UAX #29 revision 49: InCB=Linker InCB=Extend* × InCB=Consonant.
- Secuencias Extended_Pictographic Extend* ZWJ × Extended_Pictographic.
- Emparejamiento de Regional_Indicator para banderas.
- GB999 como regla residual de separación.

Las propiedades se consultan mediante búsqueda binaria; los offsets de inicio de puntos de código se convierten a offsets UTF-16 sin reconstruir el texto.

## Puertas y pruebas

- Presupuesto heredado de texto/grafemas del auditor; el módulo rechaza UTF-16 malformado antes de recorrer los puntos de código.
- `tests/unicode-grapheme-uax29-conformance.test.mjs` contrasta todos los **853 casos** del archivo oficial `GraphemeBreakTest.txt` Unicode 18.0.0.
- `tests/unicode-grapheme-data-generation.test.mjs` verifica que las tablas sean regenerables de forma idéntica desde los archivos locales UCD.
- Las pruebas del auditor y de `segmentLanguageText` deshabilitan temporalmente `Intl.Segmenter` y comprueban que el camino de grafemas siga completo.
- `tests/language-document-runtime.test.mjs` verifica el recorrido de `processLanguageDocument` con `Intl.Segmenter` ausente.

## Alcance que no debe confundirse

Esta entrega elimina el runtime anfitrión de los límites de **grafema**. No implementa segmentación morfológica, lematización ni análisis de cláusulas. Las palabras de chino, japonés y tailandés continúan usando el fallback host `Intl.Segmenter`; para las otras 27 bases se mantienen las reglas ortográficas propias. La segmentación de oraciones sigue siendo candidata y requiere revisión lingüística competente por idioma/variante. La conformidad UAX #29 de grafemas no equivale a validación lingüística gold ni cierra RUNTIME-30.


## Evidencia CI final — commit `f469c68fa07009270f022d58ac2967ef89b4b08d`

- [Área 1 #47173153119](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47173153119): TypeScript check/build y suite completa **2.044/2.044 PASS**, benchmarks y auditoría de paquetes: success.
- [Integración #47173153195](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47173153195): builds separados de áreas 1/2/3, auditorías de paquetes y muestras originales, suites **2.044 + 1.146 + 2.303 PASS**, integración **23/23 PASS**.

La conformidad automatizada de límites de grafema no certifica precisión léxica, morfológica, sintáctica ni aceptación gold por idioma/variante. La dependencia host queda acotada a palabras de zh/ja/th; RUNTIME-30 continúa abierto.
