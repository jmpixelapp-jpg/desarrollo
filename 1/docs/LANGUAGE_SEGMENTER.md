# LNG-004A — segmentación Unicode y lingüística por locale

Módulo: src/language-segmenter.ts  
API pública: segmentLanguageText(input)  
Versión de esquema: 1.0.0  
Motor: ECMAScript Intl.Segmenter; sin dependencias externas.

## Objetivo
Separar texto canónico en grafemas, palabras u oraciones, conservando el texto literal y offsets UTF-16 absolutos. No modifica el manuscrito, normaliza ni translitera.

## Selección de idioma
- grapheme no necesita idioma y usa locale neutral und.
- word y sentence requieren una etiqueta catalogada por LNG-001, declarada por el llamador.
- Texto mixto requiere languageTag mul y languageSpans absolutos contiguos, completos, no solapados y con locales catalogados.
- Variantes no catalogadas se rechazan sin reducir al idioma base.
- Los límites de franjas se validan contra fronteras de grafemas para no cortar combinantes o secuencias emoji.

Sin locale para palabra/oración, con und o con mul sin franjas, se devuelve rejected. Nunca se elige el locale del sistema operativo.

## Salida
Cada unidad incluye índice, texto literal, startUtf16 inclusivo, endUtf16 exclusivo, tipo y locale declarado. En word se conserva isWordLike del runtime. En partial, los rangos omitidos y nextStartUtf16 permiten reanudar sin perder texto.

Los locales solicitados y resueltos se publican por separado. Si el runtime resuelve una variante a otro locale, el resultado pasa a partial y lo advierte.

## Presupuestos y fallos
Texto: 256 Ki UTF-16 por defecto; máximo 1 Mi. Segmentos: 50.000 por defecto; máximo 100.000. Franjas: 64 por defecto; máximo 512.
UTF-16 aislado, offsets inseguros, rangos fuera de documento, franjas inválidas, límites o tags desconocidos: rejected. Ausencia de Intl.Segmenter, locale no soportado o salida discontinua: unavailable. Al alcanzar maxSegments: partial.

## Diferencia entre cobertura y calidad
Intl.Segmenter usa ICU/CLDR; sus límites pueden variar entre Node, navegador, WebView y Electron. Los límites de palabra no son análisis morfológico, ni validación humana, ni cobertura lingüística. No segmenta cláusulas, diálogo o unidades literarias.

El módulo no detecta idioma. Que un locale figure en el catálogo o sea aceptado por el runtime no significa que el texto esté en ese idioma ni que la operación esté validada para los 30 idiomas.

## Pruebas
Inglés, chino, japonés, tailandés, árabe con marcas, oraciones, mixed, offsets, franjas inválidas/interiores a grafemas, variantes desconocidas, und/mul, grafemas/emoji, límites parciales, UTF-16 malformado e inmutabilidad.
