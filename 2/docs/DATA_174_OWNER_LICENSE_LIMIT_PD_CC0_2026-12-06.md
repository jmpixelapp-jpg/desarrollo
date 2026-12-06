# DATA-30 — límite de licencias y exclusión Common Voice/Mozilla

**Fecha:** 2026-12-06  
**Ámbito:** Área 2 / DATA-30; regla transversal de las áreas 1, 2 y 3.

## Regla del propietario

Solo se incorporan materiales cuya licencia individual y versión exacta acrediten **dominio público o CC0-1.0**. No se admiten CC BY, CC BY-SA, ODC-By ni otras licencias de atribución, aunque se ofrezca atribución. Cuando una obra y su transcripción/OCR tienen licencias diferentes, ambas capas deben cumplir PD/CC0. Common Voice/Mozilla está excluido por instrucción expresa del propietario, incluso cuando un registro del proveedor alegue CC0.

## Cambios aplicados en esta rama

- Se retiró mozilla-common-voice del registro 2/data/external-training-sources/registry.json; el registro conserva Wikisource, PleIAs, FineWeb-2 en hold, Tatoeba CC0, tags exactos Wikidata y las dos fuentes bíblicas PD.
- Se eliminó el comando prepare:common-voice-30 y el modo de entrenamiento Common Voice heredado. El preflight DATA-136 queda como rechazo fail-closed antes de leer archivos.
- prepare-external-training-corpus.mjs ya no admite mozilla-common-voice; sus parsers/manifiestos Common Voice rechazan con SOURCE_NOT_ALLOWLISTED.
- classifyExternalLicense y classifyPleiasLicense solo aceptan PD/CC0; CC-BY/ODC-By permanecen bloqueados incluso con allowAttribution=true. El entrenador n-grama solo acepta PD/CC0.
- El intake Wikisource exige que tanto la obra como la transcripción sean PD/CC0; se limita la licencia de transcripción a CC0, porque el metadato de la plataforma debe demostrarla.
- Se retiraron los campos optionalAttributionLicenses y optionalLicenseFlag del registro y se añadieron ownerLicenseLimit y excludedDatasets.
- Se eliminó el workflow que consultaba el catálogo de Mozilla Data Collective y los scripts de descubrimiento que realizaban esas consultas. El workflow Area 1 que permanece con nombre histórico solo ejecuta pruebas sintéticas de hard-stop; no consulta ni descarga Common Voice.
- Se actualizaron pruebas para rechazar CC-BY/ODC-By y cualquier reintroducción de Common Voice/Mozilla.

## Estado de las fuentes PD/CC0 actuales

- **Tatoeba CC0:** 86.963 frases originales, 20/30 idiomas base, sin traducciones ni audio; no demuestra cobertura de variantes regionales. El entrenamiento conjunto DATA-30 de nueve objetivos todavía debe completar sus dependencias antes de generar checkpoint.
- **PleIAs:** 18 documentos individualmente PD, cero CC0, un idioma base (alemán), sin tags regionales; no aporta test para sintaxis, comprensión ni generación.
- **Wikisource:** solo se podrá adquirir una página cuando la obra tenga revisión de derechos PD/CC0 y la licencia de la transcripción observada sea CC0. Las transcripciones CC-BY/CC-BY-SA se rechazan.
- **Wikidata exact tags / Bible PD:** permanecen como fuentes en el registro con ejecución/artefactos pendientes según sus workflows; no contar como adquiridas hasta el éxito verificable.
- **FineWeb-2:** permanece en hold; no se usa hasta demostrar derechos PD/CC0 por documento.

## Criterio de aceptación

Antes de cualquier entrenamiento, el manifiesto debe incluir fuente, revisión/versión exacta, evidencia PD/CC0 por registro/obra, idioma y tag exactos, hash, particiones y restricciones. No se cuentan fuentes con licencias de atribución, ni se infiere cobertura regional desde el idioma base. Las pruebas de esta rama deben pasar antes de integrar los cambios.