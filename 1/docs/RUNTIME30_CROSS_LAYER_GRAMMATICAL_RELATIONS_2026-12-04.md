# RUNTIME-30 — reconciliación gramatical entre morfología y sintaxis

**Fecha:** 2026-12-04  
**Frente:** relaciones gramaticales verificables  
**Estado del cambio:** implementado en código; pendiente de compilación/CI del commit que lo incorpore.

## Qué se incorpora

Se añade \`reconcileLanguageMorphosyntax\` para cruzar dos evidencias del runtime sobre la misma oración y los mismos offsets UTF-16:

1. La anotación sintáctica exacta aporta tokens, categorías UPOS y arcos de dependencia revisados.
2. El análisis morfológico aporta formas superficiales, lemas, categorías UPOS y todas las lecturas aprobadas.
3. La reconciliación alinea tokens solo cuando coinciden el texto y el span absoluto.
4. Cada extremo de una dependencia queda como \`consistent\`, \`ambiguous\`, \`conflict\` o \`unverified\`. El nodo raíz sintáctico se conserva como raíz y no necesita una forma morfológica.
5. La relación original (por ejemplo, \`nsubj\`, \`obj\` o \`root\`) se conserva; el runtime no la inventa ni la reescribe.

El perfil integrado se expone como \`grammaticalRelationProfiles\` desde \`processLanguageDocument\`. El cambio versiona la respuesta pública del runtime a schema \`1.3.0\` y engine \`0.6.21\`.

## Cómo se evita inventar comprensión

- Si falta un recurso morfológico aprobado, los extremos quedan \`unverified\` y el perfil es parcial.
- Si una forma tiene varias lecturas, todas se preservan. Si unas coinciden con UPOS sintáctico y otras no, la evidencia queda ambigua.
- Si ninguna lectura coincide, se registra conflicto; no se “corrige” la anotación.
- Si existen dos análisis sintácticos para la misma oración, ambos permanecen separados y el resultado no se promueve a completo.
- Una oración sin plantilla sintáctica coincidente queda como no disponible, no como un análisis vacío exitoso.

## Alcance y límites

Esta entrega implementa una comprobación de coherencia gramatical en el cruce de UPOS y dependencias. No constituye un parser productivo, no generaliza a oraciones ausentes del paquete y no resuelve por sí sola concordancia, roles semánticos, causalidad, significado contextual, idiomatismos, pragmática o matices culturales. Tampoco convierte borradores de IA en recursos aprobados: siguen siendo obligatorios los derechos, la revisión lingüística independiente y la adjudicación.

## Pruebas añadidas

La suite \`tests/language-morphosyntax-relations.test.mjs\` cubre:

- coincidencia exacta de UPOS y conservación de etiquetas de dependencia;
- contradicción morfología/sintaxis;
- homografía y preservación de análisis morfológicos alternativos;
- falta de recurso y abstención explícita;
- ambigüedad sintáctica sin colapsar candidatos;
- oración sin anotación sintáctica coincidente;
- referencias de dependencias y spans de fuente inválidos.

La suite focalizada se incorpora a \`npm run verify:runtime-30\`. La aceptación de compilación, regresión y CI queda ligada al SHA del commit que integre estos cambios; esta ficha no declara esas pruebas aprobadas antes de ejecutarlas.
