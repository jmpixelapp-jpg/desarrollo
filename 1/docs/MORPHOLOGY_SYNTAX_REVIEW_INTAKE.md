# Revisión de morfología y sintaxis — 30 idiomas y 67 variantes

**Estado:** kit de recepción y auditoría; no implica aprobación lingüística ni integración.

## Alcance medido

- 120 entradas base: cuatro por idioma (dos de morfología y dos de sintaxis), cubriendo 30/30 idiomas.
- 134 entradas regionales: una muestra morfológica y una sintáctica por cada uno de 67 tags exactos, con cobertura de los 30 idiomas base.
- 254 entradas originales candidatas, vinculadas al SHA-256 del archivo y al SHA-256 de cada línea JSONL.
- Tres carriles: revisión nativa (508 espacios), revisión regional experta (268) y confirmación formal de derechos (508). Total: 1.284 espacios independientes.

## Crear el kit

\`\`\`bash
npm run create:morphology-syntax-review-kit --prefix 1
\`\`\`

Genera \`1/data/own-language-packs/reviews/morphology-syntax-review-kit-v0.1.0/review-templates.jsonl\` y su registro. Verifica cobertura, procedencia, estados y offsets UTF-16 de anotaciones sintácticas. No modifica las fuentes.

## Revisar y auditar

Los revisores nativos entregan \`native-reviews.jsonl\` (accept/revise/reject). Para los 134 elementos regionales se reciben además dos revisiones por variante exacta en \`regional-reviews.jsonl\`, con evidencia de especialización regional. La pista \`rights-reviews.jsonl\` confirma o rechaza procedencia/derechos por separado. Para cada muestra, un mismo `reviewerReference` no puede ocupar dos carriles distintos (lingüístico, regional o derechos); el mismo panel sí puede revisar varias muestras dentro de su carril. Esta regla evita que una sola identidad declarada cuente dos veces para una misma entrada.

\`\`\`bash
npm run audit:morphology-syntax-reviews --prefix 1 -- --native-reviews data/own-language-packs/reviews/morphology-syntax-review-kit-v0.1.0/native-reviews.jsonl --regional-reviews data/own-language-packs/reviews/morphology-syntax-review-kit-v0.1.0/regional-reviews.jsonl --rights-reviews data/own-language-packs/reviews/morphology-syntax-review-kit-v0.1.0/rights-reviews.jsonl
\`\`\`

Las correcciones son sugerencias: no reescriben las muestras. Los desacuerdos quedan como \`adjudication-required\`; el consenso queda pendiente de aceptación explícita del proyecto. La herramienta no cambia annotationStatus, goldStatus, review ni packageIntegration.

## Límites

Los ejemplos son borradores originales asistidos por IA, no corpus empírico ni gold. Las referencias opacas no verifican por sí solas la identidad o credenciales de los revisores. No se descarga ni integra material externo. La herramienta no eleva DATA-30/RUNTIME-30 ni declara ningún idioma completo.

## Pruebas

\`\`\`bash
npm run verify:morphology-syntax-review-intake --prefix 1
\`\`\`
