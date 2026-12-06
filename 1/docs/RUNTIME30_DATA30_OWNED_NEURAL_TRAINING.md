# Entrenamiento neuronal privado con corpus original DATA-30

**Fecha de autorización:** 2026-12-06  
**Área ejecutora:** RUNTIME-30 (carpeta 1)  
**Entrada:** corpus original propio DATA-30 (carpeta 2)  
**Estado:** pipeline implementado y primera ejecución real completada en runner efímero; checkpoint eliminado tras evaluación, sin retención ni publicación.

## 1. Alcance autorizado

La orden maestra del propietario del 2026-12-06 establece que el motor neuronal propio debe aprender de los datos de DATA-30. Esta autorización permite entrenar privadamente con los escritos originales creados por el proyecto y registrados en el manifiesto DATA-30.

Esta vía es independiente del entrenamiento con obras externas autorizadas. No amplía ni sustituye la allowlist externa de RUNTIME-30 y no habilita contenido de terceros adicional.

## 2. Clasificación y límites

El registro AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS declara 1.940 documentos, 30 idiomas base y 97 tags exactos. Su procedencia declara:

- `assistant-generated-original-project-writing`;
- `origin=project-created`;
- `humanAuthored=false`;
- `thirdPartyContentUsed=false`;
- `goldStatus=not-gold`;
- `productIntakeEligible=false`.

Por tanto, esta vía es **entrenamiento con datos sintéticos originales del proyecto**, no entrenamiento con corpus humano auténtico. No se puede usar para afirmar validación nativa, gold, competencia regional ni calidad lingüística demostrada.

Los checkpoints y reportes de esta vía se identifican separadamente de los checkpoints derivados de las 30 obras externas autorizadas. No se mezclan los contadores de ambas procedencias.

## 3. Validación de entrada y partición

El script `scripts/train-data30-owned-neural-runtime30.mjs`:

1. Lee el registro DATA-30 y el registro canónico de objetivos 30/97.
2. Comprueba hashes de los 15 shards JSONL y calcula un hash de manifiesto de entrenamiento.
3. Verifica exactamente 1.940 documentos, 30 idiomas base, 97 tags y 20 documentos por tag.
4. Rechaza IDs/textos duplicados, tags no catalogados, discrepancias idioma/tag, Unicode UTF-16 malformado o metadatos de procedencia incompatibles.
5. Exige que cada registro sea original del proyecto, no humano, no tercero y no gold.
6. Reserva cuatro documentos por cada tag como holdout; los 16 restantes por tag forman entrenamiento. La partición se determina por SHA-256 del ID de documento y no por el orden de los shards.
7. Entrena el modelo propio usando el ID del corpus como origen de procedencia y el hash del manifiesto para fijar la entrada exacta.
8. Evalúa el checkpoint en los 388 documentos holdout y registra métricas agregadas y por tag, sin imprimir ni persistir textos fuente en el informe.

## 4. Privacidad

- Checkpoint y reporte se escriben fuera del repositorio.
- Directorio privado con permisos restrictivos; checkpoint con modo 0600.
- No se publican pesos, extractos, textos fuente ni contenido de entrenamiento en Git.
- El reporte contiene hashes, cantidades, configuración y métricas; no contiene texto.
- La distribución de checkpoints permanece bloqueada hasta auditoría de memorización/regurgitación, licencia y privacidad.

## 5. Ejecución

Desde la carpeta 1:

```sh
npm run train:data30-owned-neural
```

La salida por defecto se coloca bajo RUNNER_TEMP o el directorio temporal del sistema. Puede ajustarse con --output=PATH, --epochs=N, --learning-rate=N, --embedding-size=N, --max-vocabulary=N, --seed=N y --overwrite.

## 6. Criterio de evidencia

El pipeline y las pruebas de integridad no demuestran que el entrenamiento haya terminado. Solo se registrará entrenamiento ejecutado cuando el runner complete el comando y produzca:

- checkpoint privado con hash y tamaño;
- manifiesto exacto y hashes de shards;
- 1.552 documentos de entrenamiento y 388 holdout;
- 97/97 tags representados en ambos conjuntos;
- pérdida final finita y métricas holdout finitas por tag;
- evidencia del workflow/ejecución y limpieza de temporales.

La evaluación es interna y sobre datos sintéticos del mismo proyecto. No equivale a gold independiente, comprensión universal, ni validación humana.

## 7. Primera ejecución real — 2026-12-06

**Workflow:** [RUNTIME-30 private training from DATA-30 owned corpus #47626380850](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47626380850) — **success**. El runner completó build, pruebas del puente, entrenamiento, evaluación y limpieza de checkpoint/temporales.

- Datos validados: 1.940 documentos; 30 idiomas base; 97 tags.
- Partición exacta: 1.552 documentos de entrenamiento (16 por tag) y 388 holdout (4 por tag).
- Ejemplos: 429.448 de entrenamiento y 108.082 de evaluación.
- Modelo: `runtime30-multilingual-context-window`, versión 0.3.0, checkpoint schema `runtime30-position-aware-char-context-v3`.
- Configuración: semilla 30120626; una época; learning rate 0,02; embedding 4; vocabulario máximo 512.
- Pérdida final de entrenamiento: 3,1765266.
- Holdout: NLL 5,3153156; exactitud top-1 global 12,5849%; macro promedio top-1 por tag 12,0266%.
- Diez tags tuvieron top-1 igual a cero en este baseline: `el`, `el-GR`, `ja`, `ja-JP`, `zh-CN`, `zh-Hans-CN`, `zh-Hant`, `zh-Hant-TW`, `zh-HK` y `zh-TW`. Se observan brechas severas que requieren trabajo de tokenización, representación y capacidad, especialmente en griego, japonés y variantes chinas.
- Checkpoint generado: 103.077 bytes; SHA-256 `27bec83692dd5bdfc29ea31bb156447b58386adebc215c8eb472675526f9c8dc`. Manifiesto SHA-256 `53d88e7c7de039164b309c2510739b368609bc34812a01bf0cba70d23257b4ef`.
- El checkpoint solo existió en el almacenamiento privado temporal del runner; se eliminó correctamente y no se subió como artefacto. El hash permite identificar la salida, pero no recuperar el checkpoint eliminado.

**Interpretación:** queda demostrada una ejecución de aprendizaje neuronal propia sobre 30/97 tags y evaluación disjunta por documento. Las métricas son débiles y proceden de textos sintéticos originales del proyecto; no demuestran comprensión, razonamiento, competencia regional humana ni generalización a textos auténticos. La exactitud top-1 no se comparó todavía con un baseline estadístico de frecuencia; no debe presentarse como mejora relativa.

## 8. Experimento de capacidad ampliada — ejecución real 2026-12-06

**Workflow:** [RUNTIME-30 private training from DATA-30 owned corpus #47627514891](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47627514891) — SUCCESS. Se ejecutaron dos configuraciones sobre la misma partición determinista y el mismo corpus original sintético DATA-30, con el modelo v0.4.0.

| Métrica | Baseline 512/4 | Mayor capacidad 2.048/8 |
|---|---:|---:|
| Épocas | 1 | 1 |
| Embedding | 4 | 8 |
| Vocabulario máximo | 512 | 2.048 |
| Pérdida train | 3,22895 | 3,47312 |
| NLL holdout | 4,32897 | 3,90944 |
| Top-1 global | 12,3018 % | 13,2002 % |
| Macro top-1 (97 tags) | 10,9966 % | 12,3542 % |
| Tags con top-1 cero | 14 | 1 |
| Checkpoint bytes | 103.476 | 729.547 |

La configuración 2.048/8 reduce el NLL holdout en 0,41952 (aprox. 9,69%), aumenta top-1 global en 0,8984 puntos porcentuales y macro top-1 en 1,3576 puntos. Los tags con top-1 cero bajan de 14 a uno: únicamente `ja` sigue en cero; varias variantes chinas y griegas mejoran, aunque conservan exactitud muy baja. La pérdida train es mayor con la configuración ampliada tras una sola época, por lo que se requiere estudiar convergencia y regularización antes de concluir que la capacidad mayor generaliza mejor.

### Comparación obligatoria contra baseline estadístico

El mismo workflow #47627792145 añadió un baseline sin contexto: por cada tag predice siempre el carácter más frecuente observado en sus documentos de entrenamiento. Sobre los mismos 108.082 ejemplos holdout:
- Baseline frecuencia: top-1 global **15,2939%**, macro top-1 **14,5453%**.
- Modelo neuronal 512/4: top-1 global 12,3018%, macro 10,9966%.
- Modelo neuronal 2.048/8: top-1 global 13,2002%, macro 12,3542%.

Por tanto, el modelo 2.048/8 mejora frente al modelo neuronal pequeño, pero todavía queda por debajo del baseline de frecuencia en 2,0938 puntos porcentuales globales y 2,1911 puntos macro. No se promueve ninguna configuración como ganadora. El NLL neuronal no es directamente comparable con el baseline mayoritario, que solo emite una clase y no una distribución probabilística.

### Siguiente experimento de convergencia

El workflow añade una tercera configuración sobre el mismo split: vocabulario 2.048, embedding 8, tres épocas, learning rate 0,01 y semilla 30120628. Su objetivo es comprobar si más pasos de optimización cierran la brecha con el baseline de frecuencia. El resultado está pendiente de CI; no se presupone que más épocas mejoren generalización.


Ambos checkpoints (SHA-256 baseline `8c30cb87fdc772af7a7ca09d71714b74540f9a4c09e73dfd9ee37e443a4b343a`; ampliado `08d15bf7783e30a1b5c6f12dd67a95db16e5a670861442a642c569b445dfb92c`) se mantuvieron solo en el runner privado y se eliminaron después del informe. No se publicaron pesos ni textos.

**Interpretación:** mejora clara en estas métricas internas, pero el holdout proviene del mismo corpus sintético del proyecto. No es gold independiente ni prueba de competencia lingüística humana, comprensión semántica o razonamiento general. No se comparó aún contra baseline estadístico de frecuencia.

## 9. Próximos pasos


- Ejecutar type-check, suite focal y suite completa de Área 1 sobre el HEAD actualizado que incorpora el baseline de frecuencia por tag.
- El baseline de frecuencia ya se ejecutó en [#47627792145](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47627792145): top-1 15,2939% global y 14,5453% macro. El modelo 2.048/8 sigue por debajo (13,2002% y 12,3542%); no promoverlo. Investigar objetivos de entrenamiento, optimizador, inicialización, regularización y más épocas/contexto para superar el baseline sin sobreajuste.
- Mejorar las variantes débiles (japonés, chino, tailandés, griego y hebreo) con segmentación/tokenización apropiada, más contexto y evaluación por escritura; no inferir mejora desde un único promedio.
- Añadir auditoría de memorización y prueba adversarial de extracción antes de conservar o distribuir cualquier checkpoint.
- Comparar por tag la pérdida y exactitud, detectar idiomas/variantes con desempeño deficiente y corregir el modelo sin ocultar resultados.
- En paralelo, DATA-30 continúa adquiriendo fuentes externas autorizadas y ampliando corpus; no se detiene por este entrenamiento.
