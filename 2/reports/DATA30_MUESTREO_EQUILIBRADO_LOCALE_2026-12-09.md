# DATA-30 — equilibrio efectivo de muestras por idioma/variante (2026-12-09)

## Cambio aplicado en `2/`

Se corrigió el muestreo del modelo autoregresivo de caracteres para que el equilibrio por locale no dependa de que se agote el presupuesto global.

### Problema detectado

El generador de muestras agrupaba por `idioma/variante` y hacía round-robin solo cuando el total superaba `maxSamples`. Si el total quedaba por debajo del presupuesto, devolvía todas las muestras: una variante con más documentos o textos podía aportar muchas más actualizaciones al entrenamiento que otra.

### Solución

- Se agregó `perLocaleSampleLimit`, con valor predeterminado 128 muestras por par exacto idioma/variante.
- El límite se aplica incluso cuando el presupuesto global todavía tiene capacidad.
- Se conserva la selección round-robin determinista entre locales.
- La cuota también queda limitada por `floor(maxSamples / número de locales)`, para respetar el presupuesto global.
- El checkpoint registra `samplingStrategy` y `perLocaleSampleLimit`; el informe conserva la configuración seleccionada de cada candidato.
- Los documentos no se borran ni se alteran: el cambio afecta la selección de contextos de entrenamiento, no la adquisición ni las particiones train/calibration/test.

### Prueba automatizada añadida

`tests/neural-character-locale-sampling.test.mjs` crea diez locales sintéticos con volúmenes de documentos desiguales y un presupuesto global holgado. Con un límite de 12 muestras por locale, comprueba que el modelo utiliza 120 muestras y exactamente 12 por cada locale. La prueba también verifica que el checkpoint declara la estrategia y el límite usados.

La prueba quedó incorporada automáticamente al descubrimiento recursivo de `scripts/run-project-tests.mjs` por su sufijo `.test.mjs`.

### Configuración experimental

Los dos candidatos del entrenador autoregresivo fijan ahora `perLocaleSampleLimit: 128`, manteniendo sus demás hiperparámetros:
- `baseline-v0.2`: contexto 8.
- `expanded-vocabulary-context-v0.3`: contexto 12.

La selección del candidato continúa usando únicamente calibración macro promediada entre los 30 idiomas y 97 variantes; el conjunto test permanece reservado.

## Commits

- Sampler con techo por locale: [1f6688d](https://github.com/jmpixelapp-jpg/desarrollo/commit/1f6688d8c768c88e2ed50400a89d46f33c3cb346)
- Cuota fijada en ambos candidatos: [d001159](https://github.com/jmpixelapp-jpg/desarrollo/commit/d001159e65c4547fcbd18240720a7212c0e8fe01)
- Prueba de regresión: [e44fd02](https://github.com/jmpixelapp-jpg/desarrollo/commit/e44fd026f9182009add8caa4ebd812edafcef8a1)
- Metadatos de estrategia en el checkpoint: [dda54e2](https://github.com/jmpixelapp-jpg/desarrollo/commit/dda54e224688f808a26d94e346790c655b17164c)

## Estado de validación y límites

- **Código y prueba escritos en GitHub:** sí.
- **Ejecución local de la prueba en este entorno:** no disponible; la conexión de GitHub utilizada aquí permite leer/escribir archivos, pero no ejecutar `npm test` ni lanzar workflows.
- **Mejora de pérdida/perplejidad/precisión:** todavía no demostrada. Se necesita una ejecución del entrenamiento con recibo y comparación contra la referencia anterior.
- **Modelo Transformer:** ya existe como implementación experimental separada; aún no se ha integrado en esta comparación de candidatos ni se ha demostrado que supere al modelo de referencia.
- **Tokenización subléxica con respaldo byte/caracter:** pendiente; el LM actual sigue siendo de caracteres Unicode.
- **Comprensión narrativa:** este cambio no prueba comprensión de personajes, referencias, eventos ni causalidad.

## Próximo paso verificable

Ejecutar el workflow de entrenamiento DATA-30 y comparar el recibo nuevo con el anterior por idioma y variante: cross-entropy, perplejidad, precisión del siguiente carácter, tasa UNK, muestras por locale y pérdida por época. Rechazar el candidato si empeora materialmente algún locale de baja cobertura aunque mejore el promedio global.
