# Quorum de identidad narrativa entre documentos

**Área:** 3 — COMPRENSIÓN-30  
**Módulo:** \`narrative-cross-document-identity-review\`  
**Versión del agregador:** \`0.1.0\`  
**Estado:** implementado con pruebas; no fusiona identidades.

## Objetivo

Comparar referencias a personajes que aparecen en documentos diferentes sin confundir una declaración individual con una identidad confirmada. Un error de identidad puede contaminar relaciones, cronologías, recuerdos y continuidad de toda la obra; por eso el agregador exige revisión independiente.

## Contrato

La API \`auditNarrativeCrossDocumentIdentityReviewConsensus\` recibe el contexto de obra, los snapshots exactos y una lista de decisiones humanas declaradas.

Cada decisión debe:

- declarar \`decisionSource: "human"\`;
- identificar de forma única \`decisionId\`, \`reviewerId\` y \`reviewReference\`;
- comparar dos IDs de personaje de documentos distintos;
- incluir evidencia literal de ambos snapshots, con revisión y offsets UTF-16 exactos;
- no dividir pares sustitutos UTF-16;
- no repetir una decisión ni permitir que el mismo revisor decida dos veces el mismo par, aunque invierta el orden.

El agregador normaliza el orden de cada par sin desalinear la evidencia de cada documento.

## Reglas de consenso

| Situación | Estado |
|---|---|
| 0 o 1 revisor distinto | \`pending-independent-review\` |
| 2 o más revisores y unanimidad \`same-entity\` | \`consensus-same-entity\` |
| 2 o más revisores y unanimidad \`different-entities\` | \`consensus-different-entities\` |
| 2 o más revisores y unanimidad \`undetermined\` | \`consensus-undetermined\` |
| Cualquier desacuerdo | \`requires-adjudication\` |

No se usa mayoría simple. Una tercera opinión no borra automáticamente el desacuerdo; la resolución requiere una adjudicación explícita fuera de este agregador.

## Protecciones

- \`entityMergeAllowed\` siempre es \`false\`, incluso con consenso unánime.
- Los IDs documentales originales nunca se reemplazan ni se fusionan.
- \`undetermined\` no se convierte en \`different-entities\`.
- La ausencia de decisión no significa que los personajes sean distintos.
- Las identidades, competencias y referencias de revisión continúan siendo declaraciones; el módulo no autentica personas.
- Cada decisión conserva las dos evidencias asociadas al snapshot y revisión exactos.
- Se limita el lote a 10.000 decisiones para mantener un presupuesto explícito.

## Verificación

Archivo: \`tests/narrative-cross-document-identity-review.test.mjs\`.

Las regresiones cubren consenso con dos revisores, revisión única pendiente, desacuerdo que requiere adjudicación, pares invertidos, evidencia alineada, revisor duplicado, estado indeterminado y rechazo de snapshot/revisión incorrectos.

Comando:

\`\`\`sh
npm test --prefix 3
\`\`\`

El éxito de estas pruebas demuestra el contrato técnico; no sustituye la autenticación de revisores ni una decisión editorial real.
\n\n## Orden determinista\n\nLos identificadores de pares, revisores y decisiones se ordenan por comparación ordinal UTF-16, no por colación dependiente del locale del host. El mismo conjunto de decisiones produce el mismo orden en Windows, macOS y Linux. La prueba invierte el orden de entrada e incluye IDs con mayúsculas y acentos.\n

## Inmutabilidad del resultado

El auditor copia y congela las evidencias textuales y también las colecciones de decisiones del consenso. Las mutaciones posteriores del objeto de entrada no reescriben el informe, y los consumidores no pueden insertar, quitar o alterar decisiones mediante mutación ordinaria. Esta garantía protege la integridad de la instantánea en memoria; no autentica revisores ni valida la calidad editorial de sus decisiones.

## Presupuesto compartido de decisiones

Tanto el auditor de decisiones individuales como el agregador de consenso rechazan lotes superiores a 10.000 decisiones antes de recorrerlos o construir mapas y evidencias. El mismo límite evita que la API de auditoría simple quede expuesta a un volumen sin presupuesto mientras el agregador sí está limitado. La prueba cubre ambos puntos de entrada.
