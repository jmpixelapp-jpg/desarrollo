# LNG-011B — adquisición de locales regionales CLDR 49 (referencia externa)

**Fecha de corte:** 2026-11-30  
**Fuente:** Unicode CLDR 49, commit inmutable `96e54b273d2da4ec6fbad350ba19ff23fa24a588`.  
**Manifiesto:** `data/reference/cldr/49/VARIANT_MANIFEST.json`.  
**Archivos:** `data/reference/cldr/49/common/main/`.  
**Estado:** 29 archivos regionales adquiridos; verificación local automatizada incorporada en esta tanda.

## 1. Qué se adquirió realmente

Se añadieron al repositorio 29 archivos XML oficiales de CLDR con datos de locale regional o script, preservando los bytes fuente y el aviso SPDX Unicode-3.0. Cubren 18 grupos de idioma del catálogo; se suman a los 30 XML base que ya estaban incorporados.

Variantes cubiertas por este lote:

- Inglés: `en-GB`, `en-CA`, `en-AU`.
- Español: `es-MX`, `es-AR`, `es-419`.
- Francés: `fr-CA`, `fr-BE`.
- Alemán: `de-AT`, `de-CH`.
- Ruso: `ru-UA`.
- Portugués: `pt-PT`.
- Chino: `zh-Hant`, `zh-Hant-HK`.
- Italiano: `it-CH`.
- Árabe: `ar-EG`, `ar-SA`, `ar-MA`, `ar-AE`.
- Coreano: `ko-KP`.
- Neerlandés: `nl-BE`.
- Bengalí: `bn-IN`.
- Urdu: `ur-IN`.
- Sueco: `sv-FI`.
- Persa: `fa-AF`.
- Rumano: `ro-MD`.
- Noruego: `nn` (Nynorsk).
- Tamil: `ta-LK`, `ta-SG`.

**Volumen incorporado en este lote:** 6.140.835 bytes en 29 archivos. Cada entrada del manifiesto registra etiqueta, idioma base del paquete, ruta, longitud exacta en bytes, SHA-256 y licencia.

## 2. Auditoría de las 97 etiquetas objetivo

El árbol completo de `common/main` del commit fijado fue inspeccionado mediante Git Trees, evitando el listado REST paginado que había truncado la consulta.

Resultado de presencia de archivos directos por etiqueta objetivo:

| Clase | Cantidad | Tratamiento |
|---|---:|---|
| Archivos con contenido de locale | 59 | 30 bases ya adquiridas + 29 regionales incorporados ahora |
| XML de identidad solamente (sin contenido local propio) | 34 | No se cuentan como datos regionales adquiridos |
| Nombre de archivo directo ausente | 4 | Requieren resolver alias/likely-subtags, no crear archivos ficticios |
| Total de etiquetas objetivo | 97 | Catálogo de proyecto |

Los 34 XML de identidad son plantillas pequeñas (principalmente 459 bytes) que solo declaran idioma/región/script y delegan los datos al locale padre. Tenerlos presentes no prueba que exista un conjunto regional propio. El lote no los incorpora como datos para evitar inflar el avance.

Las cuatro etiquetas sin archivo directo según su nombre son `zh-CN`, `zh-TW`, `zh-HK` y `no-NO`. Deben resolverse con las reglas oficiales CLDR de alias y likely-subtags antes de declararlas cubiertas. `zh-Hant-HK`, por ejemplo, sí es un archivo directo de contenido; no se debe inferir lo mismo para las demás etiquetas por similitud de nombre.

## 3. Verificación reproducible

Ejecutar desde la raíz:

```sh
npm --prefix 1 run verify:cldr-variant-reference
```

El verificador propio comprueba, por archivo:

1. Ruta confinada a `data/reference/cldr/49/`, archivo regular y sin enlaces simbólicos.
2. Longitud exacta en bytes UTF-8.
3. SHA-256 exacto del manifiesto.
4. Aviso `SPDX-License-Identifier: Unicode-3.0`.
5. Identidad XML coherente con la etiqueta: idioma, script y región cuando correspondan.
6. Unicidad de tags y rutas.
7. Aislamiento de los datos como referencia externa, sin runtime ni dependencia de producto.

El verificador usa módulos integrados de Node.js; no añade dependencias de terceros. La prueba automatizada valida la integridad estructural del manifiesto y sus 29 entradas. La ejecución de ambos comandos debe quedar registrada con el resultado de CI/local cuando se ejecute; la existencia de los archivos y del test no se presenta como una ejecución de pruebas.

## 4. Alcance y límites

CLDR proporciona datos de internacionalización: formatos y convenciones de locales, nombres localizados, calendarios, fechas, números, colación y otros recursos LDML. La cantidad y profundidad varía mucho por locale; algunos archivos regionales son escasos y dependen de la herencia de CLDR.

**Esto no adquiere:**
- Diccionarios generales ni léxicos de formas flexionadas.
- Paradigmas morfológicos ni gramáticas descriptivas completas.
- Treebanks ni corpus sintácticos.
- Prosa literaria, diálogo o corpus conversacionales.
- Conjuntos gold de segmentación, morfología, sintaxis, pragmática u OCR.
- Corpus con derechos otorgados al proyecto.

Los XML se clasifican como datos externos de referencia, no como material propio. Permanecen fuera del runtime, tal como exige PROPIO-01. El lote no cambia los contadores de los paquetes funcionales propios: 0/30 paquetes completos, 0/97 variantes con recursos propios aprobados y G-DATA-30 bloqueada.

## 5. Siguiente paso obligatorio

1. Incorporar la verificación automatizada a CI y registrar su resultado real.
2. Resolver los cuatro alias/nombres ausentes y los 34 archivos de identidad sin confundir herencia con datos regionales.
3. Continuar adquiriendo datos para familias que CLDR no cubre: corpus anotados solo cuando se aprueben tanto la licencia de anotación como los derechos del texto subyacente.
4. En paralelo, preparar material propio por idioma/variante mediante autoría o encargo con cesión verificable; no inventar autores, contratos ni revisiones.
5. Mantener la interpretación lingüística LNG-012 bloqueada hasta superar G-DATA-30.

## Evidencia de herencia — cinco XML de identidad

Para que la auditoría pueda verificar las cadenas de herencia sin depender de la disponibilidad remota, también se conservaron por separado cinco XML pequeños: `zh_Hans.xml`, `zh_Hans_CN.xml`, `zh_Hant_TW.xml`, `nb_NO.xml` y `nn_NO.xml`. Su manifiesto es `data/reference/cldr/49/IDENTITY_ONLY_MANIFEST.json`; total 2.342 bytes.

**No forman parte de los 29 archivos regionales con contenido.** Estos XML solo declaran identidad de idioma/script/región y no tienen payload después de `</identity>`. La prueba los mantiene en una categoría independiente.
