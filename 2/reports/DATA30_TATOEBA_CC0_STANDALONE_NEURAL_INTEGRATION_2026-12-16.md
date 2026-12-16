# DATA-30 — Admisión Tatoeba CC0 al motor neuronal independiente

**Fecha:** 2026-12-16  
**Alcance:** exclusivamente `2/`.  
**Estado:** implementación y pruebas de contrato añadidas. La descarga oficial y el entrenamiento con datos Tatoeba reales todavía no se han ejecutado en esta entrega.

## Cambio implementado

El motor independiente `scripts/train-data30-neural-motor.mjs` ahora admite el corpus Tatoeba CC0 a través de su staging privado existente, sin usar el modelo auxiliar de perfiles n-grama:

1. `loadData30TatoebaCc0TrainingDocuments` lee solo `2/.private-training-corpus/tatoeba-cc0/<fecha>/`.
2. Comprueba que el directorio y los tres artefactos son archivos/directorios reales, no enlaces simbólicos.
3. Recalcula SHA-256 del export bruto y compara ruta, fecha, bytes y hash con `preparation-report.json`.
4. Revalida la policy vigente de Tatoeba, URL oficial, host final, CC0-1.0, número de registros y licencia.
5. Revalida cada registro: ID numérico, URL de sentencia, hash de texto NFC, idioma base exacto, ausencia de metadatos de audio/participante y split `train`.
6. No infiere variantes regionales: los registros Tatoeba solo se admiten con `languageTag === baseLanguage`.
7. El texto Tatoeba se normaliza a NFC durante la preparación y se vuelve a comprobar en la frontera del entrenador. Se excluyen coincidencias exactas con cualquier documento propio (incluidos validation/test) y se informa el total excluido.
8. La fuente entra al mismo conjunto de entrenamiento que consume el tokenizer, MLP y Transformer. El balanceo por familias de fuente queda activo si hay datos externos.
8. Los conjuntos propios de validación y test se reconstruyen y conservan sin material externo. El recibo conserva el fingerprint del test y reporta el consumo externo por fuente e idioma.

IndicCorpV2 y Tatoeba pueden activarse conjuntamente. El informe del entrenamiento ahora registra fuentes múltiples, documentos por fuente/idioma y hash/bytes del export Tatoeba, sin publicar el texto privado.

## Comandos para adquisición y entrenamiento reales

La descarga exige una fecha de recuperación nueva (no reutilizar el snapshot histórico). El export oficial CC0 se limita a 512 MiB en el importador actual y se conserva en el staging privado ignorado por Git.

**PowerShell:**

```powershell
npm --prefix 2 run download:tatoeba-cc0-training -- --dataset-version 2026-12-16 --skip-profile
$env:DATA30_INCLUDE_TATOEBA_CC0 = "true"
$env:DATA30_TATOEBA_CC0_VERSION = "2026-12-16"
npm --prefix 2 run train:data30-neural-motor
```

Para entrenar Tatoeba junto con IndicCorpV2, establecer también:

```powershell
$env:DATA30_INCLUDE_INDICCORP_V2 = "true"
```

El entrenamiento debe producir un recibo con `tatoeba-cc0` en `trainingPolicy.externalSourcesUsed` y con muestras efectivas en `samplesBySource` para MLP y Transformer. Solo entonces se contará como entrenamiento real de esa fuente.

## Corrección posterior a la primera CI del manifiesto preparado

La primera CI que ejercitó el cambio detectó un fixture de integración desactualizado: la prueba del motor construía un recibo Tatoeba sintético sin los nuevos campos `preparedBytes` y `preparedSha256`. El código de producción y la prueba unitaria del rechazo eran coherentes; falló una prueba de integración que debía modelar el nuevo contrato.

Se actualizó ese recibo de fixture en `2/tests/train-data30-neural-motor.test.mjs`. La ejecución fallida había completado 1.615 pruebas y fallado 1 por ese recibo incompleto; las suites de las carpetas 3 e integración 2→3 sí terminaron correctamente. La nueva CI del commit `5d87d559f860e5ddb643ed3fbf30dd93743ef535` está pendiente, por lo que todavía no se declara verde la validación posterior a la corrección.


## Endurecimiento adicional de integridad del artefacto preparado

La inspección del flujo real encontró que el recibo verificaba el export bruto, pero no fijaba criptográficamente el JSONL ya preparado que consume el entrenador. Se corrigió dentro de `2/`:

- El preparador registra `preparedBytes` y `preparedSha256` del JSONL exacto escrito en el staging privado.
- El motor standalone vuelve a leer el JSONL como bytes y exige que tamaño y SHA-256 coincidan con el recibo antes de parsear o admitir documentos.
- El validador rechaza recibos sin ese manifiesto y la prueba negativa cubre la ausencia del hash preparado.

Esto cierra una brecha entre el hash del archivo de origen y el artefacto derivado realmente usado para entrenar. No añade datos ni altera los conjuntos de validación/test.


## Pruebas añadidas

- Aceptación del esquema CC0 y rechazo de splits que no sean `train`.
- Rechazo de variantes regionales inferidas.
- Rechazo de texto alterado con hash obsoleto.
- Rechazo de recibos que no declaran el uso permitido.
- Prueba integrada de consumo por ambos optimizadores con fixtures sintéticos de IndicCorpV2 y Tatoeba.
- Comprobación de que el fingerprint del conjunto propio de test permanece idéntico al baseline.

Los fixtures de integración prueban el camino de software, no cuentan como corpus descargado ni como evidencia de mejora lingüística. La integración no se considera verificada hasta que CI complete estas pruebas en el commit más reciente.

## Límites y siguientes validaciones

- Tatoeba cubre solo los idiomas que efectivamente aparezcan en el export aceptado; no se le atribuyen 30 idiomas ni 97 variantes.
- La fuente no aumenta el inventario de escritos originales DATA-30, no produce gold labels y no se usa en evaluación.
- No se declara mejora en bits/byte, perplexity o generación hasta ejecutar una comparación real pareada con el mismo fingerprint de test.
- El límite de descarga de 512 MiB y la validación del host oficial permanecen como barreras deliberadas.
- La cobertura regional 97/97 sigue dependiendo del corpus propio y de evidencia exacta por variante.

## Resultado de validación CI (actualización 2026-12-16)

La ejecución [Area 2-3 narrative integration #16695](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49797689261), sobre el commit `ef26adf6e72e863f41f9ff0da8d59a3fb8d3cbc9`, terminó con conclusión `success`. El job completó correctamente compilación y type-check independientes de las carpetas 2 y 3, auditoría de cobertura del corpus externo, auditoría del corpus original, suite unitaria de la carpeta 2, suite unitaria de la carpeta 3 y pruebas reales de integración 2→3. Las etapas de adquisición humana opcionales aparecen como omitidas, no como adquisiciones realizadas.

Ese commit también hace explícito `gradientClipNorm: 1` en la configuración del Transformer standalone y prueba que el límite declarado coincide con el máximo norm observado en el recibo. Es una corrección de contrato/configuración del optimizador; no incorpora datos ni demuestra mejora lingüística.

**Límite de evidencia:** esta CI verifica código y fixtures. No demuestra que el motor DATA-30 independiente haya descargado Tatoeba, consumido muestras reales, entrenado checkpoints con esa fuente ni mejorado métricas. La ejecución paralela de adquisición Tatoeba observada en esta fecha ya completó descarga/preparación CC0, pero aún tenía pendiente la adquisición pública de Wikisource y, después, el entrenamiento/medición de su flujo separado. Ese flujo usa otro entrenador y no se contabiliza como entrenamiento del motor DATA-30 independiente.


## Validación CI

Los commits de esta integración disparan nuevos workflows de Área 2/3. El resultado se debe comprobar en GitHub Actions antes de marcar la suite como aprobada. Un estado `in_progress` o `pending` no equivale a éxito.

## Archivos modificados

- `2/scripts/train-data30-neural-motor.mjs`
- `2/tests/train-data30-neural-motor.test.mjs`
- Este informe, dentro de `2/reports/`

No se modifican carpetas `1/` ni `3/`, ni se incorporan secretos o claves API.
