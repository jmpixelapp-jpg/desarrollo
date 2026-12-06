> **ACLARACIÓN NORMATIVA DATA-189 — 2026-12-06:** este flujo firmado autentica atestaciones de creador/revisores, no competencia lingüística ni calidad del texto. La evaluación de idioma/variante/naturalidad/calidad la realiza el asistente de IA conforme a DATA-189. Las firmas humanas solo pueden respaldar declaraciones de autoría, titularidad, derechos, consentimiento o privacidad cuando corresponda. Las referencias a evaluación lingüística humana en esta ficha son legado y deben migrarse en esquema, CLI y gates; no son un requisito vigente. La evidencia DATA-189 debe registrarse como resultado independiente y trazable.

# DATA-14.3 — Ingesta de corpus JSONL con revisión autenticada

**Área:** 2 — adquisición real de datos originales  
**Paquete:** 0.12.56  
**Fecha:** 2026-12-01  
**Estado:** código, pruebas y modo de CLI publicados; CI de la iteración actual en comprobación

## Propósito

Conectar la verificación Ed25519 de primera parte con el formato de corpus JSONL que lee la CLI de los 30 paquetes de Área 1. Antes, el importador preservaba `resource.review.status = approved`, pero ese valor era una declaración del manifiesto, no una revisión autenticada. La API de ingesta normal continúa distinguiendo ese estado como `caller-attested-not-authenticated`.

## Flujo firmado de un recurso

1. Se lee el archivo JSONL original desde el paquete local, sin descargarlo ni publicarlo.
2. El importador recalcula SHA-256 y longitud de los bytes originales, decodifica UTF-8 de forma estricta y comprueba que el texto JSONL represente exactamente esos bytes.
3. Se valida el manifiesto, las filas JSONL, la autoría propia, titularidad del proyecto, derechos, privacidad, idioma, variante y partición.
4. Para una revisión `approved`, se exige creador y entre dos y dieciséis revisores únicos, revisión UTC canónica y referencia de adjudicación.
5. Cada firmante firma el mismo payload canónico con Ed25519. El payload incluye el hash y longitud del archivo y el manifiesto completo relevante, pero no incluye el texto literal.
6. El importador verifica las firmas contra el trust store público administrado por el proyecto. Se rechazan claves no inscritas, revocadas, duplicadas, roles incorrectos, firmantes inesperados, firmas ausentes o payload alterado.

## API

- `createSourceCorpusJsonlAttestationPayload(input)`: genera el payload canónico que deben firmar las partes.
- `signSourceCorpusJsonlResource(input, signerReference, keyId, role, privateKeyPem)`: firma como creador o revisor incluido en el manifiesto. Primero vuelve a validar el recurso y sus bytes.
- `ingestVerifiedSourceCorpusJsonlResource(input, trustStore, attestations)`: recibe bytes, valida el recurso y verifica todas las firmas. Solo entonces devuelve `reviewAssurance: first-party-ed25519-signatures-verified`.
- `signSourceAcquisitionPayload` y `verifySourceAcquisitionPayloadAttestations`: primitivas compartidas Ed25519 del proyecto para otros formatos de adquisición.
- `ingestSourceCorpusJsonlResource(input)`: permanece como vía de observación no autenticada y conserva `reviewAssurance: caller-attested-not-authenticated`.

## CLI para los 30 paquetes

Sin parámetros de firma, la CLI puede observar el recurso, pero no cuenta una aprobación declarada como recurso aprobado:

```sh
npm --prefix 2 run ingest:own-data -- --project-id motor-literario --area1-root ../1
```

Para autenticar recursos aprobados se añade un trust store público independiente y un directorio privado de sobres de atestación:

```sh
npm --prefix 2 run ingest:own-data -- --project-id motor-literario --area1-root ../1 --trust-store ../private/trust-store.json --attestations-dir ../private/corpus-attestations
```

Los dos parámetros deben proporcionarse juntos. Cada sobre de recurso usa el nombre:

`SHA256(UTF8(resourceId)).attestations.json`

y este formato:

```json
{
  "schemaVersion": "1.0.0",
  "resourceId": "resource-id",
  "attestations": [
    {
      "keyId": "creator-key",
      "signerReference": "creator-reference",
      "role": "creator",
      "algorithm": "Ed25519",
      "signatureBase64": "..."
    }
  ]
}
```

Se exige una firma del creador y una de cada revisor declarado. En modo firmado, un archivo ausente o inválido bloquea el recurso: no se recurre silenciosamente al importador ordinario. Los manifiestos pendientes siguen siendo pendientes y no se autentican por tener un trust store presente.

## Contabilidad de cobertura

- `declaredApprovedCorpusResourceCount`: número de recursos cuyo manifiesto declara `approved`, sin asumir autenticidad.
- `approvedCorpusResourceCount`: solo recursos aprobados con firmas Ed25519 verificadas.
- `pendingCorpusResourceCount`: incluye recursos pendientes, aprobados sin firma y recursos declarados aprobados que no superan la verificación.
- Cada recibo incluye `reviewAssurance` y `authenticatedSignerCount`, sin texto, excerpts ni anotaciones.

La CLI informa `partial` cuando existen recursos corpus sin revisión autenticada. No altera `gateEffect: none` ni cambia automáticamente las puertas P0.

## Seguridad y límites

- Se usa exclusivamente el módulo integrado `node:crypto` de Node.js para Ed25519. No se añade una dependencia externa ni un proveedor de datos.
- El trust store solo admite claves públicas Ed25519 y debe cargarse desde configuración controlada por el proyecto, separada del lote que se pretende verificar.
- Las claves privadas se mantienen fuera del repositorio y no se leen durante la ingesta. La función de firma las recibe en memoria en el entorno seguro de quien firma.
- La firma acredita posesión de una clave privada inscrita y consentimiento sobre el payload. No prueba por sí sola identidad civil, competencia lingüística, autoridad legal ni veracidad material del contenido. La inscripción, custodia y revocación de claves requieren un proceso administrativo del proyecto.
- El software vuelve a calcular el hash de los bytes del archivo; no basta un SHA declarado por el manifiesto. Aun así, la verificación criptográfica de identidad y la evaluación lingüística humana son controles distintos.
- Los tests crean textos y pares de claves efímeros para probar el software. No son corpus recibidos, no son anotación gold y no elevan cobertura.

## Estado de adquisición y siguiente tarea

En esta entrega no se han recibido documentos literarios/dialogales originales de autores humanos para los 30 idiomas. La implementación y los tests de integración no sustituyen ese trabajo.

- G-DATA-30: **0/30**.
- G-EXTRACT-30 integral: **0/30**.
- Corpus literario/dialogal humano recibido: **0 documentos**.
- Interpretación: **BLOQUEADA** hasta completar adquisición real y validación por idioma, variante y familia.

Siguiente trabajo: preparar y custodiar el trust store de primera parte; recibir archivos creados originalmente dentro del proyecto, conservarlos en el staging privado de Área 1; obtener firmas reales de creadores y revisores competentes; ejecutar la CLI en las 97 variantes declaradas; corregir incidencias de adquisición y luego medir la extracción con gold independiente. No usar los datos sintéticos de pruebas como evidencia de cobertura.


## DATA-14.4 — verificación antes de extraer el corpus (2026-12-01)

La siguiente mejora separa la validación del sobre de entrada de la extracción documental. La ruta firmada primero valida manifiesto, idioma, bytes, longitud, SHA-256, equivalencia UTF-8, variantes y titularidad sin parsear líneas; después verifica al creador y a todos los revisores esperados contra el trust store; solo entonces ejecuta la extracción completa. La vía sin firmas continúa marcada como `caller-attested-not-authenticated`.

La prueba usa una firma de revisor ausente junto con un límite de extracción inválido: debe fallar por la atestación antes de llegar al límite. Se prevé paquete 0.12.56; la CI de esta iteración debe confirmarse. El cambio no añade corpus, no abre `gateEffect` y no promueve pruebas sintéticas a datos reales. G-DATA-30 = 0/30, G-EXTRACT-30 = 0/30; interpretación BLOQUEADA.


## Orden fail-closed de la API firmada

La API firmada valida el sobre y las firmas antes de parsear o extraer documentos. Una atestación faltante debe detenerse antes de cualquier presupuesto/proceso de extracción. El trust store debe proceder de configuración independiente controlada por el proyecto; no se aceptan claves privadas ni sobres dentro del repositorio.


## Auditoría del registro real de Área 1 (2026-12-01)

Se leyeron los 30 manifiestos publicados, sin inferir cobertura a partir de los nombres de idioma. El registro contiene 30/30 paquetes y suma exactamente 97 etiquetas de variante. En los 30 manifiestos inspeccionados hay cero recursos de las familias literary-corpus, dialogue-corpus o gold-evaluation. Por tanto, el importador está preparado y probado, pero no tiene todavía un lote de corpus narrativo real que procesar. Los recursos léxicos y ortográficos son familias separadas y no se convierten en corpus por estar presentes.


## Validación CI de DATA-14.3/14.4 — paquete 0.12.56

En el commit de código 3c960d2, typecheck/build de Áreas 2 y 3: correcto; Área 2: 855/855; integración Área 2→3: 15/15; integración cruzada 1→2→3: 21/21. Workflow: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46582335679.

El flujo completo reportó tres fallos en pruebas de referencia de Área 1 (320, 941, 943) y cinco fallos de variantes regionales de Área 3 (595, 600, 601, 602, 617). Ninguno corresponde a Área 2; la integración cruzada pasó. Registro real: 30 paquetes, 97 variantes y cero recursos de corpus literario/dialogal/gold. G-DATA-30 y G-EXTRACT-30 permanecen 0/30.

## DATA-26 — staging privado previo a la ingesta firmada

La ruta de ingesta Ed25519 sigue siendo el punto de admisión autenticada, pero necesita que Área 1 haya registrado previamente el recurso. Área 2 añade ahora un workspace local previo, `2/.private-source-intake/`, con 97 tags y dos familias separadas, y un preflight que devuelve bytes/hash/estructura/estados sin texto fuente. Ver `DATA_26_PRIVATE_SOURCE_INTAKE_WORKSPACE_30_97.md`.

El preflight llama al importador no autenticado: nunca cambia `reviewAssurance` a `first-party-ed25519-signatures-verified`. Incluso un recurso cuyo manifiesto diga approved queda `pending-signature-verification` hasta que se ejecute la CLI `ingest:own-data` con trust store público y sobres Ed25519 reales del creador y todos los revisores. No se generan claves, identidades, firmas ni recursos en Área 1.
