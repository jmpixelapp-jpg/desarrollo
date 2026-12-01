# DATA-14 — Contrato separado de adquisición de fuente para 30 idiomas

**Área:** 2 — adquisición de señales de fuente  
**Versión:** 0.12.54  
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

El lote `source-acquisition-batch` mantiene `evidenceAssurance: caller-attested-not-authenticated`. Un hash acredita integridad del contenido observado, no la identidad de un autor ni de un revisor. Diseñar atestaciones firmadas de primera parte y registro de claves controlado por el proyecto, con claves privadas fuera de Git y sin proveedores externos. No aceptar referencias declaradas como autoría autenticada.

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


## DATA-14.2 — atestaciones criptográficas de primera parte (2026-12-01)

Se implementó una ruta adicional de recepción firmada en `src/source-acquisition-batch.ts`:

- `createSourceAcquisitionAttestationPayload` genera el payload canónico, sin incluir el texto literal; vincula el hash y longitud UTF-8 del snapshot y sus metadatos de procedencia.
- `signSourceAcquisitionBatchDocument` permite al creador y a cada revisor firmar con Ed25519 a través del módulo integrado `node:crypto`.
- `observeVerifiedSourceAcquisitionBatch` exige exactamente una firma del creador y una por cada revisor, verificadas contra un trust store público Ed25519 asociado al proyecto. Rechaza claves desconocidas/revocadas, roles incorrectos, firmas ausentes/duplicadas y payloads manipulados.
- La ruta anterior permanece explícitamente `caller-attested-not-authenticated`; la nueva ruta solo eleva la garantía de sus documentos firmados.

**Límites:** la firma prueba posesión de la clave registrada, no identidad civil ni competencia lingüística. La administración del trust store es externa a este lote y requiere un proceso de proyecto seguro. El lote no recalcula aquí el hash del archivo original porque no recibe sus bytes; la verificación de `sourceSha256` debe suceder en la frontera que recibe el archivo. Las claves privadas no se almacenan en Git.

Documento técnico: [SOURCE_ACQUISITION_ATTESTATIONS_0.1.0.md](SOURCE_ACQUISITION_ATTESTATIONS_0.1.0.md).

La suite añade pruebas con pares de claves sintéticas efímeras. Estas pruebas validan el software, no incorporan corpus humano y no alteran cobertura. **G-DATA-30 = 0/30; G-EXTRACT-30 = 0/30; corpus humano recibido = 0; interpretación BLOQUEADA.** La validación de CI se registra únicamente después de completarse los workflows del commit correspondiente.

undefined