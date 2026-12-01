# CLDR 49 — referencia externa aislada

**Clasificación:** datos externos de referencia/evaluación, no recursos funcionales del producto.  
**Uso en Motor Literario:** auditoría y contraste local únicamente; prohibido cargar estos archivos en runtime, empaquetarlos en el producto o afirmar que son datos originales del proyecto.  
**Release:** CLDR 49.  
**Commit fijado:** `96e54b273d2da4ec6fbad350ba19ff23fa24a588`.  
**Licencia:** Unicode-3.0; conservar el archivo `LICENSE` y sus avisos.

## Contenido adquirido

Se preservan 30 archivos `common/main/{code}.xml`, uno por código base del catálogo, además de `common/main/root.xml` como fallback. Los 30 archivos se verificaron por identidad de idioma, aviso SPDX, tamaño en bytes UTF-8 y SHA-256. El commit y todos los checksums están fijados en `MANIFEST.json`.

## Qué significa y qué no significa

Esta entrega acredita una primera colección real de datos de internacionalización por locale para los 30 códigos. Puede servir para estudiar formatos, calendarios, números, nombres localizados y otras convenciones de locale.

**No** acredita paquetes lingüísticos completos ni sustituye léxicos, corpus literarios, morfología anotada, sintaxis, variantes regionales exhaustivas ni corpus gold. No promueve ningún idioma a validado y no abre G-DATA-30.

## Política de desarrollo propio

El CLDR se conserva aquí solo como fuente de referencia externa autorizada. El Motor Literario debe implementar sus propios algoritmos, parsers XML, validadores, modelos y adaptadores; no se incorpora ni ejecuta software de Unicode/CLDR ni bibliotecas de terceros. El script de adquisición de esta carpeta está escrito por el proyecto y usa únicamente APIs incorporadas de Node.js. El snapshot no se importa desde el código del producto.

## Comandos

Desde la raíz del repositorio:

```sh
npm --prefix 1 run acquire:cldr-reference
npm --prefix 1 run verify:cldr-reference
```

El modo de adquisición descarga únicamente desde el commit fijado y rechaza archivos con tamaño, identidad, aviso de licencia o SHA-256 distintos. El modo de verificación lee solo la copia local.

## Procedencia

- Repositorio: https://github.com/unicode-org/cldr
- Release: https://github.com/unicode-org/cldr/tree/release-49
- Commit inmutable: https://github.com/unicode-org/cldr/commit/96e54b273d2da4ec6fbad350ba19ff23fa24a588
- Licencia del contenido de datos: `LICENSE` (Unicode-3.0)

## Locales regionales adicionales — 29 archivos

Se incorporaron 29 XML adicionales con datos regionales/script de 18 grupos del catálogo, en `common/main/`, además de los 30 locales base. El detalle de cada archivo, bytes y SHA-256 está en `VARIANT_MANIFEST.json`; la explicación de alcance y exclusiones está en `docs/CLDR49_VARIANTES_REGIONALES_ADQUIRIDAS.md`.

Para comprobar el lote regional sin red:

```sh
npm --prefix 1 run verify:cldr-variant-reference
```

No contar como adquisición las 34 etiquetas cuyo XML solo declara identidad ni las 4 etiquetas sin archivo directo. Los XML regionales son referencia externa CLDR Unicode-3.0, fuera de runtime y no constituyen paquetes de datos propios.

## Datos suplementarios CLDR

Se adquirieron 7 archivos bajo `common/supplemental/` (1.244.989 bytes): probable subtags, alias/metadatos, plurales, ordinales, números, periodos del día y rasgos gramaticales. El detalle y los SHA-256 están en `SUPPLEMENTAL_MANIFEST.json`; la guía es `docs/CLDR49_SUPPLEMENTAL_ADQUIRIDOS.md`.

Verificación offline:

```sh
npm --prefix 1 run verify:cldr-supplemental-reference
```

El texto global `LICENSE` aplica al snapshot; los XML que no tienen SPDX inline quedan cubiertos por el aviso de licencia preservado. Todos los datos siguen siendo externos de referencia, no runtime ni recursos propios.

## Archivos de identidad preservados por separado

Se conservaron cinco XML de identidad para auditar cadenas de herencia: `zh_Hans`, `zh_Hans_CN`, `zh_Hant_TW`, `nb_NO` y `nn_NO`. Manifiesto: `IDENTITY_ONLY_MANIFEST.json`; no son datos regionales con contenido y no se incluyen en el manifiesto de los 29 archivos regionales.

La prueba `tests/cldr-locale-aliases.test.mjs` verifica bytes, SHA-256, SPDX e identidad-only. Estos archivos no aumentan la cobertura lingüística regional ni los paquetes funcionales propios.

## Snapshot suplementario completo

El manifiesto `SUPPLEMENTAL_MANIFEST.json` contiene ahora los 20 XML de `common/supplemental/` del commit fijado, 2.231.696 bytes. Se preservan tamaño, SHA-256 y aviso de derechos. El comando `npm --prefix 1 run verify:cldr-supplemental-reference` comprueba los 20 recursos y la LICENSE global. La adquisición completa está documentada en `docs/CLDR49_SUPPLEMENTAL_ADQUIRIDOS.md`.

La ampliación no cambia el rol externo/reference-only, la prohibición de uso en runtime ni los contadores de paquetes propios.
