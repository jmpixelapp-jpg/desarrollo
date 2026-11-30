# Adaptador PDF al modelo canónico

Módulo: `src/canonical-pdf-adapter.ts`  
API pública: `buildCanonicalPdfImport(input)`  
Esquema 1.0.0; contrato común 1.0.0.  
Estado: primera integración sobre la salida de `readNarrativePdfFile`; validación local parcial.

## Propósito

Conectar la salida del lector PDF existente con un documento y libro canónicos, sin duplicar el parser de PDF ni volver a descomprimir streams. El adaptador recibe el texto ya reconstruido por página, referencias textuales con geometría, anotaciones/campos auxiliares, navegación y outline.

El cuerpo lineal se representa mediante un único documento canónico TXT derivado en UTF-8 sin BOM. Las páginas, coordenadas y los sidecars se conservan por separado y apuntan a rangos del mismo documento; no se concatenan como texto adicional.

## Páginas y geometría

Cada página preserva número 1-based, ancho, alto, rotación, texto exacto, rango UTF-16 absoluto, cantidad de líneas y estimación de columnas. El adaptador comprueba que los rangos de todas las páginas reconstruyan el texto del lector, incluyendo solo los separadores `\n\n` que este haya insertado entre páginas con texto. Las páginas sin texto se conservan con rango vacío y sin asignarles contenido ficticio.

Los fragmentos textuales conservan página, rango UTF-16, extracto literal, objeto PDF de origen, tipo de fuente, índice de línea, fuente/tamaño y coordenadas x/y/ancho/alto. Las coordenadas se declaran en el espacio de usuario de la página PDF; se conserva la rotación original y no se aplica una transformación visual que altere los datos de origen.

El orden de texto es el que entregó el lector. Las coordenadas no se usan para reordenar nuevamente el contenido: se conservan para revisión y futuras reconstrucciones espaciales. Las estimaciones de columnas y la rotación generan estado parcial/warnings cuando su interpretación puede ser aproximada.

## Navegación, outline y contenido auxiliar

- Anotaciones y campos AcroForm se conservan fuera del cuerpo, con texto y referencias cuyos offsets son locales al bloque auxiliar. Un AcroForm sin página puede usar pageNumber 0.
- Las referencias de navegación retienen tipo internal/external/unresolved, página de origen, objeto, rectángulo, destino y URI. Son metadatos inertes: el adaptador no abre ni sigue enlaces.
- El outline se conserva como `outlineCandidates`, incluyendo título, nivel, objeto, padre, destino/página y estado `page-backed-candidate` o `unresolved-candidate`. No crea nodos `chapter` automáticamente ni confunde marcadores PDF con capítulos editoriales verificados.

## Integridad y estado parcial

El snapshot derivado debe coincidir exactamente con el texto del lector, con la misma identidad y revisión, codificación UTF-8 y sin BOM. Se separa el byteLength del PDF original del byteLength UTF-8 del texto derivado. Referencias de cuerpo deben caer dentro de la página correspondiente y ser extractos exactos; las referencias auxiliares se validan contra su propio texto local.

El resultado se marca `partial` ante parcialidad del lector, advertencias, glifos Unicode no mapeados, streams no soportados, navegación sin resolver, estimaciones de múltiples columnas o rotaciones que requieren revisión. Los documentos sin texto digital legible no llegan a este adaptador: el lector los rechaza y requieren OCR local, que aún no está implementado.

## Validaciones y límites

Se validan identidad/revisión, estructura de entrada, PDF no cifrado, límites, metadatos, texto fuente, número y orden de páginas, rangos/extractos, byteLength derivado, pares sustitutos UTF-16, geometría finita, páginas de referencias, no solapamiento y orden, referencias auxiliares, navegación, outline huérfano/cíclico y estructura canónica.

- PDF original: máximo 20.000.000 bytes.
- Texto lineal: máximo 100.000.000 unidades UTF-16.
- Páginas: máximo 20.000.
- Referencias textuales: máximo 1.000.000.
- Bloques auxiliares: máximo 100.000 y 10.000.000 unidades en total.
- Navegación y outline: máximo 100.000 entradas cada uno.
- Texto TXT derivado: máximo 64 MiB UTF-16 y 64 MiB UTF-8; los libros mayores deben procesarse por rangos antes de canonizar.

## Pruebas

La suite propia contiene 26 casos: composición, páginas/orden, geometría/rotación/columnas, offsets y extractos, sidecars auxiliares, navegación inerte, outline candidato, separación de bytes, parcialidad, identidad, formato/BOM, rangos de página, solapamientos, referencias malformadas, outline huérfano/cíclico, PDF cifrado, texto vacío, surrogate, presupuesto e inmutabilidad.

Validación local del harness parcial: Node 22.16.0 y TypeScript 5.8.3; typecheck, build y 139/139 casos combinados (26 PDF + 23 DOCX + 26 EPUB + 20 libro + 22 documento + 22 streaming). No representa el checkout íntegro ni verifica TypeScript `^5.9.3`. El snapshot remoto contiene 203 casos contabilizados, todavía no ejecutados juntos.

## Pendiente

- OCR local para PDF escaneado, preservando imagen, página, zonas, coordenadas, idioma/script, confianza y trazabilidad.
- Fixtures PDF sintéticos y legales de varias columnas, texto RTL, fuentes con glifos no mapeados, anotaciones, formularios y outlines profundos.
- Validación del paquete completo con TypeScript `^5.9.3` y las 203 pruebas en el mismo snapshot.