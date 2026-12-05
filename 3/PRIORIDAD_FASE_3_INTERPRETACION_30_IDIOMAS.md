# Carpeta 3 — Desarrollo real de comprensión lingüística en los 30 idiomas

> **MODO OBLIGATORIO: DESARROLLO SIMULTÁNEO.** COMPRENSIÓN-30 se implementa y prueba en paralelo con RUNTIME-30 y DATA-30. No espera a que esas áreas terminen. Usa contratos y textos propios/sintéticos claramente identificados para avanzar en módulos independientes; integra datos y snapshots reales progresivamente. Las puertas de las tres áreas regulan aceptación e integración dependiente, no el inicio del desarrollo.

Esta carpeta desarrolla de forma práctica y verificable las cinco capacidades obligatorias:

1. **Comprensión morfológica y sintáctica completa.**
2. **Interpretación de significados según el contexto.**
3. **Relaciones gramaticales y semánticas.**
4. **Ambigüedad, expresiones idiomáticas, pragmática y matices culturales.**
5. **Validación lingüística independiente por hablantes competentes.**

Estas capacidades son el trabajo prioritario activo, no una descripción de capacidades ya terminadas. El estado actual es parcial: existen analizadores de indicios y una primera ruta candidata morfosintáctica/contextual; no existe todavía comprensión completa validada en los 30 idiomas. La aceptación permanece en 0/30 idiomas y 0/97 variantes.

## Implementación práctica actual

- `src/multilingual-pragmatic-figurative-candidate-analysis.ts`: 240 borradores (actos de habla, registro y figuras) y aplicación de patrones a textos objetivo distintos; dos revisores competentes exigidos.
- `src/multilingual-contextual-lexical-sense-analysis.ts`: 180 entradas contextuales y 60 ejemplos de polisemia; compara evidencia normalizada, conserva empate y se abstiene si no hay señal suficiente.
- `src/multilingual-lexical-relation-candidate-analysis.ts`: 60 pares de sinonimia aproximada y 60 de antonimia/conversión; ambos miembros deben aparecer en el texto para crear un candidato.
- `src/multilingual-comprehension-candidate-pipeline.ts`: entrada unificada para ejecutar los cuatro módulos sobre un único snapshot y reunir cobertura, candidatos y revisión pendiente; no transforma evidencia en conocimiento aprobado.
- CI Área 3 [#47451460645](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47451460645), SHA `78b28534`: **2.698/2.698 PASS**. La integración Runtime30→orquestador se encuentra añadida, pero el workflow global se canceló y el flujo Área2→Área3 aún está en curso.
- CI Área 3 más reciente [#47451460645](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47451460645), SHA `78b28534`: **2.698/2.698 pruebas PASS**; incluye el orquestador unificado. La integración global RUNTIME-30→tubería unificada está añadida, pero el workflow 1→2→3 se canceló y Área 2→3 sigue pendiente.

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
