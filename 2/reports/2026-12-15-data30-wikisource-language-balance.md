# DATA-30 — auditoría de equilibrio de Wikisource

Fecha: 2026-12-15

## Cambio implementado

Se añade `scripts/audit-wikisource-manifest-balance.mjs` para medir el reparto real de páginas fijadas por idioma base en el manifiesto aprobado. El auditor valida idioma, tag base explícito, edición, pageId/revisionId y estado de revisión asistida por IA. Emite un JSON agregado sin texto fuente.

## Qué mide y qué no

- Cuenta páginas fijadas por cada uno de los 30 idiomas base.
- Señala idiomas ausentes y por debajo del mínimo operativo de dos páginas.
- Calcula mínimo, mediana, máximo y relación máximo/mínimo para exponer concentración.
- No deduce 97 variantes regionales a partir de los 30 idiomas base.
- No afirma que los datos hayan sido consumidos por el optimizador, ni concede autorización adicional de entrenamiento ni certificación jurídica independiente.

## Línea base comprobada en el manifiesto actual

El manifiesto `2026-12-14-multilingual-wikisource-47-pages-30-languages-36-works` contiene 47 páginas y representa los 30 idiomas base. Sin embargo, la distribución es desigual: bengalí tiene 11 páginas; checo, hebreo, japonés, tamil, tailandés, ucraniano y chino tienen 2 cada uno; los otros 22 idiomas tienen una página cada uno. Por tanto, 29 de 30 idiomas quedan por debajo del mínimo operativo de dos páginas (la excepción es bengalí). Esta medición es de páginas del manifiesto, no de obras independientes ni de muestras consumidas.

## Ejecución

```bash
npm --prefix 2 run audit:wikisource-manifest-balance
# Alternativa: node 2/scripts/audit-wikisource-manifest-balance.mjs
```

Salida predeterminada: `2/reports/wikisource-manifest-language-balance.json`.

## Próximo trabajo

Priorizar la adquisición de páginas adicionales en los 29 idiomas con menos de dos páginas, con revisión de obra, edición, licencia de transcripción y pins exactos antes de incluir texto. Mantener separadas las métricas de adquisición, preparación y consumo real en entrenamiento.

## Endurecimiento del manifiesto — 2026-12-15

- Commit de implementación: `20bde24b8c0b3fdb510e1a1e3ab4fef136a29e0b`.
- Commit de regresión: `ea5bcae68d29dfa87ad82bdb6d40a2ed9c8260a0`.
- El auditor ahora rechaza pins duplicados de página (`sourceEdition/pageId`) y de revisión (`sourceEdition/revisionId`). Esto evita que repetir una misma página infle artificialmente los conteos de cobertura por idioma.
- El informe agrega `uniquePinnedPageCount` y `uniquePinnedRevisionCount`, con la misma cardinalidad que el conjunto validado.
- Se añadió una prueba que verifica el rechazo de ambos tipos de duplicado.
- Validación CI: [Area 2-3 narrative integration #49516845876](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49516845876) y [Cross-area contract integration #49516845903](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49516845903) están `pending` y aún sin jobs asignados al momento de esta anotación. Por tanto, el cambio está implementado pero no se declara aprobado hasta que termine CI.

El cambio endurece integridad y calidad del manifiesto; no añade páginas ni aumenta corpus. La ejecución multifuente [#49513719300](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49513719300) permanece activa en adquisición Wikisource; entrenamiento conjunto y verificación held-out siguen pendientes.