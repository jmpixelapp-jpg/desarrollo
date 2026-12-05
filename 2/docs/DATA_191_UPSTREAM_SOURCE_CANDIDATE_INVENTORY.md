# DATA-191 — Inventario de candidatos de fuentes multilingües

## Resultado

Se inspeccionó exclusivamente el manifiesto JSON del repositorio upstream fijado:

- Repositorio: `tideswellgroup/multilingual-classics-markdown`
- Commit: `9b46e42725b2a7409d057eed93498682a3801099`
- Manifiesto: `manifest.json`
- SHA-256 del manifiesto inspeccionado: `674239c8da6df51f7ecddfd9659979aa693f55a478f5120519864fac54f75865`
- Tamaño declarado de la colección: 144 obras y 66 locales.
- Se analizaron metadatos de 103 registros que corresponden a los 30 idiomas base de DATA-30.

El inventario encontró metadatos candidatos en 27/30 idiomas base. No encontró ningún registro en este manifiesto para indonesio (`id`), rumano (`ro`) ni danés (`da`). Para los idiomas presentes se conservaron metadatos bibliográficos y de procedencia, sin descargar las obras.

## Conteo por idioma base

| Base | Registros candidatos | Bases objetivo cubiertas |
|---|---:|---|
| en | 14 | Sí |
| zh | 8 | Sí |
| es | 7 | Sí |
| fr | 5 | Sí |
| de | 6 | Sí |
| ru | 3 | Sí |
| ja | 5 | Sí |
| pt | 6 | Sí |
| it | 3 | Sí |
| ar | 3 | Sí |
| ko | 4 | Sí |
| nl | 2 | Sí |
| hi | 3 | Sí |
| bn | 3 | Sí |
| ur | 3 | Sí |
| tr | 1 | Sí |
| pl | 3 | Sí |
| sv | 2 | Sí |
| fa | 3 | Sí |
| id | 0 | No |
| vi | 3 | Sí |
| el | 1 | Sí |
| he | 3 | Sí |
| uk | 3 | Sí |
| ro | 0 | No |
| cs | 2 | Sí |
| th | 3 | Sí |
| da | 0 | No |
| no | 1 | Sí |
| ta | 3 | Sí |
| **Total** | **103** | **27/30** |

El proyecto sigue teniendo 97 tags BCP 47 objetivo. El locale de un registro externo no acredita que el proyecto haya cubierto o validado una variante regional concreta.

## Artefactos

El inventario legible y versionado está en `data/development-corpus/upstream-source-candidate-inventory.json`. Cada registro contiene candidateId, título, autor declarado, ruta, locale de origen, año declarado, proveedor, URL, etiqueta de licencia upstream, notas de edición/transcripción y tamaño/palabras cuando existen. También contiene estados explícitos de revisión y uso.

El generador ejecutable es `scripts/discover-development-source-candidates.mjs`. Reconstruye el inventario a partir del manifiesto fijado, valida su esquema y conteos, usa el catálogo oficial 30/97 para agrupar por base, calcula SHA-256 del manifiesto y reemplaza el JSON mediante escritura temporal y renombrado atómico.

Comando:

    npm --prefix 2 run discover:development-source-candidates

La ejecución descarga únicamente el manifiesto JSON fijado (límite 12 MiB). No solicita los archivos de las 144 obras ni almacena texto de ninguna obra. La salida de consola es un resumen de conteos, no imprime los registros completos.

## Estado de derechos y uso

Los 103 registros están marcados como `metadata-only-not-rights-reviewed`. El inventario declara cero fuentes aprobadas y prohíbe la adquisición, entrenamiento, uso runtime/producto o clasificación gold. Estos registros no se agregan al allowlist DATA-185 y no amplían la cobertura real.

El upstream declara “Public domain in the United States” para las obras y su LICENSE-CONTENT.md dedica a CC0 1.0 sus propias aportaciones (curación, orden, metadatos, Markdown y notas), pero advierte que no puede liberar derechos que no posee, especialmente capas editoriales modernas. Esa declaración estadounidense no es una autorización automática para Brasil ni para otra jurisdicción.

Antes de convertir cualquier candidato en fuente adquirida se debe revisar por separado: identidad y fallecimiento del autor; coautores y demás contribuyentes; obra y edición exactas; editor, traductor y aparato editorial; origen y licencia de la transcripción/OCR; jurisdicción y plazo aplicable; evidencia documental; alcance específico de uso interno. Solo una revisión individual completa puede proponer incorporar la fuente al allowlist y ejecutar adquisición.

## Pruebas y garantías

Las pruebas DATA-191 cubren: mapeo de locales a las 30 bases objetivo; preservación de los tres idiomas ausentes; estado no aprobado de todos los registros; ausencia de texto de obra; rechazo de rutas duplicadas o inseguras; rechazo de URLs HTTP; validación de hash y conteos del manifiesto.

Esta herramienta es un inventario de búsqueda, no una descarga ni una auditoría lingüística. No demuestra naturalidad, calidad OCR, completitud de obras, fidelidad editorial, representatividad regional ni derechos suficientes.

## Próximos pasos

1. Revisar individualmente candidatos para los 22 idiomas nuevos encontrados fuera de las cinco bases aprobadas actuales; priorizar la evaluación documental, no la descarga masiva.
2. Investigar otras colecciones y repositorios para `id`, `ro` y `da`, documentando licencia y procedencia exactas antes de aceptarlos.
3. Para cada candidato aprobado, revisar obra/edición/transcripción, añadir una entrada individual al catálogo DATA-185 y adquirir por separado.
4. Ejecutar preparación UTF-8/Unicode, completitud, segmentación, observación lingüística y trazabilidad por cada fuente adquirida.
5. Solo cuando existan pruebas independientes de adquisición y calidad se actualizarán los contadores 30/97; DATA-191 no abre ningún gate.

## Verificación del artefacto versionado

Además del comando de regeneración, existe una comprobación no destructiva:

    npm --prefix 2 run verify:development-source-candidate-inventory

El modo `--check` descarga solo el manifiesto fijado, calcula su SHA-256, vuelve a construir el inventario en memoria usando el mismo `generatedAt` del archivo versionado y compara todo el contenido canónico. No escribe ni modifica el JSON. El workflow DATA-185 lo ejecuta después del build, y se activa también cuando cambian el script, el inventario, las pruebas o esta ficha DATA-191. De este modo CI detecta cambios upstream, diferencias de metadatos o un artefacto comprometido que no corresponda al manifiesto fijado.

