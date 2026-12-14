# DATA-30 — recibo de entrenamiento externo y evaluación experimental

**Fecha:** 2026-12-13  
**Ámbito:** exclusivamente carpeta `2/` (DATA-30)  
**Commit de código evaluado:** `d35606bb353a4cf3b981ff191e7af845e8f144f2`  
**Workflow:** [DATA-30 fresh Tatoeba CC0 neural training — run 49113325515](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49113325515)  
**Artefacto:** `data30-tatoeba-cc0-neural-2026-12-12` (3.542.788 bytes; retención hasta 2027-01-12)  
**Estado:** workflow completado con éxito; modelos experimentales, no aptos para producción.

## 1. Adquisición y corpus realmente admitido

El recibo agregado informa:

- **102.134 documentos** de entrenamiento y **13.951.412 puntos de código Unicode**.
- 30 idiomas base y 97 etiquetas de variante presentes en el corpus de entrenamiento.
- 22 IDs de fuentes en la cobertura del corpus, incluidas las tres fuentes externas admitidas.
- Las fuentes externas fueron separadas como train-only. El split declara DATA-77 development=train, validation=calibration-only y test=held-out; se excluyó solapamiento exacto con calibración/test.
- El workflow eliminó el texto fuente privado y los artefactos temporales al terminar. El artefacto publicado contiene checkpoints y reporte agregado, no corpus de texto.

| Fuente externa | Documentos admitidos | Idiomas | Ejemplos/muestras del modelo de caracteres |
|---|---:|---:|---:|
| Tatoeba CC0, exportación 2026-12-12 | 86.970 | 20 | 497 |
| Wikisource, páginas revisadas | 35 páginas → 280 ejemplos | 30 | 827 |
| IndicCorpV2 | 13.607 | 4 | 106 |
| **Total de documentos de estas fuentes** | **100.612** | — | **1.430** |

IndicCorpV2 por idioma: bengalí 3.332; hindi 3.730; tamil 3.606; urdu 2.939 documentos. Los recuentos de documentos son disponibilidad/admisión al conjunto train-only; la columna de muestras refleja consumo del optimizador del modelo de caracteres y no debe confundirse con documentos.

## 2. Consumo real en los modelos subléxicos BPE

El mismo recibo confirma consumo separado por dos arquitecturas BPE:

- 5.670 documentos seleccionados para el entrenamiento subléxico.
- 48.000 muestras de entrenamiento por arquitectura.
- 14.977 muestras de fuentes externas autorizadas (**31,20 %**) y 33.023 muestras del corpus original del proyecto (**68,80 %**).
- Desglose externo: Tatoeba CC0 **10.529**; Wikisource **2.240**; IndicCorpV2 **2.208** muestras.
- El tokenizador BPE se entrenó con 3.124 documentos: 1.602 externos y 1.522 originales; 7.229 puntos de código distintos, 3.581 tokens de carácter, 256 tokens de fallback de bytes y 256 operaciones de merge.

| Modelo BPE | Muestras held-out | Perplexity | Precisión siguiente token | Bits/byte |
|---|---:|---:|---:|---:|
| BPE-MLP | 3.840 | 162,979 | 6,77 % | 3,5892 |
| BPE-Transformer experimental | 3.840 | 96,785 | 8,05 % | 3,2220 |

El Transformer BPE obtuvo mejores cifras que el BPE-MLP en estas métricas agregadas. Esto no demuestra superioridad general ni comprensión lingüística; se mantiene el carácter experimental.

## 3. Evaluación reservada del modelo autoregresivo de caracteres

- Modelo `0.3.0`, evaluación held-out: **5.000 muestras**.
- Entropía cruzada: **3,67019**.
- Perplexity: **39,2593**.
- Precisión de siguiente carácter: **20,00 %**.
- Bits por byte: **3,18322**.
- Objetivos desconocidos: **51**.
- Evaluación completa: **30 idiomas y 97 variantes**.
- Media macro por idioma: entropía cruzada 3,60622; perplexity 88,242; precisión 19,56 %.
- Media macro por variante: entropía cruzada 3,66060; perplexity 116,179; precisión 19,67 %.
- Las pruebas de generación informan generación no vacía en 30/30 idiomas; esto no equivale a calidad lingüística validada.

Idiomas con menor precisión de siguiente carácter en este conjunto: japonés 2,34 %, tailandés 2,34 %, chino 9,38 %, rumano 11,72 %, checo 15,63 % y turco 15,63 %. En variantes, japonés `ja-JP` y tailandés `th-TH` registran 1,56 % cada una. Estas tasas son diagnósticos de este conjunto y modelo, no una clasificación general de competencia.

## 4. Fuentes opcionales no incorporadas

- Common Voice 27.0 **no fue consumido** por esta ejecución; el importador existente todavía exige `MDC_API_KEY`. No se contabiliza como dato entrenado.
- El corpus opcional MOT quedó omitido por la compuerta de seguridad de archivo/layout (`unsafe-archive-or-layout`). El entrenamiento principal continuó con las otras fuentes; no se afirma que MOT haya sido incorporado.

## 5. Interpretación y decisiones

1. Se demostró ingestión, preparación train-only, consumo real por los tres orígenes externos y evaluación reservada.
2. El mayor volumen externo no se traduce automáticamente en una mejora. No se atribuye una mejora causal frente al run DATA-77 anterior: difieren el conjunto de entrenamiento y el protocolo de evaluación.
3. La mayor prioridad de adquisición/representación es CJK, especialmente japonés, tailandés y chino, por las métricas bajas y los objetivos desconocidos observados.
4. Aumentar muestras externas útiles en los idiomas donde hay brecha, sin desplazar el corpus original ni romper el equilibrio por idioma/variante.
5. Investigar el coste del entrenamiento BPE y optimizarlo sólo con equivalencia determinista y comparación held-out reproducible.
6. Desbloquear fuentes opcionales sin exigir secretos para el flujo básico; Common Voice sólo se contará tras adquirir, validar licencia/datos y demostrar consumo efectivo.
7. Mantener separados los recuentos de catálogo, documentos descargados, documentos admitidos y muestras realmente consumidas.

## 6. Límites del resultado

El propio recibo declara `humanGold=false`, `productionEligible=false` y `rawTextPublished=false`. No se han demostrado comprensión semántica, traducción, razonamiento ni calidad humana. Las cifras aquí consignadas proceden del reporte agregado y los logs del run; el checkpoint no sustituye una evaluación lingüística independiente.

## 7. Optimización experimental de memoria temporal del BPE-MLP

**Rama:** `data30/reuse-bpe-training-buffers-20261213`  
**Commits:** `402f56045e5a7749540e108890c0b1af7da0e0fc` (reutilización de buffers); `140726d5a743edebd397a60bbc3742ac000e11ee` (prueba de determinismo); `e39dff8ac8fb4010ad88d9f9cbe16e5e7c39aca3` (benchmark); `ab844e55ceaa84ca0308029387547b277a6b1f13` (comando npm); `d03d4df56590094229b4a85975441ae0b2a9a77d` (integración CI).

- El BPE-MLP reutiliza buffers de activación, logits, probabilidades y gradientes durante entrenamiento y evaluación, en vez de reservarlos en cada muestra.
- El modelo serializado no almacena los buffers temporales.
- Se añadió una prueba que repite el entrenamiento con los mismos datos y semilla, exige igualdad exacta del modelo y verifica que no se filtren buffers al objeto serializado.
- Se añadió `2/scripts/benchmark-neural-subword-training.mjs` y el comando `npm run benchmark:neural-subword`. El benchmark usa una fixture determinista de cuatro idiomas (inglés, español, chino y coreano), un calentamiento y siete ejecuciones medidas por brazo, alternando el orden. Informa mediana, p10/p90, muestras/segundo, pérdida, evaluación held-out de fixture y delta de heap observado.
- El workflow `.github/workflows/area-2-3-integration.yml` ejecuta el benchmark después de la suite de DATA-30.
- Si el benchmark termina correctamente, CI conserva su salida JSON como artefacto `data30-bpe-training-benchmark` durante 30 días, sin publicar textos del corpus.

**Estado de medición inicial:** CI detectó que el identificador de la fixture sintética no estaba admitido por la política de procedencia; el benchmark falló cerrado. Se corrigió con `sourceId: unspecified` y metadatos explícitos de fixture sintética, sin promoverla a fuente original ni externa. La ejecución posterior completó la comparación A/B; sus resultados se documentan al final de esta sección. La fixture sólo mide el comportamiento del código y no sustituye un perfil con corpus real. El PR #790 permanece en borrador y no está integrado en `main`.


### Comparación A/B reproducible añadida

El benchmark se amplió para comparar el código optimizado contra el entrenador exacto del commit base `824d36dc9ebc2d0576f94722057d14e334473b9d`. CI descarga ese commit de forma superficial y el script importa su módulo temporalmente, sin modificar la fuente ni incorporarla al paquete.

- Ambos brazos usan el mismo tokenizador, 16 documentos sintéticos, cuatro idiomas (EN/ES/ZH/KO), la misma configuración, semilla y presupuesto de muestras.
- Cada brazo recibe un calentamiento y siete mediciones, alternando el orden para reducir sesgo por calentamiento/JIT.
- El benchmark exige igualdad exacta de huella del modelo, cantidad de muestras y métricas held-out antes de informar tiempos.
- Informa mediana, p10/p90, muestras/segundo y delta de heap observado por brazo. El delta de heap es una observación ruidosa, no un perfil de asignaciones ni memoria máxima.
- La comparación sigue siendo una microprueba sintética; no sustituye el perfil con corpus real ni prueba competencia lingüística.

**Commit de ampliación A/B:** `05d08c4d6e58c543c1419b6cd19dac901d4951da`.  
**Commit de CI para obtener el baseline fijado:** `8c75bcf2559328a1cde02dfe7179b4da6d7e817f`.  
La ejecución CI `49120034766` confirmó la descarga del baseline fijado, la importación del módulo anterior, la equivalencia exacta y la generación del artefacto. Los resultados medidos se consignan a continuación.


### Resultado A/B verificado en CI — 2026-12-13

**Workflow:** [run 49120034766](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49120034766)  
**Artefacto:** `data30-bpe-training-benchmark` (ID `16678861861`, 1.299 bytes; retención de 30 días).  
**Entorno:** Node v22.23.5, Linux x64. Fixture sintética de 16 documentos, cuatro idiomas (EN/ES/ZH/KO), cuatro variantes, vocabulario tokenizer 394. Cada brazo ejecutó un calentamiento y siete mediciones; 3.072 actualizaciones del optimizador por ejecución.

| Medida | Baseline | Optimizado |
|---|---:|---:|
| Mediana de entrenamiento | 114,612 ms | 103,964 ms |
| p10–p90 | 110,602–116,948 ms | 101,722–109,481 ms |
| Muestras/segundo | 26.803,55 | 29.548,72 |
| Pérdida por época | 5,37309 → 4,28673 | 5,37309 → 4,28673 |
| Held-out cross entropy | 5,14631 | 5,14631 |
| Held-out perplexity | 171,7971 | 171,7971 |

La huella exacta del modelo, el número de muestras y las métricas held-out fueron idénticos en ambos brazos. La mediana del optimizado fue 0,9071× la del baseline (**9,29 % menos tiempo** en esta fixture). Esto es una mejora de rendimiento observada en una microprueba sintética, no evidencia de mayor aprendizaje, calidad lingüística o aceleración equivalente en corpus reales. El delta de heap observado fue −5.460.080 bytes en baseline y +7.214.640 bytes en optimizado; por ser una lectura ruidosa del heap, no se interpreta como memoria máxima ni como prueba de ahorro.

**Suite Folder 2:** 1.518 pruebas aprobadas, 0 fallos. **Auditoría AI-assisted QA:** 3.066 pruebas aprobadas, 0 fallos. **Pruebas de integración Folder 2 → Folder 3:** 19 aprobadas, 0 fallos. La ejecución de integración entre áreas 1–2–3 continuaba en curso al registrar esta actualización.
