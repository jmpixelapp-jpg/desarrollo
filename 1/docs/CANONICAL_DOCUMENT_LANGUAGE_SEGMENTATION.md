# Segmentación lingüística desde un documento canónico — LNG-004B

**Módulo:** `src/canonical-document-language-segmentation.ts`  
**API pública:** `segmentCanonicalDocumentLanguage(input)`  
**Esquema propio:** `1.0.0` · **Contrato común:** `1.0.0`  
**Dependencia:** `segmentLanguageText` (LNG-004A).  
**Estado:** implementación y 17 pruebas definidas; typecheck/build/CI de este incremento pendientes.

## Propósito

Adapta el segmentador lingüístico existente al documento canónico completo. Valida el árbol, sus rangos y las métricas de integridad; recorre `structure.readingOrder`; segmenta cada nodo terminal en su posición editorial; y compone una salida plana con procedencia por bloque. Reutiliza `Intl.Segmenter`: no vuelve a leer el archivo, no modifica el manuscrito y no crea otro motor de segmentación.

Los offsets son UTF-16 absolutos sobre `document.text`. Se conserva el contenido literal.

## Idioma y texto mixto

- `grapheme` permite omitir locale y opera bajo `und`.
- `word` y `sentence` requieren un locale catalogado explícito por bloque o franjas declaradas por el llamador.
- `mul` sin franjas se rechaza. No se infiere mezcla desde escritura, palabras o estadísticas.
- Las franjas son rangos UTF-16 absolutos, ordenados, no solapados y cubren por completo cada bloque terminal.
- Una franja debe quedar dentro de un único bloque. No puede cruzar nodos ni cubrir separadores estructurales.
- Los separadores se conservan en `separators`, sin asignación de idioma.
- LNG-004A valida que cada frontera de locale respete grafemas, marcas combinantes y secuencias emoji.

## Unidades y salida

Se recorren nodos terminales en `readingOrder`. Una lista que contiene hijos no se segmenta como bloque y sus `list-item` se procesan una vez. Los `separator` se excluyen del motor y se devuelven por separado con ID, rango y texto literal.

La salida contiene `blocks` (procedencia, rango, estado, locale, segmentos y advertencias), `segments` (índices, texto literal, offsets, tipo, locale, ID del bloque e `isWordLike`), `omissions` (motivo y rango, hasta 1.000 detalles) y `coverage` (bloques, texto, segmentos, separadores y huecos estructurales).

## Presupuestos

| Límite | Predeterminado | Máximo |
|---|---:|---:|
| Bloques | 25.000 | 100.000 |
| Texto total UTF-16 | 16 Mi | 64 Mi |
| Segmentos agregados | 100.000 | 500.000 |
| Texto por bloque | 256 Ki | 1 Mi |
| Franjas de locale | — | 250.000 |
| Detalles de omisión | 1.000 | 1.000 |

Los presupuestos globales de texto y segmentos son compartidos. Un bloque que supera su límite individual se omite entero. Agotar el presupuesto produce `partial` con motivo explícito; un límite de segmentos puede dejar `nextStartUtf16` como continuación.

## Integridad y estados

Se valida identidad, UTF-16, raíz, IDs, orden preorden, referencias padre/hijo, rangos, extractos literales, continuidad de listas, `readingOrder` y métricas recalculadas. Una entrada estructural inválida rechaza la operación completa.

- `complete`: modelo completo y todos los bloques procesados sin omisiones ni fallback de locale.
- `partial`: modelo parcial, omisión, presupuesto agotado o fallback ICU/CLDR.
- `rejected`: identidad, estructura, franjas, locale o entrada incompatibles.
- La indisponibilidad del motor se registra como omisión por bloque.

La salida es inmutable. Persistencia, caché e invalidación corresponden al anfitrión.

## Límites

No implementa detección de idioma/variante, morfología, sintaxis, cláusulas, diálogo ni evaluación humana. `Intl.Segmenter` depende de ICU/CLDR y puede variar entre Node, navegador, WebView y Electron. No certifica los 30 idiomas ni los 870 pares direccionales.

## Pruebas

`tests/canonical-document-language-segmentation.test.mjs`: 17 escenarios de orden canónico, listas, documento vacío, separadores, palabras/oraciones, mixed por bloque, emoji/combinantes, locales inválidos, presupuestos, documentos parciales, modelos corruptos, determinismo e inmutabilidad.

**Validación:** pendiente de typecheck, build, suite completa y CI cruzada del mismo snapshot.
