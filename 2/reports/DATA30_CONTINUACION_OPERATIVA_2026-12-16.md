# DATA-30 — continuación operativa y estado verificable (2026-12-16)

## Alcance y regla de repositorio

Todo cambio persistente de esta tanda queda dentro de `2/`. No se modifica `1/`, `3/` ni configuración raíz. La carpeta `2/` es el alcance de implementación solicitado.

## Cambios de código ya presentes en `main`

- `2/tests/neural-subword-language-model.test.mjs`: el fixture de tokenizador usa vocabulario 300, respetando el mínimo necesario para reservar 256 bytes UTF-8 y tokens especiales.
- El mismo test eleva el fixture de muestras de 8 a 128 para satisfacer el mínimo real de 100 muestras del entrenador; conserva el control que rechaza fuentes sin admisión cuando se exige balanceo por familias.
- `2/tests/train-data30-neural-motor.test.mjs`: incorpora una ablación de contexto 4 frente a 8 con idénticos documentos, particiones, semilla, muestras y épocas; exige el mismo holdout de 30 idiomas y 97 variantes y registra los retrocesos por grupo.
- La limpieza temporal del nuevo candidato elimina también su directorio privado de salida.

## Evidencia experimental disponible

En la comparación anterior de presupuesto del motor subléxico, el candidato consumió aproximadamente el doble de muestras (1.920 → 3.840) y una época adicional. En el mismo holdout, bits/byte pasó de 5,4131 a 4,8531. Mejoró 27/30 idiomas y 83/97 variantes, pero retrocedió en 3 idiomas y 14 variantes; los retrocesos más visibles incluyeron tailandés y grupos de urdu/japonés/chino.

Interpretación: la media global mejoró, pero el cambio no es robusto en todas las lenguas y variantes. No se cambia el presupuesto predeterminado basándose solo en la media. La ablación de contexto 8 está implementada en el test, pero no se afirma aquí que haya sido ejecutada ni que haya mejorado resultados.

## Integridad y fuentes

- MOT v1.11 está registrada como CC BY 4.0 y el adaptador verifica release fijada, SHA-256 de nueve paquetes, tipo article, idioma de origen, URL HTTPS, deduplicación y separación train-only.
- La ruta MOT produce un corpus preparado privado y el entrenador solo lo admite tras superar los gates actuales; la adquisición/auditoría por sí sola no equivale a entrenamiento.
- Common Voice no se usa como fuente básica de esta ruta porque el importador disponible requiere `MDC_API_KEY`; no se incorpora dependencia de secretos.
- Los recibos distinguen documentos preparados, admitidos y muestras realmente consumidas por el optimizador. No convertir conteos de adquisición en métricas de aprendizaje.

## Validación CI comprobada

- El workflow de integración del commit `1091c555` terminó correctamente: compilación de las áreas, suite unitaria de `2/`, auditorías del corpus original, integración 2→3 e integración entre áreas.
- La ejecución de COMPRENSIÓN-30 Wikisource en ese mismo corte quedó `skipped`; no se atribuye entrenamiento MOT a ese run.
- La suite de `2/` pasó después de corregir los dos fixtures incompatibles con los contratos actuales del tokenizador y del muestreador.
- No se presenta la validación débil/autogenerada como evaluación humana gold ni como prueba de comprensión general.

## Bloqueos y siguientes acciones de máximo impacto

1. Ejecutar la ablación BPE contexto 4/8 en un runner con Node 22, dependencias de `2/` y `3/`, conservando los mismos splits y publicando solo métricas agregadas.
2. Investigar y reducir las regresiones de tailandés, urdu, japonés y variantes chinas con muestreo por locale y evaluación de holdout sin usar test para seleccionar hiperparámetros.
3. Ejecutar MOT con opt-in explícito en un runner con espacio temporal suficiente para los nueve archivos; registrar por idioma documentos preparados, deduplicados, admitidos y muestras consumidas por cada optimizador.
4. Repetir la comparación independiente en 30 idiomas y 97 variantes; no declarar DATA-30 terminado hasta que existan métricas de cobertura y calidad por grupo, generación comprobada y entrenamiento reproducible.

## Estado honesto

Hay un motor autoregresivo propio y un entrenador subléxico implementados, con entrenamiento A/B medido en el corpus disponible. No está demostrado todavía que el sistema comprenda ni genere con calidad suficiente en los 30 idiomas y 97 variantes. DATA-30 sigue abierto: la principal brecha es cobertura/calidad desigual y evidencia de generalización por variante, no la ausencia total de arquitectura o de pipeline.
