# DATA-148 — adquisición narrativa Wikisource revisada por el asistente

**Estado:** seis textos narrativos reales preparados en seis idiomas base.  
**Acceso:** Wikisource público; sin claves, secretos ni pagos.  
**Revisión:** asistente IA por obra y jurisdicción; no se exige revisor humano.  
**Garantía:** revisión asistida por IA, no revisión humana independiente ni certificación jurídica universal.

## Obras y fragmentos revisados

| Idioma | Obra / segmento | Page ID | Revision ID | Alcance |
|---|---|---:|---:|---|
| `es` | Don Quijote (1842), Tomo I | 130629 | 1264639 | Tomo |
| `de` | Faust, Der Tragödie erster Teil (1808) | 1543 | 3790310 | Obra completa, primera parte |
| `en` | Pride and Prejudice (1817), Chapter 1 | 8987 | 15399108 | Capítulo 1 |
| `fr` | Les Misérables (1890), Tome I, Livre I, chapitre 1 | 2612296 | 7060042 | Capítulo 1 |
| `it` | Divina Commedia, Inferno, Canto I | 1352 | 3857646 | Canto I |
| `pt` | Os Lusíadas, grafia atualizada, Canto Primeiro | 1333 | 509045 | Canto I |

### Evidencia de derechos

- **Español:** edición México 1842; Miguel de Cervantes Saavedra (1547–1616). [Edición fuente](https://es.wikisource.org/wiki/El_ingenioso_hidalgo_Don_Quijote_de_la_mancha_(1842)/Tomo_I).
- **Alemán:** edición Tübingen, J. G. Cotta, 1808; Johann Wolfgang von Goethe (1749–1832). [Obra](https://de.wikisource.org/wiki/Faust_-_Der_Trag%C3%B6die_erster_Teil) · [Autor](https://de.wikisource.org/wiki/Johann_Wolfgang_von_Goethe).
- **Inglés:** edición 1817; Jane Austen (1775–1817). [Capítulo](https://en.wikisource.org/wiki/Pride_and_Prejudice_(1817)/Chapter_1) · [Autora](https://en.wikisource.org/wiki/Author:Jane_Austen).
- **Francés:** edición Émile Testard 1890; Victor Hugo (1802–1885). [Capítulo](https://fr.wikisource.org/wiki/Les_Mis%C3%A9rables/Tome_1/Livre_1/01) · [Autor](https://fr.wikisource.org/wiki/Auteur:Victor_Hugo).
- **Italiano:** obra del XIV secolo; Dante Alighieri (1265–1321). [Canto](https://it.wikisource.org/wiki/Divina_Commedia/Inferno/Canto_I) · [Autor](https://it.wikisource.org/wiki/Autore:Dante_Alighieri).
- **Portugués:** primera edición de *Os Lusíadas* en 1572; Luís Vaz de Camões (ca. 1524–1580). Se importa el Canto Primeiro de la versión de grafia atualizada. [Versión](https://pt.wikisource.org/wiki/Os_Lus%C3%ADadas) · [Autor](https://pt.wikisource.org/wiki/Autor:Lu%C3%ADs_Vaz_de_Cam%C3%B5es).

La revisión asistida por IA contrasta autoría, fechas de publicación/fallecimiento y jurisdicción de Estados Unidos. La licencia de la obra se evalúa por separado de la licencia de la transcripción. La API pública `rightsinfo` confirmó **CC BY-SA 4.0 en las seis transcripciones**; se conserva atribución. Solo se extrae texto, no imágenes ni escaneos.

## Resultado de adquisición real

<badge color="success">Workflow SUCCESS</badge>

[Run 47995470558](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47995470558)

- Páginas preparadas: **6**.
- Idiomas base: **6/30** (`de`, `en`, `es`, `fr`, `it`, `pt`).
- Tags exactos representados: **6/97**; 91 tags siguen pendientes. No se infieren variantes regionales.
- Licencias de transcripción observadas: **6 × CC BY-SA 4.0**.
- JSONL privado preparado: **387.843 bytes**.
- Ruta privada en el runner: `.private-training-corpus/wikimedia-wikisource/2026-12-08-wikisource-six-language-seed/prepared-training.jsonl`.
- Artefacto agregado: **1.533 bytes**, sin texto, IDs individuales ni hashes individuales.
- El texto no se incorporó a Git ni al artefacto; permaneció en el staging efímero del runner.
- `comprehension30Enabled=false`: adquisición/preparación sí; entrenamiento narrativo todavía no.

Artifact: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47995470558/artifacts/16137559504

## Próximos pasos

1. Añadir obras y fragmentos revisados por IA para los otros 24 idiomas base.
2. Conseguir varias obras canónicas por idioma antes de separar train/validation/test, manteniendo todas las partes de una obra en una sola partición.
3. Cuando el paquete narrativo tenga evidencia suficiente, entrenar y evaluar las ocho tareas de COMPRENSIÓN-30 por idioma; no usar estos seis textos como prueba de comprensión.
