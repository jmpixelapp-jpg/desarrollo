# DATA-30 — entrenamiento subléxico nativo con IndicCorpV2

**Estado:** implementación experimental en rama `data30/native-indiccorp-subword-mainline`, basada en el HEAD actual de `main`. Sigue siendo experimental y requiere CI y ejecución real antes de integrarse.

## Objetivo

El ejecutor `scripts/train-data30-native-indiccorp-subword.mjs` incorpora el subconjunto IndicCorpV2 CC0 fijado por commit al entrenamiento BPE de DATA-30, sin utilizar `train-neural-character-language-model.mjs` ni importar contratos, modelos o runtime de `3/`.

## Flujo real

1. Carga el corpus original DATA-30 y conserva su partición independiente train/test.
2. Descarga únicamente el subconjunto IndicCorpV2 aprobado para bengalí (`bn`), hindi (`hi`), tamil (`ta`) y urdu (`ur`).
3. Verifica el commit inmutable, el árbol de origen, los Git blob SHA-1, el tamaño, SHA-256, UTF-8, duplicados, script lingüístico y licencia CC0 mediante el preparador existente.
4. Añade los registros externos únicamente al conjunto train. No asigna variantes regionales: cada registro conserva su tag base exacto.
5. Entrena tokenizador BPE, MLP subléxico y Transformer dentro de DATA-30. Activa balanceo por familia de fuente para que el material externo no desaparezca entre las muestras del corpus propio.
6. Evalúa exclusivamente sobre el test retenido del corpus original. Los ejemplos externos no se reutilizan como validación ni test.
7. Guarda pesos, tokenizador e informe en un directorio privado fuera del repositorio. No publica texto ni identificadores de documentos.

## Ejecución

Desde `2/`:

```bash
npm run train:data30-native-indiccorp
```

Opcionalmente, define `DATA30_INDICCORP_ARTIFACT_DIR` para seleccionar otro directorio privado fuera del repositorio. No requiere secretos ni claves API.

## Evidencia que debe producir

El informe privado incluye:
- pin exacto de dataset, commit, árbol, licencia e integridad;
- documentos preparados por idioma;
- documentos propios de train y test;
- muestras reales del optimizador por modelo, fuente, familia e idioma;
- métricas held-out sobre el test propio, globales y por idioma/variante;
- límites explícitos: no gold humano, no prueba de comprensión y no aptitud para producción.

Un resultado de preparación no se considera consumo del optimizador. Solo se declara entrenamiento externo consumido si los contadores `training.samplesBySource[SOURCE_ID]` y `training.samplesBySourceFamily['licensed-external']` son positivos en ambos modelos.

## Límites y próximos pasos

- Este experimento aumenta la exposición de cuatro idiomas; no resuelve la cobertura externa de los 30 idiomas ni de los 97 tags.
- La evaluación sobre escritos propios mide transferencia al dominio del proyecto, no comprensión narrativa.
- La fuente externa es train-only. Se requiere ampliar fuentes compatibles para los demás idiomas y mantener independencia por obra.
- No se modifica el estado ni las métricas del entrenador principal `train-data30-neural-motor.mjs`: su informe sigue describiendo únicamente los 1.940 originales asistidos por IA.
- La implementación necesita revisión de código, CI y ejecución real en un entorno con Node.js 22.13+ antes de proponerse para integración.
