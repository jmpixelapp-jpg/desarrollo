# DATA-30 — intake nativo de Wikisource al motor de Área 2

**Fecha:** 2026-12-15  
**Ámbito de cambios:** exclusivamente `2/`  
**Rama:** `data30/audit-native-training-boundary-20261215`  
**Pull request:** [#875](https://github.com/jmpixelapp-jpg/desarrollo/pull/875)

## Qué se implementó

1. `scripts/wikisource-native-training-intake.mjs` valida el JSONL privado de Wikisource contra el manifiesto de Área 2 sin construir ni utilizar un paquete de Área 3.
2. La admisión comprueba dataset/version, página y revisión fijadas, idioma/tag/edición, título, URL HTTPS, dominio público de la obra, licencia exacta de transcripción, revisión de derechos, longitud y SHA-256.
3. Los documentos admitidos se etiquetan como `wikimedia-wikisource`, `train` y se entregan al feed de entrenamiento de Área 2.
4. El trainer excluye duplicados frente al train existente y cualquier texto que coincida con calibration/held-out.
5. El reporte registra preparados, admitidos, idiomas, tags, duplicados y solapamientos; no publica texto.
6. `tests/wikisource-native-training-intake.test.mjs` cubre admisión correcta, pins/hash inválidos, licencias/derechos y deduplicación.

## Ejecución del intake nativo

Después de adquirir/preparar los registros con el pipeline DATA-148 y conservar el JSONL en staging privado:

```sh
DATA30_WIKISOURCE_PREPARED=/ruta/privada/prepared-training.jsonl \
node 2/scripts/train-neural-character-language-model.mjs
```

El manifiesto por defecto es:

`2/data/source-corpus-intake/wikisource-ai-review-manifest-2026-12-08.json`

Se puede fijar otro manifiesto ubicado dentro del repositorio mediante `DATA30_WIKISOURCE_MANIFEST`.

## Reglas de evidencia

- Preparado no significa admitido.
- Admitido no significa consumido por el optimizador.
- El consumo se acredita únicamente mediante `trainingSamplesBySource.wikimedia-wikisource > 0`.
- La mejora se acredita comparando el mismo holdout, no mediante cantidad de documentos.
- La revisión de derechos del manifiesto es `assistant-ai-evidence-review`; no se presenta como revisión humana independiente ni certificación jurídica.
- El intake actual cubre únicamente los tags declarados en el manifiesto. No convierte las 50 páginas en cobertura 97/97; las variantes regionales necesitan su revisión específica por obra y tag.

## Estado de validación de esta rama

PR #875 se abrió para ejecutar la validación de CI. En el momento de redactar este informe, el job transversal había iniciado pero no había finalizado. Por ello, las nuevas pruebas están escritas e integradas al recolector automático, pero aún no se declara su ejecución satisfactoria.

## Próximo paso obligatorio

Una vez que CI apruebe, ejecutar adquisición + trainer con `DATA30_WIKISOURCE_PREPARED`, verificar consumo real en el optimizador y comparar métricas del modelo antes/después en el mismo holdout de 30 idiomas y 97 tags. Si el workflow actual no proporciona el JSONL al trainer, adaptar el punto de orquestación en una intervención separada y autorizada; no reactivar el puente DATA-30 → COMPRENSIÓN-30.
