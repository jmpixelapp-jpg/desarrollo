# CLDR 49 — primera adquisición de datos de referencia para los 30 idiomas

**ID:** LNG-011B-CLDR-REF-01  
**Estado:** ADQUIRIDO COMO REFERENCIA EXTERNA AISLADA; NO ES PAQUETE LINGÜÍSTICO COMPLETO.  
**Fecha:** 2026-11-30.  
**Ubicación:** `data/reference/cldr/49/`.  
**Manifiesto:** `data/reference/cldr/49/MANIFEST.json`.  
**Adquisidor propio:** `scripts/acquire-cldr-reference-data.mjs`.

## Fuente y fijación reproducible

Se obtuvo el repositorio oficial Unicode CLDR, release 49, fijado al commit inmutable `96e54b273d2da4ec6fbad350ba19ff23fa24a588` (no depender de que el tag cambie). Los archivos XML se conservan sin normalización ni edición. Se incorporan los treinta locales base de la lista prioritaria y `root.xml` como locale fallback.

La licencia del contenido de datos es Unicode-3.0 y se conserva el texto completo en `data/reference/cldr/49/LICENSE`. Los XML declaran `SPDX-License-Identifier: Unicode-3.0`. El manifiesto registra bytes UTF-8 y SHA-256 por archivo. La licencia se revisó para este conjunto de archivos de datos; no se adopta el software del proyecto CLDR.

## Resultado comprobable

- Archivos de locale base: **30/30** publicados en la carpeta de referencia del repositorio.
- Fallback root: adquirido.
- Aviso legal completo: preservado.
- Archivos totales incluyendo licencia: 32.
- Tamaño total: 18.905.899 bytes (aprox. 18,03 MiB).
- Cada locale fue comprobado contra su identidad XML, aviso SPDX, tamaño en bytes UTF-8 y SHA-256; el script propio permite repetir la descarga desde el commit fijado o verificar la copia local.

## Clasificación y límites

Este material es una fuente externa de referencia/evaluación, separada del runtime. No se debe usar como implementación funcional, importar como base de reglas del producto ni declarar propiedad autoral del proyecto. Los algoritmos, parsers y adaptadores que en el futuro usen nuestros formatos propios deben ser escritos por nosotros, sin bibliotecas CLDR ni software de terceros.

El snapshot aporta convenciones de locale y datos asociados (nombres localizados, calendarios, formatos numéricos/fechas, etc., según el contenido del fichero). No es un diccionario, corpus literario, treebank, gramática ni gold anotado. CLDR no resuelve:
- cobertura lexicográfica o paradigmas de flexión completos;
- sintaxis anotada y ejemplos gramaticales revisados;
- prosa narrativa/dialogada por variante y género;
- gold de segmentación, morfología, sintaxis, identificación o pragmática;
- muestras OCR y transcripciones emparejadas.

No se promueve ningún idioma ni el paquete completo por existir su XML CLDR. El estado G-DATA-30 sigue **0/30 paquetes completos**. La etapa CLDR queda registrada como una subcapa de referencia 30/30.

## Repetición local

Desde la raíz:

```sh
npm --prefix 1 run acquire:cldr-reference
npm --prefix 1 run verify:cldr-reference
```

Los comandos usan el script propio y el runtime Node existente. No instalan paquetes. La verificación local lee los archivos y recalcula los digests.

## Próxima tarea

Continuar LNG-011A.3/011B para **recursos propios**: especificar el esquema de paquete interno, definir familias de datos por idioma/variante, plan de creación/encargo de corpus originales con derechos otorgados al proyecto, anotación humana revisada y gold. Mantener fuentes externas de evaluación en cuarentena/reference y fuera del runtime. No saltar a interpretación LNG-012.


## Validación reproducible en CI

CI [#46548448481](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46548448481), sobre el commit `e8f273639fa345c7f543995ffe7717419f56d734`: typecheck/build de las tres áreas aprobados; Área 1 866/866; Área 2 666/666; Área 3 1085/1085; integración cruzada 21/21; resultado SUCCESS. La suite de Área 1 verificó los 30 XML, root, LICENSE y el comando local `--check` sin red. La primera ejecución había detectado un SHA-256 incorrecto de `root.xml`; el manifiesto se corrigió y la repetición pasó.

## Ampliación regional — LNG-011B.6 (2026-11-30)

Se incorporaron 29 archivos de locale adicionales con contenido regional/script, de 18 grupos de idioma, fijados al mismo commit CLDR. El manifiesto separado `data/reference/cldr/49/VARIANT_MANIFEST.json` registra bytes y SHA-256; la auditoría y los límites se explican en `docs/CLDR49_VARIANTES_REGIONALES_ADQUIRIDAS.md`.

Verificación local:

```sh
npm --prefix 1 run verify:cldr-variant-reference
```

La adquisición regional sigue siendo solo referencia externa. No altera 0/30 paquetes propios completos ni abre G-DATA-30.

## Datos suplementarios — LNG-011B.7 (2026-11-30)

Se incorporaron 7 XML suplementarios CLDR 49, 1.244.989 bytes, fijados al mismo commit. Incluyen probable subtags/alias, metadatos, reglas cardinales/ordinales, sistemas de numeración, day periods y rasgos gramaticales. Manifiesto: `data/reference/cldr/49/SUPPLEMENTAL_MANIFEST.json`; verificador: `npm --prefix 1 run verify:cldr-supplemental-reference`; documentación: `docs/CLDR49_SUPPLEMENTAL_ADQUIRIDOS.md`.

El lote ayuda a la auditoría de locales/alias y convenciones; no constituye léxico, corpus, gramática completa ni gold. Sigue siendo referencia externa fuera de runtime y no cambia 0/30 paquetes funcionales propios.
