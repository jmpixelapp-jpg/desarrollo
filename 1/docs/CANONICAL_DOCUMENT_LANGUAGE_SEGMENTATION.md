# Segmentación lingüística desde un documento canónico — LNG-004B

**Módulo:** `src/canonical-document-language-segmentation.ts`  
**API pública:** `segmentCanonicalDocumentLanguage(input)`  
**Esquema propio:** `1.0.0` · **Motor:** `0.2.0` · **Contrato común:** `1.0.0`  
**Dependencia:** `segmentLanguageText` (LNG-004A).  
**Estado:** VALIDADA en CI integrada #46474538852; Área 1 560/560, Área 2 495/495, Área 3 908/908 e integración 20/20.

## Propósito

Adapta LNG-004A al documento canónico completo. Valida el árbol, sus rangos y las métricas de integridad; recorre structure.readingOrder; segmenta cada nodo terminal en su posición editorial; y compone una salida plana con procedencia por bloque. El backend puede ser propio, ICU/CLDR o híbrido; la salida declara cuál se usó. No vuelve a leer el archivo ni modifica el manuscrito.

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
- `partial`: modelo parcial, omisión, presupuesto agotado o fallback de locale no exacto. Usar ICU/CLDR como backend previsto para zh/ja/th no convierte el resultado en partial.
- `rejected`: identidad, estructura, franjas, locale o entrada incompatibles.
- La indisponibilidad del motor se registra como omisión por bloque.

La salida es inmutable. Persistencia, caché e invalidación corresponden al anfitrión.

## Límites

No implementa detección de idioma/variante, morfología, sintaxis, cláusulas, diálogo ni evaluación humana. La auditoría de fronteras de grafema usada por todas las granularidades depende de Intl.Segmenter/ICU-CLDR; las palabras de zh/ja/th también usan ese runtime para sus límites léxicos. Puede variar entre Node, navegador, WebView y Electron. El tokenizador propio es ortográfico y el segmentador de oración usa candidatos de puntuación no gold. No certifica los 30 idiomas ni los 870 pares direccionales.

## Pruebas

`tests/canonical-document-language-segmentation.test.mjs`: 18 escenarios, incluidos orden canónico, listas, separadores, palabras/oraciones, franjas mixed por bloque, emoji/combinantes, locales inválidos, presupuestos, documentos parciales, modelos corruptos, determinismo, inmutabilidad e identidad del backend propio/host/híbrido.

**Validación:** pendiente de typecheck, build, suite completa y CI cruzada del mismo snapshot.


## Validación CI de LNG-004B

CI integrada [Cross-area contract integration #46474538852](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46474538852), snapshot `02afd80360d188e92199dd09a5c68785b3572fc0`, resultado **success**:
- Typecheck/build Áreas 1, 2 y 3: aprobados.
- Pruebas: Área 1 **560/560**, Área 2 **495/495**, Área 3 **908/908**.
- Integración real: **20/20**.
- Benchmarks del runner (mediciones puntuales, no garantías generales): ASCII 16 MiB **19,01 MiB/s**; ASCII 64 MiB **20,55 MiB/s**; UTF-8 mixto 16 MiB **79,29 MiB/s**; consumidor lento 1 MiB **11,68 MiB/s**. Los cuatro finalizaron `complete`, con rangos contiguos, máximo de un bloque de entrada pendiente y cero pendientes al finalizar.

La regresión de solapamiento de la fixture se corrigió sin relajar validaciones productivas. La suite final de Área 1 incluye los 17 escenarios específicos de esta operación. La aceptación técnica de LNG-004B queda cerrada para el runtime de CI; las limitaciones de detección/calibración por idioma siguen vigentes.


## Identidad del backend y validación — 2026-12-03

El resultado canónico expone segmenter como project-owned, ECMAScript Intl.Segmenter o project-owned+ECMAScript Intl.Segmenter. El agregado descompone la etiqueta híbrida al combinar bloques, para que no se pierda cuando un documento contiene franjas propias y bloques CJK con fallback. La prueba canónica incluye word inglés propio, word chino host-backed, sentence chino propio y documento mixed híbrido.

CI Área 1 #47059268628: success, 1.912/1.912. Integración cruzada #47059268648: success, Área 1 1.912/1.912, Área 2 1.110/1.110, Área 3 2.303/2.303 e integración 23/23.
