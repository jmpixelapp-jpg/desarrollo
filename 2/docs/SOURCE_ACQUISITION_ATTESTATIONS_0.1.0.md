# DATA-14.2 — Atestaciones de primera parte para la adquisición de corpus

**Área:** 2 — adquisición de señales desde el texto fuente  
**Versión del módulo:** `source-acquisition-batch` 0.1.0  
**Paquete:** 0.12.55 (integración JSONL/CLI)  
**Fecha:** 2026-12-01  
**Estado:** API Ed25519 y ruta JSONL publicadas; suite de Área 2 verificada en iteración previa; CLI integrada y validación de pruebas en curso

## Objetivo

Cerrar una brecha del intake: antes se aceptaban referencias declaradas para autoría y revisión, pero el resultado las clasificaba correctamente como `caller-attested-not-authenticated`. Los hashes prueban integridad del contenido comparado, no quién hizo una declaración.

DATA-14.2 incorpora una ruta adicional, cerrada ante fallos, que exige firmas criptográficas verificables antes de producir observaciones de adquisición. La ruta ordinaria no se elimina ni cambia silenciosamente de nivel de confianza.

## Contrato

- Algoritmo: Ed25519.
- Implementación criptográfica: módulo integrado `node:crypto` de Node.js; no se instala ni se incorpora un paquete externo.
- Una firma requerida para la referencia de creador declarada.
- Una firma requerida por cada referencia de revisor incluida en `reviewerReferences`.
- Cada firma declara `keyId`, `signerReference`, rol (`creator` o `reviewer`), algoritmo y firma Base64 de 64 bytes.
- Cada clave pública debe estar registrada en un `SourceAcquisitionTrustStore` de versión `1`, asociado al mismo `projectId`.
- El registro acepta exclusivamente claves públicas Ed25519 SPKI, roles explícitos y estado `active` o `revoked`. Rechaza IDs duplicados, claves públicas repetidas, campos adicionales y claves privadas.
- Todas las firmas se validan contra el registro de confianza. Se rechazan claves desconocidas/revocadas, rol o firmante no coincidente, firmas duplicadas, firmas ausentes y payloads alterados.
- El creador no puede figurar como revisor en la declaración de origen, manteniendo la validación ya existente del lote.

## Payload firmado y privacidad

`createSourceAcquisitionAttestationPayload(document)` produce JSON canónico con claves ordenadas de forma fija por construcción. Incluye proyecto, documento, revisión, idioma, variante, formato, hashes, longitudes, referencias, partición, género, revisiones y metadatos de escritura/dirección. No incluye el texto literal del documento: la firma vincula `canonicalTextSha256` y `canonicalTextByteLength`.

El serializador utiliza UTF-8 propio del proyecto (`utf8Encode`) y SHA-256 propio ya existente. No delega el cálculo de huella de texto a una biblioteca externa.

## API añadida

- `createSourceAcquisitionAttestationPayload(document)`: devuelve el payload que las partes autorizadas deben firmar.
- `signSourceAcquisitionBatchDocument(document, signerReference, keyId, role, privateKeyPem)`: genera una atestación Ed25519. La clave privada solo se recibe en memoria y no se devuelve, registra ni escribe al repositorio.
- `observeVerifiedSourceAcquisitionBatch(input, trustStore, options?)`: valida el trust store y todas las atestaciones, y después llama al observador de lote existente con documentos ya normalizados. Su salida declara `evidenceAssurance: first-party-ed25519-signatures-verified` y los contadores de documentos/firmantes autenticados por clave.

La ruta ordinaria `observeSourceAcquisitionBatch` conserva `caller-attested-not-authenticated`; no se ha elevado de manera implícita.

## Límites de seguridad importantes

1. **La firma acredita posesión de la clave privada asociada a la clave pública inscrita y consentimiento criptográfico sobre ese payload. No demuestra por sí sola identidad civil, edad, jurisdicción, relación laboral, autoridad legal, competencia lingüística ni veracidad material del documento.** La incorporación, validación y revocación de claves en el trust store necesita un proceso humano/administrativo separado, autenticado fuera del lote.
2. El trust store debe cargarse desde configuración controlada por el proyecto. No se debe aceptar una lista de claves enviada por el mismo lote que pretende autenticarse: eso permitiría que el emisor se autocertificara.
3. La clave privada nunca se almacena en Git. Debe generarse y custodiarse externamente bajo control del proyecto; la API de firma la recibe temporalmente en memoria. No se incorpora un sistema de custodia, HSM, agente ni proveedor externo.
4. La firma cubre el hash y la longitud declarados del archivo fuente y el hash/longitud del texto canónico. El verificador de lote no recibe aquí los bytes originales del archivo, por lo que **no recalcula `sourceSha256` desde el archivo original**. Esa comprobación debe realizarse en la frontera que recibe los bytes antes de emitir la atestación o en el flujo de recepción de Área 1.
5. La ruta verificada devuelve `gateEffect: none`. Autenticar declaraciones no demuestra cobertura lingüística, calidad del contenido, extracción integral ni anotación gold.
6. Las pruebas generan pares de claves efímeros y documentos sintéticos exclusivamente para verificar el software. No son corpus, no suman documentos humanos y no pueden cambiar los contadores P0.

## Pruebas incorporadas

La suite `tests/source-acquisition-batch.test.mjs` añade escenarios para payload determinista sin texto literal, verificación de creador/revisores, manipulación del hash, firma ausente, trust store de otro proyecto, clave revocada/no registrada, clave privada en registro público, rol sin autorización y preservación del nivel no autenticado de la ruta anterior. Los resultados de CI se registran en `ESTADO_Y_PROGRESO.md` y `BITACORA_DE_DESARROLLO.md` cuando concluyan.

## Impacto sobre cobertura y puertas P0

No se recibió ningún documento original humano mediante esta implementación. Las métricas permanecen sin cambios:

- G-DATA-30: **0/30**.
- G-EXTRACT-30 integral: **0/30**.
- Corpus literario/dialogal humano recibido por el intake: **0 documentos**.
- Recursos estructurales existentes: **2/14 familias**; las muestras léxicas y ortográficas asistidas por IA continúan pendientes de revisión competente.
- Interpretación de la fase 2: **BLOQUEADA**.

La próxima tarea de producto no es generar más fixtures: se necesita completar el registro confiable de claves y recibir documentos originales creados dentro del proyecto en las 97 variantes objetivo, con sus derechos, privacidad, autoría y revisión lingüística comprobados. Después se ejecutan extractores y evaluación gold por idioma, variante y familia.


## Integración DATA-14.3 — recurso completo JSONL

La capa Ed25519 ya no se limita a source-acquisition-batch. Se reutilizan las primitivas genéricas para autenticar el recurso que realmente procesa el intake JSONL:

- createSourceCorpusJsonlAttestationPayload(input) vincula proyecto, idioma, variantes, metadatos del recurso, estado de revisión, referencias, SHA-256 y longitud de los bytes originales, sin incluir los textos.
- signSourceCorpusJsonlResource(input, signerReference, keyId, role, privateKeyPem) firma como creador o revisor declarado, después de validar el archivo y las filas JSONL.
- ingestVerifiedSourceCorpusJsonlResource(input, trustStore, attestations) recalcula hash y longitud desde rawBytes, comprueba la decodificación exacta y exige todas las firmas Ed25519.

El importador ordinario conserva literalmente caller-attested-not-authenticated. La garantía verificada solo se genera desde el nuevo importador firmado. El detalle completo está en DATA_14_3_SIGNED_JSONL_INTAKE_0.1.0.md.

### CLI de los 30 paquetes

2/scripts/ingest-own-language-data.mjs recibe ahora --trust-store y --attestations-dir como pareja obligatoria. Cada recurso aprobado requiere su sobre JSON de atestación nombrado por SHA-256 del resourceId. La ausencia o invalidez del sobre bloquea ese recurso sin fallback al modo ordinario.

La contabilidad separa declaredApprovedCorpusResourceCount, approvedCorpusResourceCount (solo firma verificada) y pendingCorpusResourceCount. El reporte no incorpora texto fuente, excerpts ni claves privadas.

**Límites no modificados:** firma válida significa posesión de clave inscrita, no identidad civil ni competencia lingüística. El trust store requiere control administrativo fuera del lote. Los tests usan documentos y claves sintéticas, no constituyen corpus humano ni mueven las puertas P0.
