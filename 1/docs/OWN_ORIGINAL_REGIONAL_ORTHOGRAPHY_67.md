# Muestras propias de ortografía y Unicode para 67 variantes regionales — v0.1.0

**Área:** 1 — Ingesta · **Etapa:** LNG-011B.20 · **Fecha:** 2026-12-01  
**Familia candidata:** `orthography-unicode` · **Regla:** AUT-DATA-30 / PROPIO-01  
**Estado:** borrador no registrado; 402 muestras para 67/67 variantes, revisión nativa y derechos pendientes.

## 1. Objetivo y cobertura

La familia `orthography-unicode` ya tenía seis muestras por cada uno de los 30 códigos base (180 registros). Esta entrega crea seis muestras nuevas por cada una de las 67 etiquetas regionales adicionales: **67 × 6 = 402 registros**.

Tipos exactos por variante:
1. `base-script`
2. `distinctive-letter-sequence`
3. `combining-or-composition-sample`
4. `punctuation-sample`
5. `digit-sample`
6. `mixed-script-sample`

Junto con el conjunto anterior, la familia tiene seis muestras candidatas para las 97 etiquetas objetivo (30 base + 67 regionales), 582 muestras preliminares en total. Esta cifra describe muestras de escritura, no corpus empírico ni gold.

## 2. Archivos

- Datos: `data/own-language-packs/drafts/orthography-regional-variants-67-v0.1.0/samples.jsonl`
- Índice: `data/own-language-packs/drafts/orthography-regional-variants-67-v0.1.0/registry.json`
- Verificador: `scripts/verify-regional-orthography-drafts.mjs`
- Pruebas: `tests/regional-orthography-drafts.test.mjs`
- Comando: `npm --prefix 1 run verify:regional-orthography-drafts`

## 3. Criterios de contenido

Cada registro contiene el texto literal, variante BCP 47, tipo, lista de puntos de código derivada desde los escalares exactos, conteo, nota en español y procedencia. No se aplica NFC/NFD, transliteración ni sustitución de caracteres durante la preparación.

Los ejemplos de composición incluyen combinantes relevantes para las escrituras correspondientes (por ejemplo, vocalización árabe/hebreo, jamo coreano, kana japonés, signos vocálicos índicos y secuencias combinantes latinas). Los ejemplos de cifras regionales son candidatos ilustrativos; no se declaran convenciones exclusivas ni frecuencia de uso. El campo de mezcla incluye deliberadamente un identificador latino para comprobar preservación de texto mixto.

## 4. Autoría, derechos y revisión

Los textos se redactaron para el proyecto y se marcan `assistant-generated-original-sample` y `no-third-party-dataset-used`. No se copiaron archivos, diccionarios, corpus ni ejemplos de terceros. Todas las muestras quedan como `pending-native-speaker-review`; la revisión formal de derechos también queda pendiente en el registro.

La aprobación exige personas competentes independientes y evidencia real. La autoría asistida no se presenta como revisión humana, norma ortográfica oficial ni representación estadística de una comunidad. Las notas documentan límites regionales cuando hay diferencias delicadas.

## 5. Verificación reproducible

El verificador:
- fija 67 tags con base en el lote de variantes del proyecto;
- exige 402 filas, seis registros y seis tipos por variante;
- ejecuta el contrato `validateLanguageOrthographyJsonl` por variante;
- valida IDs, campos, escritura de puntos de código, política de autoría y estados pendientes;
- compara byteLength y SHA-256 globales y por subgrupo;
- ejecuta `validateLanguageOrthographyCollection` para detectar duplicados entre recursos;
- comprueba que el lote permanezca fuera de `manifest.resources`.

Las pruebas positivas revisan 67/67 y 402/402. Las pruebas negativas cambian un punto de código y eliminan una muestra, y requieren rechazo.

## 6. Límites de aceptación

Este conjunto es un borrador técnico de ortografía/Unicode, no un corpus literario, diálogo, gramática, léxico, gold ni conjunto empírico. No satisface las otras trece familias. Permanece en `drafts/`; no se modifica ningún manifiesto funcional, contador de pares aprobados ni paquete READY_OFFLINE. G-DATA-30 sigue bloqueada.

La siguiente tarea de adquisición será la familia `grapheme-segmentation` por variante, siguiendo el mismo principio de originalidad, evidencia, integridad y separación de revisión.


## Integridad del archivo publicado

- Filas: 402
- Variantes: 67/67
- Muestras por variante: 6
- ByteLength UTF-8: 409.576
- SHA-256: `09353006abdef791006a3fe1bca83d37c546464189d859c37fb200f1d6a36443`
- Estado: no registrado; 0 muestras aprobadas; G-DATA-30 sin efecto.


## Corrección de integridad y resultado CI final — 2026-12-01

La primera CI identificó un espacio final en `en-CA-orth-006`; el contrato estricto rechazó esa muestra. Se recortaron bordes de textos/notas en las 402 filas y se regeneraron `codePoints`, `codePointCount`, el índice y los hashes. La primera serialización se considera supersedida.

**Valores definitivos del archivo publicado:**
- 402 filas, 67 tags, seis tipos por variante.
- 409.466 bytes UTF-8.
- SHA-256: `b3171c72540f507dea20eec8622078f9736edde8d2433634807220d12ff0a691`.

**CI:** https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46699327222 (HEAD `1e095324bd84cf14edca2bcc349e0331c70e3ff7`). Typecheck/build correctos; cuatro tests específicos aprobados (819–822). Área 1 1001/1004 por tres fallos CLDR/UCD preexistentes; Área 2 891/891; Área 3 1215/1221 por seis fallos en su carpeta; integración cruzada 21/21. Workflow global FAILURE. El lote sigue no registrado, no empírico, no gold, revisión nativa/derechos pendientes.
