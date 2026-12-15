# DATA-30 — prueba de capacidad del muestreador en 30 idiomas

Fecha: 2026-12-15  
Rama: `data30/resumable-owned-neural-motor-20261215`

## Cambio implementado

Se añadió a `2/tests/neural-character-language-model.test.mjs` una prueba de regresión para la estrategia de muestreo `round-robin-by-base-language-family-weighted-1-to-9-v7`.

La prueba construye fixtures de prueba para los 30 idiomas base. Veintinueve idiomas tienen una capacidad de 30 muestras y el idioma tamil tiene una capacidad explícitamente limitada a 7. Con un presupuesto máximo de 900, el resultado esperado es 877 muestras: 30 por cada uno de los primeros 29 idiomas y 7 para tamil.

La prueba exige:
- presencia de los 30 idiomas en el recibo del optimizador;
- uso de toda la capacidad disponible de cada idioma sin truncar todos al mínimo del idioma más escaso;
- respeto del límite por idioma;
- consistencia de los diagnósticos de muestreo.

## Qué demuestra y qué no

Esto es una prueba unitaria con fixtures sintéticos de test. Verifica la política de selección del muestreador; no añade corpus externo, no demuestra cobertura lingüística real, no equivale a 30 idiomas entrenados con datos externos y no mide una mejora de calidad. La cobertura de corpus y el consumo efectivo siguen requiriendo recibos de adquisición y entrenamiento.

## Validación

Commit de la prueba: `b82679e6938b4e6f8644ac93b0c36009a2b7a82f`. La validación automatizada de este commit queda pendiente hasta que GitHub Actions termine. No se marca como aprobada antes de consultar sus ejecuciones.
