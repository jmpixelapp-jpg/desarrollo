# Revisión lingüística y formal de derechos — puntuación y tipografía

**Estado:** kit de recepción preparado; no acredita revisiones recibidas, derechos confirmados ni muestras aprobadas. Los recursos se leen únicamente desde los 30 paquetes propios del proyecto.

## Dos carriles de revisión separados

Cada muestra requiere dos evaluaciones lingüísticas independientes y, en un carril distinto, dos confirmaciones formales de derechos/procedencia. Una aprobación lingüística no acredita derechos; una confirmación de derechos no valida el uso lingüístico.

## Crear el kit

\`\`\`bash
npm run create:punctuation-review-kit --prefix 1
\`\`\`

El comando valida manifiestos, SHA-256, seis tipos de muestra, puntos de código y metadatos. Crea plantillas bajo \`1/data/own-language-packs/reviews/punctuation-review-kit-v0.1.0/\`. Cada fila se vincula al hash del recurso y al hash de la línea fuente. No modifica JSONL ni manifiestos.

## Entregar respuestas

Las revisiones lingüísticas van en \`reviews.jsonl\`, con decisiones \`accept\`, \`revise\` o \`reject\`, dos personas independientes, evidencia de competencia y el texto original intacto. Las sugerencias son propuestas, no modificaciones.

Las confirmaciones de derechos van en otro archivo, \`rights-reviews.jsonl\`, con decisión \`confirm\` o \`reject\`, dos personas independientes, referencia de autoridad y evidencia documental.

\`\`\`bash
npm run audit:punctuation-reviews --prefix 1 -- --reviews data/own-language-packs/reviews/punctuation-review-kit-v0.1.0/reviews.jsonl --rights-reviews data/own-language-packs/reviews/punctuation-review-kit-v0.1.0/rights-reviews.jsonl
\`\`\`

Un desacuerdo en cualquiera de los dos carriles queda marcado para adjudicación; no se convierte en aprobación. La herramienta no actualiza \`reviewStatus\`, \`rightsReviewStatus\`, los manifiestos ni el runtime.

## Cobertura dinámica por idioma

El informe de auditoría devuelve `coverageByLanguage` con los espacios de revisión realmente recibidos para cada idioma. La pista lingüística y la confirmación de derechos muestran por separado espacios cubiertos, espacios pendientes, muestras incompletas, consensos, revisiones correctivas, rechazos y desacuerdos. Esto evita que un kit de plantillas vacío se confunda con revisiones recibidas. Un consenso sigue esperando la aceptación expresa del proyecto.

## Puertas que permanecen cerradas

- Los consensos requieren aceptación explícita posterior del proyecto.
- La herramienta registra referencias; no verifica por sí sola la identidad, competencia o autoridad de las personas.
- Las muestras siguen siendo ejemplos originales pendientes, no corpus empírico ni gold.
- No se descargan ni incorporan materiales de terceros.
- No aumenta por sí sola DATA-30, RUNTIME-30 ni la aceptación de 30 idiomas.

## Pruebas

\`\`\`bash
npm run verify:punctuation-review-intake --prefix 1
\`\`\`
