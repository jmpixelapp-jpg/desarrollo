# DATA-30 — IndicCorpV2 5K: incorporación train-only y ablación

**Fecha:** 2026-12-11  
**Ámbito:** exclusivamente `2/`  
**Estado:** importación y consumo real confirmados en CI; la fuente permanece auxiliar train-only y no se declara mejora global.

## Fuente y derechos

- Fuente upstream: https://huggingface.co/datasets/ai4bharat/IndicCorpV2
- Mirror del subset fijado: https://github.com/rony0000013/indiccorpV2-5k
- Release inmutable: `cc702752758fc4ee2c62ce0bdd1e7a0acbb8b0eb`
- Licencia declarada: CC0-1.0, verificada contra los artefactos y manifiesto fijados.
- Referencia: Doddapaneni et al. (2023), *Towards Leaving No Indic Language Behind*, ACL 2023: https://aclanthology.org/2023.acl-long.693/

Solo se importan los cuatro ficheros aprobados para bengalí (`bn`), hindi (`hi`), tamil (`ta`) y urdu (`ur`). Se fija el commit, árbol, Git blob SHA-1, tamaño del fichero y SHA-256 de bytes/texto. No se necesitan API keys ni secretos privados.

## Documentos que pasaron los gates

La ejecución CI `48832295612` (job `150151068645`) produjo este recibo:

| Idioma | Documentos admitidos |
|---|---:|
| Bengali | 3.332 |
| Hindi | 3.730 |
| Tamil | 3.606 |
| Urdu | 2.939 |
| **Total** | **13.607** |

Se registraron 5.708.636 puntos de código Unicode en el conjunto admitido. Se rechazaron 0 duplicados y 0 solapamientos con calibración/test. Estos documentos no se suman al inventario de escritos originales del proyecto ni prueban cobertura regional de variantes.

## Uso real durante entrenamiento

El conjunto de entrenamiento total fue de 15.129 documentos. El informe verificó que IndicCorpV2 llegó a los tres modelos:

| Modelo | Ventanas atribuidas a IndicCorpV2 |
|---|---:|
| LM autoregresivo de caracteres | 232 |
| BPE-MLP | 230 |
| BPE Transformer | 230 |

Distribución de ventanas reales por idioma (caracteres / BPE-MLP / Transformer):

| Idioma | Caracteres | BPE-MLP | Transformer |
|---|---:|---:|---:|
| bn | 58 | 50 | 50 |
| hi | 58 | 93 | 93 |
| ta | 58 | 37 | 37 |
| ur | 58 | 50 | 50 |

El número de documentos admitidos no debe confundirse con el número de ventanas realmente consumidas. La cuota por documento fijada por la fuente ahora se aplica también al muestreador BPE, y hay una prueba de regresión para ese límite.

## Ablación controlada: ¿mejoró el test por añadir IndicCorpV2?

El mismo LM de caracteres se entrenó con y sin IndicCorpV2, manteniendo hiperparámetros, semilla y test retenido:

| Métrica | Con IndicCorpV2 | Sin IndicCorpV2 | Efecto |
|---|---:|---:|---:|
| Entropía cruzada | 3,581730 | 3,577159 | empeora 0,004571 |
| Bits por byte | 3,106495 | 3,102531 | empeora 0,003964 |
| Precisión siguiente carácter | 19,84 % | 17,08 % | mejora 2,76 puntos |
| Muestras de test | 5.000 | 5.000 | idéntico |
| Bytes objetivo UTF-8 | 8.317 | 8.317 | idéntico |

El resultado global es mixto: la entropía y los bits por byte empeoran ligeramente, mientras la precisión exacta aumenta. Por idioma, la entropía mejora en hindi (+0,108925) y tamil (+0,024031), y empeora en bengalí (-0,003509) y urdu (-0,172060). No se declara una mejora global de aprendizaje a partir de este resultado.

La evaluación independiente no selecciona hiperparámetros; la selección se hace mediante calibración. El test se usa exclusivamente para medir generalización.

## Controles y límites

- `train` únicamente: nunca calibración, test o runtime.
- No añade etiquetas regionales ni acredita 97 variantes a partir de cuatro idiomas base.
- Procedencia, versión, licencia, hashes, idioma, deduplicación y particiones comprobados.
- Texto bruto, IDs y hashes individuales no se publican en artefactos de CI.
- Common Voice no forma parte de esta ejecución: el flujo disponible requiere `MDC_API_KEY`.
- La fuente no se declara exitosa por descargar documentos: el recibo acredita 232/230/230 ventanas reales, respectivamente.
- No se promueve ningún checkpoint a producción.

## Siguiente mejora

El volumen admitido es alto, pero el número de ventanas efectivamente atribuidas a esta fuente es pequeño frente a 13.607 documentos. El siguiente ciclo debe mejorar selección por fuente dentro de los topes globales —sin sobreponderar los cuatro idiomas ni desplazar el material propio— y probar nuevas fuentes autorizadas de texto largo para idiomas de baja cobertura. Cualquier aumento de capacidad debe pasar por la misma ablación held-out.
