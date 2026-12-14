# DATA-30 — entrenamiento real Tatoeba CC0 + IndicCorpV2 (2026-12-13)

## Ejecución verificable

- Workflow: `DATA-30 fresh Tatoeba CC0 neural training`
- Run: `49082955409`
- Resultado: `success`
- Repetición determinista independiente del mismo pipeline: [run 49083794954](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49083794954), `success`; reprodujo 94.175 muestras de LM y 3,031408 bits/byte.
- Fecha de recuperación Tatoeba: `2026-12-12`
- SHA-256 del export Tatoeba CC0: `f0638ae2554c98fd1d9ffcd0c0036f1da2c3d38514b25c6d3cf1208b149fa5dc`
- IndicCorpV2: commit `cc702752758fc4ee2c62ce0bdd1e7a0acbb8b0eb`, CC0-1.0; verificación de árbol y blobs inmutables.
- Artefacto agregado/modelos: `data30-tatoeba-cc0-neural-2026-12-12`, SHA-256 del ZIP `a2919bb0e705e1bff37ee705c09e1062f05c3f205652a3fb0c7d904cfe085a59`.

La adquisición y preparación Tatoeba terminó, los dos datasets se conectaron al entrenamiento, el evaluador independiente cubrió las 97 parejas idioma-variante y el workflow verificó que no se publicaran textos brutos. El runner eliminó los directorios privados al finalizar.

## Documentos admitidos

| Fuente | Documentos train | Cobertura de idioma |
|---|---:|---:|
| Tatoeba CC0 | 86.970 | 20 idiomas base |
| IndicCorpV2 CC0 | 13.607 | bn, hi, ta, ur |
| Total de documentos externos | 100.577 | Unión de ambas fuentes |

IndicCorpV2 por idioma: bengalí 3.332; hindi 3.730; tamil 3.606; urdu 2.939. La unión aporta 22 de los 30 idiomas base. Quedan sin documento externo en esta ejecución: coreano (ko), turco (tr), persa (fa), indonesio (id), vietnamita (vi), griego (el), rumano (ro) y tailandés (th). La cobertura de evaluación 30/97 procede del corpus completo de DATA-77, no de estas fuentes externas. Los documentos admitidos no se deben confundir con muestras del optimizador: los topes de muestreo hacen que los contadores sean distintos. El entrenador compara hashes SHA-256 de texto normalizado contra train propio, suplementos y particiones de calibración/test antes de admitir Tatoeba; los documentos preparados, duplicados rechazados y solapamientos se informan por separado.

## LM autoregresivo de caracteres

Evaluación test fija: 5.000 muestras, 8.317 bytes objetivo, 30 idiomas y 97 variantes.

| Candidato | Muestras train | Bits/byte test |
|---|---:|---:|
| Referencia v0.3, presupuesto 48k | 48.000 | 3,250118 |
| Alimentación ampliada v0.5, presupuesto 96k | 94.175 | 3,090353 |
| Capacidad ampliada v0.7, presupuesto 96k | 94.175 | **3,031408** |

El candidato v0.7 mejoró aproximadamente 6,7 % frente a la referencia v0.3 en bits por byte sobre el mismo test. Exactitud de siguiente carácter del candidato: 19,68 %. La cobertura de test fue 30/30 idiomas y 97/97 variantes. El candidato sigue siendo experimental.

Consumo efectivo en el candidato v0.7: Tatoeba 976 muestras e IndicCorpV2 226 muestras. El entrenador ahora exige y reporta muestras del optimizador para cada locale externo admitido, no solo una contribución global por fuente. Esto demuestra que ambas fuentes llegaron al optimizador, pero también deja una oportunidad clara para aumentar su peso en el LM de caracteres sin deteriorar el test. La mera cifra de 86.970 documentos Tatoeba no implica que todos se convirtieran en muestras. La ablación de dosis externa v1.1 consumió 13.746 muestras externas (11.346 Tatoeba y 2.400 IndicCorpV2), pero obtuvo 3,085106 bits/byte: mejor que la referencia, aunque peor que 3,031408 del candidato v0.7. Por eso no se seleccionó la dosis externa mayor solo por consumir más corpus.

## Tokenizador BPE y modelos subléxicos

El tokenizador seleccionó documentos train de las dos fuentes. En la distribución BPE equilibrada se usaron 48.000 muestras: Tatoeba 11.346 e IndicCorpV2 2.400; total externo 13.746.

| Arquitectura | Bits/byte test | Muestras test |
|---|---:|---:|
| BPE-MLP | 3,514871 | 3.840 |
| BPE Transformer | 3,227910 | 3.840 |

Aunque el Transformer obtuvo menor pérdida agregada en el test, no superó el control de robustez de calibración y **no fue seleccionado**. La calibración cubrió 30 idiomas y 97 variantes; 10 variantes retrocedieron, y la regresión máxima fue 0,2637. Los principales retrocesos se observaron en id, it-IT, it, cs e id-ID. El gate de regresión se conserva; no se debilita para forzar una selección.

## Próximo experimento

Una segunda ejecución reduce la tasa de aprendizaje del Transformer de 0,015 a 0,01 manteniendo corpus, tokenizador, arquitectura, muestras, épocas y semilla. Se busca reducir regresiones regionales. Solo se considerará una mejora si la nueva calibración supera el mismo gate y la evaluación test independiente confirma el resultado.

Además, el siguiente ciclo incorpora automáticamente MOT v1.11 cuando ya existe una fuente externa train-only activa. El importador descarga secuencialmente nueve assets fijados por SHA-256, admite únicamente artículos con `site_language` exacto y URL HTTPS, prepara hasta 512 documentos por idioma para bn, zh, el, fa, ko, pt, th, ur y vi, conserva atribución CC BY 4.0 y elimina el JSONL privado inmediatamente después de cargarlo en memoria. Si los controles de release, licencia, hash o artículo fallan, MOT opcional se omite y el informe registra la clase de fallo; no se relajan los controles. Esta fuente puede ampliar la unión externa de 22 a 27 idiomas base, pero nunca demuestra variantes regionales adicionales.

## Límites

- Tatoeba cubrió 20 de los 30 idiomas; IndicCorpV2 cubrió cuatro. Ninguna de las dos fuentes, por sí sola, certifica cobertura externa 30/30.
- El test del proyecto es un conjunto de desarrollo retenido, no una evaluación gold humana.
- Los modelos y checkpoints son experimentales, no aptos para producción.
- Los datos originales y checkpoints privados no se publicaron; el artefacto conserva solo modelos y reportes agregados necesarios para reproducir la auditoría.
