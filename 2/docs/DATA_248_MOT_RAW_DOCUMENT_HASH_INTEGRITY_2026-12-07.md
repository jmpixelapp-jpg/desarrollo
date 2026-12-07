# DATA-248 — integridad del hash de documentos MOT (7 de diciembre de 2026)

## Hallazgo

La adquisición MOT v1.11 calculaba el campo `provenance.sha256` con `SHA256(JSON.stringify(doc))` después de parsear cada archivo JSON. Ese valor no era el hash de los bytes originales del documento: la serialización podía cambiar espacios, saltos de línea, orden/formato y representación de bytes. Por tanto, la procedencia declarada no permitía verificar directamente el archivo fuente extraído.

## Corrección implementada

- Se añadió `parseAndHashDocumentBytes`: parsea UTF-8 desde el buffer original y calcula SHA-256 sobre esos mismos bytes, sin reserializarlos.
- El bucle de adquisición lee cada archivo una sola vez, obtiene el objeto y el hash desde el mismo buffer y usa ese hash en todos los ejemplos derivados.
- El límite rechaza secuencias UTF-8 que producen U+FFFD y conserva el rechazo de JSON inválido.
- El hash del archivo comprimido sigue separado como `sourceArchiveSha256`; no se confunde con el hash del documento JSON extraído.
- No se cambian la fuente, la release, las licencias, el split por documento, las etiquetas débiles ni los límites de muestreo.

## Pruebas añadidas

1. El hash del documento coincide con SHA-256 de los bytes originales.
2. Un documento con formato/espacios produce un hash distinto al de JSON reserializado.
3. Se rechazan UTF-8 inválido y JSON malformado.

## Ejecución

- Pendiente de CI en esta rama.
- No se descargó corpus nuevo ni se ejecutó entrenamiento en este cambio.
- Las pruebas usan bytes de fixture sintéticos exclusivamente para verificar integridad; no cuentan como datos de entrenamiento.

## Alcance y límites

La corrección mejora la trazabilidad de cada documento MOT. No certifica derechos por documento adicionales a las declaraciones/evidencias del proveedor, no crea nuevas etiquetas regionales y no demuestra comprensión, generación de calidad ni cobertura de 30 idiomas/97 variantes.
