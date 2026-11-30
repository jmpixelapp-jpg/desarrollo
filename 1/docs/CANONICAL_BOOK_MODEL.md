# Modelo canónico de libro multi-documento

**Módulo:** `src/canonical-book-model.ts`  
**API pública:** `buildCanonicalBookModel(input)`  
**Esquema:** `1.0.0` · **Contrato común:** `1.0.0`  
**Estado:** primera versión implementada; conectada a modelos canónicos TXT/Markdown. Validación local parcial; paquete completo e integración de extractores pendientes.

## Propósito

Componer varios `CanonicalTextDocumentModel` en un árbol de libro versionado y serializable. El modelo del libro no copia los textos ni sustituye a los modelos por documento: conserva referencias compactas a sus IDs raíz, revisiones, formatos, tamaños y estado de integridad. Así evita duplicar memoria y permite recuperar cada documento por su referencia.

## Estructura y jerarquía

Nodos disponibles: `book`, `volume`, `part`, `chapter` y `document`.

Jerarquía permitida en esta versión:

- Libro → volumen, parte, capítulo o documento.
- Volumen → parte, capítulo o documento.
- Parte → capítulo o documento.
- Capítulo → documento.

Cada entrada documental debe estar presente exactamente una vez. Los contenedores se crean solamente a partir de un registro explícito; este módulo no convierte automáticamente encabezados en capítulos, no inventa volúmenes ni escenas y no asigna páginas ficticias.

## Orden de lectura

Cada hijo requiere un `order` entero no negativo y único entre los hijos del mismo padre. Los arrays de entrada pueden llegar en cualquier orden; el resultado se ordena por los índices declarados y se serializa en preorden padre-antes-de-hijo. `readingOrder` contiene los documentos en ese orden editorial.

Los órdenes duplicados se rechazan: no se resuelven por posición de array, nombre, alfabeto o timestamp.

## Procedencia de volúmenes, partes y capítulos

Cada contenedor requiere:
- `type`: `source-metadata` o `user-declared`.
- `documentId`: documento del mismo libro que aporta el origen.
- `locator`: localizador concreto (por ejemplo una ruta del TOC/spine EPUB o una referencia de declaración).

Puede añadir `evidence` con documento, offsets UTF-16 y extracto literal. Si se aporta, se comprueba contra `document.text.slice(startUtf16, endUtf16)` y se rechaza si divide un par sustituto. Los títulos no se presentan como hechos si no tienen procedencia.

## Validaciones y aislamiento

La entrada se rechaza ante:
- Proyecto distinto, documento duplicado, revisión/modelo canónico malformado o mapa byte↔UTF-16 incoherente.
- Documento o contenedor con título, orden, padre, tipo o referencia no válida.
- Contenedor sin procedencia verificable, locator o documento origen.
- Jerarquía no permitida, padre ausente, IDs repetidos o nodos no alcanzables desde el libro.
- Índices de orden hermanos duplicados, que harían ambigua la lectura.
- Evidencia literal que no coincide con el snapshot exacto.

Los IDs incluyen projectId, bookId, revisión y un ID opaco con prefijo de longitud. Dos proyectos o libros distintos no comparten raíz; una revisión nueva genera otra identidad de composición.

El libro queda `partial` si al menos un documento está `partial`. El estado no se eleva a completo por agregación. La salida y las colecciones anidadas se congelan. Cada nodo `document` contiene una referencia compacta y no una copia del texto original.

## Presupuestos

- Máximo 100.000 documentos por libro.
- Máximo 250.000 contenedores.
- Máximo 500.001 nodos, incluyendo raíz.
- Texto y mapas de origen se validan bajo los máximos del modelo documental (64 MiB por documento).
- No se concatenan textos en el constructor de libro.

## Límites de la versión 1

La composición trabaja con modelos canónicos de TXT/Markdown. Todavía no recibe metadatos reales de EPUB, PDF o DOCX; no modela páginas, coordenadas de PDF, secciones internas, escenas ni imágenes. El siguiente paso es conectar extractores mediante adaptadores y fixtures que preserven sus locators reales. Hasta entonces, los contenedores son explícitos y no implican que el archivo ya tenga esos metadatos.

## Pruebas

La suite propia tiene 20 casos: composición y orden preorden, independencia del orden del array de entrada, procedencia y evidencia, proyectos mezclados, repetición documental, padres ausentes, jerarquía inválida, órdenes hermanos duplicados, estado parcial, IDs por libro/revisión, modelo fuente manipulado, inmutabilidad y referencias compactas.

En harness local parcial: TypeScript 5.8.3, Node 22.16.0, typecheck/build y 64 pruebas combinadas (20 libro + 22 documento + 22 streaming) aprobadas. Esta ejecución no corresponde al checkout íntegro ni a las 128 pruebas contabilizadas remotamente; TS ^5.9.3 y las pruebas integradas siguen pendientes.
