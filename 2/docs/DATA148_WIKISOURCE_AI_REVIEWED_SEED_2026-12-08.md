# DATA-148 — primera obra Wikisource revisada por el asistente

**Estado:** revisión por obra realizada y manifiesto fijado; adquisición real pendiente del workflow.  
**Acceso:** API pública, sin claves ni secretos.  
**Revisión:** asistente IA por obra y jurisdicción; no se exige revisor humano.

## Obra

- *El ingenioso hidalgo Don Quijote de la Mancha (1842), Tomo I*.
- Autor: Miguel de Cervantes Saavedra (1547–1616).
- Tag exacto: `es`; no se infiere una variante regional.
- Edición: México, 1842.
- Página: https://es.wikisource.org/wiki/El_ingenioso_hidalgo_Don_Quijote_de_la_mancha_(1842)/Tomo_I
- Page ID: `130629`; revision ID: `1264639`.
- Licencia de transcripción esperada: CC BY-SA 4.0, con atribución preservada.
- Licencia de la obra: dominio público en la jurisdicción evaluada (Estados Unidos); no se presenta como dictamen jurídico universal.

## Revisión asistida por IA

La revisión contrasta la portada de la edición de 1842, autoría de Cervantes, fecha de fallecimiento (1616), fecha de publicación de la edición y evidencia bibliográfica adicional. La obra original y la edición histórica preceden ampliamente el umbral de publicación estadounidense de 1931. La ficha histórica complementaria de Wikimedia Commons identifica a Cervantes y una marca de dominio público para otra edición histórica del mismo texto.

La licencia de la transcripción de Wikisource se evalúa por separado y se conserva como CC BY-SA 4.0. Se extrae texto, no ilustraciones. La marca del expediente es `assistant-ai-reviewed-not-human-or-legal-certification`. Confianza alta para la jurisdicción indicada; casos ambiguos se mantienen en cuarentena.

## Ejecución y privacidad

Manifiesto: `data/source-corpus-intake/wikisource-ai-review-manifest-2026-12-08.json`.

Workflow: `.github/workflows/area2-wikisource-ai-reviewed-seed.yml`. Primero verifica el Action API, pageId, revisionId y licencia; después obtiene el HTML de la revisión exacta. El texto permanece en `.private-training-corpus/wikimedia-wikisource/` del runner efímero. Solo se publica el informe agregado, nunca el JSONL ni el texto.

La adquisición solo se considerará real cuando el workflow termine SUCCESS y confirme una página preparada, tag `es`, licencia observada y staging privado no vacío.


## Resultado de adquisición real

**Workflow SUCCESS:** https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47992478764

- 1 página real preparada en español (`es`).
- Page ID `130629`; revision ID `1264639`; timestamp `2022-11-06T00:48:43Z`.
- Licencia de transcripción observada: `cc-by-sa-4.0`; coincide con el pin del manifiesto.
- JSONL privado preparado: 46.945 bytes en `.private-training-corpus/wikimedia-wikisource/2026-12-08-es-cervantes-1842-tomo1/prepared-training.jsonl`.
- Artefacto publicado: solo informe agregado de 1.528 bytes; no contiene texto, identificadores ni hashes individuales.
- El texto no se incorporó a Git ni al artefacto; permanece en el runner efímero.
- Esto confirma adquisición/preparación real de una obra narrativa en español. No equivale a cobertura de los otros 29 idiomas ni a entrenamiento/validación de comprensión narrativa.

Artifact: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47992478764 (sección Artifacts: `data148-wikisource-es-cervantes-1842-aggregate`).
