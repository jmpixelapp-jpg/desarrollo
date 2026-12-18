# DATA-30 — Ajuste experimental del clipping Transformer nativo

Fecha: 18-12-2026  
Rama: `codex/data30-long-doc-balanced-retrieval-20261218`  
Ámbito: exclusivamente `2/`

## Evidencia recuperada

Se descargaron y verificaron los artefactos de dos ejecuciones anteriores de GitHub Actions:

- Run `50394231695`, artefacto `data30-native-multisource-30`: checkpoints del experimento nativo con Wikisource, Tatoeba CC0, IndicCorpV2 y MOT v1.11. El entrenamiento completó tres épocas, pero falló al generar el informe pareado porque el validador rechazaba `perExternalLocaleSampleLimit`. El artefacto conserva checkpoints, pero no un informe held-out final.
- Run `50394247812`, artefacto `data30-neural-run-213`: baseline completado con informe de evaluación.

### Consumo real del experimento nativo

Los dos optimizadores registraron el mismo recibo:

- 94.496 documentos de entrenamiento.
- 30 idiomas base y 97 tags de variante.
- 48.000 muestras por optimizador; 1.600 por idioma base.
- 35.245 muestras de fuentes originales del proyecto y 12.755 muestras externas licenciadas.

Muestras externas consumidas por cada optimizador:

| Fuente | Muestras |
|---|---:|
| Tatoeba CC0 | 6.181 |
| MOT v1.11 | 3.118 |
| Wikimedia Wikisource | 2.496 |
| IndicCorpV2 | 960 |
| **Total externo** | **12.755** |

Las cuatro fuentes llegaron a ambos optimizadores. Esto no demuestra por sí solo calidad lingüística ni comprensión.

### Problema medido del Transformer

El checkpoint registra `gradientClipNorm: 1` y 48.000 pasos recortados en cada una de las tres épocas: 100 % de los 144.000 pasos.

| Época | Norma media | Norma máxima | Pasos recortados |
|---|---:|---:|---:|
| 1 | 12,842 | 15,856 | 48.000 |
| 2 | 15,030 | 15,980 | 48.000 |
| 3 | 13,933 | 15,478 | 48.000 |

La pérdida de entrenamiento del Transformer bajó de 6,6853 a 6,3630. La del MLP bajó de 6,6316 a 5,3834. No existe evaluación held-out final de esta ejecución fallida; no se infiere generalización desde la pérdida de entrenamiento.

## Cambio aplicado

Se añade `transformerGradientClipNorm` al perfil nativo:

- Valor predeterminado experimental: `15`.
- Variable de entorno: `DATA30_NATIVE_TRANSFORMER_GRADIENT_CLIP_NORM`.
- Rango: número finito entre `0.000001` y `100`.
- Se incluye en el fingerprint y en la validación del informe.
- Se aplica explícitamente al Transformer en los entrenadores nativo y BPE compartido. El clipping del MLP conserva su configuración independiente.

El valor 15 se elige como siguiente experimento porque está cerca del máximo observado (15,98) y evita el régimen demostrado de recortar todos los pasos con umbral 1. No es un valor óptimo demostrado.

El nuevo valor forma parte del fingerprint, por lo que el experimento debe iniciar con identidad/checkpoints distintos y no mezclar pesos entrenados bajo el perfil anterior.

## Referencia de evaluación previa (no comparable directamente)

El baseline `DATA30-OWNED-CORPUS-NEURAL-MOTOR-BASELINE` entrenó ocho épocas y evaluó 582 documentos held-out:

- MLP: 3,457 bits/byte, perplexity 203,91 y precisión next-token 4,68 %.
- Transformer: 3,238 bits/byte, perplexity 145,56 y precisión next-token 6,15 %.

Ese baseline consumió 91.066 documentos externos, con distribución desigual: Tatoeba aportó 41.515 documentos en inglés, 23.143 en ruso, 14.202 en francés y 8.175 en bengalí, frente a 2 en árabe, 2 en japonés y 1 en chino. El total de documentos externos no equivale a cobertura equilibrada.

El baseline usa otra configuración y otro fingerprint de evaluación; no se compara directamente con el experimento nativo ni con el siguiente run.

## Validación pendiente

- Ejecutar pruebas de perfil, fingerprint, límites y aplicación del clipping.
- Repetir adquisición y entrenamiento nativo con el nuevo fingerprint.
- Obtener evaluación held-out por 30 idiomas y 97 variantes.
- Comparar ambos modelos usando el mismo test split y métricas idénticas.

Hasta completar esos pasos, este cambio es un experimento motivado por telemetría, no una mejora de calidad demostrada.

## Corrección de propagación del perfil — 18-12-2026

La revisión posterior al commit detectó que el valor estaba declarado en `RATE_FIELDS` y leído, pero no se copiaba al objeto `profile` antes de calcular el fingerprint. Eso dejaba el campo fuera del perfil efectivo, hacía que el entrenador recibiera `undefined` y provocaba que el validador del informe esperara un campo que el productor no emitía. Se corrigió la construcción del perfil para incluir `transformerGradientClipNorm` antes del hash. Se amplió la prueba para comprobar el valor predeterminado, la longitud del fingerprint y que declarar explícitamente el mismo valor no cambia la identidad efectiva. La CI del nuevo commit debe confirmar toda la integración.


## Recibo de ejecución — 18-12-2026

El commit `dd4e590d4de8d899cf09dcd8baafabd6629055a6` añade el umbral efectivo `transformerGradientClipNorm` al bloque superior `training` de `report.json`, además del perfil fingerprinted. La prueba de integración comprueba que el productor exponga el mismo valor del perfil en el recibo principal. Esto facilita auditar la configuración usada sin reconstruirla desde campos internos.

La ejecución de Actions disparada por ese commit (`50403018608`) permanece pendiente porque el grupo de concurrencia de adquisición multifuente sigue ocupado por una ejecución anterior (`50399103389`), cuyo paso de adquisición/entrenamiento no ha publicado artefactos ni registros descargables. Por tanto, esta ampliación del recibo está implementada pero aún no validada por CI ni por un nuevo entrenamiento. No cancelar la ejecución previa ni alterar los workflows para eludir la cola.
