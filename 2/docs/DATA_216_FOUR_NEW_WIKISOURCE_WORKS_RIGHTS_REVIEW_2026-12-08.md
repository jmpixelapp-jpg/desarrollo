# DATA-216 — incorporar tres obras Wikisource y retener un candidato hebreo pendiente

**Fecha:** 8 de diciembre de 2026  
**Área:** 2 — adquisición de corpus narrativo externo  
**Estado:** tres obras añadidas al manifiesto aprobado; el pin hebreo corto se retiró de adquisición y quedó como candidato pendiente de nuevos metadatos.

## Páginas descubiertas

La ejecución metadata-only `48102303103` encontró seis candidatos. Tres obras adicionales quedaron admitidas al manifiesto; el título hebreo corregido y dos candidatos de baja cobertura siguen en cola metadata-only:
- Chino `西遊記`: pageId 305, revisionId 7905272.
- Japonés `羅生門`: pageId 10055, revisionId 146965.
- Tailandés `นิราศเมืองแกลง`: pageId 15280, revisionId 227074.
- El candidato hebreo `אל הציפור (ביאליק)` queda en cola metadata-only: el pin anterior `אל הציפור` no superó el mínimo de texto extraído y no se reutiliza.

Las tres páginas admitidas declaran y verifican la licencia de transcripción CC BY-SA 4.0; el candidato hebreo no se considera autorizado ni adquirido hasta verificar su propia licencia.

## Revisión de derechos por obra

- Chino: novela Ming atribuida a Wu Cheng'en; la fuente literaria sitúa su muerte alrededor de 1580 y la edición impresa tradicional en 1592. La fecha de muerte se registra como aproximada.
- Japonés: Ryūnosuke Akutagawa (1892–1927), obra de 1915; término brasileño expirado en 1997.
- Hebreo: el candidato `אל הציפור (ביאליק)` se mantiene fuera del manifiesto. El pin previo `אל הציפור` no superó el mínimo de texto extraído; la nueva página necesita pins pageId/revisionId y licencia de transcripción verificados antes de adquisición.
- Tailandés: poema de Sunthorn Phu (fallecido en 1855), identificado en una colección histórica de 1939; término brasileño del texto subyacente expirado hace décadas.

Las obras subyacentes se registran como dominio público en Brasil bajo el artículo 41 de la Ley 9.610/1998. La licencia CC BY-SA 4.0 de la transcripción se conserva separadamente. Las revisiones son asistidas por IA; no son revisión humana independiente ni certificación jurídica.

## Snapshot y particiones

- 35 páginas.
- 30 idiomas base.
- 33 obras independientes.
- 34 transcripciones CC BY-SA 4.0 y una CC BY-SA 3.0.
- Las tres obras incorporadas tienen evidencia de derechos subyacentes revisada en Brasil y licencia de transcripción registrada por separado. La evidencia de la obra china y la tailandesa se reforzó el 9 de diciembre con fuentes académicas y catálogos institucionales; la atribución tradicional de 西遊記 se declara discutida, sin hacer depender de ella la antigüedad del texto. Todas las páginas externas siguen train-only.
- DATA-77 calibration y test no reciben material externo.

El workflow COMPRENSIÓN-30 se actualiza para exigir 35 páginas, 33 obras, pins exactos, conteos de licencias y conciliación train-only. El workflow 48262818988 confirmó la adquisición de 35 páginas y generó un manifiesto train-only con 33 obras y 30 idiomas; el control de privacidad no detectó identificadores directos y saneó 9 coincidencias telefónicas. El flujo se detuvo después por dos aserciones de integración que aún esperaban 32 registros/30 obras. El entrenamiento no se considera completado hasta alinear esos conteos y obtener los artefactos de los dos modelos.
