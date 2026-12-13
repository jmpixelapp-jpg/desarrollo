# DATA-30 — Resultado del entrenamiento externo y rechazo del candidato v1.4

Fecha: 2026-12-13  
Workflow: [49090203734](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49090203734)  
Artefacto: `data30-tatoeba-cc0-neural-2026-12-12`  
SHA-256 del artefacto ZIP: `b17bb357e228abba6fb4153818aa81a5f1654a1e32dee7d97960f3735c9aa012`  
Commit ejecutado por ese workflow: `38e967dbd5d38eeb76317117edacfcc46b50962d`

## Resultado operativo

El workflow terminó correctamente. Se completaron:
- validación de política y pruebas de importación Tatoeba;
- descarga del export oficial CC0 y preparación exclusiva para train;
- entrenamiento autoregresivo con Tatoeba e IndicCorpV2 dentro del feed real;
- verificación del consumo de fuentes y evaluación held-out;
- publicación de checkpoints e informe agregado;
- eliminación del texto privado y de los artefactos temporales de trabajo.

El ZIP contiene checkpoints del tokenizer multilingüe, modelo subword, Transformer subword y modelo autoregresivo de caracteres, además del informe agregado. No publica texto fuente privado (`rawTextPublished=false`).

## Corpus realmente utilizado

| Métrica | Resultado |
|---|---:|
| Documentos de entrenamiento preparados | 102.099 |
| Tatoeba CC0 | 86.970 documentos, 20 idiomas |
| IndicCorpV2 | 13.607 documentos, 4 idiomas |
| Fuentes externas distintas | 2 |
| Idiomas base representados en el informe | 30 |
| Variantes evaluadas | 97 |
| Muestras de optimizador del modelo principal | 94.175 |
| Muestras externas en el modelo principal | 1.202 |
| Muestras originales del proyecto en el modelo principal | 92.973 |

Tatoeba e IndicCorpV2 son fuentes train-only. Su unión cubrió 22 idiomas base; los 30 idiomas del inventario de entrenamiento se completaron con corpus originales del proyecto. No se debe confundir número de documentos disponibles con muestras realmente consumidas por el optimizador.

El campo heredado `externalTrainingExamples=0` se refiere al paquete narrativo externo de derechos revisados y no contradice los 1.202 samples externos identificados en `trainingSamplesBySourceFamily`.

## Evaluación held-out del modelo principal

- 5.000 muestras.
- Cross-entropy: 3,49516.
- Perplexity: 32,9554.
- Exactitud del siguiente carácter: 0,1968.
- Unknown targets: 40.
- Bits por byte: 3,03141.
- Macro por 97 variantes: cross-entropy 3,46724; exactitud 0,19733; unknown-target rate 0,00902.
- Pérdida de entrenamiento por época: 3,99927 → 3,39534.

Estas métricas describen un modelo experimental pequeño de predicción autoregresiva de caracteres. No demuestran comprensión semántica ni preparación para producción; el informe conserva `productionEligible=false`.

## Comparación de candidatos de dosis externa

El informe del mismo run incluye una comparación calibrada y held-out entre el candidato robusto v0.7 y el candidato v1.4 con techo externo de 256 muestras por idioma base.

| Métrica | v0.7 robusto | v1.4 techo 256 |
|---|---:|---:|
| Muestras de entrenamiento | 94.175 | 95.063 |
| Muestras externas licenciadas | 1.202 | 4.200 |
| Muestras originales del proyecto | 92.973 | 90.863 |
| Macro cross-entropy de calibración | 3,36131 | 3,43182 |
| Macro exactitud de calibración | 0,21377 | 0,16816 |
| Variantes con regresión | 9/97 (9,28%) | 26/97 (26,80%) |
| Peor regresión individual | 0,10191 | 0,26308 |
| Macro delta de exactitud | +0,02443 | -0,02119 |
| Elegible por puerta robusta | Sí | **No** |

El v1.4 incumple tres condiciones de aceptación: 26,80% de variantes regresan (límite 20%), la peor regresión individual es 0,26308 (límite 0,25) y el delta macro de exactitud es -0,02119 (límite -0,01). Aunque su peor decil de cross-entropy no empeoró, eso no compensa los fallos anteriores.

En held-out, v0.7 obtuvo cross-entropy 3,49516 y exactitud 0,1968; v1.4 obtuvo 3,54151 y 0,1696. Por tanto, el mayor volumen externo de v1.4 no se tradujo en mejora medible y el candidato debe permanecer rechazado.

## Decisión y siguiente experimento

1. Mantener v0.7 como referencia robusta; no promover v1.4.
2. Conservar el sampler con límite explícito por idioma como mecanismo de control, pero reducir la dosis externa antes de otro entrenamiento comparativo.
3. El siguiente experimento debe probar un techo externo menor (64 por idioma base), con la cuota restante completada por originales del proyecto, mismo seed, arquitectura, tasa de aprendizaje y particiones.
4. Exigir comparación paired en calibración por 30 idiomas y 97 variantes, además de evaluación held-out; no seleccionar usando el conjunto test.
5. Mantener separados documentos adquiridos, muestras del optimizador y cobertura de evaluación.

## Alcance y reproducibilidad

El workflow y el artefacto citados son la evidencia primaria. El run ejecutó el commit indicado arriba; no se debe atribuir retrospectivamente ese resultado a cambios posteriores del branch. El siguiente experimento deberá ejecutarse sobre el head actual de PR #773 para validar exactamente la implementación vigente.
