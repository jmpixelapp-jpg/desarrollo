# Revisión de puntuación para 67 variantes regionales y Hant

**Estado:** kit de recepción/auditoría; no acredita usos regionales normativos ni integración.

## Cobertura

- 372 muestras originales en 62 variantes regionales adicionales.
- 30 muestras tradicionales chinas independientes en cinco tags Hant.
- 402 muestras en 67 variantes y 30 idiomas base, seis tipos por variante.
- Tres carriles con dos personas independientes por muestra: nativo (804), especialista exacto de variante (804) y derechos (804). Total: 2.412 espacios.

El registro original declara que las 372 muestras regionales son líneas base compartidas y no demuestran por sí solas una diferencia editorial local. Los cinco tags Hant usan un conjunto separado; no reutilizan texto Hans.

## Crear y auditar

\`\`\`bash
npm run create:punctuation-variant-review-kit --prefix 1
npm run audit:punctuation-variant-reviews --prefix 1 -- --native-reviews data/own-language-packs/reviews/punctuation-variant-review-kit-v0.1.0/native-reviews.jsonl --variant-reviews data/own-language-packs/reviews/punctuation-variant-review-kit-v0.1.0/variant-reviews.jsonl --rights-reviews data/own-language-packs/reviews/punctuation-variant-review-kit-v0.1.0/rights-reviews.jsonl
\`\`\`

Cada revisión queda ligada al hash de su archivo y al de la línea exacta. Las decisiones no mutan las fuentes. El consenso no aprueba; los desacuerdos quedan marcados para adjudicación; los derechos se auditan en una pista separada.

## Límites

Los ejemplos siguen siendo borradores originales asistidos, no corpus empírico ni gold. Un tag regional no autoriza afirmar que una convención es exclusiva de ese lugar; la revisión debe aportar evidencia competente. No se usa material de terceros ni se actualiza runtime/manifiestos/paquetes.

## Pruebas

\`\`\`bash
npm run verify:punctuation-variant-review-intake --prefix 1
\`\`\`
