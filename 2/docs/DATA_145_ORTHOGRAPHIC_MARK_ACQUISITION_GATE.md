# DATA-145 — puerta de integridad para métricas ortográficas especializadas

**Fecha:** 3 de diciembre de 2026  
**Área:** 2 — DATA-30, adquisición y trazabilidad  
**Estado:** implementación publicada; CI integral pendiente

## Regla de admisión del informe

El auditor global acepta una capa RTL o índica como contabilizada solamente cuando lleva versión, cantidad de unidades procesadas, estado conocido y métricas no negativas. Además, exige que la suma de familias coincida exactamente con \`markCount\`, que marcas asociadas + no asociadas coincidan con el total, y que \`clusterCount\` no supere el total de marcas.

Un registro \`not-applicable\` solo se permite cuando la capa declara cero unidades procesadas y todos sus contadores son cero. La ausencia, versión ausente, contador incoherente o estado desconocido se convierte en \`unavailable\`, nunca en un falso cero.

## Efecto de la puerta

Cuando hay documentos adquiridos, cualquier \`unavailable\` en las capas especializadas hace que \`orthographicMarkCoverage.status\` sea \`incomplete\` y que el estado global de adquisición sea \`needs-review\`. Los idiomas que no pertenecen a esos perfiles reciben \`not-applicable\` y no se penalizan.

La puerta no certifica marcas lingüísticas como gold ni valida pronunciación, naturalidad, variante o autoría. Es una comprobación interna de integridad y trazabilidad. No modifica la clasificación AI-assisted/no-human/no-gold ni abre COMPRENSIÓN-30.

## Pruebas

- Cobertura por idioma, tag y total con estados mutuamente excluyentes.
- Límite entre complete, partial, not-applicable y unavailable.
- Falta de ambas capas especializada: el auditor debe devolver \`needs-review\`.
- Privacidad agregada: sin textos, IDs de documentos/fuentes, hashes de texto ni spans.
