# DATA-30 — adquisición e inventario UD 2.19

Se incorpora `2/scripts/acquire-ud-2.19.mjs` y `.github/workflows/data30-acquire-ud.yml`.

El script resuelve el handle oficial LINDAT `https://hdl.handle.net/11234/1-6316`, localiza el archivo exacto `ud-treebanks-v2.19.tgz`, lo descarga, calcula SHA-256, valida rutas del tar y conserva los archivos originales. Recorre cada directorio `UD_*`, lee su `README` y `LICENSE`, extrae la declaración de licencia y cuenta sentencias/tokens anotados por split en los archivos CoNLL-U. Publica un inventario JSON como artefacto privado de Actions.

**Regla conservadora:** solo PD/CC0 se marca automáticamente admisible. CC BY/CC BY-SA se deja para revisión individual de obligaciones de atribución/share-alike; NC y ND se excluyen. No se asume que una licencia del repositorio sustituya los términos del corpus original. La salida es inventario, no incorporación al entrenamiento.

UD 2.19 se publicó el 15-11-2026 y contiene 402 treebanks / 226 códigos lingüísticos. Sus anotaciones CoNLL-U pueden apoyar morfología y sintaxis donde haya UPOS, FEATS y dependencias. No demuestra cobertura de los 97 tags regionales ni supervisa las otras tareas. Se preservan README, LICENSE y splits oficiales.

## Ejecución
`node 2/scripts/acquire-ud-2.19.mjs` con Node 22 y salida HTTPS. Destino predeterminado: `2/.private-training-corpus/sources/ud-v2.19/`.

## Fuentes
- Descarga y release: https://universaldependencies.org/download.html
- Licencias y responsabilidad de cada treebank: https://universaldependencies.org/contributing/licensing.html
- Archivos esperados por treebank y CoNLL-U: https://universaldependencies.org/contributing/repository_files.html
- Registro LINDAT: https://hdl.handle.net/11234/1-6316
