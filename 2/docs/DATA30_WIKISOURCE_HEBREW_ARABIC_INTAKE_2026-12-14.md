# DATA-30 — Wikisource: intake hebreo y revisión árabe

**Fecha:** 2026-12-14  
**Ámbito:** exclusivamente `2/`  
**Workflow metadata-only:** [49234708255](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49234708255)  
**Artefacto:** `16727330155`

## Resultado

La ejecución resolvió tres candidatos (árabe, español y hebreo) y registró cero discrepancias entre la licencia esperada y la licencia de sitio devuelta por MediaWiki. No descargó textos ni autorizó entrenamiento.

### Hebreo — promovido al manifiesto para adquisición controlada

- Obra: `אל הציפור (ביאליק)`, de Hayim Nahman Bialik.
- Pin exacto: `pageId 3736 / revisionId 2708764`.
- Project Ben-Yehuda marca la obra como `נחלת הכלל` (dominio público), ofrece el poema completo y declara que las obras así marcadas se pueden reutilizar para cualquier propósito, incluido el comercial: [ficha del poema](https://benyehuda.org/read/20) y [política de derechos](https://benyehuda.org/page/about).
- La National Library of Israel registra a Bialik como 1873–1934. El art. 41 de la Ley brasileña 9.610/1998 establece 70 años desde el 1 de enero siguiente a la muerte; para 1934, el plazo terminó el 31-12-2004 y la obra entró en dominio público el 1-1-2005.
- La metadata de Wikisource devuelve CC BY-SA 4.0 como licencia predeterminada del sitio, sin override Dublin Core por página; se conservan atribución y share-alike.
- La página de Wikisource está marcada como no revisada y dice que el texto se copió de Project Ben-Yehuda. La revisión de derechos no certifica calidad editorial. La adquisición debe revalidar pin, licencia, UTF-8, contenido mínimo y exclusión de material editorial no autorizado.

### Árabe — retenido

- Obra: `البخلاء`, atribuida a Al-Jahiz.
- Pin metadata-only: `pageId 2986 / revisionId 506357`, licencia de transcripción predeterminada CC BY-SA 4.0 coincidente.
- Se retiene por posible capa de edición/anotación moderna. No se promueve hasta separar texto original de introducción, notas y aparato editorial con derechos propios.

### Español — excluido por duplicación

- `El ingenioso hidalgo Don Quijote de la Mancha`, `pageId 195387 / revisionId 1580257`.
- El mismo texto subyacente ya está representado en el corpus. Se conserva en `excludedCandidates` con `exclude-duplicate-underlying-work` y no se vuelve a adquirir ni entrenar.

## Manifiesto y cola

La versión pasa a `2026-12-14-multilingual-wikisource-47-pages-30-languages-36-works`: **47 páginas, 30 idiomas y 36 obras**, con 46 transcripciones CC BY-SA 4.0 y una CC BY-SA 3.0. La página hebrea no aumenta la cantidad de idiomas base porque `he` ya estaba representado.

La cola metadata-only activa queda con un único candidato árabe pendiente. La página hebrea está admitida para adquisición controlada, no contabilizada como descargada, preparada ni consumida por el optimizador. La transcripción sigue marcada como no revisada.

## Regresiones

- La suite verifica el pin hebreo, las dos capas de derechos y el estado editorial no revisado.
- La cola mantiene el candidato árabe, no duplica el hebreo y conserva el duplicado español en la lista de exclusión.
- Solo se contabilizará el texto hebreo cuando la ejecución de adquisición supere todos los controles de contenido e integridad.
