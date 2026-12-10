# DATA-30 — corrección rápida de CI y equilibrio jerárquico del tokenizador (2026-12-10)

## Diagnóstico y corrección

La ejecución `DATA-30 autoregressive neural LM smoke training` del commit `d2b6534` falló en el paso de verificación del informe, no en el entrenamiento: el workflow de carpeta 2 exige exactamente dos candidatos y se había añadido un tercero experimental. La tercera configuración había quedado rechazada por la compuerta de robustez (72/97 variantes con regresión), por lo que se retiró en lugar de ampliar el contrato de CI sin necesidad.

El entrenador conserva dos candidatos: la referencia y `lower-rate-third-epoch-v0.4`, que mantiene vocabulario 2048 y contexto 8, reduce la tasa de aprendizaje a 0,025 y añade una tercera época. Así se prueba una mejora de optimización sin aumentar el modelo ni cambiar la representación. La selección sigue aplicando la compuerta de no regresión por variante y mantiene la referencia si el alternativo no es elegible.

## Corrección del equilibrio del tokenizador

Se detectó una segunda debilidad: limitar a 48 documentos por etiqueta exacta daba más presupuesto a idiomas que tienen más variantes declaradas. Se sustituyó por una selección jerárquica y determinista:

1. Agrupa por idioma base.
2. Da un máximo idéntico de 48 documentos a cada idioma base.
3. Dentro de cada idioma recorre sus variantes exactas en round-robin.
4. Nunca infiere variantes regionales a partir de un texto base; conserva la etiqueta de origen.

Se añadió una prueba que comprueba igualdad de presupuesto entre idiomas y reparto equitativo entre variantes disponibles. El tokenizador sigue entrenándose solo con particiones train y se evalúa separadamente en calibración y test.

## Ejecuciones

- El run fallido anterior fue `48447524951`; su error era el contrato de conteo de candidatos.
- El smoke de la versión con dos candidatos y tokenizador jerárquico se lanzó en el run `48447896860` y terminó correctamente. El informe registró cross-entropy de test 4,41637, perplejidad 82,7954 y precisión 12,28% para la referencia; el candidato alternativo anterior fue rechazado por la compuerta.
- El nuevo experimento de menor tasa y tercera época quedó validado en [run 48448141482](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48448141482): el candidato fue rechazado. En calibración, 41/97 variantes empeoraron más de 0,02 y la regresión máxima fue 0,3951; la referencia permaneció seleccionada. En test, el candidato mejoró la macro cross-entropy por variante (4,37588 frente a 4,38579) y precisión macro por variante (17,27% frente a 12,37%), pero empeoró la cross-entropy global (4,43861 frente a 4,41637). Este contraste confirma que el criterio por variante debe mantenerse y que aún falta calibrar mejor los candidatos sin usar test para seleccionar.
- El pipeline externo Tatoeba CC0 + Wikisource se lanzó en el run `48447896896`.
- La integración general de carpeta 2 se lanzó en el run `48447916122`.

Resultados confirmados posteriormente:

- Smoke DATA-77 del commit `d2f24de`: éxito; 30/30 generaciones y cobertura de evaluación 30 idiomas/97 variantes.
- Integración de carpeta 2/3 del commit `3fd3214`: éxito; 3.060 pruebas de carpeta 2, 1.435 pruebas de tokenizer y 19 pruebas de integración, todas con 0 fallos.
- La prueba nueva de muestreo jerárquico por idioma/variante pasó.
- La adquisición pública MASSIVE 1.1 completó correctamente la descarga y preparación de 29 locales/28 idiomas; el entrenamiento auxiliar estaba en curso al actualizar este informe.
- El entrenamiento externo Tatoeba/Wikisource sigue en cola; no se cuenta como completado en esta ejecución.

## Restricciones y próximos pasos

- La ejecución smoke DATA-77 solo utiliza los escritos originales del proyecto; no es prueba de entrenamiento externo.
- El run Wikisource debe confirmar Tatoeba CC0 y las obras revisadas por derechos, solo para train.
- El tokenizador BPE-byte-fallback no se ha convertido todavía en el tokenizador del LM; hace falta entrenar un candidato que lo use y comparar pérdida, perplejidad, precisión y mínimos por idioma/variante bajo el mismo presupuesto.
- No se promueve el candidato de mayor promedio si degrada demasiadas variantes.
- La prueba de integración de otro branch puede incluir fallos de Área 3; no se modifican carpetas ni ramas de otros colaboradores desde esta tarea.
