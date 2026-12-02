# DATA-48 — perfiles de adquisición conscientes de la variante (0.1.0)

**Área:** 2 — adquisición de originales y señales por idioma/variante  
**Paquete:** 0.13.0  
**Módulo:** `src/source-language-variant-acquisition.ts`  
**Entradas integradas:** `scripts/observe-source-text.mjs` y `scripts/ingest-source-corpus-jsonl.mjs`  
**Catálogo:** `data/source-corpus-intake/target-registry.json` (30 idiomas / 97 tags)

## Problema que cierra

DATA-46 y DATA-47 validaban si un tag pertenecía a los 97 objetivos, pero esa aceptación no probaba que el extractor tuviese reglas propias de la variante regional o de escritura. DATA-48 separa explícitamente:
- tag identificado y validado por el catálogo;
- reglas específicas de variante realmente ejecutadas;
- variantes que todavía usan el perfil del idioma base.

El informe ya no debe presentar los 97 tags registrados como 97 perfiles regionales lingüísticamente especializados.

## Implementación

`resolveSourceLanguageVariantProfile(baseLanguage, languageTag)` separa subtags de idioma, escritura ISO 15924 y región, reconoce los alias `nb` / `nn` vinculados al perfil base `no`, y entrega el nivel real de cobertura.

`assessSourceLanguageVariant(baseLanguage, languageTag, text)` añade señales observables de variante sin modificar ni normalizar el texto. Las salidas incluyen:
- `ruleCoverage`: `project-authored-script-specific-rules` o `base-language-rules-only`.
- `variantKind`: base, escritura, región, escritura+región o alias de idioma.
- escritura/region subtags, perfil y advertencia de cobertura.
- estado de evaluación: `consistent`, `mismatch`, `mixed`, `unverifiable`, `not-applicable` o `not-profiled`.

### Reglas específicas disponibles en esta versión

El proyecto añade un conjunto interno y limitado de contrastes de caracteres simplificados/tradicionales para las ocho etiquetas chinas que expresan esa distinción:
`zh-Hans`, `zh-Hant`, `zh-Hans-CN`, `zh-Hant-TW`, `zh-Hant-HK`, `zh-CN`, `zh-TW` y `zh-HK`.

La región se usa solo como expectativa declarada del catálogo de este proyecto: CN espera señales simplificadas; TW/HK esperan señales tradicionales, salvo que un subtag de escritura explícito determine la expectativa. El detector cuenta caracteres discriminantes propios del módulo y produce:
- `consistent`: se observan marcadores de la forma esperada y ninguno contrario;
- `mismatch`: aparecen marcadores solo de la forma contraria;
- `mixed`: aparecen marcadores de ambas formas;
- `unverifiable`: la muestra no contiene marcadores discriminantes.

El conjunto no es un conversor, no es un diccionario, no es un corpus y no pretende cubrir toda la ortografía china. No reemplaza los caracteres ni ofrece conclusiones gramaticales.

### Cobertura pendiente

Los otros 89 tags se resuelven y clasifican, pero siguen explícitamente en `base-language-rules-only` y `not-yet-profiled`. Esto incluye las variantes regionales de inglés, español, francés, portugués y otras lenguas, así como los alias noruegos `nb` / `nn`. En esos casos:
- un tag base devuelve `not-applicable` porque no declara una subvariante;
- una subvariante sin reglas propias devuelve `not-profiled`;
- no se inventan diferencias dialectales ni se deducen por el código regional solamente.

## Integración

### Texto individual (DATA-46)

El JSON de salida incorpora:
- `variantProfileStatus`;
- `variantProfile`;
- `variantAssessment`.

El informe agregado sigue excluyendo el texto fuente por defecto. El análisis de variante solo expone contadores, estado, tag y advertencias; no devuelve fragmentos del manuscrito.

### Corpus JSONL (DATA-47)

El recibo global incorpora `variantAssessments`, un elemento por documento con `documentId`, `languageTag` y evaluación. La lista no incorpora texto, superficies ni offsets literales. El preflight/persistencia privada conserva las mismas reglas de slot y revisión de DATA-47. Las evaluaciones no cambian estados de autoría, derechos, privacidad ni revisión.

## Pruebas y aceptación

La nueva suite `tests/source-language-variant-acquisition.test.mjs` recorre los 97 tags del catálogo, comprueba que ocho tags chinos usan el conjunto específico y los otros 89 declaran fallback, y cubre:
- muestras simplificadas y tradicionales consistentes;
- texto con forma contraria;
- mezcla de señales;
- texto sin caracteres discriminantes;
- tags regionales no perfilados;
- alias `nb` / `nn`;
- tags malformados y combinaciones de idioma/tag incompatibles.

Las pruebas de entrada individual y JSONL comprueban que las evaluaciones aparecen en los informes sin filtrar el texto. Los fixtures son muestras sintéticas de prueba, no documentos narrativos humanos.

## Privacidad, originalidad y gates

- El módulo usa una tabla de contrastes creada e incluida en este proyecto; no añade paquetes, APIs, diccionarios, modelos ni corpus de terceros.
- No reescribe, traduce, normaliza ni persiste contenido.
- Los resultados son señales de adquisición/compatibilidad de escritura; no son interpretación narrativa ni adjudicación de variante.
- No crea ni autentica autoría, permisos, derechos, revisores o gold.
- Los tags regionales pendientes mantienen el estado no perfilado hasta que haya material original autorizado y evidencia para desarrollar reglas comprobables.

`G-DATA-30` permanece 0/30 y `G-EXTRACT-30` permanece 0/30 hasta disponer de documentos originales completos con procedencia y revisión auténticas. La interpretación continúa BLOQUEADA.

## Próxima prioridad P0

1. Incorporar documentos originales del proyecto por tag, no variantes traducidas de una única semilla.
2. Usar los informes para identificar diferencias reales y errores de adquisición por variante.
3. Añadir nuevos conjuntos internos solo cuando haya muestras y pruebas que permitan justificar las reglas; conservar `not-profiled` para las variantes sin evidencia.
4. Extender el test de 97 tags con casos empíricos propios y revisión competente sin promover automáticamente los fixtures de QA.


## CI de DATA-48

GitHub Actions [46812872924](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46812872924), snapshot `21790bc647197312712e937a57f3470ce7d2ac1e`: typecheck/build de Área 2, suite completa de Área 2 y auditoría QA 30/97: success. El workflow global terminó failure por pruebas/integración de Área 3; esta entrega no modificó esa carpeta. La aceptación aquí descrita es solo la validación independiente de Área 2. Los fixtures son QA sintético y no alteran G-DATA-30/G-EXTRACT-30.

### Revalidación final DATA-48 — paquete 0.13.0

Ejecución GitHub Actions [46813032989](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46813032989), snapshot `c5ac80f8b9a4bead15b5d44a1ed453ec7c66927c`:
- Carpeta 2 typecheck/build: success.
- Carpeta 2 suite completa: success.
- Auditoría QA 30 idiomas / 97 variantes: success.

La ejecución global terminó failure en la suite de Carpeta 3 y en la integración 2–3. La validación aquí reportada es independiente y corresponde a Carpeta 2; no se modificó Carpeta 3. No hay nuevo corpus humano productivo y las puertas G-DATA-30 / G-EXTRACT-30 permanecen 0/30.
