# DATA-184 — perfiles de ejecución ampliables del motor neuronal DATA-30

**Fecha:** 15 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Rama:** `main`  
**Alcance:** entrenamiento reproducible del corpus original asistido por IA; 30 idiomas base y 97 tags exactos.

## Cambio implementado

El ejecutor `scripts/train-data30-neural-motor.mjs` acepta ahora presupuestos de entrenamiento configurables mediante variables de entorno validadas. Los valores se registran en `report.json` dentro de `trainingConfiguration`, por lo que una ejecución puede compararse con otra sin inferir sus hiperparámetros.

Variables disponibles:

| Variable | Predeterminado | Rango admitido |
|---|---:|---:|
| `DATA30_TRAINING_EPOCHS` | 3 | 1–4 |
| `DATA30_MAX_TRAINING_SAMPLES` | 2.400 | 100–100.000 |
| `DATA30_PER_DOCUMENT_LIMIT` | 20 | 1–1.000 |
| `DATA30_PER_LOCALE_SAMPLE_LIMIT` | 32 | 1–1.000 |
| `DATA30_PER_LANGUAGE_SAMPLE_LIMIT` | 120 | 1–10.000 |
| `DATA30_EMBEDDING_SIZE` | 8 | 4–32 |
| `DATA30_HIDDEN_SIZE` | 16 | 8–64 |
| `DATA30_CONTEXT_LENGTH` | 4 | 2–8 |

Si una variable está mal formada o fuera de rango, el proceso falla de forma explícita antes de iniciar el entrenamiento. Las opciones pasadas por `trainingOptions` desde una integración programática prevalecen sobre los valores del entorno.

## Ejecución sugerida de ampliación

En un equipo con memoria y CPU suficientes, ejecutar desde la raíz del repositorio:

```bash
DATA30_TRAINING_EPOCHS=4 \
DATA30_MAX_TRAINING_SAMPLES=12000 \
DATA30_PER_DOCUMENT_LIMIT=48 \
DATA30_PER_LOCALE_SAMPLE_LIMIT=96 \
DATA30_PER_LANGUAGE_SAMPLE_LIMIT=400 \
DATA30_EMBEDDING_SIZE=24 \
DATA30_HIDDEN_SIZE=48 \
DATA30_CONTEXT_LENGTH=8 \
npm --prefix 2 run train:data30-neural-motor
```

En PowerShell, asignar esas variables con `$env:NOMBRE="valor"` antes de ejecutar el comando npm.

El entrenamiento conserva los checkpoints privados por época y reanuda desde el último checkpoint válido en el directorio privado del usuario. No guardar artefactos neuronales ni texto fuente en Git. Para comparar configuraciones distintas, usar directorios de artefactos separados y conservar los informes agregados de cada ejecución.

## Reutilización del preprocesamiento

El entrenador subléxico codifica una sola vez el split `train` con el tokenizador BPE y comparte el resultado validado entre MLP y Transformer. Ambos entrenadores comprueban que el cache corresponde a los documentos originales antes de consumirlo. El informe incorpora `tokenizationReuse` con el total de documentos/tokens codificados, dos consumidores y la confirmación de que el texto fuente no se persiste en ese bloque. La selección de muestras, los pesos iniciales, el orden de optimización y las particiones no cambian por esta optimización.

## Qué mide y qué no mide

- El informe registra los documentos de origen, las particiones train/validation/test, la configuración real, las métricas del MLP y Transformer, y los resultados desglosados por idioma y variante.
- La evaluación test permanece separada del entrenamiento y de la validación.
- La generación smoke test verifica el recorrido de inferencia; no demuestra calidad, fluidez ni comprensión.
- El corpus de este ejecutor es original del proyecto y asistido por IA, no autoría humana ni gold.
- Una ejecución exitosa no certifica dominio lingüístico nativo, cobertura semántica completa ni aceptación de producto.

## Validación

La prueba `tests/train-data30-neural-motor.test.mjs` comprueba que el informe conserva los valores predeterminados, la cobertura declarada 30/97, las métricas held-out, la generación smoke test y la reanudación desde checkpoints. La ejecución de CI de este commit debe consultarse antes de declarar la prueba aprobada; este documento no anticipa un resultado de CI.

## Siguiente tanda de máximo impacto

1. Ejecutar el perfil ampliado en un runner con recursos suficientes y conservar los informes agregados.
2. Comparar bits por byte, perplexity y exactitud por idioma/variante frente al baseline, sin mezclar particiones.
3. Identificar los idiomas con peor disponibilidad de muestras y aumentar su corpus autorizado antes de elevar globalmente el presupuesto.
4. Añadir fuentes externas solo después de verificar licencia, release, locale, hash y manifiesto exactos; mantenerlas separadas del corpus original propio.
