# DATA-30 — entrenamiento neuronal ejecutado en CI (16 de diciembre de 2026)

## Evidencia de ejecución

- Workflow: [Area 2-3 narrative integration #49797689261](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49797689261).
- Commit probado: `ef26adf6e72e863f41f9ff0da8d59a3fb8d3cbc9`.
- Resultado del workflow: **success**.
- Job: `Verify Folder 2 producers and Folder 3 consumers`.
- Suite de Área 2: **1.616 pruebas aprobadas, 0 fallidas**.
- La prueba `DATA-30 standalone neural motor trains the owned original corpus across all 30 languages and 97 variants` ejecutó el entrenamiento completo, no solo una prueba de importación.
- Duración registrada para esa prueba: **33,09 s**.

## Datos realmente usados

| Partición | Documentos | Cobertura |
|---|---:|---|
| Entrenamiento | 1.164 | 30 idiomas / 97 variantes |
| Validación | 194 | 30 idiomas / 97 variantes |
| Prueba retenida | 582 | 30 idiomas / 97 variantes |

- Corpus: 1.940 escritos originales creados para el proyecto y clasificados como `assistant-generated-original-project-writing`.
- Estos documentos no son autoría humana ni corpus gold.
- Fuentes externas consumidas en esta ejecución: **ninguna**. La integración de IndicCorpV2 y Tatoeba en el código no equivale a una descarga o consumo efectivo en esta ejecución.

## Resultado del entrenamiento

La salida `DATA30_NEURAL_MOTOR_RUN` del job registra:

- Muestras del optimizador MLP: **1.920**.
- Muestras del Transformer causal subword: **1.920**.
- Bits por byte en prueba retenida: **5,5600068632**.
- Perplejidad retenida: **262,6345119762**.
- Evaluación: **30/30 idiomas y 97/97 variantes**.
- La prueba de entrenamiento terminó en estado correcto.

## Interpretación y límites

Esta ejecución demuestra que el motor neuronal independiente DATA-30 puede entrenarse y evaluarse dentro de CI con el corpus propio, sin depender del runtime de Área 3. La generación de texto por idioma sigue siendo una comprobación técnica de inferencia, no una certificación de fluidez ni de comprensión.

No se declara aquí una mejora pareada frente al informe del 15 de diciembre: el baseline anterior registró otra configuración de muestras/épocas y no se ha acreditado en este recibo una comparación con configuración idéntica y fingerprint retenido idéntico. Los valores de esta ejecución son una nueva referencia observada, no una prueba causal de mejora.

Los checkpoints de esta prueba se almacenaron en el directorio temporal de CI y se eliminaron al finalizar; no se conservó un checkpoint recuperable de esta ejecución. El comando de entrenamiento permite conservarlo en un directorio privado externo al repositorio mediante `DATA30_NEURAL_ARTIFACT_DIR`.

## Próximos pasos de máximo impacto

1. Ejecutar un par baseline/candidato con el mismo fingerprint de prueba retenida, mismos presupuestos y semilla; cambiar una sola variable de entrenamiento por experimento.
2. Ejecutar el entrenador con IndicCorpV2 y Tatoeba CC0 reales habilitados, después de verificar sus staging privados; exigir recibos de documentos admitidos y muestras consumidas por ambos optimizadores.
3. Conservar checkpoints privados fuera del repositorio y comparar métricas por idioma y variante, especialmente los grupos de menor volumen.
4. No contabilizar fuentes preparadas como entrenadas hasta que el recibo de optimización confirme muestras efectivas.

**Estado:** entrenamiento propio verificado en CI; entrenamiento con corpus externo real y mejora pareada todavía pendientes.
