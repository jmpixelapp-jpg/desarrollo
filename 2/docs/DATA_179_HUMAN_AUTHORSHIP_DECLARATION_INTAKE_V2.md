# DATA-179 — declaración de autoría humana y versión 0.2.0 del intake

**Fecha:** 4 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Estado:** implementación en `main`; validaciones específicas de Área 2 completadas en CI, con resultado global del workflow condicionado por un fallo externo a Área 2 en Área 3.

## Problema que se corrige

El intake privado ya recogía creador, obra original, referencias de derechos, privacidad y revisión. No exigía, sin embargo, una declaración estructurada separada para distinguir una obra humana original sin asistencia de IA de un escrito asistido por IA. Además, el preparador, auditor y CLI de ingesta no compartían el mismo identificador de versión/ruta del workspace, lo que rompía la auditoría y la persistencia privada al migrar a v2.

## Contrato y workspace v2

El generador `prepare-original-source-intake.mjs` prepara workspace **0.2.0** en `2/.private-source-intake-v2`. El workspace v1 se conserva intacto; no se migra ni sobrescribe automáticamente. La carpeta v2 se incluye en `2/.gitignore`, no se versionan manuscritos ni expedientes.

Cada `resource.template.json` contiene `authorshipDeclaration` con campos iniciales vacíos:

| Campo | Valor exigido |
|---|---|
| `schemaVersion` | `1.0.0` |
| `classification` | `human-original` |
| `humanAuthored` | `true` |
| `aiAssistance` | `none` |
| `creatorReference` | referencia interna igual a la del recurso |
| `declarationReference` | referencia interna única |
| `declaredAt` | timestamp ISO-8601 válido |

La recepción no incluye identificación civil ni datos personales. Las referencias internas sirven para relacionar el expediente dentro del entorno autorizado.

## Validación y comportamiento

`audit-original-source-intake.mjs` usa el mismo workspace predeterminado y exige `schemaVersion=0.2.0`. Desde DATA-180 verifica la firma Ed25519 de la declaración contra `authority/creator-trust-store.json` y elimina esa extensión del objeto que se pasa al importador de corpus para preservar su contrato.

- Declaración con firma de clave previamente confiada: `authorshipDeclarationStatus=signature-verified-by-trusted-key`.
- Declaración ausente, alterada, con clave no confiada o expirada: slot `blocked`, cero documentos ingeridos y estado `invalid-or-untrusted`.
- La asistencia de IA distinta de `none` se rechaza en el circuito exclusivo de originales humanos.
- El informe añade conteos agregados de atestaciones verificadas; no expone claves, firmas ni identificadores internos.
- `humanAuthorshipAuthenticated` permanece siempre `false`: la firma prueba posesión de una clave previamente confiada e integridad de la declaración, no identidad humana ni competencia lingüística. También permanecen `productIntakeEligible=false` y `gateEffect=none`: esta declaración no admite por sí sola un recurso ni modifica los gates. Este estado del intake humano no bloquea el desarrollo independiente de COMPRENSIÓN-30 ni el uso separado de corpus externos autorizados conforme a PROJECT_PERMISSIONS y DATA-159.

El CLI verifica la firma antes de persistir bytes; el auditor vuelve a verificarla después de la recepción. Revisión lingüística, adjudicación, derechos, privacidad y firmas de revisores son controles independientes. Véase [DATA-180 — firma Ed25519 y trust store](DATA_180_ED25519_CREATOR_ATTESTATION_AND_TRUST_STORE.md).

## Puente de ingesta privada

`ingest-source-corpus-jsonl.mjs` se actualizó para que el camino persistente use el workspace 0.2.0:

- El manifiesto puede incluir `resource.authorshipDeclaration`; el análisis ordinario sin persistencia no se ve obligado a clasificar sus recursos como humanos.
- Al ejecutar `--store-private-intake`, la declaración firmada es obligatoria y se verifica contra el trust store antes de almacenar cualquier archivo.
- El recurso guardado incluye la declaración y su firma; el preflight vuelve a comprobar ambas.
- Sin firma válida o clave previamente confiada, la recepción privada falla antes de escribir `documents.jsonl` o `resource.json`.
- El workspace predeterminado del CLI y de la cola de adquisición es `2/.private-source-intake-v2`.
- El workflow `area-2-3-integration.yml` prepara, audita y referencia `2/.private-source-intake-v2`.

Esto mantiene separadas las tareas de análisis de datos de proyecto y el circuito de recepción humana. El importador general no convierte por sí solo un texto asistido por IA en un original humano.

## Pruebas incorporadas

`original-source-intake-workspace.test.mjs` incluye 27 casos en el corte actual. Entre ellos:

1. La plantilla v2 expone la declaración y el trust store vacío.
2. Una declaración con firma Ed25519 válida se procesa estructuralmente, pero el recurso sigue pendiente de revisión.
3. Declaraciones o firmas ausentes, alteradas y claves públicas no confiadas bloquean el slot.
4. Modificar los bytes de `documents.jsonl` después de firmar provoca bloqueo por SHA-256 distinto.
5. El informe no expone textos, hashes ni identificadores privados.

`human-authorship-attestation.test.mjs` incluye 10 casos para validación de clave pública Ed25519, vigencia, asociación al creador, manipulación del payload, reutilización de firma en otro recurso/archivo, trust store inválido y firma local sin guardar la clave privada.

`ingest-source-corpus-jsonl-cli.test.mjs` incluye 10 casos; el almacenamiento privado rechaza firmas ausentes o manipuladas y acepta solo la firma confiable ligada al hash exacto del JSONL. La auditoría vuelve a verificar la firma tras la escritura.

El informe de preflight se versiona como 1.0.0. Los pares de claves de los fixtures son efímeros y sintéticos; no se ha inscrito una clave de creador real ni se ha recibido un manuscrito humano real.

## Archivos modificados

- `2/scripts/prepare-original-source-intake.mjs`
- `2/scripts/audit-original-source-intake.mjs`
- `2/scripts/ingest-source-corpus-jsonl.mjs`
- `2/scripts/human-authorship-attestation.mjs`
- `2/scripts/sign-human-authorship-declaration.mjs`
- `2/scripts/report-human-acquisition-queue.mjs`
- `2/tests/original-source-intake-workspace.test.mjs`
- `2/tests/ingest-source-corpus-jsonl-cli.test.mjs`
- `2/tests/human-authorship-attestation.test.mjs`
- `2/package.json`
- `2/.gitignore`
- `.github/workflows/area-2-3-integration.yml`

## Validación CI y resultados observados

En el workflow Área 2–3 [run 47448574069](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47448574069), con commit de ejecución `26174975427987cbafab680ae04f99708caebd73`, se registraron los siguientes resultados específicos de Área 2:

| Comprobación | Resultado |
|---|---:|
| Type-check + build de Área 2 | success |
| Preparación del workspace 30 idiomas / 97 tags / 194 slots | success |
| Auditoría de disponibilidad e integridad del intake | success, estado esperado `empty` |
| Auditoría de calidad del corpus original escrito | success |
| Suite completa de Área 2 | **1.239 passed / 0 failed** |
| Auditoría del corpus original asistido por IA 30/97 | success |

El informe de preflight informó `receivedSlotCount=0`, `notReceivedSlotCount=194`, `structurallyCompleteSlotCount=0` y `blockedSlotCount=0`; por tanto, el estado `empty` con código 3 es el resultado esperado de un espacio recién preparado, no una falsa cobertura ni un bloqueo de integridad.

**Límite del resultado global:** el job fue cancelado por la concurrencia de commits posteriores. En el mismo workflow falló el type-check/build de Área 3 y se omitieron los pasos posteriores de esa área. Por eso no se afirma que la integración Área 2–3 completa haya terminado success. Las comprobaciones de Área 2 enumeradas arriba sí aparecen completadas con success en el log del job.

## Commits de implementación relevantes

- `6eb6e53bca36cfbfeb51a51245fc058272569a90` — workspace v2 y plantilla de declaración.
- `6de2821815296505b3adf6c76697a705aecb04d1` — validación de declaración en el preflight.
- `e31b90dded77989bb13800db4b2e4a9dc590b99b` — pruebas positivas y negativas.
- `b738b7424b4851a88545c3cfed4f4dc1b605847a` — pruebas de plantilla y versión.
- `a910c57b5e27ddccb9b4cca0da61649ec9a3d827` — exclusión del workspace v2 de Git.
- `811e3ef74a8c74d391bad2405d1837ecaeaa3bc5` — estado de declaración ausente.
- `e9e85f2b99fc7712da4affac2a56bbe12b38167f` — auditor predeterminado alineado con v2.
- `f10d247af2c63163299550e50d5c79e12be43aff` — importador CLI alineado con v2 y validación obligatoria al persistir.
- `e189985475d20df99297fb6e36ac7623fac3494c` — pruebas CLI de declaración obligatoria y persistencia.
- `4f8aac2de187ca65a3defcafe4bf6e6987eb0ffe` — cola de adquisición alineada con v2.
- `80cc9af10a44a503b642071d48ed9282432cadbb` — pipeline de integración alineado con workspace v2.
- `26174975427987cbafab680ae04f99708caebd73` — ruta CI con staging bajo `2/`.

## DATA-180 — firma Ed25519 y registro de claves públicas

La plantilla privada incluye un registro vacío `authority/creator-trust-store.json`. El creador firma localmente con `npm --prefix 2 run sign:original-intake-author -- --resource ./resource.json --private-key ./creator-ed25519-private.pem --key-id CREATOR_KEY_ID --output ./resource.signed.json`. La herramienta nunca copia ni almacena la clave privada. Solo el responsable del proyecto inscribe la clave pública tras verificar independientemente su asociación con `creatorReference`. Los casos de firma alterada y clave no confiada bloquean la recepción. El resultado criptográfico sigue sin equivaler a identidad humana autenticada. Detalle y esquema: [DATA-180](DATA_180_ED25519_CREATOR_ATTESTATION_AND_TRUST_STORE.md).

## Límites de aceptación y próximos pasos

El código no demuestra por sí solo que un escrito sea realmente humano; la declaración es una afirmación del creador. Tampoco se ha recibido ni certificado aquí un corpus humano de 30 idiomas / 97 tags. El contenido original asistido por IA sigue en un inventario distinto y no se cuenta como material humano.

Próximos pasos priorizados:

1. Mantener el intake v2 y recibir contribuciones originales humanas internas, por idioma, tag y familia.
2. Auditar cada tanda y resolver procedencia, derechos, privacidad, duplicación, Unicode y mínimos documentales.
3. Obtener dos revisiones independientes, evidencia de adjudicación y firmas Ed25519 verificables.
4. Acreditar cobertura y calidad pertinente para 30 idiomas / 97 tags antes de modificar G-DATA-30 o G-EXTRACT-30.
5. Mantener los gates DATA-30/EXTRACT-30 hasta acreditar sus propios requisitos. COMPRENSIÓN-30 continúa en paralelo; solo se aplaza la integración concreta que dependa de paquetes o evidencia aún no disponibles.
