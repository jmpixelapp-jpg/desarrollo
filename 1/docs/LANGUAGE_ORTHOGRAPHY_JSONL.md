# JSONL de ortografía y Unicode propio 1.0.0

Área 1 — Ingesta. Familia: orthography-unicode. Política PROPIO-01: muestras originales de autoría del proyecto, sin incorporar datasets de terceros.

## Contrato de entrada

Cada archivo es JSONL UTF-8 sin BOM, con salto final y una fila por muestra. Cada variante incluida en el lote debe cubrir exactamente los seis tipos obligatorios: base-script, distinctive-letter-sequence, combining-or-composition-sample, punctuation-sample, digit-sample y mixed-script-sample.

Por fila se valida schemaVersion, sampleId único, idioma base, variantTag del alcance, texto, nota descriptiva, tipo de muestra y procedencia. codePointCount y codePoints se calculan a partir de los escalares Unicode del texto y deben coincidir exactamente con los valores aportados. La comparación no normaliza, translitera ni altera el texto, por lo que conserva las diferencias entre formas precompuestas y secuencias combinantes.

No se acepta un mismo sampleType dos veces en la misma variante ni IDs repetidos dentro o entre recursos del paquete. Cada variante requiere seis muestras y todos los tipos.

## Revisión

Las filas pendientes siguen en pending-native-speaker-review. La aprobación exige dos referencias de revisores diferentes, evidencia y fecha UTC; además, el recurso del manifiesto requiere aprobación independiente. Los valores codePoints correctos acreditan correspondencia técnica, no corrección ortográfica o lingüística.

## Límites y estado

El control no certifica que una muestra sea representativa, que el texto sea idiomático, ni que el script asignado sea correcto. Los 180 ejemplos actuales son borradores originales asistidos por IA y siguen pendientes de revisión nativa. No se añadieron ni promovieron datos; G-DATA-30 permanece bloqueada.
