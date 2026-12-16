# DATA-30 — aislamiento del staging privado Wikisource (2026-12-16)

## Hallazgo corregido

La ruta de adquisición nativa preparaba `prepared-training.jsonl` en `2/.private-training-corpus`. Aunque el directorio estuviera ignorado por Git, seguía dentro del árbol del repositorio y no satisfacía el aislamiento exigido para corpus descargados.

## Cambio aplicado en esta rama

- `DEFAULT_PRIVATE_ROOT` pasa a `~/.data30-wikisource-private`.
- `DEFAULT_REPORT` pasa al mismo espacio privado del usuario.
- `runWikisourcePinnedPublicSeed` recibe `outputRoot`, lo valida con `resolveWikisourcePrivateOutputRoot` contra la raíz del repositorio y se lo entrega explícitamente al preparador.
- El runner `train-wikisource-native-multisource.mjs` deriva la ruta preparada desde `DATA30_WIKISOURCE_PRIVATE_ROOT` (por defecto `~/.data30-wikisource-native`) y utiliza un subdirectorio `prepared-corpus`.
- El test del runner usa un directorio temporal externo y comprueba que la ruta de texto preparada queda bajo ese directorio, nunca bajo `2/`.

## Privacidad y compatibilidad

No se cambia el manifiesto de licencias, la admisión de documentos, el split train-only, el optimizador ni el holdout. Los textos fuente y los checkpoints permanecen fuera del repositorio. Si se configura manualmente una raíz dentro del repositorio, la validación la rechaza.

## Validación

La CI del commit anterior `c8e44d38b67a6f17917c1d95d20cde33ef24786e` terminó correctamente: build de las tres áreas, suite de Área 2, auditoría de corpus QA 30/97, suite de Área 3 e integración cruzada real. Esa ejecución valida el head anterior, no estos commits posteriores.

La corrección de aislamiento quedó en la rama de PR #910 y debe validarse en una nueva ejecución de GitHub Actions antes de considerarla aceptada.

## Estado honesto

- Aislamiento de staging privado: corregido en código, pendiente CI del nuevo head.
- Entrenamiento con snapshots públicos reales y recibo privado: todavía no acreditado.
- Comparación baseline/candidato con el mismo fingerprint held-out: pendiente.
- Comprensión lingüística y producción en 30 idiomas / 97 variantes: no demostradas.
