# LNG-003B — evaluador de cobertura de candidatos lingüísticos

**Módulo:** `src/language-candidate-evaluation.ts`  
**API:** `evaluateLanguageCandidateDataset(input)`  
**Versión:** 1.0.0  
**Estado:** harness de evaluación validable; no calibrador automático.

## Propósito

Medir si la capa LNG-003A incluye las etiquetas gold entre sus candidatos en un conjunto de ejemplos etiquetados y con derechos revisados. Esta evaluación permite cuantificar cobertura de candidatos, omisiones y amplitud de la lista antes de diseñar una decisión de idioma.

## Contrato del conjunto

Cada dataset declara identificador, versión, procedencia, derechos revisados y fixtures. Cada fixture tiene identificador único, fuente documental con identidad/revisión/bloque/offsets UTF-16, tipo (single-language, mixed-language o unknown) y una lista de idiomas base gold. Los fixtures unknown usan una lista gold vacía. Las etiquetas gold se validan contra el catálogo de 30 idiomas.

La operación exige rightsReviewed: true como atestación del llamador; no sustituye la revisión documental/legal del corpus. No incorpora, descarga ni persiste datos externos.

## Métricas

- **Candidate recall:** proporción de etiquetas gold que aparecen en la lista de candidatos.
- **Macro candidate recall:** promedio por idioma entre las lenguas que sí tienen ejemplos etiquetados.
- **Mixed complete retrieval:** proporción de fixtures mixtos para los que se recuperan todas las etiquetas gold.
- **Mean candidate count:** amplitud media de la lista entregada.
- **Non-expected candidate occurrences:** candidatos que no están en el conjunto gold. Es una medida de sobreinclusión, no una tasa definitiva de falsos positivos.
- **Unknown fixture candidate rate:** proporción de fixtures unknown en los que aparecen candidatos; orienta revisión de ambigüedades.
- **Per-language recall:** soporte, recuperaciones, omisiones y hits por escritura/marcador para cada idioma; se usa null cuando no hay ejemplos.

El resultado expone languageAssignmentCount: 0. No produce probabilidades, confianza, etiquetas finales ni umbrales.

## Límites y presupuestos

- Máximo 500 fixtures y 2 Mi unidades UTF-16 agregadas por dataset.
- Cada fixture reutiliza los límites del preclasificador LNG-003A.
- El evaluador no entrena ni altera el preclasificador, no estima la calidad de una traducción y no sustituye revisión lingüística humana.
- Los resultados solo son representativos si el corpus cubre variantes, escrituras, géneros, longitudes, formatos y casos ambiguos de forma adecuada.

## Estado

La suite focalizada prueba recall single/mixed, unknown con candidatos, validación de derechos/procedencia, etiquetas, tipos de fixture, presupuestos, propagación de parcialidad, fuentes inválidas, determinismo e inmutabilidad. La calibración real requiere corpus autorizados y resultados por lengua antes de definir cualquier umbral.
