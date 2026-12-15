# DATA-30 — gate de locales exactos en el tokenizador BPE

**Fecha:** 2026-12-15  
**Commit:** `dae8b941cb22a8ddfaf85dfaeb16560579a58ac3`  
**Ámbito:** `2/scripts/train-neural-character-language-model.mjs`

## Cambio implementado

Antes de entrenar o restaurar el checkpoint del tokenizador BPE, el pipeline ahora calcula el soporte de documentos de entrenamiento para cada par exacto `idioma|variante` presente en `TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE`.

- Registra `tokenizerTrainingDocumentsByVariant` en el informe agregado.
- Registra `tokenizerTrainingLocalePairs`.
- Registra `tokenizerMissingTargetLocales`.
- Detiene el entrenamiento si falta cualquier locale objetivo en el split train.

Esto impide que una evaluación con 97 variantes se confunda con evidencia de que el tokenizador recibió datos de entrenamiento de las 97 variantes. La comprobación ocurre sobre documentos seleccionados para BPE y antes de reutilizar el checkpoint, por lo que también protege la ruta de caché.

## Validación automatizada activada

El push activó el workflow [DATA-30 autoregressive neural LM smoke training — run 49525358675](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49525358675), que entrena ambos candidatos autoregresivos sobre DATA-77 y verifica calibración, evaluación reservada y generación en los 30 idiomas.

**Estado al documentar:** workflow en ejecución; no se atribuye éxito hasta que GitHub Actions publique la conclusión final.

## Alcance y limitaciones

- El gate comprueba presencia de al menos un documento por locale, no suficiencia estadística ni diversidad de obras.
- El gate no declara calidad lingüística, comprensión ni producción.
- Si falla, el listado exacto de locales ausentes queda en el error de ejecución para orientar adquisición.
- No se modifica ningún archivo fuera de `2/`; el workflow existente en la raíz solo se activa por el cambio de la ruta del script de Área 2.

## Refuerzo verificable del gate — 2026-12-15

**Commit de implementación:** `5496b11616bb20b1c985eeb53f01a9f0c023bdcb`

La lógica de cobertura se extrajo a `2/scripts/tokenizer-locale-coverage.mjs` para que el control de los 97 pares exactos sea una función pura y testeable, reutilizada directamente por el pipeline de entrenamiento.

Se añadieron `2/tests/tokenizer-locale-coverage.test.mjs`, con pruebas para:
- contar pares idioma-variante realmente presentes en los documentos seleccionados para BPE;
- detectar variantes regionales ausentes aunque el idioma base sí esté presente;
- rechazar documentos y mapas objetivo mal formados, en lugar de degradar silenciosamente el control.

El informe de entrenamiento sigue publicando el inventario agregado por variante, el número de pares observados y los locales ausentes. El gate continúa ejecutándose antes de restaurar o entrenar el checkpoint BPE.

**Validación pendiente tras este commit:** GitHub Actions creó los workflows DATA-30 smoke training, DATA-30 Tatoeba CC0, integración 2→3 e integración contractual transversal. Al momento de esta actualización estaban pendientes/en ejecución; no se atribuye éxito hasta revisar sus conclusiones.
