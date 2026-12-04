# DATA-180 — firma Ed25519 de autoría y registro local de claves de confianza

**Fecha:** 4 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Estado:** código y regresiones añadidos a `main`; resultado CI del último commit aún pendiente de confirmación.

## Objetivo

DATA-179 añadió una declaración estructurada de original humano sin asistencia de IA. DATA-180 cierra el siguiente vacío: una declaración escrita en JSON podía ser rellenada por cualquiera y no había comprobación de que la hubiera firmado una clave de creador previamente confiada.

Ahora, la persistencia privada y la auditoría exigen una firma Ed25519 verificable contra un registro local de claves públicas. La firma prueba que la declaración exacta fue firmada por la clave privada correspondiente a una clave pública previamente inscrita; **no prueba por sí sola identidad civil, que el autor sea humano, competencia lingüística ni naturalidad del escrito**.

## Estructura de la declaración

`resource.json` contiene `authorshipDeclaration` con los campos:

- `schemaVersion=1.0.0`
- `classification=human-original`
- `humanAuthored=true`
- `aiAssistance=none`
- `creatorReference`, igual al identificador interno de creador del recurso
- `declarationReference`, identificador interno único
- `declaredAt`, timestamp UTC ISO-8601 canónico
- `signature.algorithm=Ed25519`
- `signature.keyId`, identificador exacto de una clave pública confiada
- `signature.valueBase64`, firma Ed25519 Base64 de 64 bytes

Los siete campos de declaración y un bloque `resourceBinding` se serializan en orden fijo como JSON UTF-8. El bloque vincula `resourceId`, familia, idioma/tag y SHA-256 exacto de `documents.jsonl`. La firma excluye el propio campo `signature` para evitar recursión. Cualquier alteración de la declaración, del recurso o de los bytes del JSONL invalida la firma.

## Registro local de confianza

El workspace prepara:

`2/.private-source-intake-v2/authority/creator-trust-store.json`

La plantilla comienza vacía:

```json
{
  "schemaVersion": "1.0.0",
  "storeId": "motor-literario/data30-creator-trust-store",
  "keys": []
}
```

El registro admite entradas de clave pública con `keyId`, `role=creator`, `algorithm=Ed25519`, `creatorReference`, `status=active`, `validFrom`, `validUntil` y `publicKeyPem`. Rechaza identificadores duplicados, claves no Ed25519, ventanas de vigencia incorrectas y rutas inseguras.

El registro no incluye claves privadas. El responsable del proyecto debe incorporar las claves públicas solo tras comprobar por un canal independiente que la clave corresponde al creador interno indicado. No se confía automáticamente en una clave presentada por el mismo recurso que se intenta admitir.

## Firma local por el autor

Primero, el autor prepara `resource.json` con los campos de la declaración y conserva su clave privada fuera del repositorio y del workspace. Luego ejecuta:

```bash
npm --prefix 2 run sign:original-intake-author -- --resource ./resource.json --documents ./documents.jsonl --private-key ./creator-ed25519-private.pem --key-id CREATOR_KEY_ID --output ./resource.signed.json
```

El script `2/scripts/sign-human-authorship-declaration.mjs`:

1. Lee `resource.json`, los bytes exactos de `documents.jsonl` y una clave privada local Ed25519.
2. Valida los campos de declaración y que la clave sea Ed25519.
3. Firma la serialización canónica de los siete campos y el binding del recurso con el SHA-256 de los bytes exactos.
4. Escribe un archivo de salida nuevo, con permisos locales restrictivos, sin sobrescribir archivos existentes.
5. No imprime, copia ni persiste la clave privada.

El estado emitido por la utilidad es `signature-created-not-verified`: la verificación real solo ocurre al contrastar la firma con el registro de confianza. El script no genera claves ni inscribe claves públicas automáticamente.

## Comprobaciones antes de recibir y auditar

- El CLI `ingest-source-corpus-jsonl.mjs --store-private-intake` verifica la declaración contra el trust store antes de escribir `documents.jsonl` o `resource.json`.
- El auditor `audit-original-source-intake.mjs` vuelve a verificar la firma tras la persistencia. No confía solo en el control anterior.
- Una declaración sin firma, con firma alterada, clave desconocida, asociación de creador diferente, clave no Ed25519 o clave fuera de vigencia bloquea el slot.
- Los informes contienen estados agregados; no publican claves públicas, firmas, identificadores internos ni textos.
- `humanAuthorshipAuthenticated` y `productIntakeEligible` permanecen `false`. La verificación criptográfica es una etapa de procedencia, no la revisión independiente, adjudicación, revisión de derechos/privacidad ni aceptación gold.

## Pruebas añadidas

`2/tests/human-authorship-attestation.test.mjs` usa pares Ed25519 efímeros generados en memoria para probar firmas válidas, contenido alterado, clave no inscrita, creador distinto, claves expiradas, Base64 truncado, algoritmo incorrecto, duplicación de IDs y rechazo de claves RSA.

También prueba la herramienta local de firma: la clave privada se usa solo localmente, la salida nueva verifica con la clave pública de prueba, no contiene el PEM privado y no sobrescribe un archivo existente.

`2/tests/original-source-intake-workspace.test.mjs` prueba la verificación dentro del auditor y los bloqueos de firma alterada/no confiada. `2/tests/ingest-source-corpus-jsonl-cli.test.mjs` prueba que el comando de persistencia exige y verifica la firma antes de escribir el recurso.

Todos los pares de claves de las pruebas son temporales y sintéticos; ninguna clave de autor real se ha creado, incorporado o inscrito.

## Archivos de implementación

- `2/scripts/human-authorship-attestation.mjs`
- `2/scripts/sign-human-authorship-declaration.mjs`
- `2/scripts/prepare-original-source-intake.mjs`
- `2/scripts/audit-original-source-intake.mjs`
- `2/scripts/ingest-source-corpus-jsonl.mjs`
- `2/package.json`
- `2/tests/human-authorship-attestation.test.mjs`
- `2/tests/original-source-intake-workspace.test.mjs`
- `2/tests/ingest-source-corpus-jsonl-cli.test.mjs`

## Próximos pasos

1. Confirmar CI para este cambio y corregir los defectos que aparezcan.
2. El responsable del proyecto debe verificar la asociación del primer creador y añadir su clave pública al trust store privado.
3. Recibir un primer escrito original firmado en un solo idioma/tag/familia y comprobar el circuito completo, sin promoverlo.
4. Completar revisión independiente, derechos, privacidad y firmas de revisores antes de cualquier admisión.
5. Mantener la cobertura 30/97 y las puertas DATA-30/EXTRACT-30 cerradas hasta contar con evidencia real suficiente.
