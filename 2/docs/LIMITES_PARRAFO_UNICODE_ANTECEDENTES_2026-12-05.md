# Límites de párrafo Unicode en antecedentes pronominales

## Cambio 2026-12-05

El extractor de antecedentes pronominales ahora reconoce separadores de párrafo construidos con LF, CR, CRLF, U+2028 LINE SEPARATOR y U+2029 PARAGRAPH SEPARATOR, incluidos espacios horizontales entre separadores.

La regla evita que una mención de personaje del párrafo anterior se convierta en antecedente candidato solo porque el documento usa una representación Unicode de salto distinta de LF/CRLF.

Se añadieron pruebas sintéticas para U+2028, U+2029 y un separador combinado con espacio no separable. El cambio solo delimita el contexto de búsqueda: no confirma correferencia ni evalúa compatibilidad gramatical.
