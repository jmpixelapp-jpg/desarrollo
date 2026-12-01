# LNG-011B.8 — auditoría de alias, maximización y herencia CLDR 49

**Fuente fijada:** Unicode CLDR 49, commit 96e54b273d2da4ec6fbad350ba19ff23fa24a588.
**Datos utilizados:** common/supplemental/likelySubtags.xml, common/supplemental/supplementalMetadata.xml y locales en common/main/.
**Estado:** reglas fuente inspeccionadas; resolución documentada por etiqueta, con herencia separada de adquisición.

## 1. Regla de interpretación

Se distinguen tres conceptos:
1. **Etiqueta solicitada:** BCP 47 que pertenece al catálogo del proyecto.
2. **Locale maximizado/alias:** identidad CLDR resultante de aplicar la regla exacta del release fijado.
3. **Contenido efectivo:** archivo con datos y cadena de herencia que se usa para completar campos ausentes.

Un archivo XML de 458 bytes que solo declara identidad no aporta los datos de su locale. Puede formar parte de una cadena de herencia, pero nunca se contabiliza como un paquete regional con contenido autónomo.

## 2. Cuatro nombres objetivo sin archivo directo

| Etiqueta del proyecto | Evidencia CLDR 49 | Archivo/alcance encontrado | Estado honesto |
|---|---|---|---|
| zh-CN | likelySubtag from zh to zh_Hans_CN | zh_Hans_CN.xml y zh_Hans.xml son solo identidad; zh.xml aporta contenido base | Etiqueta resuelta a zh-Hans-CN; datos efectivos heredan de zh. Sin contenido regional propio de CN acreditado |
| zh-TW | likelySubtag from zh_TW to zh_Hant_TW | zh_Hant_TW.xml solo identidad; zh_Hant.xml contiene datos | Etiqueta resuelta a zh-Hant-TW; datos efectivos heredan de zh-Hant. Sin contenido regional propio de TW acreditado |
| zh-HK | likelySubtag from zh_HK to zh_Hant_HK | zh_Hant_HK.xml tiene contenido y se adquirió como zh-Hant-HK | Resuelta con archivo regional de contenido adquirido |
| no-NO | likelySubtag from no to no_Latn_NO | No hay no_NO.xml; no.xml tiene contenido. nb_NO y nn_NO son solo identidad | Se conserva como no-Latn-NO con fallback al locale no; no se fuerza a Bokmål ni Nynorsk |

Las líneas fuente verificadas en el snapshot son:
- likelySubtags.xml: from zh → to zh_Hans_CN;
- likelySubtags.xml: from zh_TW → to zh_Hant_TW;
- likelySubtags.xml: from zh_HK → to zh_Hant_HK;
- likelySubtags.xml: from no → to no_Latn_NO;
- supplementalMetadata.xml: no_bok → nb y no_nyn → nn, aliases específicos de Bokmål/Nynorsk, no equivalencias de todo el macrogrupo no.

## 3. Consecuencia para cobertura

Los cuatro tags ya tienen una resolución documentada, pero no todos tienen un archivo regional con datos propios. El inventario mantiene tres medidas separadas:
- archivo de locale con contenido;
- resolución por alias/likely-subtags y herencia;
- datos regionales específicos independientes.

Por esta razón, zh-CN y zh-TW no se cuentan como archivos regionales independientes; zh-HK sí tiene el archivo zh_Hant_HK.xml; no-NO usa el locale base no.xml sin colapsar Bokmål y Nynorsk. No se crean zh_CN.xml, zh_TW.xml, zh_HK.xml ni no_NO.xml ficticios.

## 4. Límite de la resolución

La maximización CLDR ayuda a determinar una identidad regional probable para formatos/locale. No demuestra idioma real de un manuscrito ni determina si un texto noruego está escrito en Bokmål o Nynorsk. Tampoco reemplaza corpus lingüísticos propios ni la evaluación por variante.

El motor mantendrá el tag solicitado y registrará el tag CLDR resuelto y la cadena de herencia como procedencia. No sobrescribirá la identidad lingüística del libro con un resultado de likely-subtags.

## 5. Siguiente tarea

Crear una prueba determinista que lea el manifiesto suplementario y los XML regionales para comprobar estas cuatro cadenas: entrada BCP 47 → likely-subtag/alias; destino locale; archivo directo presente o ausente; estado content-bearing frente a identity-only; padre efectivo y motivo de fallback.

La prueba debe impedir que un locale heredado sea contado como datos regionales independientes. La adquisición CLDR sigue siendo externa y fuera de runtime; paquetes propios 0/30 y G-DATA-30 bloqueada.

## 6. Auditoría automatizada incorporada — LNG-011B.8

Se implementó `scripts/audit-cldr-locale-aliases.mjs` y la prueba `tests/cldr-locale-aliases.test.mjs`. El comando reproducible es:

```sh
npm --prefix 1 run audit:cldr-locale-aliases
```

La prueba comprueba:
- Los cuatro destinos likely-subtags CLDR esperados.
- Los aliases explícitos no_bokmal → nb y no_nynorsk → nn.
- La ausencia real de los cuatro nombres directos zh_CN.xml, zh_TW.xml, zh_HK.xml y no_NO.xml.
- La presencia o ausencia de contenido local en los ficheros de la cadena heredada.
- Que zh-Hant-HK sí se apoya en un archivo regional que contiene datos, mientras zh-CN/zh-TW/no-NO usan herencia y no se cuentan como contenido regional independiente.

La prueba y el comando ya están incorporados en el repositorio; no se declaran aprobados hasta que CI ejecute la suite actualizada. Los contadores de paquetes propios siguen en 0/30 y G-DATA-30 continúa bloqueada.

## 7. Evidencia local de archivos identity-only

Se conservaron cinco XML de identidad usados por la auditoría: `zh_Hans`, `zh_Hans_CN`, `zh_Hant_TW`, `nb_NO`, `nn_NO`. El manifiesto `data/reference/cldr/49/IDENTITY_ONLY_MANIFEST.json` registra sus bytes y SHA-256.

Estos cinco archivos quedan fuera de `VARIANT_MANIFEST.json` y no aumentan la cuenta de los 29 locales regionales con contenido. La prueba de `cldr-locale-aliases.test.mjs` verifica que efectivamente no tengan payload, que sus hashes coincidan y que las rutas ausentes sigan ausentes.
