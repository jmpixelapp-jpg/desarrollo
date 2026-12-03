# Primera pasada integrada desde el escrito completo

**Módulo:** \`multilingual-document-understanding.ts\`  
**Versión:** 0.1.0  
**Estado:** implementación de primera pasada; no certifica comprensión semántica final.

## Entrada y salida

\`understandMultilingualDocument(snapshot)\` recibe un único \`DocumentSnapshot\` original y conserva proyecto, documento, revisión, idioma y offsets UTF-16. Ejecuta en una sola operación:

- integridad Unicode y estilos de salto de línea;
- segmentación ortográfica;
- hipótesis de límites de fragmentos;
- candidatos de conectores, negación, modalidad y formas verbales;
- candidatos de diálogo delimitado por comillas;
- unidades con señales verbales como candidatos de evento.

La salida consolida conteos, evidencias y estado de cada flujo. Se exporta desde \`src/index.ts\`.

## Restricciones semánticas deliberadas

No se asigna hablante a una cita, no se confirma un evento por encontrar una forma verbal, ni se convierte un conector causal en una relación causa-efecto. Tampoco se inventan personajes, antecedentes pronominales, agentes o cronologías. Las salidas son candidatas con evidencia literal y se abstienen donde el analizador no puede resolver el significado.

## Validación

Las pruebas cubren los 30 códigos de idioma configurados, offset UTF-16 con caracteres suplementarios, español, chino y japonés, citas emparejadas y no emparejadas, límites de tamaño y la no promoción de señales superficiales a hechos semánticos.

## Límite de aceptación

Este módulo reduce la fragmentación del pipeline y crea una entrada ejecutable desde texto completo; no demuestra todavía comprensión completa ni precisión nativa en 30 idiomas. La aceptación final requiere corpus elegible, evaluación por idioma/fenómeno y resolución semántica validada.

## Integración en el motor snapshot-first

La primera pasada está registrada como operación \`multilingual-document-understanding\` en el dispatcher y en el registro snapshot-first. El host entrega un único \`DocumentSnapshot\`; la operación devuelve el informe integrado, mantiene el idioma/revisión y permite cancelación cooperativa antes del análisis. Esto vuelve invocable la ruta desde el ejecutor del producto sin declarar resueltas las ambigüedades semánticas.
