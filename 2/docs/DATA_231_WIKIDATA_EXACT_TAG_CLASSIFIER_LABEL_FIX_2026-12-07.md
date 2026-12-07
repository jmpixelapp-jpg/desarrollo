# DATA-231 — corrección de etiquetas base frente a variantes exactas de Wikidata

**Fecha:** 2026-12-07  
**Rama:** `work/data30-neural-engine-main-20261206`  
**PR:** https://github.com/jmpixelapp-jpg/desarrollo/pull/395

## Hallazgo

La adquisición de Wikidata consulta etiquetas RDF con el tag BCP-47 exacto y puede encontrar tanto tags base como regionales. El generador de filas asignaba inicialmente el mismo `targetText` exacto a las dos tareas.

Eso era incorrecto para `language-recognition`: la cabeza clasificadora se define con clases de idioma base (30 clases configuradas), no con las 97 variantes. Una etiqueta regional como `pt-BR` podía ser rechazada por no pertenecer al catálogo de clases base. Para `regional-variant`, por el contrario, la etiqueta exacta `pt-BR` sí es el objetivo correcto.

## Corrección

Se añadió `classificationTargets(target)`, función pura que devuelve:
- `languageRecognition = target.baseLanguage`.
- `regionalVariant = target.languageTag`.

El importador ahora utiliza la etiqueta base en la fila de reconocimiento y conserva el BCP-47 exacto en la fila regional. Las consultas RDF siguen exigiendo igualdad exacta de `xml:lang`; no se infieren variantes a partir de etiquetas base.

## Pruebas

Se añadieron pruebas para `pt-BR → pt`, `pt-BR → pt-BR`, `en-GB → en`, `en-GB → en-GB` y rechazo de objetivos incompletos.

## Impacto

La corrección evita mezclar las dos taxonomías de clasificación y permite que una etiqueta regional encontrada en Wikidata supervise simultáneamente:
1. Reconocimiento del idioma base.
2. Reconocimiento de la variante exacta.

No demuestra cobertura completa: la disponibilidad sigue dependiendo de los resultados reales de las consultas por tag. Las etiquetas RDF son metadatos breves, no evidencia de dominio lingüístico o generación dialectal.

## Validación CI

La corrección activa de nuevo la suite completa y las adquisiciones configuradas por rutas. El resultado se añadirá aquí cuando las ejecuciones finalicen; no se declara éxito antes de revisar logs.

## Próximos pasos

1. Verificar las filas producidas para tags base y regionales y sus conteos por tag.
2. Ejecutar la adquisición exacta completa y revisar errores/ausencias.
3. Incorporar evaluación independiente por clase y tag exacto.
4. Mantener las puertas de 30 idiomas por objetivo y no presentar etiquetas cortas como evidencia de competencia lingüística.
