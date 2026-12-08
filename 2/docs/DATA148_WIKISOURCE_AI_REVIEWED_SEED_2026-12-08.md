# DATA-148 — adquisición narrativa Wikisource revisada por el asistente

**Estado:** adquisición real de dos obras completada.  
**Acceso:** Wikisource público; sin claves, secretos ni pagos.  
**Revisión:** asistente IA por obra y jurisdicción; no se exige revisor humano.  
**Garantía:** revisión asistida por IA, no revisión humana independiente ni certificación jurídica universal.

## Obras revisadas

### Español — Don Quijote

- *El ingenioso hidalgo Don Quijote de la Mancha (1842), Tomo I*.
- Autor: Miguel de Cervantes Saavedra (1547–1616).
- Tag exacto: `es`; no se infiere una variante regional.
- Edición: México, 1842.
- Página: https://es.wikisource.org/wiki/El_ingenioso_hidalgo_Don_Quijote_de_la_mancha_(1842)/Tomo_I
- Page ID: `130629`; revision ID: `1264639`.
- Revisión asistida por IA: portada de la edición, autoría, fecha de fallecimiento, publicación de 1842 y evidencia bibliográfica complementaria. Dominio público evaluado para Estados Unidos.
- Transcripción: CC BY-SA 4.0; atribución preservada.

### Alemán — Faust I

- *Faust – Der Tragödie erster Teil*, edición Tübingen, J. G. Cotta, 1808.
- Autor: Johann Wolfgang von Goethe (28-08-1749 a 22-03-1832).
- Tag exacto: `de`; no se infiere una variante regional.
- Página: https://de.wikisource.org/wiki/Faust_-_Der_Trag%C3%B6die_erster_Teil
- Page ID: `1543`; revision ID: `3790310` (28-05-2021).
- La página declara el texto completo y corregido dos veces contra la fuente. La ficha identifica la edición de 1808 y enlaza los escaneos originales.
- Revisión asistida por IA: edición de 1808, autor fallecido en 1832, dominio público evaluado para Estados Unidos.
- Evidencia de autor: https://de.wikisource.org/wiki/Johann_Wolfgang_von_Goethe
- Transcripción: CC BY-SA 4.0; atribución preservada.

## Resultado de adquisición real

<badge color="success">Workflow SUCCESS</badge>

[Run 47994059689](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47994059689) — manifiesto fijado, Action API, pageId, revisionId, licencia y descarga HTML verificados.

- Páginas preparadas: **2**.
- Idiomas base: **2/30** (`es`, `de`).
- Tags exactos representados: **2/97** (`es`, `de`); 95 tags siguen pendientes.
- Licencias de transcripción observadas: **2 × CC BY-SA 4.0**.
- JSONL privado preparado: **281.850 bytes**.
- Ruta privada en el runner: `.private-training-corpus/wikimedia-wikisource/2026-12-08-wikisource-es-de-seed/prepared-training.jsonl`.
- Artefacto agregado: **1.533 bytes**, sin texto, IDs individuales ni hashes individuales.
- El texto no se incorporó a Git ni al artefacto; permaneció en el staging efímero del runner.

Artifact: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47994059689/artifacts/16138499643

## Privacidad, licencias y límites

La licencia de la obra y la licencia de la transcripción se revisan por separado. Se conserva atribución CC BY-SA 4.0; no se interpreta que "descarga gratuita" elimine las obligaciones de atribución. Solo se extrae texto, no imágenes ni escaneos. La evaluación de dominio público está limitada a la jurisdicción declarada y no constituye dictamen legal universal.

Esta adquisición demuestra que el procedimiento funciona con dos obras reales en dos idiomas. **No demuestra cobertura de los otros 28 idiomas base, las 95 variantes restantes ni comprensión narrativa entrenada.** No se ha entrenado todavía ninguna cabeza narrativa con estas dos obras.

## Próximos pasos

1. Incorporar obras revisadas por IA para los otros 28 idiomas base, sin inferir tags regionales.
2. Mantener las particiones por obra canónica para impedir fuga entre train, validation y test.
3. Preparar un primer paquete narrativo DATA-148 con varias obras por idioma y ejecutar el entrenador de las ocho tareas solo cuando exista evidencia suficiente.


## Cuatro obras/fragments adicionales revisados por IA (adquisición en curso)

### Inglés — Pride and Prejudice
- Jane Austen (1775–1817), edición de 1817.
- Capítulo 1; pageId `8987`, revisionId `15399108`.
- Página: https://en.wikisource.org/wiki/Pride_and_Prejudice_(1817)/Chapter_1
- Fragmento, no novela completa; dominio público evaluado para Estados Unidos; transcripción esperada CC BY-SA 4.0.

### Francés — Les Misérables
- Victor Hugo (1802–1885), edición Émile Testard de 1890.
- Tome I, Livre I, chapitre 1; pageId `2612296`, revisionId `7060042`.
- Página: https://fr.wikisource.org/wiki/Les_Mis%C3%A9rables/Tome_1/Livre_1/01
- Fragmento, no novela completa; dominio público evaluado para Estados Unidos; transcripción esperada CC BY-SA 4.0.

### Italiano — Divina Commedia
- Dante Alighieri (1265–1321), obra del XIV secolo.
- Inferno, Canto I; pageId `1352`, revisionId `3857646`.
- Página: https://it.wikisource.org/wiki/Divina_Commedia/Inferno/Canto_I
- Fragmento, no obra completa; dominio público; transcripción CC BY-SA 4.0, confirmada por rightsinfo API.

### Portugués — Os Lusíadas
- Luís Vaz de Camões (ca. 1524–1580), primera edición de 1572; versión de grafia actualizada.
- Canto Primeiro; pageId `1333`, revisionId `509045`.
- Página: https://pt.wikisource.org/wiki/Os_Lus%C3%ADadas_(grafia_atualizada)/Canto_Primeiro
- Fragmento, no poema completo; dominio público; transcripción esperada CC BY-SA 4.0.

Cada fragmento tiene revisión asistida por IA, evidencia por obra y jurisdicción, licencia de transcripción separada y pins exactos. La workflow ahora comprueba IDs y licencias antes de adquirir las seis páginas. No se asignan tags regionales; solo tags base `en`, `fr`, `it`, `pt`.
