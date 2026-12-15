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
