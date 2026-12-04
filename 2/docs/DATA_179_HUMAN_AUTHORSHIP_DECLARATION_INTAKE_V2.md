# DATA-179 — declaración de autoría humana y versión 0.2.0 del intake

**Fecha:** 4 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Estado de implementación:** código y pruebas añadidos a `main`; validación CI del último commit pendiente de confirmación en el corte documental.

## Problema que se corrige

El intake privado ya recogía creador, obra original, referencias de derechos, privacidad y revisión. No exigía, sin embargo, una declaración estructurada separada para distinguir una obra humana original sin asistencia de IA de un escrito asistido por IA. Esto podía dejar una afirmación implícita sin una etiqueta auditable.

## Cambio de contrato

El generador `prepare-original-source-intake.mjs` ahora prepara workspace **0.2.0** en `2/.private-source-intake-v2`, que se añade al `.gitignore`. El workspace v1 se conserva: no se migra ni sobrescribe automáticamente.

Cada `resource.template.json` incluye `authorshipDeclaration` con valores vacíos para que el creador complete:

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

## Comportamiento del auditor

`audit-original-source-intake.mjs` valida la declaración antes de enviar el recurso al importador. La extensión `authorshipDeclaration` se retira del objeto que se entrega al importador principal, para no alterar su contrato de datos.

- Declaración válida: `authorshipDeclarationStatus=creator-declared-not-authenticated`.
- Declaración ausente o inválida: slot `blocked`, cero documentos ingeridos y estado `invalid-or-missing`.
- La asistencia de IA distinta de `none` se rechaza en el circuito exclusivo de originales humanos.
- El informe añade `humanAuthorshipDeclarationCount` y `humanAuthorshipDeclarationAssurance`.
- `humanAuthorshipAuthenticated` permanece siempre `false`; también permanecen `productIntakeEligible=false`, `gateEffect=none` e interpretación bloqueada.

La declaración firmada después y la revisión humana son etapas diferentes. La firma Ed25519 pendiente no se suplanta ni se genera automáticamente.

## Pruebas incorporadas

`original-source-intake-workspace.test.mjs` ahora cubre:

1. La plantilla v2 expone los siete campos de declaración como vacíos y el plan señala la versión 0.2.0.
2. Un original con declaración completa se procesa estructuralmente, pero sigue pendiente de revisión; el informe no expone texto, IDs internos ni la referencia de declaración.
3. La ausencia de declaración bloquea el slot sin ingerir documentos.
4. Una declaración que marca asistencia de IA bloquea el slot.

También se actualiza la versión del informe de preflight a 1.0.0. El conjunto de fixtures de prueba es texto sintético escrito para las pruebas, no una obra externa ni corpus humano certificado.

## Archivos modificados

- `2/scripts/prepare-original-source-intake.mjs`
- `2/scripts/audit-original-source-intake.mjs`
- `2/tests/original-source-intake-workspace.test.mjs`
- `2/.gitignore`

## Validación y límites

Commits de implementación:
- `6eb6e53bca36cfbfeb51a51245fc058272569a90` — workspace v2 y plantilla de declaración.
- `6de2821815296505b3adf6c76697a705aecb04d1` — validación de declaración en el preflight.
- `e31b90dded77989bb13800db4b2e4a9dc590b99b` — pruebas positivas y negativas.
- `b738b7424b4851a88545c3cfed4f4dc1b605847a` — comprobaciones de plantilla y versión.
- `a910c57b5e27ddccb9b4cca0da61649ec9a3d827` — exclusión del workspace v2 de Git.
- `811e3ef74a8c74d391bad2405d1837ecaeaa3bc5` — asegura que el estado de declaración ausente se informe como `none`.

Los workflows de integración detectados al registrar el cambio estaban pendientes/en ejecución o fueron cancelados por commits consecutivos; no se atribuye todavía un resultado PASS a DATA-179. La prueba definitiva debe ejecutarse sobre el commit consolidado de código y quedar registrada con su SHA y estado real.

El código no demuestra que un escrito sea realmente humano por sí solo. La declaración del creador es un dato reclamado; la autenticación requiere el proceso humano y criptográfico independiente. Tampoco se ha recibido ni certificado aquí un corpus humano de 30 idiomas / 97 tags.

## Siguientes pasos

1. Confirmar CI sobre el commit consolidado y corregir cualquier regresión.
2. Añadir una regresión que compruebe que el preflight no filtra referencias de autoría en el informe agregado.
3. Recibir un primer expediente humano interno en staging; validar el circuito completo sin promoverlo.
4. Diseñar una adjudicación de autoría y consentimiento con revisores independientes, manteniendo las claves privadas fuera del repositorio.
