# DATA-245 — Auditoría de cobertura de Wikidata Lexemes CC0

**Fecha:** 2026-12-08  
**Estado:** artefacto real inspeccionado; corrección de medición de cobertura incorporada; nueva adquisición en CI.

## Artefacto inspeccionado

Ejecución fuente: [47981197032](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47981197032)  
Artefacto: `data30-wikidata-lexemes-cc0-47981197032`.

- Licencia declarada: CC0-1.0, con referencia a la política oficial de Wikidata.
- 30 códigos de idioma consultados; la consulta terminó en los 30.
- Solo 27 idiomas tuvieron filas: 90 % de presencia base.
- Idiomas con cero filas: hindi (`hi`), urdu (`ur`) y noruego (`no`).
- Totales: 10.137 train, 686 dev, 756 test (11.579 filas).
- Tope de consulta: 500 lexemas por idioma; el volumen no representa cobertura léxica exhaustiva.
- Algunos idiomas tienen muy pocos registros y varios carecen de ejemplos en dev o test; no constituyen evaluación suficiente por idioma.
- Las anotaciones son fuente-estructuradas de morfología (lemma, categoría, forma y rasgo gramatical), no validación humana independiente.
- El alcance es código base Wikidata, no las 97 variantes regionales.

## Problema encontrado y corrección

El manifiesto original usaba `completedLanguages` para indicar que una consulta terminó, aunque el resultado pudiera contener cero filas. Eso podía confundirse con cobertura lingüística efectiva.

Se modificó `2/scripts/acquire-wikidata-lexemes-cc0.mjs` para calcular, separadamente:
- idiomas consultados correctamente;
- idiomas con al menos una fila;
- idiomas sin filas;
- porcentaje de cobertura base;
- objetivo 30 idiomas / 97 variantes;
- declaración explícita de que no se infieren variantes regionales.

El estado final solo será `ACQUISITION_COMPLETE` cuando los 30 idiomas tengan datos; de lo contrario será `ACQUISITION_PARTIAL`. Los registros cero no se rellenan artificialmente.

Nueva ejecución tras la corrección: [47981834914](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47981834914), pendiente al redactar.

## Próximos pasos

1. Verificar nueva adquisición y manifiesto con la cobertura corregida.
2. Conseguir fuentes morfológicas compatibles para hi, ur y no.
3. Aumentar el volumen por idioma y exigir mínimos independientes para train/dev/test.
4. Separar evaluación por idioma; evitar métricas agregadas que oculten fallos en idiomas pequeños.
5. Integrar esta fuente solo en el objetivo morfológico, sin usarla como sustituto de corpus narrativos o semánticos.
6. No afirmar cobertura de variantes regionales hasta disponer de etiquetas exactas y datos trazables.

## Evidencia de ejecución

- [Adquisición Wikidata Lexemes](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47981197032)
- [Nueva ejecución con cobertura real](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47981834914)
- [Código de adquisición](https://github.com/jmpixelapp-jpg/desarrollo/blob/fix/data30-source-artifact-readiness-wait-20261208/2/scripts/acquire-wikidata-lexemes-cc0.mjs)
