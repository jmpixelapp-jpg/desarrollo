# DATA-148 — primera obra Wikisource revisada por el asistente

**Estado:** dos revisiones por obra realizadas; adquisición real de ambas completada en el workflow 47993918887.  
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

- 2 páginas reales preparadas: una en español y otra en alemán (`es`).
- Page ID `130629`; revision ID `1264639`; timestamp `2022-11-06T00:48:43Z`.
- Licencia de transcripción observada: `cc-by-sa-4.0`; coincide con el pin del manifiesto.
- JSONL privado preparado: 281.850 bytes en `.private-training-corpus/wikimedia-wikisource/2026-12-08-es-cervantes-1842-tomo1/prepared-training.jsonl`.
- Artefacto publicado: solo informe agregado de 1.528 bytes; no contiene texto, identificadores ni hashes individuales.
- El texto no se incorporó a Git ni al artefacto; permanece en el runner efímero.
- Esto confirma adquisición/preparación real de una obra narrativa en español. No equivale a cobertura de los otros 29 idiomas ni a entrenamiento/validación de comprensión narrativa.

Artifact: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47992478764 (sección Artifacts: `data148-wikisource-es-de-aggregate`).


## Segunda obra revisada: alemán

- *Faust – Der Tragödie erster Teil*, edición Tübingen, J. G. Cotta, 1808.
- Autor: Johann Wolfgang von Goethe (28-08-1749 a 22-03-1832).
- Tag exacto: `de`.
- Página: https://de.wikisource.org/wiki/Faust_-_Der_Trag%C3%B6die_erster_Teil
- Page ID: `1543`; revision ID: `3790310` (28-05-2021).
- La página declara el texto completo y corregido dos veces contra la fuente; la ficha de obra identifica la edición de 1808 y enlaza a los escaneos originales.
- Revisión asistida por IA por obra y jurisdicción: edición de 1808, autor fallecido en 1832, dominio público en la jurisdicción de Estados Unidos. Licencia de transcripción separada fijada como CC BY-SA 4.0, pendiente de confirmación de API en el workflow.
- Evidencia de autor: https://de.wikisource.org/wiki/Johann_Wolfgang_von_Goethe
- Evidencia de obra/edición: https://de.wikisource.org/wiki/Faust_-_Der_Trag%C3%B6die_erster_Teil

El workflow adquirió dos obras fijadas, una en `es` y otra en `de`, verificando por separado pageId, revisionId y licencia antes de preparar el texto.


## Resultado combinado ES + DE — 2026-12-08

[Workflow SUCCESS 47993918887](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47993918887)

- Páginas preparadas: 2; idiomas base: 2/30 (`es`, `de`).
- Tags exactos representados: 2/97 (`es`, `de`); no se infieren variantes regionales.
- Licencias de transcripción verificadas: 2 × CC BY-SA 4.0.
- Texto JSONL privado: 281.850 bytes en staging efímero del runner.
- Artefacto agregado: 1.533 bytes; no contiene texto, IDs individuales ni hashes individuales.
- Informe: `wikimedia-wikisource/2026-12-08-wikisource-es-de-seed/prepared-training.jsonl` (ruta privada, no publicada).
