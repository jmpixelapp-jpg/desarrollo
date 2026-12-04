# Revisión humana doble de ortografía Unicode — 30 idiomas

**Estado:** kit de recepción preparado; no significa que existan revisiones recibidas ni muestras aprobadas. La herramienta lee exclusivamente recursos propios locales y verifica sus hashes.

## Crear el kit

Desde la raíz del repositorio:

\`\`\`bash
npm run create:orthography-review-kit --prefix 1
\`\`\`

El comando inspecciona los 30 paquetes y sus recursos \`orthography-unicode\`. Comprueba manifiestos, tamaño, SHA-256, seis tipos de muestra y correspondencia exacta de puntos de código. Crea las plantillas y el registro bajo:

- \`1/data/own-language-packs/reviews/orthography-review-kit-v0.1.0/review-templates.jsonl\`
- \`1/data/own-language-packs/reviews/orthography-review-kit-v0.1.0/registry.json\`

Cada plantilla queda vinculada al hash del recurso completo y al hash de la línea JSONL original. No modifica la muestra ni el manifiesto.

## Revisar y auditar

Cada respuesta en \`reviews.jsonl\` requiere \`reviewItemId\`, idioma, variante, recursos/hashes, una referencia opaca del revisor, referencias verificables de competencia y evidencia, fecha UTC, \`independenceDeclaration: true\` y decisión \`accept\`, \`revise\` o \`reject\`.

\`revise\` aporta \`suggestedText\` o \`suggestedNoteEs\` junto con una razón. Las sugerencias no modifican el original. Dos revisiones deben ser independientes; los desacuerdos requieren una tercera persona distinta. El consenso y la adjudicación quedan pendientes de aceptación explícita del proyecto.

\`\`\`bash
npm run audit:orthography-reviews --prefix 1 -- --reviews data/own-language-packs/reviews/orthography-review-kit-v0.1.0/reviews.jsonl
\`\`\`

Añade \`--adjudications\` para auditar resoluciones de terceros. El auditor no cambia \`reviewStatus\`, no aprueba gold y no integra muestras en producción.

## Puertas y límites

- Las muestras actuales son originales asistidas por IA, no corpus empírico ni gold.
- Las referencias opacas no sustituyen la comprobación externa de competencia de cada persona.
- Ningún recurso se descarga ni se importa desde terceros.
- La revisión de ortografía no equivale a aceptación funcional completa de un idioma ni modifica DATA-30/RUNTIME-30.
- Los paquetes solo pueden avanzar tras revisión humana y aceptación expresa del proyecto.

## Pruebas

\`\`\`bash
npm run verify:orthography-review-intake --prefix 1
\`\`\`
