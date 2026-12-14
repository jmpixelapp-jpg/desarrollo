# DATA-30 — auditoría del artefacto de entrenamiento 49274809203

**Fecha de auditoría:** 2026-12-14  
**Run:** https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49274809203  
**Artifact:** https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49274809203/artifacts/16746923265  
**Commit entrenado:** `285b0dc9ac3f4900e791b868100d2032da9740f7`  
**Ámbito de código:** evidencia de DATA-30 en `2/`; esta auditoría no altera los datos ni los pesos.

## Integridad y contenido del ZIP

El artefacto se descargó y abrió para inspección. Tamaño: **3.571.907 bytes**. SHA-256 del ZIP: `10e00a9e097b71acc2b5987951d2d5e478f136e51890b0bf4bfc3993b94d2092`.

Contiene seis JSON: checkpoint de caracteres, informe agregado, tokenizer multilingüe, modelo neural BPE, Transformer BPE y alias `data30-best-bpe-neural-model.json`. No contiene paquetes de corpus, JSONL de textos fuente, archivos Tatoeba/Wikisource ni archivos de preparación. El informe registra `rawTextPublished=false`.

También se validaron las dimensiones de los vectores de pesos contra las configuraciones declaradas y se comprobó que no contienen valores no finitos: modelo de caracteres (5 vectores numéricos), BPE-MLP (5) y Transformer BPE (11). El tokenizer tiene 4.096 entradas, 256 merges y 256 tokens de fallback de bytes. Las dimensiones y la integridad numérica coinciden; esto no evalúa por sí solo la calidad lingüística de los pesos.

| Archivo | Bytes | SHA-256 |
|---|---:|---|
| `comprension30-neural-char-lm.json` | 2.225.740 | `7050eca6eee82db299e9412e4ed20ef05380b6952a80cefbb31e4cf3f927a744` |
| `comprension30-neural-char-lm-report.json` | 3.190.427 | `cffef4a4ba8bf43b517c58a3cfee859d7ff301d6340e4bf2d26a12aa4bf18a4d` |
| `data30-multilingual-subword-tokenizer.json` | 124.191 | `cd27bfddef2c2ddb16487bf79ca7d74961d3d2d78870a692608141ba5212e262` |
| `data30-neural-subword-language-model.json` | 2.203.357 | `f13bd00ed45a0b204cfcb726e7af629cf7e6e459b2fdb021466df04c50f8adcb` |
| `data30-neural-subword-transformer.json` | 1.532.566 | `50878c9972c0ed141208efbaaf6032b79397b5f94443cfa067d8423939ff023b` |
| `data30-best-bpe-neural-model.json` | 1.532.566 | mismo SHA-256 que el Transformer BPE (alias byte-a-byte idéntico) |

## Adquisición y preparación observadas

| Fuente | Documentos preparados | Cobertura base | Muestras del optimizador de caracteres |
|---|---:|---:|---:|
| Tatoeba CC0 | 86.970 | 20 idiomas | 931 |
| Wikisource revisado por obra | 47 | 30 idiomas | 1.675 |
| IndicCorpV2 CC0 | 13.607 | bn, hi, ta, ur | 214 |
| **Total externo** | **100.624** | — | **2.820** |

El modelo de caracteres consumió 94.175 muestras, de las que 91.355 eran del corpus original del proyecto y 2.820 de fuentes externas autorizadas. Por tanto, el consumo externo fue aproximadamente **3,0 %** del total de sus muestras. Tener documentos preparados no significa que todos hayan sido seleccionados por el optimizador.

El tokenizer se ajustó con 3.125 documentos, 7.232 puntos de código distintos, 3.581 tokens de carácter, 256 tokens de fallback de bytes y 256 operaciones de merge. Observó 30 idiomas base y 97 etiquetas de variante.

## Evidencia de los modelos

### Modelo autoregresivo de caracteres

- Checkpoint v0.3.0; 102.146 documentos disponibles para la corrida; 94.175 muestras consumidas.
- Cobertura de entrenamiento: 30 idiomas base y 97 etiquetas exactas de variante.
- Evaluación retenida: 5.000 muestras, perplexity **33,183**, exactitud del siguiente carácter **19,44 %** y **3,037 bits/byte**.
- El candidato elegido fue `expanded-external-feed-v0.5`. En calibración cumplió el gate de robustez: 13/97 variantes con regresión, regresión máxima 0,2135 y delta de exactitud macro de siguiente carácter +0,00492 frente al candidato de referencia. Estos datos son de calibración, no prueban por sí solos una mejora en el test retenido.
- Se generó una salida de prueba para cada uno de los 30 idiomas; la longitud mínima fue de 3 caracteres. Es un smoke check corto, no una evaluación semántica.

### Modelos BPE

- BPE-MLP y Transformer BPE: 5.671 documentos, 48.000 muestras, 30 idiomas y 97 variantes cada uno.
- El BPE-MLP consumió 10.364 muestras Tatoeba, 2.570 Wikisource y 2.043 IndicCorpV2 (14.977 externas en total).
- El Transformer BPE consumió el mismo reparto de fuentes y tuvo evaluación retenida de 3.840 muestras: perplexity **93,392**, exactitud del siguiente token **8,62 %** y **3,207 bits/byte**. Promedio por variante: perplexity **235,477**, exactitud **8,22 %** y **3,460 bits/byte**.
- El candidato `bpe-transformer` fue seleccionado por el criterio de calibración, que no utilizó el test retenido. No está seleccionado para producción.

## Bloqueo de MOT en esta corrida

MOT v1.11 **no entró** en el entrenamiento: 0 documentos preparados y 0 admitidos. El recibo indica `unsafe-archive-or-layout`, etapa `article-validation`, asset `tha_voathai.tgz`. La corrida antigua no contenía contadores suficientes para identificar el motivo exacto. La corrección de filtro y diagnóstico se encuentra en la PR #835; no se atribuye a este run una adquisición MOT exitosa.

## Conclusión técnica

Esta corrida demuestra adquisición, preparación y consumo real por tres fuentes externas, checkpoint persistido y evaluación agregada por 30 idiomas / 97 variantes. También deja tres déficits claros: el optimizador de caracteres utiliza una fracción pequeña del material externo preparado; las muestras de caracteres están desbalanceadas por idioma (1.950 a 8.796); y MOT quedó completamente fuera.

No acredita comprensión humana, razonamiento semántico general, producción, ni finalización de DATA-30. El recibo indica `humanGold=false` y `productionEligible=false`. El siguiente experimento de muestreo equilibra familias **dentro de la etiqueta exacta**, manteniendo el gate de 97 variantes para evitar que una mayor dosis externa deteriore variantes regionales.
