# Especificación de captura lingüística por variante — 30 idiomas / 97 tags

**Uso:** anexo técnico para el responsable de adquisición y los creadores contratados.  
**Estado:** requisitos de observación y control; no acredita que se haya recibido material ni que se haya contactado a colaboradores.  
**Fuente de alcance:** `src/multilingual-corpus-target-variants.ts`. Las variantes exactas se deben cotejar con los manifiestos vigentes de Área 1 al abrir cada encargo.

## Reglas que aplican a todas las entregas

1. El creador declara la variedad que realmente domina y en la que escribió; no se asigna una variante por nacionalidad, ubicación o IP.
2. La etiqueta BCP 47 describe el material observado, no una identidad personal del autor.
3. La escritura se declara con código ISO 15924 y se verifica en el archivo original. No convertir automáticamente ni sustituir grafemas.
4. Conservar el original byte a byte. Generar una copia canónica por separado y documentar toda transformación.
5. Un lote puede contener una sola variante o varias, pero cada documento debe estar etiquetado individualmente. No transferir cobertura de una variante a otra.
6. Si una etiqueta es ambigua o el catálogo mezcla macro-lengua y variedad, detener la aceptación de esa variante y registrar la decisión pendiente; no inventar equivalencias.
7. Dos revisores competentes verifican idioma, variante, escritura, registro y anotaciones. Las discrepancias se adjudican.
8. Las muestras de QA deben proceder de obras originales autorizadas; los ejemplos inventados solo pueden usarse como fixtures de software.

## Matriz de captura y riesgos lingüísticos

| Código | Idioma | Escritura esperada a verificar | Dirección | Controles de captura y revisión |
|---|---|---|---|---|
| en | Inglés | Latn | LTR | No mezclar US, GB, CA y AU; registrar ortografía, léxico, puntuación y registro observados. |
| zh | Chino mandarín | Hans/Hant (observado) | LTR | Separar simplificado y tradicional; no inferir escritura solo por región; preservar caracteres, puntuación y segmentación sin espacios. |
| es | Español | Latn | LTR | Separar España, México, Argentina y español 419; anotar voseo, léxico, tratamiento, puntuación y regionalismos. |
| fr | Francés | Latn | LTR | Separar Francia, Canadá y Bélgica; registrar léxico, anglicismos, puntuación tipográfica y usos regionales. |
| de | Alemán | Latn | LTR | Separar Alemania, Austria y Suiza; revisar ß/ss, comillas, compuestos, léxico y convenciones regionales. |
| ru | Ruso | Cyrl | LTR | Separar ruso general, Rusia y Ucrania; no asumir equivalencia entre región y procedencia; revisar ё/е, flexión y puntuación. |
| ja | Japonés | Jpan (Han/Hira/Kana) | LTR | Registrar mezcla de kanji, hiragana y katakana; segmentación, okurigana, puntuación y convenciones de ancho. |
| pt | Portugués | Latn | LTR | Separar Brasil y Portugal; revisar léxico, colocación pronominal, ortografía y puntuación. |
| it | Italiano | Latn | LTR | Separar Italia y Suiza; registrar léxico regional, apóstrofos, acentuación y puntuación. |
| ar | Árabe | Arab | RTL | Distinguir árabe estándar de dialectos; declarar variedad concreta (Egipto, Arabia Saudí, Marruecos, EAU), formas diglósicas y diacríticos. |
| ko | Coreano | Kore (Hangul; Hanja si aparece) | LTR | Separar Corea del Sur y Corea del Norte; documentar ortografía, vocabulario, espaciado y convenciones sin forzar homogeneidad. |
| nl | Neerlandés | Latn | LTR | Separar Países Bajos y Bélgica; registrar léxico, diminutivos, ortografía y convenciones de uso. |
| hi | Hindi | Deva | LTR | Validar devanagari, signos nukta, vocales dependientes, préstamos y mezcla con inglés; no aceptar mezcla sin etiquetar. |
| bn | Bengalí | Beng | LTR | Separar Bangladesh e India; revisar caracteres combinantes, puntuación danda, léxico y convenciones regionales. |
| ur | Urdu | Arab (Nastaliq observado) | RTL | Separar Pakistán e India; revisar formas Nastaliq, diacríticos, unión de letras, puntuación y préstamos. |
| tr | Turco | Latn | LTR | Revisar I/İ/ı/i, armonía vocálica, sufijos, apóstrofos y ortografía. |
| pl | Polaco | Latn | LTR | Validar diacríticos ą ć ę ł ń ó ś ź ż, flexión, guiones y puntuación. |
| sv | Sueco | Latn | LTR | Separar Suecia y Finlandia; preservar å ä ö y revisar léxico/convenciones regionales. |
| fa | Persa | Arab | RTL | Separar Irán y Afganistán; confirmar si fa-AF corresponde a Dari antes de aceptar; revisar ی/ک persas y árabes, dígitos y formas locales. |
| id | Indonesio | Latn | LTR | Validar afijos, reduplicación, préstamos y variación de registro; no mezclar malayo sin etiqueta. |
| vi | Vietnamita | Latn | LTR | Preservar diacríticos y tonos, vocales modificadas, segmentación de palabras multisilábicas y uso regional. |
| el | Griego | Grek | LTR | Separar Grecia y Chipre; revisar tonos, diéresis, signos de interrogación y léxico regional. |
| he | Hebreo | Hebr | RTL | Separar Israel; registrar texto con/sin niqqud, puntuación, formas finales y préstamos/transliteraciones. |
| uk | Ucraniano | Cyrl | LTR | Preservar ґ є і ї; detectar contaminación rusa y etiquetar préstamos/citas, no normalizar sustituyendo grafemas. |
| ro | Rumano | Latn | LTR | Separar Rumanía y Moldavia; preservar ș/ț con coma inferior y distinguir variantes históricas con cedilla. |
| cs | Checo | Latn | LTR | Validar diacríticos, caron y acute, flexión, puntuación y formas vocativas. |
| th | Tailandés | Thai | LTR | No insertar espacios como separadores universales; revisar límites de palabra/oración, marcas tonales y Unicode. |
| da | Danés | Latn | LTR | Preservar æ ø å, compuestos, puntuación y diferencias entre formas estándar y regionales. |
| no | Noruego | Latn | LTR | Separar Bokmål (nb) y Nynorsk (nn), además de tags genéricos; no combinar recuentos ni documentos sin etiqueta. |
| ta | Tamil | Taml | LTR | Separar India, Sri Lanka y Singapur; revisar signos vocálicos, ligaduras/Unicode, préstamos y diferencias léxicas. |

La escritura indicada es una expectativa de revisión, no un filtro rígido para descartar préstamos, nombres, transliteraciones o mezcla de escrituras. Si aparece más de una escritura, registrar cada una y justificarla.

## Inventario exacto de tags

| Código | Variantes exactas del catálogo |
|---|---|
| en | en · en-US · en-GB · en-CA · en-AU |
| zh | zh · zh-Hans · zh-Hant · zh-Hans-CN · zh-Hant-TW · zh-Hant-HK · zh-CN · zh-TW · zh-HK |
| es | es · es-ES · es-MX · es-AR · es-419 |
| fr | fr · fr-FR · fr-CA · fr-BE |
| de | de · de-DE · de-AT · de-CH |
| ru | ru · ru-RU · ru-UA |
| ja | ja · ja-JP |
| pt | pt · pt-BR · pt-PT |
| it | it · it-IT · it-CH |
| ar | ar · ar-EG · ar-SA · ar-MA · ar-AE |
| ko | ko · ko-KR · ko-KP |
| nl | nl · nl-NL · nl-BE |
| hi | hi · hi-IN |
| bn | bn · bn-BD · bn-IN |
| ur | ur · ur-PK · ur-IN |
| tr | tr · tr-TR |
| pl | pl · pl-PL |
| sv | sv · sv-SE · sv-FI |
| fa | fa · fa-IR · fa-AF |
| id | id · id-ID |
| vi | vi · vi-VN |
| el | el · el-GR · el-CY |
| he | he · he-IL |
| uk | uk · uk-UA |
| ro | ro · ro-RO · ro-MD |
| cs | cs · cs-CZ |
| th | th · th-TH |
| da | da · da-DK |
| no | no · no-NO · nb · nb-NO · nn · nn-NO |
| ta | ta · ta-IN · ta-LK · ta-SG |

## Condiciones especiales que bloquean la aceptación automática

- **Chino:** no tratar `zh-Hans` como sinónimo de `zh-Hans-CN`, ni `zh-Hant` como sinónimo de `zh-Hant-TW`/HK. Confirmar script y locale con el creador y los revisores. Los tags genéricos no heredan automáticamente cobertura de tags regionales.
- **Árabe:** el script `Arab` no distingue árabe estándar de dialectos. Para `ar-EG`, `ar-SA`, `ar-MA` y `ar-AE`, registrar dialecto/registro concreto y no mezclar MSA con dialecto sin anotación.
- **Persa:** `fa-AF` requiere confirmación lingüística explícita de Dari frente a persa iraní. No aceptarlo por geolocalización ni inferirlo desde el código regional.
- **Noruego:** `nb`/ `nb-NO` y `nn`/ `nn-NO` se mantienen separados; `no`/ `no-NO` no permite asignar automáticamente documentos a Bokmål o Nynorsk.
- **Urdu:** registrar la forma de escritura observada (incluida la tradición Nastaliq) y preservar los bytes; no convertir a Naskh ni alterar disposición sin registrar transformación.
- **Hindi/Bengalí/Tamil/Tailandés:** la segmentación de palabras y grafemas requiere especialistas; no imponer reglas basadas en espacios ASCII ni en límites de código Unicode simples.
- **Japonés/Coreano:** documentar mezcla de escrituras, convenciones de espaciado, puntuación y anotaciones; no contar una conversión de escritura como una fuente lingüística nueva.

## Checklist por documento recibido

- [ ] Obra completa, original y autorizada; referencia de encargo privada verificada.
- [ ] Idioma base y etiqueta BCP 47 declarados por documento.
- [ ] Script ISO 15924 y dirección observados y confirmados.
- [ ] Género, registro, fecha de creación y formato real registrados.
- [ ] Declaración de titularidad y concesión de derechos archivadas fuera del repositorio público.
- [ ] Privacidad revisada; sin datos personales no autorizados ni contenido confidencial.
- [ ] Original inalterado preservado; hash SHA-256 calculado por intake de Área 1.
- [ ] Texto canónico separado del original; extracción y transformaciones trazables.
- [ ] Dos revisores independientes confirman idioma/variante/escritura.
- [ ] Partición por documento completo, sin reutilizar obra entre development/validation/test.
- [ ] Gold, si aplica, tiene doble anotación y adjudicación; pending no se declara aprobado.

## Bloqueos de catálogo que deben permanecer visibles

1. `fa-AF`: decisión explícita Dari/persa antes de sumar cobertura.
2. `zh`: confirmar política de etiquetas genéricas frente a etiquetas con script/region.
3. `ar`: confirmar política de árabe estándar y dialectos como recursos separados.
4. Cualquier documento de `no`: confirmar si corresponde a Bokmål, Nynorsk u otra forma antes de asignar a una variante específica.

## Estado de adquisición al crear este anexo

- Variantes objetivo documentadas: 97/97.
- Originales recibidos acreditados: 0.
- Revisiones lingüísticas aprobadas: 0.
- Hashes verificados de originales: 0.
- READY_OFFLINE: 0/30.

Este anexo prepara la recepción y evita falsos positivos de cobertura. No sustituye encargos, archivos originales, derechos, custodia ni revisión humana.
