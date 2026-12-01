# Muestras originales de puntuación y tipografía — 30 idiomas (v0.1.0)

**Familia candidata:** \`punctuation-typography\`  
**Estado:** borrador no registrado; revisión lingüística y de derechos pendiente.  
**Ubicación:** \`data/own-language-packs/drafts/punctuation-typography-v0.1.0/\`

## Alcance

Se redactaron **6 muestras por cada uno de los 30 idiomas base** (180 muestras). Los tipos son: cierre de enunciado, pregunta directa, cita, diálogo, cifra/fecha y puntos suspensivos. Cada fila conserva texto original, etiqueta base, escritura, dirección, puntos de código, nota y estados explícitos de autoría/revisión.

Los ejemplos fueron compuestos expresamente para este proyecto. No se copiaron corpus, diccionarios, manuales tipográficos, traducciones ni muestras de terceros. Son propuestas asistidas por IA; no se presentan como habla humana observada ni como norma editorial definitiva.

## Límites

- Solo se cubren los 30 tags base, no las 97 variantes regionales del catálogo.
- Seis ejemplos por idioma son muestras de trabajo, no una descripción normativa exhaustiva.
- Comillas, espacios finos, separadores decimales, fechas, signos y suspensiones requieren revisión por hablantes competentes y especialistas editoriales cuando corresponda.
- No son gold, corpus literario ni diálogo empírico.
- \`reviewStatus=pending-native-speaker-review\`; \`rightsReviewStatus=pending-formal-human-confirmation\`.
- No se registran en manifiestos de paquete ni se exponen al runtime. No incrementan cobertura aprobada de G-DATA-30.

## Inventario y verificación

- Datos: \`samples.jsonl\`, 180 filas UTF-8.
- Índice: \`registry.json\`, 30 fichas con scripts, dirección, seis IDs y digest por idioma.
- Verificador: \`scripts/verify-punctuation-typography-drafts.mjs\`.
- Prueba: \`tests/punctuation-typography-drafts.test.mjs\`.
- Comando: \`npm --prefix 1 run verify:punctuation-drafts\`.

El verificador comprueba SHA-256 y Git blob SHA-1 generales, longitudes, UTF-8 estricto, 180 filas, orden oficial, seis tipos por idioma, IDs y puntos de código. La prueba negativa altera bytes y exige rechazo. \`DRAFT_INTEGRITY_VERIFIED\` solo acredita custodia e integridad técnica; no certifica calidad lingüística, derechos, revisión humana ni completitud.

## Próximos pasos

1. Obtener revisión nativa independiente para cada idioma y resolver desacuerdos.
2. Obtener confirmación formal de titularidad/derechos y conservarla en el expediente.
3. Extender a tags regionales con material independiente/revisado.
4. Acordar con Área 2 la incorporación versionada de familias adicionales antes de registrarlas en manifiestos activos.
5. Mantener G-DATA-30 bloqueada: 0/30 paquetes \`READY_OFFLINE\`.
