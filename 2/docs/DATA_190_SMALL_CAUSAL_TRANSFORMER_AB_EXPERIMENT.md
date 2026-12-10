# DATA-190 — candidato Transformer pequeño frente al RNN de caracteres

**Fecha:** 2026-12-10  
**Área:** DATA-30 / arquitectura, entrenamiento y evaluación  
**Estado:** implementación experimental en rama; ejecución comparativa CI pendiente.

## Arquitectura añadida

Se implementó un candidato autoregresivo pequeño, sin dependencias externas:
- Una capa de autoatención causal de una cabeza.
- Embeddings de caracteres Unicode y posiciones aprendidas.
- Proyecciones Q/K/V con escalado por raíz de la dimensión.
- Conexión residual y bloque feed-forward ReLU con segunda conexión residual.
- Proyección softmax para predecir el siguiente carácter.
- Retropropagación explícita, inicialización determinista y clipping de gradiente.

Es una variante Transformer-lite de una cabeza, no un Transformer grande ni una implementación multi-cabeza completa. No se ha añadido una dependencia de framework ni se ha sustituido el RNN.

## Comparación controlada

El candidato recibe exactamente:
- El mismo vocabulario Unicode del RNN seleccionado.
- Los mismos ejemplos de entrenamiento, con igualdad comprobada por idioma, variante y fuente.
- Las mismas particiones train/calibration/test, semilla y número de épocas.
- La misma longitud de contexto seleccionada por calibración para el RNN.

Configuración experimental: dimensión 16, feed-forward 32, dos épocas y tasa de aprendizaje 0,004. Se registran parámetros, pérdida por época, pérdida/perplejidad/precisión de siguiente carácter, resultados por 30 idiomas y 97 variantes, y generación en los 30 idiomas.

La calibración se reporta por separado. El test se evalúa una sola vez para la comparación predefinida; nunca se usa para seleccionar hiperparámetros. El RNN Unicode sigue siendo el modelo de referencia y el único checkpoint publicado por el smoke.

## Pruebas añadidas

- Entrenamiento determinista con semilla fija.
- Métricas finitas y evaluación de siguiente carácter.
- Generación reproducible.
- Rechazo de muestras insuficientes o contextos incompatibles.
- Verificación de muestras por locale y fuente.

Prueba focal:
`node --test tests/neural-character-transformer.test.mjs`

Suite completa:
`npm --prefix 2 test`

## Microprueba local del núcleo

Se ejecutó el núcleo de entrenamiento en Node con un patrón sintético repetitivo (240 muestras, dimensión 16, feed-forward 32, contexto 4, dos épocas, tasa 0,004 y semilla fija):
- Pérdida media de entrenamiento: 1,5251 → 0,7173.
- Evaluación sobre las mismas 240 muestras: cross-entropy 0,3964, perplejidad 1,4864 y precisión de siguiente carácter 100 %.
- La generación fue reproducible con semilla fija.

Esto verifica que el bloque puede actualizar parámetros, reducir pérdida en un patrón simple y ejecutar inferencia determinista. **No es una evaluación del corpus DATA-30 ni evidencia de mejora multilingüe**; la comparación real por idioma/variante sigue pendiente.

## Criterio de aceptación

No se declarará que el Transformer mejora al RNN por el hecho de compilar o generar texto. Solo será candidato a reemplazo si supera al RNN en calibración y mantiene una mejora reproducible en test, por idioma y variante, sin empeorar los locales de menor cobertura. Hasta entonces permanece experimental y no se conserva como mejor checkpoint.
