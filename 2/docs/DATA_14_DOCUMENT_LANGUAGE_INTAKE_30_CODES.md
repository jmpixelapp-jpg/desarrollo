> **ACLARACIÓN NORMATIVA DATA-189 — 2026-12-06:** el contrato de adquisición estructural de 30 idiomas no exige revisión lingüística humana. El asistente de IA realiza la evaluación por idioma/variante conforme a DATA-189; la evaluación no se deduce de firmas, códigos declarados ni señales ortográficas. Las comprobaciones de autoría, titularidad, derechos y privacidad permanecen independientes. Los campos o textos que indiquen que la competencia lingüística debe acreditarse mediante revisión humana son requisitos heredados pendientes de migración.

# DATA-14 — Contrato separado de adquisición de fuente para 30 idiomas

**Área:** 2 — adquisición de señales de fuente  
**Versión:** 0.12.56  
**Fecha:** 2026-12-01

## Problema y primera corrección

El observador de superficie ya mantenía una lista de 30 códigos base, pero el contrato compartido `DocumentSnapshot` solo permitía `es/pt/en/und`. La primera propuesta amplió directamente ese contrato; la CI detectó que lo consumen extractores legacy con tablas limitadas a tres idiomas. Ensancharlo obligaba incorrectamente a declarar esos extractores compatibles con los 30.

## Diseño corregido

Se separan dos contratos:

- `DocumentSnapshot` + `validateDocumentSnapshot`: se mantienen para el motor legacy de operaciones, limitado a `es`, `pt`, `en` y `und`.
- `SourceDocumentSnapshot`: tipo de adquisición de fuente que acepta exactamente los 30 códigos base del proyecto.
- `NarrativeSourceSnapshot`: alias de `SourceDocumentSnapshot` para la capa de observación de superficie.
- `observeNarrativeSourceSurface`: conserva su validador local de límite de adquisición, que comprueba los 30 códigos y las propiedades estructurales del snapshot.

El catálogo `DOCUMENT_LANGUAGE_CODES` es la fuente única para los códigos base; `DocumentLanguageCode` representa esos 30, sin mezclar `und` con un idioma identificado.

## Pruebas y evidencia

La suite de `source-surface-observations` ya recorre una muestra original de cada uno de los 30 códigos y comprueba la escritura señalada, el texto literal y las capas de observación disponibles. DATA-14 agrega el tipo de origen separado, mientras `evidence.test.mjs` comprueba que el contrato legacy no se amplía accidentalmente. Se retiró de `entity-mentions.test.mjs` una prueba turca incompatible con el contrato legacy; ello no reduce la prueba de entrada de superficie para turco, que sigue en la suite multilingüe de adquisición.

## Alcance y límites

Esto acredita que la **capa estructural de observación de superficie** puede recibir los 30 códigos en su contrato específico. No acredita autenticidad del autor, corpus humano recibido, calidad lingüística, segmentación completa de Unicode, morfología, sintaxis, entidades, resolución de correferencia ni interpretación. Cada familia debe informar estado parcial/no disponible y sus omisiones cuando corresponda. Las pruebas sintéticas verifican el software, no cuentan como corpus.

## Siguiente bloqueo P0

La ruta ordinaria de source-acquisition-batch mantiene evidenceAssurance: caller-attested-not-authenticated. Existe ya una ruta Ed25519 de primera parte para recursos JSONL, conectada al importador y a la CLI de Área 2; solo esa ruta eleva la garantía a first-party-ed25519-signatures-verified. La firma no demuestra identidad civil ni competencia lingüística, por lo que el trust store y la revisión humana deben administrarse por separado.

G-DATA-30 permanece 0/30. G-EXTRACT-30 permanece 0/30. La interpretación continúa BLOQUEADA.

## Propiedad

El catálogo, los tipos, los validadores y las pruebas son desarrollo original dentro del proyecto. No se incorporan paquetes, servicios, corpus ni contenido de terceros.


## DATA-14.1 — resultado CI del contrato separado (commit f0b0395, 2026-12-01)

- Typecheck/build de Áreas 1, 2 y 3: correcto en workflow cruzado.
- Suite de Área 2: **835/835**, 0 fallidas, 0 omitidas.
- Integración real Área 2→3: **15/15**, 0 fallidas.
- Integración cruzada 1→2→3: **21/21**, 0 fallidas.
- Suite Área 3 en los workflows: **1185/1190**, 5 fallidas por validaciones de su catálogo de regiones/variantes (tests 595, 600, 601, 602 y 617).
- Suite Área 1 en flujo cruzado: **934/937**, 3 fallidas en verificación local XML/UCD/hash/licencia (tests 320, 907 y 909).

Los workflows completos siguen en rojo por los fallos de las suites propietarias de Área 1 y Área 3; la compilación, suite e integración de Área 2 quedan verdes. No se modificó ningún archivo fuera de `2/` en DATA-14.1.

**Lectura de cobertura:** el test vivo de la capa de observación de superficie cubre los 30 códigos base, pero esa señal no equivale a corpus humano ni a extracción semántica completa. G-DATA-30 sigue 0/30 y G-EXTRACT-30 sigue 0/30; interpretación BLOQUEADA.

## DATA-14.3 — atestaciones criptográficas integradas al corpus JSONL y a la CLI (2026-12-01)

La ruta Ed25519 ya se aplica al recurso JSONL completo, no solo a snapshots aislados. La implementación en source-corpus-jsonl-ingestion.ts:

- Genera un payload canónico que vincula proyecto, idioma, variantes, manifiesto, estado de revisión y SHA-256/longitud de los bytes originales, sin incluir el texto literal.
- Permite firmar como creador y como cada revisor declarado.
- Recalcula el hash del archivo recibido, comprueba la decodificación UTF-8 y valida las filas antes de verificar las firmas.
- Rechaza claves desconocidas o revocadas, roles/firmantes incorrectos, firmas ausentes/duplicadas y payload alterado.
- Conserva la vía ordinaria como caller-attested-not-authenticated; solo la vía firmada emite first-party-ed25519-signatures-verified.

La CLI de los 30 paquetes acepta un trust store público separado y sobres de firma externos al repositorio. Los recursos cuyo manifiesto declara approved solo cuentan como aprobados en G-DATA cuando se verifican sus firmas. Una firma ausente o inválida bloquea el recurso sin fallback. La documentación operativa está en DATA_14_3_SIGNED_JSONL_INTAKE_0.1.0.md.

Las pruebas usan documentos y claves sintéticas, no incorporan corpus humano ni aumentan cobertura.

**Puertas sin cambio:** G-DATA-30 = 0/30; G-EXTRACT-30 = 0/30; interpretación BLOQUEADA.

