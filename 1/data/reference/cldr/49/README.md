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
