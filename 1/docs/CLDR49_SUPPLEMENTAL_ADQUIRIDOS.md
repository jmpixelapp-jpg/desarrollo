# LNG-011B.7 — datos suplementarios CLDR 49 adquiridos

**Fecha de corte:** 2026-11-30  
**Fuente fijada:** Unicode CLDR 49, commit `96e54b273d2da4ec6fbad350ba19ff23fa24a588`.  
**Manifiesto:** `data/reference/cldr/49/SUPPLEMENTAL_MANIFEST.json`.  
**Carpeta:** `data/reference/cldr/49/common/supplemental/`.  
**Estado:** 7 archivos oficiales adquiridos, 1.244.989 bytes; verificador y prueba incorporados.

## 1. Archivos incorporados

| Recurso | Tamaño (bytes) | Familia de información |
|---|---:|---|
| `likelySubtags.xml` | 928.588 | Expansión probable de idioma/script/región y maximización de etiquetas |
| `supplementalMetadata.xml` | 179.885 | Alias y metadatos suplementarios |
| `dayPeriods.xml` | 66.752 | Periodos del día por locale |
| `grammaticalFeatures.xml` | 20.584 | Inventario de rasgos gramaticales usados por CLDR |
| `numberingSystems.xml` | 11.834 | Definiciones de sistemas de numeración |
| `ordinals.xml` | 11.924 | Categorías/reglas ordinales |
| `plurals.xml` | 25.422 | Categorías/reglas cardinales |
| **Total** | **1.244.989** | **7 recursos** |

Los bytes son los originales del commit fijado; el manifiesto registra SHA-256, tamaño, ruta y presencia/ausencia de SPDX inline.

## 2. Procedencia y licencia

El snapshot conserva el archivo global `data/reference/cldr/49/LICENSE` con Unicode License V3 / Unicode-3.0. Algunos XML suplementarios declaran SPDX en su cabecera y otros no; la ausencia de una línea SPDX individual no se interpreta como licencia distinta. El verificador requiere que el aviso global completo esté presente y que cada XML conserve cabecera, copyright y referencia a los términos de uso.

No se copió software, parser, biblioteca ni motor de CLDR. Se incorporaron solo archivos de datos como material de referencia externa.

## 3. Verificación reproducible

Desde la raíz:

```sh
npm --prefix 1 run verify:cldr-supplemental-reference
```

El verificador propio comprueba:
- commit, release, manifiesto, rol reference-only y licencia;
- ruta confinada a `data/reference/cldr/49/`, archivo regular y sin symlinks;
- byteLength y SHA-256;
- UTF-8, raíz `supplementalData`, cabecera/procedencia;
- SPDX inline cuando el manifiesto así lo declara;
- presencia y contenido esperado del archivo de licencia global.

La prueba `tests/cldr-supplemental-reference-data.test.mjs` ejecuta el verificador local como parte de la suite de Área 1. Hasta que CI ejecute esa prueba y el workflow termine correctamente, no se declara la verificación automatizada aprobada.

## 4. Qué permite estudiar y qué no

Estos recursos apoyan el estudio de:
- normalización y maximización de etiquetas de locale;
- alias y metadatos de subtags;
- categorías plurales cardinales y ordinales;
- convenciones de números y periodos del día;
- rasgos gramaticales descritos por CLDR.

**No son** diccionarios completos, tablas de formas flexionadas, paradigmas morfológicos, gramáticas por idioma, treebanks, corpus literarios, corpus de diálogo ni gold revisado. Las reglas suplementarias tienen alcances específicos; no asumir que cada entrada aplica a los 30 idiomas.

Los archivos se mantienen fuera de runtime. No se cuentan como datos propios ni como cobertura de una de las 14 familias del paquete funcional. Tampoco se usan para llenar automáticamente etiquetas regionales que CLDR resuelve por herencia.

## 5. Relación con los alias regionales pendientes

`likelySubtags.xml` y `supplementalMetadata.xml` son ahora la fuente fijada para continuar la auditoría de los cuatro tags sin archivo directo (`zh-CN`, `zh-TW`, `zh-HK`, `no-NO`). La resolución exacta de cada etiqueta debe documentarse con regla, tag fuente, destino resultante y cadena de herencia; la sola presencia de estos archivos no marca esos cuatro tags como adquiridos.

## 6. Estado global sin promoción

La referencia CLDR del proyecto queda ampliada a:
- 30 XML base;
- 29 XML regionales/script adicionales con contenido;
- 7 XML suplementarios;
- 1 LICENSE global preservada.

Los 34 archivos regionales que solo declaran identidad y los 4 nombres directos ausentes siguen fuera del conteo de adquisición regional. Los datos suplementarios y regionales no modifican el estado de los paquetes propios: **0/30 READY_OFFLINE**, **0/97 variantes con recursos propios aprobados**, **0/1358 pares family×variant aprobados**. G-DATA-30 y LNG-012 siguen BLOQUEADAS.

## LNG-011B.9 — ampliación al conjunto suplementario completo

La primera tanda de 7 XML quedó ampliada a los **20 XML** que existen en `common/supplemental/` del mismo commit CLDR 49, sin incluir README ni software. Se añadieron:

- `attributeValueValidity.xml`
- `characters.xml`
- `coverageLevels.xml`
- `genderList.xml`
- `languageGroup.xml`
- `languageInfo.xml`
- `metaZones.xml`
- `pluralRanges.xml`
- `rgScope.xml`
- `subdivisions.xml`
- `supplementalData.xml`
- `units.xml`
- `windowsZones.xml`

**Estado actualizado:** 20/20 XML, **2.231.696 bytes**, con SHA-256 individual en `SUPPLEMENTAL_MANIFEST.json`; 4 de los XML tienen SPDX inline y los restantes conservan copyright/aviso de términos de uso bajo la licencia global Unicode-3.0 del snapshot. El verificador y el test ahora comprueban 20 archivos, no 7.

El contenido adicional cubre validez de atributos/subtags, fallback de caracteres, niveles de cobertura CLDR, agrupaciones y matching de idiomas, metazonas, plural ranges, subdivisiones, datos suplementarios (incluidos semana/calendario/moneda/territorio), unidades y mapeos de zonas horarias.

Sigue siendo referencia externa aislada; no es runtime ni paquete lingüístico propio. No cambia 0/30 paquetes completos ni abre G-DATA-30.
