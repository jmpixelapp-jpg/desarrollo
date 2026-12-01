# Anexos de revisión gold por idioma — borradores técnicos

**Versión:** 0.1.0 · **Fecha:** 2026-12-01  
**Estado:** 30 anexos de trabajo, todos `draft-unreviewed`. Ninguno está aprobado como norma lingüística ni como gold.

## Propósito

Cada anexo delimita riesgos técnicos de escritura, preservación Unicode y preguntas que deben resolver especialistas para construir directrices de anotación propias. No contiene corpus de referencia ni ejemplos presentados como auténticos. Los casos de prueba del código son sintéticos.

## Regla para las 97 variantes

El catálogo ejecutable `src/multilingual-locale-review-catalog.ts` deriva las 97 etiquetas de `TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE`. Un anexo por idioma no autoriza a transferir normas entre variantes. Cada tag requiere aprobación explícita y versionada de su alcance local antes de generar gold.

## Anexos

- [Inglés (`en`)](./en.md) — 5 etiquetas: en, en-US, en-GB, en-CA, en-AU
- [Chino (`zh`)](./zh.md) — 9 etiquetas: zh, zh-Hans, zh-Hant, zh-Hans-CN, zh-Hant-TW, zh-Hant-HK, zh-CN, zh-TW, zh-HK
- [Español (`es`)](./es.md) — 5 etiquetas: es, es-ES, es-MX, es-AR, es-419
- [Francés (`fr`)](./fr.md) — 4 etiquetas: fr, fr-FR, fr-CA, fr-BE
- [Alemán (`de`)](./de.md) — 4 etiquetas: de, de-DE, de-AT, de-CH
- [Ruso (`ru`)](./ru.md) — 3 etiquetas: ru, ru-RU, ru-UA
- [Japonés (`ja`)](./ja.md) — 2 etiquetas: ja, ja-JP
- [Portugués (`pt`)](./pt.md) — 3 etiquetas: pt, pt-BR, pt-PT
- [Italiano (`it`)](./it.md) — 3 etiquetas: it, it-IT, it-CH
- [Árabe (`ar`)](./ar.md) — 5 etiquetas: ar, ar-EG, ar-SA, ar-MA, ar-AE
- [Coreano (`ko`)](./ko.md) — 3 etiquetas: ko, ko-KR, ko-KP
- [Neerlandés (`nl`)](./nl.md) — 3 etiquetas: nl, nl-NL, nl-BE
- [Hindi (`hi`)](./hi.md) — 2 etiquetas: hi, hi-IN
- [Bengalí (`bn`)](./bn.md) — 3 etiquetas: bn, bn-BD, bn-IN
- [Urdu (`ur`)](./ur.md) — 3 etiquetas: ur, ur-PK, ur-IN
- [Turco (`tr`)](./tr.md) — 2 etiquetas: tr, tr-TR
- [Polaco (`pl`)](./pl.md) — 2 etiquetas: pl, pl-PL
- [Sueco (`sv`)](./sv.md) — 3 etiquetas: sv, sv-SE, sv-FI
- [Persa (`fa`)](./fa.md) — 3 etiquetas: fa, fa-IR, fa-AF
- [Indonesio (`id`)](./id.md) — 2 etiquetas: id, id-ID
- [Vietnamita (`vi`)](./vi.md) — 2 etiquetas: vi, vi-VN
- [Griego (`el`)](./el.md) — 3 etiquetas: el, el-GR, el-CY
- [Hebreo (`he`)](./he.md) — 2 etiquetas: he, he-IL
- [Ucraniano (`uk`)](./uk.md) — 2 etiquetas: uk, uk-UA
- [Rumano (`ro`)](./ro.md) — 3 etiquetas: ro, ro-RO, ro-MD
- [Checo (`cs`)](./cs.md) — 2 etiquetas: cs, cs-CZ
- [Tailandés (`th`)](./th.md) — 2 etiquetas: th, th-TH
- [Danés (`da`)](./da.md) — 2 etiquetas: da, da-DK
- [Noruego (Bokmål/Nynorsk) (`no`)](./no.md) — 6 etiquetas: no, no-NO, nb, nb-NO, nn, nn-NO
- [Tamil (`ta`)](./ta.md) — 4 etiquetas: ta, ta-IN, ta-LK, ta-SG

## Lista de aprobación por variante

Para cada una de las 97 etiquetas, la revisión humana debe registrar:
1. Especialistas competentes y conflicto de interés comprobado por procedimiento externo.
2. Normas locales aplicables, fuentes de autoridad internas propias o decisión editorial documentada; no asumirlas por país.
3. Política de segmentación y spans para cada tarea gold.
4. Tratamiento de alternancia de escritura, préstamos, nombres, diacríticos, caracteres invisibles y RTL cuando corresponda.
5. Taxonomía de positivos, negativos, ambigüedad, abstención y no aplicable.
6. Dos revisiones independientes, adjudicador distinto, versión y evidencias de acuerdo.
7. Casos de prueba originales aprobados y revisión de falsos positivos.

La aprobación debe guardarse como evidencia separada. Este catálogo deliberadamente no dispone de un mecanismo para marcar una variante como aprobada: el estado de todos los perfiles es fijo en `draft-unreviewed` hasta que se implemente un flujo de aprobación verificable.

## Límites

Los anexos no son una gramática, corrector, segmentador ni detector de idioma. No prueban adquisición de corpus. No hay originales humanos recibidos ni anexos gold aprobados: 0/97.



## Cobertura de directrices por variante y tarea — 2026-12-01

Se implementó `src/multilingual-locale-guideline-coverage.ts`, exportado desde `src/index.ts`. Calcula los 873 alcances esperados (97 variantes × 9 tareas) y clasifica cada uno como `approved-structure`, `pending`, `invalid` o `duplicate-scope`. Una aprobación cubre únicamente su combinación exacta de idioma, tag BCP 47, tarea y versión; no se propaga a variantes hermanas ni a otras tareas. El informe detecta referencias de aprobación duplicadas y conflictos por múltiples aprobaciones para el mismo alcance.

Se añadieron seis pruebas para estado inicial 873/873 pendiente, aprobación de alcance único, discordancias, roles repetidos, duplicados y cobertura de 30 idiomas/9 tareas. La etiqueta `approved-structure` solo significa que los campos declarados superan controles estructurales: los identificadores de revisores no autentican personas ni demuestran independencia real. No existe aún ninguna aprobación humana cargada; el resultado real debe permanecer en 0 aprobaciones y 873 pendientes.

La suite debe verificarse en CI antes de marcar esta etapa como validada. No cambia la adquisición: 0 documentos humanos acreditados, 0 admitidos, 0/97 variantes empíricas validadas y 0/97 anexos gold aprobados.


## Informe de cobertura agregado — 2026-12-01

La versión 0.2.0 de assessMultilingualGuidelineCoverage añade dos proyecciones del mismo conjunto de 873 alcances: resumen por cada uno de los 30 idiomas y resumen por las nueve tareas gold. Cada dimensión conserva los estados approved-structure, pending, invalid y duplicate-scope; sus totales deben reconciliar con las 873 entradas originales. No se heredan aprobaciones entre variantes ni tareas. El informe es estructural y no autentica revisores. En el estado vacío, los 30 idiomas y las nueve tareas permanecen completamente pendientes.


## Cola de rúbricas por variante — 2026-12-01

La cola `data/locale-quality-rubric-work-items-97/rubric-work-items.jsonl` contiene 97 unidades exactas, una por tag BCP 47, con ocho dimensiones y focos de investigación por idioma. Son preguntas para especialistas, no reglas normativas ni ejemplos gold. Todas siguen pendientes y ninguna aprobación se hereda entre tags. Ver procedimiento operativo, sección 49.


## Criterios específicos por lengua — 2026-12-01

Los 30 anexos incorporan la sección 7 con preguntas operativas propias de cada lengua para las ocho dimensiones. Son borradores de investigación y no normas aprobadas. La cola por tag exacto se mantiene en `data/locale-quality-rubric-work-items-97/rubric-work-items.jsonl`; ninguna aprobación se hereda entre variantes. Ver procedimiento operativo, sección 50.
