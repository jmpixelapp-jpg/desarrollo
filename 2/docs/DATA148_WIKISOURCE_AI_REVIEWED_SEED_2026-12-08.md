# DATA-148 — primera obra Wikisource revisada por el asistente

**Estado:** manifiesto preparado y fijado; adquisición real pendiente del workflow.  
**Sin claves:** la fuente se descarga desde la API pública de Wikisource.  
**Revisión:** asistente IA por obra y jurisdicción; no se exige revisor humano.

## Obra seleccionada

- Título: *El ingenioso hidalgo Don Quijote de la Mancha (1842), Tomo I*.
- Autor: Miguel de Cervantes Saavedra (1547–1616).
- Idioma base/tag: `es` (no se afirma una variante regional).
- Edición: impresa en México, 1842; la página muestra la portada y el año M.DCCC.XLII.
- Página Wikisource: https://es.wikisource.org/wiki/El_ingenioso_hidalgo_Don_Quijote_de_la_Mancha_(1842)/Tomo_I
- Page ID fijado: `130629`.
- Revision ID fijado: `1264639` (revisión del 6 de noviembre de 2022).
- Licencia de transcripción fijada para comprobar en API: `cc-by-sa-4.0`. La atribución se conserva en los registros derivados.
- Licencia de la obra: `public-domain` para la jurisdicción evaluada (Estados Unidos). No se infiere una autorización universal para toda jurisdicción.
- Evidencia adicional de dominio público: https://es.wikisource.org/wiki/Archivo:El_ingenioso_hidalgo_Don_Quijote_de_la_Mancha_-_bdh0000200434.pdf. La ficha histórica identifica al autor y sus fechas, y publica una marca de dominio público para otra edición histórica del mismo texto; se utiliza como evidencia complementaria, no como sustituto de la portada de 1842.

## Revisión asistida por IA

Revisé la obra y su evidencia por separado de la licencia de transcripción:
1. La página de origen identifica título, autor, lugar y fecha de impresión (México, 1842).
2. La ficha bibliográfica identifica a Cervantes (1547–1616); el fallecimiento ocurrió siglos antes del periodo actual.
3. La edición concreta de 1842 precede ampliamente al umbral de publicación estadounidense de 1931.
4. La marca de dominio público en la ficha de Commons de otra edición histórica sirve como comprobación complementaria.
5. La transcripción de Wikisource se trata por separado como CC BY-SA 4.0; se retienen autoría, título, URL y licencia.
6. Solo se extrae texto; no se incorporan imágenes, ilustraciones ni metadatos de personas.

**Resultado:** confianza alta para dominio público en la jurisdicción declarada (Estados Unidos). No es una certificación legal global. Cualquier diferencia en page ID, revision ID o licencia observada bloquea la adquisición y obliga a revisar el manifiesto.

## Ejecución

Manifiesto público: `data/source-corpus-intake/wikisource-ai-review-manifest-2026-12-08.json`.

Workflow: `.github/workflows/area2-wikisource-ai-reviewed-seed.yml`. Descarga una sola revisión exacta, escribe el texto únicamente en `.private-training-corpus/wikimedia-wikisource/` del runner y publica solo un informe agregado. El JSONL con texto no se adjunta como artefacto ni se incorpora al repositorio.

La adquisición no se considera completada hasta que el workflow confirme una página, idioma `es`, licencia de transcripción observada, revisión exacta y staging privado no vacío.
