# DATA-30 — adquisición estructurada Wikidata CC0

Se añaden `2/scripts/acquire-wikidata-cc0.mjs` y `.github/workflows/data30-acquire-wikidata.yml`.

El script consulta el endpoint SPARQL oficial para los 30 códigos base, recupera etiquetas/descripciones y relaciones tipadas P31, P279, P361, P17 y P131, además de lemas del espacio Lexeme cuando están disponibles. Conserva URIs/IDs, idioma, fecha de adquisición, conteos y SHA-256 en un manifiesto. La salida es JSONL estructurado, sin convertir triples en oraciones inventadas.

La política oficial establece CC0 para datos estructurados de los espacios principal, Property, Lexeme y EntitySchema. Estos datos pueden apoyar relaciones semánticas estructuradas y recursos léxicos, pero no equivalen a anotación semántica contextual de frases, comprensión basada en evidencia, contexto discursivo ni variantes regionales. Un código base tampoco prueba los 97 tags exactos.

## Ejecución
`node 2/scripts/acquire-wikidata-cc0.mjs` con Node 22 y acceso HTTPS. Destino: `2/.private-training-corpus/sources/wikidata-structured/`.

## Fuentes
- https://www.wikidata.org/wiki/Wikidata:Licensing
- https://www.wikidata.org/wiki/Wikidata:Database_download
- https://query.wikidata.org/
