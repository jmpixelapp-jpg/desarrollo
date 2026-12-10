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


### Resultado medido del smoke DATA-30 — 10-12-2026

Run de GitHub Actions: `48584705259` (DATA-30 autoregressive neural LM smoke training, `success`). El reporte privado del trabajo DATA-77 confirmó 457 documentos originales de entrenamiento, 30 idiomas y 97 tags exactos. Esta ejecución no incorporó corpus externos: Tatoeba=0 y Wikisource=0. Por ello, los siguientes números comparan arquitectura/contexto usando solo el corpus original dividido.

Los cuatro candidatos BPE recibieron exactamente 2.364 muestras de entrenamiento con distribución idéntica por fuente y locale. La calibración macro (igual peso por idioma y por tag) produjo:

| Candidato | Contexto | Cross-entropy de calibración | Regresión máxima vs. BPE-MLP/4 | Gate robusto |
|---|---:|---:|---:|---|
| BPE-MLP | 4 | 5,7961 | 0 | Pasa (referencia) |
| Transformer causal | 4 | 5,4077 | 0,5149 | No pasa |
| BPE-MLP | 8 | **5,5359** | 0,0211 | **Pasa** |
| Transformer causal | 8 | 5,5048 | 0,3908 | No pasa |

El BPE-MLP/8 se seleccionó como mejor candidato experimental porque mejoró la calibración frente al BPE-MLP/4 y pasó el gate de robustez. Un tag de 97 superó el umbral de regresión 0,02 (1,03 %); la regresión máxima fue 0,02115, inferior al máximo 0,25. Ambos Transformers se descartaron pese a sus medias globales menores porque una o más variantes empeoraban por encima del límite permitido.

La prueba held-out, no utilizada en la selección, también mejoró para BPE-MLP/8 frente a BPE-MLP/4:

| Métrica macro held-out | BPE-MLP/4 | BPE-MLP/8 |
|---|---:|---:|
| Cross-entropy por idioma | 6,0463 | **5,8805** |
| Cross-entropy por tag | 6,0878 | **5,9181** |
| Perplejidad media por idioma | 575,27 | **472,15** |
| Perplejidad media por tag | 633,89 | **508,55** |
| Exactitud siguiente token/idioma | 12,12 % | **13,35 %** |
| Exactitud siguiente token/tag | 11,67 % | **13,39 %** |

El BPE-MLP/8 bajó la cross-entropy held-out aproximadamente 2,74 % por idioma y 2,79 % por tag. La exactitud subió 1,23 puntos porcentuales por idioma y 1,72 puntos por tag. Es una mejora del predictor de siguiente token en esta partición y corpus; no prueba comprensión narrativa, calidad nativa ni generalización a obras externas no vistas.

Pérdida de entrenamiento por época para BPE-MLP/8: 7,2389 → 6,4664 → 5,9501. Para BPE-MLP/4: 7,2317 → 6,4893 → 6,1674. Se reportan ambas curvas y held-out para poder detectar sobreajuste; el contexto mayor no se promovió de forma automática a producción.


## Relectura obligatoria tras DATA-188 — barrido context4/context8

Los resultados numéricos del apartado “Resultado medido del smoke DATA-30” pertenecen a una versión del muestreador que equilibraba cuotas por locale, pero permitía que los idiomas con más variantes acumularan más muestras totales (64–148 por idioma en aquella ejecución). Esos resultados son evidencia reproducible de aquella ejecución, pero no son la referencia final del entrenamiento equilibrado.

DATA-188 introduce cuotas totales iguales por idioma base y round-robin entre variantes, sin duplicar ventanas. El smoke, la calibración, la selección del checkpoint y la evaluación held-out deben repetirse con este muestreador. Hasta completar ese nuevo run y registrar sus métricas, el BPE-MLP/contexto 8 queda como candidato previo no vigente, y no se declara una nueva arquitectura ganadora.
