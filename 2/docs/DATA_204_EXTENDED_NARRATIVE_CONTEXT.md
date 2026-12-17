# DATA-204 — Ventana neuronal ampliada para contexto narrativo

**Estado:** implementación y prueba unitaria incorporadas; CI del commit actual pendiente.
**Alcance:** Área 2, sin modificar las carpetas 1/ ni 3/.

## Cambio arquitectónico

Los entrenadores nativos de modelo subléxico y Transformer aceptaban ventanas de contexto de solo 2 a 8 tokens. Ese límite impedía incluso probar con un historial inmediato de varias oraciones. El límite validado se amplió a 64 tokens y el entrenador DATA-30 permite configurar `DATA30_CONTEXT_LENGTH` dentro de ese rango.

No se cambió el valor predeterminado (4 tokens), ni se afirma que una ventana más larga mejore por sí sola la comprensión. La ampliación habilita experimentos controlados sin alterar automáticamente el baseline existente.

## Prueba incorporada

La prueba unitaria prepara dos documentos de entrenamiento en español e inglés, entrena ambas arquitecturas durante una época con 16 tokens de contexto y comprueba:
- que MLP y Transformer conservan contextLength=16;
- que ambos consumen 200 muestras;
- que ambas ejecuciones completan una época;
- que el Transformer puede generar una salida condicionada por un prompt.

Es una prueba de capacidad del código y de ejecución local dentro de la suite; no es una evaluación independiente de comprensión, no utiliza un corpus gold y no mide mejora semántica.

## Experimento de aprendizaje que queda habilitado

La prueba pareada de entrenamiento DATA-30 se amplió para comparar el baseline de 4 tokens con un candidato de 16 tokens, manteniendo corpus, tokenizer, semilla, presupuesto de muestras, épocas y partición test. El CI emitirá loss/bits por byte, idiomas y variantes mejorados/regresados; el resultado del experimento aún no está disponible para este commit. Los checkpoints se mantienen separados por configuración. Comparaciones adicionales 8/32/64 y tareas narrativas de memoria/correlación distante siguen pendientes.

La arquitectura Transformer actual sigue siendo un bloque de atención de una cabeza, no un modelo de memoria narrativa persistente. Para historias más largas que 64 tokens se requiere una arquitectura de memoria/segmentación validada, no afirmar que esta ventana cubre una novela completa.

## Evidencia

El código de entrenamiento usa el corpus original del proyecto y permite las fuentes externas solo bajo sus manifiestos y controles de derechos existentes. Esta modificación no incorpora textos nuevos, no altera la cantidad de documentos, no consume el feed DATA-201 y no ejecuta un entrenamiento del corpus de producción. No se ha generado checkpoint nuevo por este cambio.
