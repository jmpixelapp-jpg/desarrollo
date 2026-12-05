# DATA-190 — Exportación privada de la cola de revisión de escrituras

## Objetivo

Convertir automáticamente los diagnósticos de sourceFitLineCandidates obtenidos por DATA-185/189 en una cola de trabajo local, repetible y auditable. La exportación permite reanudar el cotejo de candidatos sin volver a descargar las obras y sin mantener una cola manual desactualizada.

## Comando operativo

Con el workspace DATA-185 ya adquirido y conservado localmente:

    npm --prefix 2 run audit:authorized-development-corpus:review -- --workspace ./.private-development-corpus

El comando recompila, reaudita el workspace existente sin red y escribe:

    2/.private-development-corpus/.source-fit-review-queue.json

El archivo está dentro del directorio ignorado por Git 2/.private-development-corpus/. Se reemplaza atómicamente, con permisos de archivo 0600, únicamente después de validar la auditoría y el catálogo allowlist. No se imprime en stdout ni se incorpora al repositorio.

También se puede invocar el ejecutable directamente con --audit-only --export-review-queue. La opción funciona sobre una adquisición nueva o sobre una auditoría repetida; la forma recomendada para reanudar el trabajo es auditar el workspace ya existente.

## Contenido generado

Cada entrada pendiente contiene el sourceId, la ruta upstream, repositorio y commit fijado, idioma base/tag/locale, estado de revisión, métricas agregadas de la auditoría, escritura inesperada, conteo de puntos de código, conteo de líneas y coordenadas de línea 1-based del Markdown bruto. Los números de línea incluyen frontmatter y no equivalen a páginas o folios.

Si la auditoría no encuentra escrituras inesperadas, se genera una cola válida con cero entradas pendientes. La ausencia de candidatos no constituye por sí sola una certificación de calidad lingüística ni de exactitud de OCR.

## Privacidad y seguridad

La cola no contiene texto fuente, excerpts, glifos, contenido de línea, offsets ni superficie observada. Se consideran metadatos internos los identificadores, las rutas y coordenadas; por ello el archivo se conserva únicamente en el workspace privado.

La exportación comprueba el contrato DATA-185, las identidades permitidas del catálogo, la forma de las coordenadas y las métricas. El destino no puede ser un enlace simbólico. La escritura usa archivo temporal en el mismo directorio y reemplazo atómico. No altera manifiestos ni originales.

No corrige, elimina, translitera ni normaliza caracteres. No cambia decisiones de revisión, no promueve estado de aceptación y no abre G-DATA-30, G-EXTRACT-30 ni COMPRENSIÓN-30. Las decisiones siguen requiriendo cotejo humano con la edición/facsímil exactos y conservación de evidencia, hash y diff.

## Pruebas

DATA-190 añade regresiones para:
- exportación a workspace temporal a partir de un resultado de auditoría existente;
- retención exclusiva de metadatos y números de línea;
- permisos privados 0600;
- reemplazo atómico y JSON válido en una segunda exportación;
- rechazo de fuentes que no pertenecen al catálogo allowlist;
- activación del flag CLI.

La validación CI de esta revisión debe completarse antes de considerar DATA-190 integrado. Una prueba con fixtures valida la exportación y sus límites, pero no sustituye la adquisición real del corpus ni el cotejo de los escaneos.
