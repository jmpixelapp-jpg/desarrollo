# DATA-30 — ejecución real del motor BPE con IndicCorpV2

**Fecha:** 17 de diciembre de 2026  
**Workflow:** DATA-30 autoregressive neural LM smoke training  
**Run:** https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50078282301  
**Commit ejecutado:** `9d1cf86958dabb112bfe8a2b970a0bebe0d14ddf`  
**Estado del workflow:** `success`

## Entrenamiento efectivamente ejecutado

El informe privado `data30NativeSubwordPairedRun` acredita entrenamiento del motor BPE nativo con corpus propio más una fuente externa CC0 train-only.

| Partición de entrenamiento | Documentos |
|---|---:|
| Escritos propios DATA-30 | 1.522 |
| IndicCorpV2 | 1.856 |
| **Total** | **3.378** |

La fuente externa fue `ai4bharat-indiccorp-v2-5k`, release fijada en `cc702752758fc4ee2c62ce0bdd1e7a0acbb8b0eb`, licencia `CC0-1.0`. Aportó documentos en bengalí, hindi, tamil y urdu; no se infirieron variantes regionales.

Ambos optimizadores completaron tres épocas y consumieron 48.000 muestras cada uno:

| Optimizador | Muestras totales | IndicCorpV2 |
|---|---:|---:|
| BPE MLP | 48.000 | 3.200 |
| BPE Transformer | 48.000 | 3.200 |

Desglose de las 3.200 muestras externas consumidas por cada optimizador:

| Idioma base | MLP | Transformer |
|---|---:|---:|
| Bengalí (`bn`) | 800 | 800 |
| Hindi (`hi`) | 800 | 800 |
| Tamil (`ta`) | 800 | 800 |
| Urdu (`ur`) | 800 | 800 |

El recibo declara `notConsumedByEitherOptimizer=[]`: todos los documentos admitidos en el feed declarado llegaron a por lo menos uno de los optimizadores. También confirma que la fuente externa se mantuvo en `train-only`.

## Evaluación retenida

La identidad del conjunto reservado fue fingerprint SHA-256:

`1bae2490b49475bbdda6c15aefac0970c74f20a76faf1fcbce489fd14eb49833`

El conjunto contiene 1.296 documentos y las dos evaluaciones cubrieron los 30 idiomas y las 97 variantes. La evaluación declara `externalExamplesUsed=0`.

| Métrica retenida | BPE MLP | BPE Transformer |
|---|---:|---:|
| Muestras de evaluación | 4.562 | 4.562 |
| Bits por byte | 3,485662 | 4,356852 |
| Perplejidad | 162,315790 | 579,172786 |
| Precisión del siguiente token | 5,2609% | 3,5730% |

Son métricas de predicción de siguiente token; no certifican fluidez, comprensión semántica ni calidad nativa.

## Checkpoints y reproducibilidad

Los eventos del workflow registraron tres épocas completas para cada modelo con `checkpointSaved=true`. Fingerprints de los checkpoints finales:

- MLP: `bec1b35820beeaf28f11bf621cba5f7a451817f63458cd8f6a020595eaf7b61f`
- Transformer: `cbdb0413df03da9ad318f1ab6110d14e8af8946b3d8512c2c022018ab9244c62`

**Limitación importante:** el workflow terminó sin publicar artefactos descargables y su limpieza retiró los checkpoints temporales. El informe de esta ejecución tampoco llevaba todavía el fingerprint del perfil efectivo de entrenamiento (`trainingProfile=null`). Por tanto, este run demuestra consumo real y evaluación, pero no se puede usar como par estricto de comparación contra otro perfil ni recuperarse como checkpoint persistente.

## Alcance y límites

- Fuente externa consumida en este run BPE: solo IndicCorpV2 CC0. No se cuentan aquí Tatoeba, Wikisource ni MOT.
- Los 30 idiomas y 97 variantes están representados en la evaluación; la contribución externa de IndicCorpV2 se limita a `bn`, `hi`, `ta` y `ur`.
- `humanGold=false`, `comprehensionProven=false` y `productionEligible=false`.
- No se publicó texto fuente ni se añadieron textos externos al corpus de escritos originales del proyecto.

## Siguiente paso técnico

Repetir el entrenamiento nativo con el fingerprint completo de modelo, tokenizer, semillas y tasas de aprendizaje; conservar artefactos privados recuperables; y ejecutar el control/candidato con el mismo perfil y el mismo fingerprint de evaluación antes de atribuir cualquier mejora a una fuente externa.
