# DATA-40 — perfiles de adquisición ejecutables por idioma

**Módulo:** src/source-language-acquisition-profiles.ts  
**Versión:** 0.1.0  
**Paquete:** 0.12.91

## Objetivo

Proveer a los extractores de Carpeta 2 una política propia por idioma que se consulte durante el procesamiento, no un listado informativo aislado. Cada perfil declara escritura(s) esperada(s), dirección fuerte aproximada y estrategia para formar unidades de texto.

## Catálogo base (30 idiomas)

| Código | Perfil | Escrituras esperadas | Dirección | Estrategia de unidades |
|---|---|---|---|---|
| en | en-latin | Latin | LTR | whitespace-orthographic |
| zh | zh-han | Han | LTR | provisional-longest-match-with-unresolved-runs |
| es | es-latin | Latin | LTR | whitespace-orthographic |
| fr | fr-latin | Latin | LTR | whitespace-orthographic |
| de | de-latin | Latin | LTR | whitespace-orthographic |
| ru | ru-cyrillic | Cyrillic | LTR | whitespace-orthographic |
| ja | ja-mixed-kana-han | Han, Hiragana, Katakana | LTR | provisional-longest-match-with-unresolved-runs |
| pt | pt-latin | Latin | LTR | whitespace-orthographic |
| it | it-latin | Latin | LTR | whitespace-orthographic |
| ar | ar-arabic | Arabic | RTL | whitespace-orthographic |
| ko | ko-hangul-han | Hangul, Han | LTR | space-delimited-orthographic-unit |
| nl | nl-latin | Latin | LTR | whitespace-orthographic |
| hi | hi-devanagari | Devanagari | LTR | whitespace-orthographic |
| bn | bn-bengali | Bengali | LTR | whitespace-orthographic |
| ur | ur-arabic | Arabic | RTL | whitespace-orthographic |
| tr | tr-latin | Latin | LTR | whitespace-orthographic |
| pl | pl-latin | Latin | LTR | whitespace-orthographic |
| sv | sv-latin | Latin | LTR | whitespace-orthographic |
| fa | fa-arabic | Arabic | RTL | whitespace-orthographic |
| id | id-latin | Latin | LTR | whitespace-orthographic |
| vi | vi-latin-syllable | Latin | LTR | space-delimited-syllabic |
| el | el-greek | Greek | LTR | whitespace-orthographic |
| he | he-hebrew | Hebrew | RTL | whitespace-orthographic |
| uk | uk-cyrillic | Cyrillic | LTR | whitespace-orthographic |
| ro | ro-latin | Latin | LTR | whitespace-orthographic |
| cs | cs-latin | Latin | LTR | whitespace-orthographic |
| th | th-thai | Thai | LTR | provisional-longest-match-with-unresolved-runs |
| da | da-latin | Latin | LTR | whitespace-orthographic |
| no | no-latin | Latin | LTR | whitespace-orthographic |
| ta | ta-tamil | Tamil | LTR | whitespace-orthographic |

## Integración ejecutable

- source-surface-observations.ts compara las letras y direcciones fuertes observadas con el perfil recibido y expone languageFit.
- source-text-units.ts consulta el perfil para elegir la estrategia de unidades. La salida incluye languageProfileId y languageProfileVersion.
- El observador de superficie se invoca desde el lote de adquisición; los avisos de mismatch y mezcla se conservan en sus warning counters. La propagación explícita de languageFit al recibo por documento queda como siguiente integración.

## Estados del contraste

- consistent: escritura y dirección observadas compatibles con el perfil.
- mixed: hay una escritura/dirección esperada junto con otra adicional; no decide si es cita, préstamo o cambio de idioma.
- mismatch: no aparece escritura esperada o la dirección observada contradice la del perfil.
- unverifiable: el texto completo no contiene letras que permitan comprobar el perfil.
- partial: la lectura no cubrió toda la entrada; el resultado no se eleva a consistente.

Este contraste no detecta idioma de forma autónoma, no valida variante dialectal y no cambia el texto. La fuente conserva su etiqueta declarada y el perfil solo emite una advertencia verificable.

## Pruebas y límites

La suite contiene pruebas de perfil por los 30 códigos base y regresiones para mismatch, mezcla, ausencia de letras, estrategia por idioma y preservación literal. Son fixtures técnicos originales propios; no son corpus literario, anotación humana ni gold. PROFILE-30 = 30/30 significa solo que los perfiles se implementaron y conectaron, no que el extractor integral esté empíricamente validado.

No se añade ninguna dependencia externa ni se modifica ninguna carpeta fuera de 2/.
