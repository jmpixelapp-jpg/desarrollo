# DATA-189 — adquisición multilingüe y diagnóstico de supervisión neuronal

**Fecha:** 8 de diciembre de 2026  
**Área:** DATA-30, carpeta `2/`  
**Estado:** dos paquetes privados validados; entrenamiento integrado combinado en ejecución.

## 1. Alimentación externa preparada

### LitBank — anotación publicada

- 298 ejemplos fuente-anotados.
- 1 obra, inglés base.
- Tareas: character 41, reference 147, event 93, dialogue 17.
- Licencia de anotación y transcripción: CC BY 4.0; obra subyacente de dominio público.
- Partición: train solamente. No se convierte ausencia de anotación en negativo.
- CI de preparación: [48045732726](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48045732726), SUCCESS.

### Wikisource — señales débiles multilingües

- 626 ejemplos débiles positivos, derivados de cinco revisiones/páginas exactas y tres obras.
- Español: 89; checo: 195; ucraniano: 342.
- Tareas: character 105, event 82, dialogue 148, reference 200, causal 24, coherence 34, memory 12, temporal 21.
- Transcripción CC BY-SA 4.0 y obra subyacente revisada como dominio público en Brasil. La atribución y ShareAlike se conservan por capa.
- Solo se crean positivos con evidencia textual exacta. No se infieren negativos a partir de ausencia de coincidencia.
- Los patrones lingüísticos están definidos únicamente para es/cs/uk. No se extrapolan a otros idiomas.
- Partición: train solamente; tres obras, sin contaminación entre particiones.
- CI de adquisición y exportación privada: [48045855062](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48045855062), SUCCESS.
- Informe agregado de exportación: 626 ejemplos, 3 idiomas, 3 obras, 626 derechos revisados; el texto no se publica.

### Paquete combinado esperado

298 LitBank + 626 Wikisource = **924 ejemplos externos** en cuatro idiomas base (en/es/cs/uk), dos fuentes y cuatro obras. Los 924 son material de entrenamiento, no un conjunto de evaluación independiente. El paquete combinado se mueve a `RUNNER_TEMP` durante la ejecución; no se incorpora texto de corpus al repositorio.

## 2. Diagnóstico del entrenamiento anterior

Ejecución base anterior a la nueva integración DATA-30: [48042954036](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48042954036).

- Motor: `locale-segmented-unicode-token-elman-rnn-bptt-multitask-v2`, versión 0.5.0.
- 3.954 ejemplos de entrenamiento, 1.496 de calibración y 10.368 de evaluación.
- El conjunto de escritura original cubría 30 idiomas y 97 tags en las tres particiones; esa cobertura describe presencia de datos/etiquetas, no competencia demostrada.
- Evaluación contra etiquetas débiles: accuracy global aproximada 0,843, pero macro-F1 por tarea solo 0,438–0,536 y balanced accuracy 0,481–0,534.
- Recall de la clase positiva por tarea: character 0,140; memory 0; event 0,082; dialogue 0,169; reference 0,110; temporal 0; causal 0; coherence 0.

**Conclusión:** el accuracy global está dominado por la clase negativa. El motor todavía no demuestra comprensión narrativa robusta; cuatro tareas no recuperan positivos en esa evaluación débil. No se debe declarar el modelo terminado ni validar razonamiento con estos resultados.

## 3. Integración y límites

Se añadió una ejecución que toma ambos paquetes producidos por DATA-30, los combina fuera del repositorio y llama al entrenador existente de COMPRENSIÓN-30 sin modificar archivos de Área 3. La ejecución integrada actual es [48046247198](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48046247198); el resultado final y las métricas deben registrarse cuando concluya.

## 4. Próximas prioridades técnicas

1. Aumentar positivos con evidencia para memory, causal, temporal y coherence; son las mayores carencias del baseline.
2. Incorporar fuentes revisadas en más idiomas, no solo es/cs/uk; ampliar por obra y no inflar tags con textos traducidos sin revisión de variante.
3. Mantener LitBank y Wikisource como train-only mientras no exista un test externo independiente por obra/idioma.
4. Separar métricas por idioma, variante, tarea, clase y origen (fuente anotada vs. weak labels).
5. Exigir un umbral de recall y macro-F1 por tarea antes de marcar el modelo como apto; accuracy global no basta.
6. No etiquetar las señales léxicas como comprensión, razonamiento, gold ni revisión humana.

## 5. Archivos de implementación

- `scripts/prepare-litbank-neural-feed-input.mjs`
- `scripts/prepare-wikisource-neural-feed-input.mjs`
- `scripts/export-neural-training-feed.mjs`
- `tests/prepare-litbank-neural-feed-input.test.mjs`
- `tests/prepare-wikisource-neural-feed-input.test.mjs`
- `tests/export-neural-training-feed.test.mjs`
- `docs/DATA_188_NEURAL_TRAINING_FEED_CONTRACT.md`

Los paquetes JSONL y los textos originales se conservan en staging privado y no se suben como artefactos. Solo se publican manifiestos agregados y métricas.
