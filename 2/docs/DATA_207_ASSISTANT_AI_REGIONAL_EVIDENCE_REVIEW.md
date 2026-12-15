# DATA-207 — revisión de variantes regionales con evidencia IA trazable

**Área:** 2 — DATA-30  
**Rama:** `data30/repair-neural-subword-ci-20261215`  
**Alcance:** auditoría de cobertura externa de Wikisource; no altera el corpus original ni los splits de evaluación.

## Cambio implementado

El auditor `2/scripts/audit-external-training-coverage.mjs` acepta ahora dos métodos explícitos para respaldar un registro regional de Wikisource:

1. `human-native-language-review`: conserva la atestación humana declarada y la garantía `operator-attested-not-authenticated`.
2. `assistant-ai-locale-evidence-review`: permite la revisión de evidencia por IA cuando no hay revisor humano disponible, solo si el registro incluye:
   - tag regional exacto;
   - edición de origen declarada y vinculada al tag exacto;
   - `reviewerReference: assistant-ai`;
   - jurisdicción, fecha, URL y referencia de evidencia;
   - fundamento explícito de revisión;
   - confianza `high`;
   - garantía `assistant-ai-locale-reviewed-not-human-speaker-certification`.

La auditoría agrega recuentos por método y por tag. El estado de un tag revisado por IA se etiqueta como `assistant-ai-locale-evidence-reviewed-not-human-certified`; nunca se presenta como revisión humana, validación de hablante nativo ni certificación legal.

## Pruebas añadidas

`2/tests/external-training-coverage-audit.test.mjs` cubre:
- aceptación de un recibo regional con revisión IA de confianza alta y evidencia completa;
- desglose del método IA por idioma/tag;
- etiqueta de assurance que evita confundir revisión IA con validación humana;
- rechazo de registros regionales sin evidencia de revisión exacta.

## Límites

La revisión IA es una evaluación de evidencia declarada y trazable; no prueba por sí sola que el texto sea auténticamente representativo de una comunidad regional. Si la edición de origen no demuestra el tag exacto, el registro debe permanecer en cuarentena. Los documentos solo cuentan como preparación auxiliar de entrenamiento después de superar el resto de las comprobaciones de derechos, procedencia, hash, integridad y privacidad.

Este cambio no descarga textos, no modifica datos privados y no incrementa por sí solo la cobertura 30/97. La cobertura solo aumenta cuando existen recibos privados válidos de documentos preparados.
