# JSONL de puntuación y tipografía propia 1.0.0

Área 1 — Ingesta. Familia requerida: punctuation-typography. Política PROPIO-01: muestras originales del proyecto; no se incorporan datasets, textos ni ejemplos de terceros.

## Contrato del recurso

Cada variante objetivo debe incluir los seis tipos:
- statement
- question
- quotation
- dialogue
- number-date
- ellipsis

Cada fila contiene identidad de muestra, idioma base y variante, scripts observados, dirección, tipo, texto y nota, mapa exacto de puntos de código y metadatos independientes de autoría, revisión lingüística y revisión de derechos.

El validador:
- exige JSONL UTF-8 sin BOM, salto final y líneas no vacías;
- exige seis tipos por variante y rechaza IDs/tipos duplicados;
- comprueba texto Unicode, observedScripts ISO 15924, dirección ltr/rtl y correspondencia exacta de codePoints/codePointCount;
- solo permite autoría propia y sourcePolicy no-third-party-dataset-used;
- exige dos referencias de revisores, evidencia y fecha UTC para la aprobación lingüística;
- exige un expediente humano independiente, dos referencias, evidencia y fecha UTC para la aprobación formal de derechos;
- bloquea la aprobación del recurso si cualquiera de esas dos revisiones queda pendiente.

## Estado del material actual

El borrador contiene 180 muestras, seis por cada uno de los 30 idiomas. Es contenido original asistido por IA, no corpus empírico ni normativa confirmada. Todas las filas permanecen en:
- reviewStatus: pending-native-speaker-review
- rightsReviewStatus: pending-formal-human-confirmation

El archivo continúa unregistered-draft, packageIntegration=false. No se incorpora a los manifiestos ni se cuenta dentro de los 60 pares activos de adquisición.

## Verificación

La prueba own-language-punctuation-draft.test.mjs comprueba número de filas, SHA-256 del archivo, 30 idiomas, seis categorías por idioma, codepoints y estados pendientes. Las pruebas de stage verifican conservación de bytes, rechazo de aprobación sin derechos y bloqueo de tipos duplicados.

El validador no certifica corrección idiomática, uso normativo, propiedad jurídica o representatividad. La revisión humana sigue siendo obligatoria.


## CI de punctuation-typography — verificación 2026-12-01

Ejecución: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46583043969 (commit probado 3def0d3bc3aaea34d73e4af4e41b4f14c545b6ae).

Type-check y build de las tres áreas: correctos. La nueva suite de puntuación validó las 180 muestras originales de los 30 idiomas (seis tipos por idioma, SHA-256, revisión lingüística pendiente y derechos pendientes). También pasaron los tests de validación JSONL y las tres pruebas de staging: conservación de bytes, rechazo de aprobación con derechos pendientes y bloqueo de tipos duplicados. El bloque de puntuación no produjo fallos.

Resultado global: Área 1, 987/990 pruebas; las tres fallidas son las comprobaciones CLDR/UCD preexistentes (320, 960, 962). Área 2, 855/855. Área 3, 1185/1190; permanecen cinco fallos de contrato de idioma/variante (595, 600, 601, 602, 617), fuera de este cambio. Integración entre áreas, 21/21. Workflow general: FAILURE; no se declara CI verde.

El borrador de puntuación sigue unregistered-draft y no aumenta cobertura: no se añadió a ningún manifiesto y sus 180 muestras conservan revisión nativa y confirmación formal de derechos pendientes.
