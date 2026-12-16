# DATA-30 — auditoría del circuito de adquisición y entrenamiento externo (2026-12-16)

**Ámbito:** exclusivamente `2/` del repositorio `jmpixelapp-jpg/desarrollo`.  
**Tipo de cambio:** auditoría de integración y bloqueo operativo; no modifica permisos, fuentes ni políticas.  
**Estado:** hallazgos verificados en los archivos de `main` y en el artefacto agregado de CI descrito abajo.

## Hallazgo principal: existen dos circuitos distintos y no deben confundirse

### 1. Baseline narrativo DATA-77 / COMPRENSIÓN-30

El workflow `.github/workflows/comprension30-neural-training.yml` impone expresamente entrenamiento DATA-77 solo con escritos originales del proyecto y rechaza `COMPRENSION30_EXTERNAL_PACKAGE`. La verificación del informe exige `externalExamples === 0`.

La ejecución CI `49935350562` terminó correctamente y publicó el artefacto agregado `comprension30-data77-neural-training-report`. El informe documentado en el auditor de BPE indica 1.940 documentos leídos (457 train, 187 calibración y 1.296 evaluación), 3.686 ejemplos consumidos y cero ejemplos externos, cero fuentes externas y cero obras externas. La evaluación utiliza etiquetas débiles, no gold humano. Por ello, el éxito de ese workflow valida la ejecución del baseline original, no la incorporación de corpus externo a DATA-30.

### 2. Entrenador nativo BPE de DATA-30

El punto de entrada `2/scripts/train-wikisource-native-multisource.mjs` invoca directamente `train-data30-native-wikisource-subword.mjs`, sin importar el puente de Área 3. El entrenador nativo declara y registra el consumo efectivo por fuente, idioma, locale y familia; mantiene el test propio separado de las fuentes externas train-only y deja `comprehensionProven`, `humanGold` y `productionEligible` en `false`.

El CLI puede ejecutarse mediante `npm run train:wikisource-native --prefix 2`. La continuación de épocas se controla mediante `DATA30_NATIVE_TARGET_EPOCHS` (1–4), con checkpoint compatible. La mera existencia del comando, de los manifiestos o de los corpus preparados no demuestra que esta ejecución BPE se haya realizado.

## Bloqueo de transferencia a COMPRENSIÓN-30

Los workflows `.github/workflows/comprension30-external-narrative-training.yml` y `.github/workflows/comprension30-private-external-training.yml` mantienen sus jobs con `if: ${{ false }}`, con comentarios que exigen una revisión explícita de política antes de reactivarlos. Además, `2/scripts/build-wikisource-neural-training-package.mjs` exporta `COMPREHENSION30_WIKISOURCE_AREA3_BRIDGE_ENABLED = false` y rechaza la transferencia de texto externo.

Estas restricciones son deliberadas. Este cambio no las elimina, no intenta eludirlas y no cambia los workflows de Área 3. El workflow de adquisición Tatoeba/IndicCorp/Wikisource de Área 2 es un circuito separado y su ejecución debe auditarse con su propio recibo.

## Resultados de integración observados para los PR de esta tanda

- PR #920: entrenamiento DATA-77 completado con éxito; integración áreas 2→3 completada con éxito (19/19); verificación de contratos áreas 1–2–3 seguía en curso al consultar.
- PR #921: integración áreas 2→3 completada con éxito; verificación de contratos áreas 1–2–3 seguía en curso al consultar; el workflow DATA-77 de ese PR figura cancelado, por lo que no se cuenta como entrenamiento exitoso de ese commit.
- Ambos PR siguen abiertos y no fusionados al momento de esta auditoría.

## Condiciones para cerrar la brecha DATA-30 externa

1. Ejecutar el circuito nativo BPE de Área 2 con fuentes realmente disponibles y autorizadas; no basta con el workflow narrativo DATA-77.
2. Conservar el informe privado y comprobar que MLP y Transformer registran `samplesBySource`, `samplesByLanguage`, `samplesByLocale`, `samplesByLocaleAndSource` y `samplesBySourceFamily` coherentes con las filas train-only admitidas.
3. Verificar por separado qué fuente aporta muestras a cada uno de los 30 idiomas y 97 locales. La presencia de un idioma base no acredita una variante regional.
4. Comparar el modelo anterior y posterior con el mismo fingerprint de test reservado, mismo tokenizador cuando corresponda y métricas bits/byte, pérdida/perplejidad y resultados por idioma/variante.
5. Mantener las evaluaciones externas separadas de train; no promover el modelo ni declarar comprensión con etiquetas débiles o métricas de cobertura.

## Próximo paso operativo

La siguiente ejecución de entrenamiento que debe priorizarse es el CLI nativo BPE de Área 2, no repetir el baseline DATA-77. Antes de atribuir una mejora, se debe inspeccionar el recibo generado y confirmar muestras externas consumidas por cada optimizador. Si las restricciones vigentes impiden una fuente, se conserva como brecha documentada y se continúa con las fuentes que sí estén autorizadas.

**Conclusión:** hay un baseline narrativo propio que ya se ejecutó en CI, y hay un entrenador BPE nativo preparado para adquisición multifuente y reanudación. No hay evidencia en esta auditoría de que el BPE haya completado una nueva ejecución multifuente ni de que el modelo haya mejorado. DATA-30 permanece en desarrollo.
