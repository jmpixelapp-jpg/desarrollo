# Catálogo lingüístico inicial — LNG-001

**Versión:** 1.2.0  
**Propiedad:** Área 1 — Ingesta y adquisición  
**Módulo:** `src/language-catalog.ts`  
**API:** `listLanguageCatalog()`, `parseLanguageTag(input)`, `resolveLanguageTag(input)`

## Propósito y límites

Este módulo establece una referencia única para los 30 idiomas base del programa, con nombres, escrituras de referencia, dirección predeterminada y un conjunto curado de etiquetas BCP 47 regionales o por script.

El catálogo **no detecta el idioma de un documento**, no decide la variante a partir del texto y no acredita que el motor pueda leer, segmentar, analizar, reconocer por OCR o traducir ese idioma. El perfil de escritura Unicode continúa devolviendo `und` hasta que exista un detector independiente con evidencia y calibración. La dirección aquí descrita es una referencia general; los bloques reales pueden ser mixtos y deben analizarse con el perfil por bloque.

## 30 entradas y variantes registradas

| Base | Nombre | Escrituras de referencia | Dirección predeterminada | Etiquetas regionales/por script aceptadas |
|---|---|---|---|---|
| en | Inglés / English | Latn | LTR | en-US, en-GB, en-CA, en-AU |
| zh | Chino mandarín / 中文 | Hani | LTR | zh-Hans, zh-Hant, zh-Hans-CN, zh-Hant-TW, zh-Hant-HK, zh-CN, zh-TW, zh-HK |
| es | Español | Latn | LTR | es-ES, es-MX, es-AR, es-419 |
| fr | Francés / Français | Latn | LTR | fr-FR, fr-CA, fr-BE |
| de | Alemán / Deutsch | Latn | LTR | de-DE, de-AT, de-CH |
| ru | Ruso / Русский | Cyrl | LTR | ru-RU, ru-UA |
| ja | Japonés / 日本語 | Hani, Hira, Kana | LTR | ja-JP |
| pt | Portugués / Português | Latn | LTR | pt-BR, pt-PT |
| it | Italiano | Latn | LTR | it-IT, it-CH |
| ar | Árabe / العربية | Arab | RTL | ar-EG, ar-SA, ar-MA, ar-AE |
| ko | Coreano / 한국어 | Hang, Hani | LTR | ko-KR, ko-KP |
| nl | Neerlandés / Nederlands | Latn | LTR | nl-NL, nl-BE |
| hi | Hindi / हिन्दी | Deva | LTR | hi-IN |
| bn | Bengalí / বাংলা | Beng | LTR | bn-BD, bn-IN |
| ur | Urdu / اردو | Arab | RTL | ur-PK, ur-IN |
| tr | Turco / Türkçe | Latn | LTR | tr-TR |
| pl | Polaco / Polski | Latn | LTR | pl-PL |
| sv | Sueco / Svenska | Latn | LTR | sv-SE, sv-FI |
| fa | Persa / فارسی | Arab | RTL | fa-IR, fa-AF |
| id | Indonesio / Bahasa Indonesia | Latn | LTR | id-ID |
| vi | Vietnamita / Tiếng Việt | Latn | LTR | vi-VN |
| el | Griego / Ελληνικά | Grek | LTR | el-GR, el-CY |
| he | Hebreo / עברית | Hebr | RTL | he-IL |
| uk | Ucraniano / Українська | Cyrl | LTR | uk-UA |
| ro | Rumano / Română | Latn | LTR | ro-RO, ro-MD |
| cs | Checo / Čeština | Latn | LTR | cs-CZ |
| th | Tailandés / ไทย | Thai | LTR | th-TH |
| da | Danés / Dansk | Latn | LTR | da-DK |
| no | Noruego (Bokmål y Nynorsk) / Norsk | Latn | LTR | no-NO, nb, nb-NO, nn, nn-NO |
| ta | Tamil / தமிழ் | Taml | LTR | ta-IN, ta-LK, ta-SG |

Las escrituras son códigos ISO 15924 compartidos con `unicode-script-profile.ts`. Para japonés y coreano se listan las escrituras principales, no una decisión automática por bloque. El catálogo no trata `Latn` como sinónimo de inglés/español/portugués ni `Arab` como sinónimo de árabe/urdu/persa.

## Contrato del resolver

`resolveLanguageTag(input)` devuelve un resultado discriminado:

- `catalogued`: etiqueta exacta registrada, con forma canónica, idioma base, indicador de variante y perfil.
- `unsupported-language`: idioma base fuera de los 30.
- `unsupported-variant`: idioma base conocido, pero variante no registrada; incluye etiquetas aceptadas para ese idioma.
- `unsupported-tag-shape`: forma fuera del subconjunto admitido.
- `undetermined`: `und`, idioma todavía no determinado.
- `multiple-languages`: `mul`, contenido multilingüe.
- `rejected`: entrada no string, vacía, con espacios externos o demasiado larga.

La comparación ignora mayúsculas/minúsculas y devuelve la capitalización canónica de las etiquetas registradas. No normaliza guiones bajos, no inventa alias y no reduce una variante desconocida al idioma base.

### Parser BCP 47 — LNG-001 1.2.0

`parseLanguageTag` reconoce estructura RFC 5646: idioma primario, hasta tres extlangs, script, región, variantes, extensiones, uso privado y 26 etiquetas grandfathered. Devuelve estructura serializable y casing convencional ASCII sin depender del locale del runtime.

Rechaza subtags vacíos/no ASCII/mayores de ocho caracteres, orden imposible, variantes o singletons duplicados y extensiones/uso privado sin valores.

**Límite:** parseo sintáctico no demuestra validez del registro. No verifica estado IANA de cada subtag, restricciones Prefix, Preferred-Value ni semántica específica de extensiones. Se basa en [RFC 5646](https://www.rfc-editor.org/rfc/rfc5646.html) y no incorpora snapshot IANA ni dependencia externa.

`resolveLanguageTag` mantiene la allowlist: solo las 30 bases y variantes explícitas devuelven `catalogued`. Un extlang, extensión, uso privado o variante desconocida no cae automáticamente al idioma base. Las etiquetas solo privadas y grandfathered tienen estados separados; `und` y `mul` conservan su significado solo como etiquetas completas.

## Estados de idioma y detección

`und` y `mul` son valores de estado, no perfiles del catálogo. La resolución de una etiqueta como `pt-BR` confirma únicamente que la etiqueta está registrada. No demuestra que el texto sea portugués brasileño. Para asignar idioma/variante a un libro o bloque se necesita un detector que aporte evidencia, confianza calibrada, mezcla y abstención.

## Pruebas

`tests/language-catalog.test.mjs` cubre 15 casos: tamaño/orden, los 30 códigos base, variantes y canonicalización, chino simplificado/tradicional, scripts de japonés/coreano, dirección RTL/LTR, no fallback, idiomas no catalogados, `und`/`mul`, sintaxis no admitida, extensión/private-use, entradas inválidas e inmutabilidad. `tests/language-catalog-variants.test.mjs` recorre todas las variantes registradas para evitar entradas huérfanas o duplicadas.

Total de los nuevos casos: 16; total del área 1: **450/450 pruebas aprobadas en 22 archivos**, en CI #46355699177. Typecheck/build de las tres áreas e integración 15/15 también aprobados.


## Validación CI

Workflow [Cross-area contract integration #46355699177](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46355699177), commit de corrección `96ae670e3efebae174948be566f90323714c269a`: Typecheck/build 1/2/3 aprobados; Área 1 450/450, Área 2 447/447, Área 3 805/805 e integración cruzada 15/15. La primera ejecución detectó una expectativa de test mezclada entre whitespace inválido y forma de etiqueta no admitida; se corrigió la expectativa y la segunda ejecución aprobó todas las pruebas.


## Resultado de validación LNG-001 1.2.0 — CI #46511898787

- Snapshot de código validado: `8c4e09c59c3ea377033f68e791d9bbfb0abd7027`.
- Workflow: [Cross-area contract integration #46511898787](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46511898787), **SUCCESS**.
- Typecheck/build de áreas 1, 2 y 3: aprobados.
- Área 1: **675/675**; Área 2: **574/574**; Área 3: **1030/1030**; integración real: **21/21**; fallos: **0**.
- Suites focalizadas: `language-catalog.test.mjs` con 27 casos y `language-segmenter.test.mjs` con 16; pasaron extlangs, variantes, extensiones, private-use, grandfathered, duplicados y propagación explícita de motivos.
- Incidencias previas: #46511301539 detectó la suposición de `error` para estados explicativos; #46511566498 mostró dos fallos de expectativa/ruta temprana. Se corrigieron sin eliminar pruebas ni permitir fallback.
- **Cierre:** gramática sintáctica BCP 47 y resolución conservadora del catálogo **VALIDADAS en el alcance descrito**. La pertenencia al registro IANA/Prefix/Preferred-Value, la detección del idioma y la cobertura operativa por variante/idioma siguen pendientes.


## Extensión LNG-001B: comprobación contra el registro IANA

La sintaxis del parser LNG-001 y la pertenencia al registro son garantías separadas. La validación semántica se ofrece en el módulo independiente language-subtag-registry.ts; véase LANGUAGE_SUBTAG_REGISTRY.md. La allowlist curada del catálogo del proyecto sigue siendo una decisión distinta: un tag válido en IANA no se incorpora automáticamente a las variantes habilitadas por el proyecto.


La validación IANA de etiquetas (LNG-001B) y la validación semántica de metadatos y referencias del snapshot (LNG-001C) son etapas distintas. Ninguna habilita por sí sola un idioma para lectura, análisis o traducción operativa.


LNG-001C quedó validada técnicamente en CI para metadatos y referencias IANA en fixtures sintéticos. Esta validación no autentica ni actualiza el snapshot ni promueve idiomas a soporte operativo; la ingestión verificable del registro completo y la cobertura lingüística siguen siendo tareas independientes.


LNG-001D compara el snapshot recibido con un ancla externa confiable. Esta comparación no crea procedencia por sí sola ni habilita idiomas operativos; el host debe autenticar de forma independiente el ancla y la fuente.


LNG-001D dispone de una verificación técnica contra ancla externa en CI. No certifica la procedencia del ancla: la aplicación anfitriona debe obtenerla por configuración confiable o manifiesto firmado, y todavía debe fijar una versión oficial y auditar su contenido completo. No se promueve aún cobertura operativa de idiomas.


## LNG-001 1.2.0 — alcance noruego explícito

El paquete del grupo `no` conserva por separado las etiquetas de Bokmål `nb`/`nb-NO` y Nynorsk `nn`/`nn-NO`, además de `no` y `no-NO`. La familia de datos base sigue siendo una de las 30 acordadas, pero estas etiquetas son objetivos de datos independientes: cada variante debe tener corpus y recursos propios. Resolverlas bajo el paquete `no` es una agrupación explícita del proyecto, no un fallback silencioso ni una afirmación de que Bokmål y Nynorsk sean la misma variedad.
