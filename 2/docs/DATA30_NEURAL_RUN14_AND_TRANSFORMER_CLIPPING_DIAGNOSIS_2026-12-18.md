# DATA-30 — resultados del entrenamiento real y diagnóstico del Transformer

**Fecha:** 18 de diciembre de 2026  
**Rama:** `codex/data30-long-doc-balanced-retrieval-20261218`  
**Ámbito:** `2/`  
**Estado:** dos entrenamientos reales completados; experimento de clipping ampliado en ejecución.

## 1. Corrección BPE validada por entrenamiento real

La corrección de decodificación UTF-8 con `TextDecoder(..., { ignoreBOM: true })` y la regresión de BOM quedaron incorporadas en:
- `2/scripts/multilingual-subword-tokenizer.mjs`
- `2/tests/multilingual-subword-tokenizer.test.mjs`

Dos ejecuciones terminaron correctamente con el entrenador real:
- [Run 50346576902 — push](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50346576902), commit `c2ff6c2`, artefacto `data30-neural-run-13`.
- [Run 50346589648 — pull request](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50346589648), commit `ce68ee0`, artefacto `data30-neural-run-14`.

Ambas ejecuciones tienen el mismo reporte de modelos, la misma huella de test y los mismos resultados deterministas. La segunda ejecutó además la prueba de regresión añadida.

## 2. Evidencia del run 14

- Corpus original: 1.940 documentos.
- Split propio: 1.164 train, 194 validation, 582 test.
- Fuente externa verificada: IndicCorpV2 CC0, 4.096 documentos train-only.
- Documentos externos por idioma: bengalí 1.024; hindi 1.024; tamil 1.024; urdu 1.024.
- Tokenizador: vocabulario 1.536; 765 tokens de caracteres; 256 tokens de fallback UTF-8; 512 merges.
- 8 épocas completadas por MLP y Transformer.
- 5.820 muestras efectivamente consumidas por cada optimizador.
- Recibos reconciliados para 30 idiomas y 97 variantes; ninguna lengua/variante ausente en el recibo del optimizador.
- Test independiente: 4.216 targets evaluados por modelo; 30 idiomas y 97 variantes.
- Generación smoke-test ejecutada para 30 idiomas; esto solo acredita que la inferencia produjo una salida y conservó el prefijo, no calidad lingüística ni comprensión narrativa.

Los artefactos descargables contienen `report.json`, tokenizador, pesos finales MLP/Transformer y checkpoints por época. No contienen textos del corpus:
- [Artefacto run 13](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50346576902/artifacts/17248909714), 2.475.136 bytes.
- [Artefacto run 14](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50346589648/artifacts/17248273888), 2.475.136 bytes.
La retención configurada es de 14 días; no se consideran almacenamiento permanente.

## 3. Métricas run 14

| Métrica held-out | MLP | Transformer |
|---|---:|---:|
| Pérdida de entrenamiento, época 1 | 6,9699 | 7,1057 |
| Pérdida de entrenamiento, época 8 | 5,3674 | 6,3585 |
| Perplexity validation | 142,9415 | 434,0605 |
| Bits/byte validation | 4,0611 | 4,9701 |
| Precisión validation | 14,2397% | 12,5000% |
| Perplexity test | 158,5760 | 445,1356 |
| Bits/byte test | 4,0535 | 4,8793 |
| Precisión test | 13,9706% | 12,3102% |

La pérdida de entrenamiento descendió en ambos modelos. El MLP supera al Transformer en estas métricas. No se declara comprensión narrativa.

## 4. Comparación con el baseline sin IndicCorp

El artefacto anterior [run 50345543292 / data30-neural-run-9](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50345543292) fue inspeccionado directamente. Su huella de documentos test coincide exactamente con la del run 14:

`e318cf666166c966d03054e72811ed149aae5057261e7e50b39bd95072b7be54`

| Métrica test | Baseline MLP | Run 14 MLP | Baseline Transformer | Run 14 Transformer |
|---|---:|---:|---:|---:|
| Perplexity | 185,8490 | 158,5760 | 522,1069 | 445,1356 |
| Bits/byte | 4,0859 | 4,0535 | 4,8937 | 4,8793 |
| Precisión | 13,8283% | 13,9706% | 11,9782% | 12,3102% |

Los indicadores agregados mejoran en ambos modelos. La perplexity baja aproximadamente 14,7% en ambos; la mejora en bits/byte es menor. Sin embargo, el tokenizador se entrenó con una mezcla distinta de fuentes y, aunque el conjunto de documentos held-out es idéntico, el número de bytes objetivo medidos cambió de 7.778 a 7.602 porque la segmentación BPE y las ventanas evaluadas dependen del tokenizador. Por ello, esta comparación es prometedora, pero no aísla causalmente el efecto de añadir IndicCorp ni garantiza que se hayan evaluado exactamente los mismos intervalos de bytes.

## 5. Uso efectivo de la fuente externa

Aunque se admitieron 4.096 documentos IndicCorp, cada optimizador seleccionó:
- 5.564 muestras de documentos originales;
- 256 muestras IndicCorp (64 por cada uno de bn, hi, ta y ur).

Por tanto, solo 4,4% de las muestras realmente consumidas procedió de IndicCorp. La fuente externa está presente y verificada, pero su uso efectivo queda limitado por el presupuesto por locale y por la política de muestreo. No se debe equiparar 4.096 documentos admitidos con 4.096 muestras optimizadas.

La fuente no cubre chino, japonés ni coreano. Esos idiomas continúan entre los peores del test y requieren una adquisición autorizada específica, sin inferir variantes regionales a partir de registros base.

## 6. Diagnóstico del clipping del Transformer

En el run 14, el umbral global de clipping era 1.0. Los 5.820 pasos fueron recortados en cada una de las ocho épocas. La norma media de gradiente creció de 2,70 en la primera época hasta aproximadamente 11,20 en la octava; el máximo final fue 13,17. La pérdida del Transformer se aplanó hacia 6,36.

Hipótesis: el umbral 1.0 puede estar reduciendo excesivamente las actualizaciones. Se implementó una opción numérica validada y acotada, con valor experimental predeterminado 12.5, que queda registrada en la configuración del informe. Se añadió una prueba de validación de entrada. La hipótesis solo se aceptará si la siguiente ejecución mantiene gradientes y pesos finitos, reduce el recorte excesivo y mejora validation/test sin regresiones desproporcionadas.

Código:
- [0691be1 — opción de clipping configurable y acotada](https://github.com/jmpixelapp-jpg/desarrollo/commit/0691be105b9cea25220c5c05a5b753bc7eedbbff)
- [8ffabba — pruebas de la opción](https://github.com/jmpixelapp-jpg/desarrollo/commit/8ffabba8787b72d181dbe272dc9864655bbe9190)

## 7. Estado de pruebas de Área 2

La ejecución [50346589339](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50346589339) terminó con fallo en la suite de Área 2: 1.808 aprobadas y 6 fallidas (de 1.814). Los seis fallos detectados:
1. Propagación de negación/polaridad a candidatos de relaciones.
2. Descubrimiento de candidatos en revisión de relaciones.
3. Contrato de antecedente propuesto para pronombres ambiguos.
4. Validación de evidencia asociada a documentos ajenos al relato.
5. Orden de validación de ciclos causales frente a secuencia temporal.
6. Validación de predicado en relaciones del estado narrativo.

Las 19 pruebas de integración Área 2→3 de esa ejecución pasaron. Los seis fallos de la suite siguen abiertos; no deben ocultarse por el éxito del entrenamiento.

## 8. Próxima tanda

1. Completar el experimento con clipping 12.5 y comparar la fracción de pasos recortados, normas, pérdida por época y métricas held-out.
2. Repetir el mismo protocolo con una evaluación byte-span fija para hacer más justa la comparación entre tokenizadores distintos.
3. Aumentar el aprovechamiento de corpus externos sin inferir etiquetas regionales ni usar test.
4. Mejorar cobertura de caracteres/subpalabras de chino, japonés y coreano.
5. Corregir los seis fallos de la suite de Área 2 y volver a ejecutar integración.
6. Mantener MLP/Transformer, tokenizador y checkpoints por ejecución; no sustituir un modelo mejor sin comparación reproducible.
