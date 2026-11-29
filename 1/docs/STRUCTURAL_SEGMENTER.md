# Segmentación estructural conservadora TXT/Markdown

**Operación:** `segment-structural-text`  
**Contrato:** 1.0.0  
**Paquete:** @motor-literario/ingestion 0.1.0

## Propósito

Transformar una instantánea de texto ya decodificada en bloques documentales referenciables, sin alterar el manuscrito. La operación proporciona estructura útil a las áreas posteriores y conserva la relación exacta con el texto fuente.

No es un renderizador ni un parser CommonMark completo. Prefiere no clasificar una construcción ambigua antes que inventar una estructura.

## Entrada

`segmentTextDocument` recibe identidad de proyecto/documento/revisión y el snapshot `TextDocumentSnapshot` producido por el lector local. Solo acepta `txt` y `md`. Los límites opcionales pueden reducir los máximos de la operación, pero nunca ampliarlos.

## Bloques reconocidos

- `paragraph`: líneas físicas no vacías contiguas que forman un párrafo.
- `heading`: encabezados Markdown ATX (`#`) y Setext (`===` / `---`); conserva nivel y estilo.
- `list`: listas ordenadas/no ordenadas, marcadores, sangría e intervalos exactos por elemento. Las continuaciones indentadas se incluyen en el fragmento correspondiente.
- `blockquote`: líneas consecutivas que empiezan con `>`.
- `code`: cercas con backticks o virgulillas, conserva el marcador y la información de lenguaje. Una cerca sin cierre produce advertencia y se preserva hasta EOF.
- `table`: filas con tuberías después de una fila delimitadora Markdown.
- `thematic-break`: separadores horizontales Markdown.

Los bloques de texto plano no interpretan sintaxis Markdown. Las líneas vacías se entregan aparte como `separators`, conservando sus bytes ya decodificados.

## Offsets y reconstrucción

Todos los offsets son unidades UTF-16 absolutas sobre `document.text`, con inicio inclusivo y final exclusivo. Cada bloque y separador incluye `excerpt` igual a `text.slice(start,end)`. Las listas incluyen el rango absoluto y el extracto de cada elemento detectado.

El resultado reporta `reconstruction.exact`, unidades UTF-16 cubiertas y no cubiertas. Se comprueba que los bloques y separadores formen una secuencia contigua desde offset 0 hasta `text.length`. No se normalizan saltos LF/CRLF/CR, espacios ni caracteres Unicode.

## Límites de recursos

- Texto: 64 Mi unidades UTF-16.
- Líneas físicas: 1.000.000.
- Bloques: 500.000.
- Incidencias materializadas: 10.000.

Si se excede un límite estructural se devuelve `rejected`, no una segmentación incompleta presentada como completa. Cercas sin cerrar son una incidencia `partial`, ya que el contenido sí se puede preservar sin ambigüedad de offsets.

## Ambigüedades y límites conocidos

- No interpreta énfasis, enlaces, HTML embebido, notas al pie ni sintaxis inline.
- No intenta reconstruir jerarquías semánticas profundas de listas; conserva cada marcador detectado, su sangría y rangos, pero no afirma resolver toda la semántica CommonMark.
- Las citas se agrupan por líneas marcadas con `>`; no completa automáticamente líneas de continuación ambiguas.
- Las tablas se reconocen por su forma Markdown más habitual; no interpretan alineación ni celdas.
- Un archivo TXT no se procesa como Markdown aunque su texto empiece por `#` o `-`.
- La segmentación no detecta capítulos narrativos por significado ni divide oraciones: esas capacidades requieren reglas lingüísticas/evidencia adicionales.

## Pruebas

Se incorporó una suite de 19 casos sobre encabezados, párrafos, listas simples/sueltas/anidadas, marcadores incompatibles, citas, tablas, cercas, cercas sin cierre, separadores temáticos, TXT sin interpretación Markdown, emojis/offsets UTF-16, saltos mixtos, texto vacío, determinismo y límites.

La suite final publicada queda pendiente de ejecución contra el snapshot completo del paquete. Una versión de trabajo aislada anterior pasó 19 pruebas, pero no se declara ese resultado como verificación del conjunto exacto de blobs publicado.
