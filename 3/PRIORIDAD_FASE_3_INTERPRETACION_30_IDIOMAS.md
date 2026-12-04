# Carpeta 3 — Desarrollo real de comprensión lingüística en los 30 idiomas

Esta carpeta desarrolla de forma práctica y verificable las cinco capacidades obligatorias:

1. **Comprensión morfológica y sintáctica completa.**
2. **Interpretación de significados según el contexto.**
3. **Relaciones gramaticales y semánticas.**
4. **Ambigüedad, expresiones idiomáticas, pragmática y matices culturales.**
5. **Validación lingüística independiente por hablantes competentes.**

Estas capacidades son el trabajo prioritario activo, no una descripción de capacidades ya terminadas. El estado actual es parcial: existen analizadores de indicios y una primera ruta candidata morfosintáctica/contextual; no existe todavía comprensión completa validada en los 30 idiomas. La aceptación permanece en 0/30 idiomas y 0/97 variantes.

## Implementación práctica actual

- `src/multilingual-morphosyntax-candidate-analysis.ts`: candidatos morfológicos, anotaciones sintácticas exactas, indicios contextuales, ambigüedades y tareas para revisión nativa doble.
- `tests/multilingual-morphosyntax-candidate-analysis.test.mjs`: pruebas del registro propio de 120 borradores, dos morfológicos y dos sintácticos por idioma.
- Los borradores están `pending`, `not-gold` y `packageIntegration: false`; no se habilitan como conocimiento del producto.

## Orden obligatorio

1. Implementar morfología productiva y sintaxis contextual de cada lengua.
2. Resolver significado, alcance y relaciones gramaticales/semánticas con evidencia.
3. Desarrollar ambigüedad, modismos, fraseología, pragmática y variantes culturales.
4. Ejecutar revisión por dos hablantes competentes independientes y adjudicar todo desacuerdo.
5. Medir por idioma y fenómeno con gold reservado; abstenerse cuando falte evidencia.

El plan detallado, límites, pruebas y criterios de aceptación están en [DESARROLLO_REAL_COMPRENSION_LINGUISTICA_30_IDIOMAS.md](DESARROLLO_REAL_COMPRENSION_LINGUISTICA_30_IDIOMAS.md).

**Criterio de cierre:** no marcar una lengua como comprendida por un catálogo, scanner, paquete léxico, traducción, fixture o compilación. Se requiere calidad lingüística demostrada y validación humana independiente por variante.
