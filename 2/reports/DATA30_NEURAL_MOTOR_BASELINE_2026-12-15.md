# DATA-30 — primer baseline del motor neuronal independiente

## Ejecución real

- Workflow de integración: [#49537374595](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49537374595).
- Suite de `2/`: **1.604 pruebas aprobadas, 0 fallidas**.
- Prueba de entrenamiento: `DATA-30 standalone neural motor trains the owned original corpus across all 30 languages and 97 variants` (1473).
- Tiempo de la prueba de entrenamiento: 8,75 s.

## Datos y particiones

| Partición | Documentos | Cobertura |
|---|---:|---:|
| Entrenamiento | 1.164 | 30 idiomas / 97 variantes |
| Validación | 194 | 30 idiomas / 97 variantes |
| Prueba retenida | 582 | 30 idiomas / 97 variantes |

Fuente: 1.940 escritos originales del proyecto, clasificados como `assistant-generated-original-project-writing`. No son textos humanos ni corpus gold. No se usaron fuentes externas en este baseline.

## Modelo y métricas

- Tokenizador BPE multilingüe: vocabulario 768, 128 operaciones de merge.
- Cabeza neural subword MLP: 1.440 muestras de entrenamiento.
- Transformer causal subword experimental: 1.200 muestras de entrenamiento, una época.
- Evaluación retenida del Transformer: **6,4225 bits por byte** y **perplejidad 623,2556**.
- Evaluación: 30 grupos de idioma y 97 grupos de variante; prueba de inferencia/prompt-preservation en 30 idiomas.

## Interpretación honesta

El pipeline independiente de DATA-30 ya ejecuta tokenización, entrenamiento neural, evaluación retenida e inferencia sin importar módulos de `3/` ni usar el puente de COMPRENSIÓN-30. Es un baseline técnico, no una demostración de comprensión. La perplejidad alta indica que la calidad predictiva todavía es débil y requiere más datos, mejor arquitectura y ciclos de entrenamiento.

Los checkpoints se crearon en un directorio temporal privado durante la prueba y fueron eliminados por la limpieza del test. No se ha guardado un checkpoint persistente en el repositorio. El comando `npm --prefix 2 run train:data30-neural-motor` permite generar artefactos privados fuera del repositorio.

El baseline no modifica el corpus original, no publica texto, no admite datos externos ni convierte los escritos de proyecto en gold humano.
