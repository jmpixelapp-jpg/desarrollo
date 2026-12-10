# DATA-30 — control reproducible de equilibrio y comparación neuronal

Fecha: 2026-12-10  
Ámbito: exclusivamente `2/`  
Estado: control añadido en rama de trabajo; pendiente de ejecución CI.

## Hallazgos verificados en el código de la carpeta 2

La carpeta ya contiene una ruta experimental de entrenamiento, no debe reconstruirse desde cero:

- `scripts/multilingual-subword-tokenizer.mjs`: BPE multilingüe basado en puntos de código, presupuesto de caracteres estratificado por escritura y respaldo UTF-8 de 256 bytes. La selección de documentos limita cada idioma base y alterna variantes exactas y fuentes.
- `scripts/neural-character-language-model.mjs`: modelo autoregresivo de caracteres de referencia, con muestreo por locale y métricas de evaluación.
- `scripts/neural-subword-language-model.mjs`: modelo BPE de referencia MLP y Transformer causal pequeño de un bloque/una cabeza.
- `scripts/train-neural-character-language-model.mjs`: entrenamiento, calibración y evaluación held-out del modelo de caracteres; compara BPE-MLP y Transformer con muestras compartidas, mide 30 idiomas y 97 tags y selecciona el candidato BPE por calibración, sin usar el test para elegir.
- `reports/`: informes agregados de adquisición y cobertura. La presencia de una fuente no equivale a descarga, uso en entrenamiento ni competencia lingüística.

## Control añadido

Se amplió `tests/multilingual-subword-tokenizer.test.mjs` con un escenario sintético de 30 idiomas y 97 variantes:

1. Construye exactamente 97 tags distribuidos entre 30 idiomas.
2. Introduce desequilibrio deliberado de volumen entre variantes y entre dos fuentes.
3. Comprueba el límite uniforme de 60 documentos por idioma base.
4. Comprueba que cada variante recibe su cuota round-robin (15 o 20 según tenga 4 o 3 variantes).
5. Comprueba que no desaparecen fuentes de los locales muestreados.
6. Comprueba determinismo con la misma entrada.

La prueba valida el mecanismo de selección de documentos para el tokenizador; no afirma que el modelo haya aprendido ni que la distribución real del corpus sea equilibrada.

## Ejecución reproducible

Desde `2/`:

```bash
node --test tests/multilingual-subword-tokenizer.test.mjs
node --test tests/neural-subword-language-model.test.mjs
node --test tests/neural-character-locale-sampling.test.mjs
npm run typecheck
```

Para la ejecución integral del entrenamiento, el pipeline existente requiere sus paquetes privados, manifiestos y rutas de artefactos de entrenamiento; no ejecutar con datos sintéticos como sustituto de corpus real. Mantener los datos externos en sus paquetes privados train-only, con licencia y procedencia verificadas. No publicar textos fuente, IDs privados ni checkpoints privados en informes públicos.

## Comparación y criterio de selección

La implementación actual compara BPE-MLP y Transformer usando el mismo presupuesto de muestras y las mismas particiones. El Transformer solo puede ser candidato seleccionado si:

- mejora el objetivo de calibración macro con igual peso por idioma y variante;
- la tasa de variantes con regresión superior a 0,02 no supera el 20 %;
- ninguna regresión individual supera 0,25;
- la media del decil de variantes más difícil no empeora más de 0,10;
- la cobertura de calibración alcanza los 30 idiomas y 97 variantes.

El checkpoint experimental seleccionado no es automáticamente de producción. El modelo de caracteres de referencia se conserva. La evaluación held-out se ejecuta después de seleccionar el candidato y no interviene en la selección.

## Límites conocidos y próximos pasos

- La prueba añadida aún necesita ejecutarse en CI; hasta entonces no se marca como aprobada.
- La cobertura externa documentada es de adquisición/candidatos y no demuestra por sí sola que los 97 tags tengan material externo de entrenamiento suficiente.
- La evaluación autoregresiva mide pérdida, perplejidad y exactitud del siguiente carácter/token; no demuestra comprensión de personajes, referencias, eventos o causalidad.
- La ruta de entrenamiento actual consume el corpus original dividido en train/calibration/test y puede incorporar paquetes externos con recibos y revisión de derechos. No mezclar corpus externo con el inventario de escritos originales del proyecto.
- El entrenamiento de 30/97, la adquisición adicional por idioma/variante, la inspección de calidad e integridad y la comparación de modelos deben continuar en paralelo.
- Antes de promover un modelo, registrar hashes, configuración, particiones, fuente/licencia, métricas macro y por grupo, regresiones y estado de validación.

## Registro de esta intervención

- Se creó una rama aislada para no escribir directamente sobre `main`.
- Se añadió una prueba de regresión para el equilibrio de selección del tokenizador en 30/97.
- No se modificó ninguna ruta fuera de `2/`.
- No se fusionó ningún cambio.
- Resultado de ejecución local: no disponible en esta sesión; queda pendiente el resultado de CI.


## DATA-187 — barrido de contexto 4/8 para BPE-MLP y Transformer

Se extendió la comparación experimental del entrenador a cuatro candidatos entrenados con el mismo conjunto de documentos y presupuesto de muestras:

| Candidato | Contexto | Arquitectura |
|---|---:|---|
| BPE-MLP base | 4 tokens | MLP autoregresivo |
| Transformer base | 4 tokens | atención causal pequeña |
| BPE-MLP extendido | 8 tokens | MLP autoregresivo |
| Transformer extendido | 8 tokens | atención causal pequeña |

Todos usan el mismo tokenizador, los mismos documentos de entrenamiento, el mismo presupuesto global, las mismas cuotas por locale y fuente y tres épocas. La selección compara únicamente calibración (macro con el mismo peso para cada idioma y para cada tag). Un candidato debe respetar el gate de regresión por variante frente a BPE-MLP/contexto 4: como máximo 20 % de tags empeoran más de 0,02, ninguna regresión individual excede 0,25 y el decil más difícil no empeora más de 0,10. El conjunto held-out no participa en la selección; se consulta después para informar generalización. Las cuatro métricas por 30 idiomas y 97 variantes quedan en el informe privado.

El checkpoint que supera la selección robusta se guarda como candidato BPE experimental. La referencia de caracteres y los modelos context4 se conservan. Ningún candidato se vuelve productivo por ganar este barrido: producción sigue false hasta validación adicional. Prueba de regresión: `tests/neural-subword-language-model.test.mjs`, que comprueba contexto 8 en MLP y Transformer con presupuestos de muestras idénticos, pérdidas/perplejidad finitas y métricas por idioma.
