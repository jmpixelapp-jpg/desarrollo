# DATA-50 — comparación ortográfica Unicode canónica sin reescritura (0.1.0)

**Área:** 2 — adquisición de datos originales  
**Módulo:** `src/source-language-orthographic-evidence.ts`  
**Integración:** DATA-49 y DATA-48, transportada por DATA-46/DATA-47

## Problema

Los grafemas acentuados pueden representarse como un carácter precompuesto o como una letra seguida de una marca combinante. Comparar solo la secuencia precompuesta produce falsos negativos en algunas muestras perfectamente válidas, aunque el archivo original sea correcto.

## Cambio

La función `assessDeclaredSourceLanguageOrthographicEvidence` crea una vista temporal de comparación NFC mediante la API nativa de cadenas JavaScript y cuenta los marcadores sobre esa vista. El objeto de salida declara:

`comparisonNormalization: "NFC-temporary-comparison-only"`

Esto es exclusivamente una comparación efímera:
- no modifica la cadena fuente;
- no modifica bytes, SHA-256, texto JSONL, offsets ni superficies almacenadas;
- no reescribe ni persiste una segunda copia normalizada;
- no ejecuta conversión ortográfica, transliteración ni corrección;
- no expone glifos ni spans en el recibo.

Los candidatos coincidentes se identifican mediante puntos de código Unicode numéricos (`matchedMarkerCodePoints`), evitando devolver las superficies literales del manuscrito. El contador registra cada aparición y la cantidad de marcadores diferentes.

## Pruebas

La suite DATA-49 ahora compara:
- `niño` (ñ precompuesta);
- `nin\u0303o` (n + tilde combinante).

Ambas muestras deben activar la misma señal U+00F1, mientras la cadena descompuesta sigue intacta y la salida no incluye la frase fuente. Se mantienen además pruebas de 30 perfiles, 16 conjuntos candidatos, 14 perfiles script-only, marcadores repetidos, ausencia de señales y propagación por DATA-48/DATA-46/DATA-47.

## Límites

NFC permite comparar equivalentes canónicos, pero no convierte caracteres de compatibilidad, no resuelve confusables visuales, no detecta idioma y no determina dialecto. Los marcadores siguen siendo señales candidatas no exclusivas. La normalización temporal no sustituye la preservación exacta del original.

La adquisición empírica de obras internas autorizadas y su revisión continúan pendientes. No se modifican G-DATA-30 ni G-EXTRACT-30: ambos permanecen 0/30; interpretación BLOQUEADA.
