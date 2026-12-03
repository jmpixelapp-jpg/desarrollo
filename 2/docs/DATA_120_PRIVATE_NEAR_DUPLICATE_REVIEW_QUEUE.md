# DATA-120 — cola privada de revisión de similitud documental

**Área:** 2 — calidad y trazabilidad de corpus.
**Estado:** extensión del auditor DATA-119; la cola es opt-in y solo local.
**Entrada:** los documentos originales del proyecto ya validados por DATA-119.
**Salida privada:** `2/.private-source-intake/` (directorio incluido en `.gitignore`).

## Motivo

DATA-119 publica contadores agregados y deliberadamente no exporta IDs. Para que una persona pueda revisar una señal sin exponer manuscritos, DATA-120 añade una salida privada separada con referencias documentales opacas.

## Uso

Desde la raíz del repositorio:

```bash
npm --prefix 2 run audit:original-writing-quality -- --private-findings reviews/data120-near-duplicate-candidates.json
```

El archivo se crea en `2/.private-source-intake/reviews/`. Si existe, no se sobrescribe. Para una nueva ejecución debe elegirse otro nombre de archivo.

## Contenido y privacidad

Cada candidato incluye idioma base, tags exactos, `documentId`, `sourceId`, similitud Jaccard, indicador de cruce entre variantes y estado `pending-human-review`. No incluye texto, fragmentos, offsets ni hashes de texto. La salida estándar conserva solo el resumen y la ruta relativa de la cola.

El escritor valida que la ruta sea relativa, termine en `.json`, permanezca bajo `.private-source-intake/`, no atraviese enlaces simbólicos y no sobrescriba evidencia anterior. El modo de archivo es restrictivo (`0600`). El directorio está ignorado por Git.

## Revisión y límites

Un par con Jaccard ≥ 0,85 es solo candidato para revisión. Un resultado ≥ 0,95 se clasifica como similitud fuerte en el informe agregado. Ninguno demuestra plagio, copia ni mala calidad; fórmulas de género y vocabulario común también producen coincidencias.

El revisor debe abrir los documentos originales por sus IDs dentro del workspace privado, comprobar si hay reutilización legítima, y registrar una decisión humana separada. DATA-120 no elimina, reescribe, fusiona, excluye ni modifica documentos automáticamente.

No sustituye evaluación gramatical, revisión nativa o adjudicación gold. No altera DATA-30, `G-DATA-30`, `G-EXTRACT-30`, admisión a producto ni el bloqueo de interpretación.
