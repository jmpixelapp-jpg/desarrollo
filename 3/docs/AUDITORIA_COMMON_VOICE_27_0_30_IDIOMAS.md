# Auditoría de Common Voice 27.0 como fuente complementaria para los 30 idiomas

 > **INFORME HISTÓRICO (30-11-2026):** esta auditoría documenta disponibilidad catalográfica y no una adquisición. La restricción general `reference-only` citada entonces fue corregida el 06-12-2026. Common Voice puede considerarse como dato externo para desarrollo, entrenamiento, calibración, regresión o evaluación de componentes propios de voz/ASR cuando la ficha, release, licencia, privacidad, finalidad y condiciones de acceso permitan el uso concreto. Este informe no aprueba por sí solo ninguna descarga ni operación.


**Fecha de revisión:** 2026-11-30  
**Área:** 3 — evaluación y aceptación de corpus  
**Tipo de fuente:** corpus externo comunitario de voz con transcripciones  
**Versión examinada:** Common Voice Scripted Speech 27.0  
**Estado:** presencia catalográfica confirmada 30/30 idiomas objetivo; no descargado; no admitido como corpus literario ni como paquete propio.

## 1. Hallazgo principal

La ficha del Mozilla Data Collective muestra Common Voice Scripted Speech 27.0 en los 30 idiomas objetivo, con licencias listadas como CC0-1.0. La documentación de Common Voice indica que cada entrada incluye un archivo MP3 y una fila TSV con texto y ruta del audio. La versión 27.0 se anunció el 18 de septiembre de 2026, con 295 idiomas, 32,349,999 clips y aproximadamente 42,593 horas de voz.

Este hallazgo amplía la disponibilidad de datos reales de voz y transcripciones para evaluación complementaria. **No significa que se haya descargado ni inspeccionado ningún archivo**, y tampoco que Common Voice satisfaga la adquisición de corpus literarios, narrativos, de documentos completos, morfología, sintaxis o interpretación de contexto largo.

## 2. Inventario de los 30 idiomas objetivo

Los tamaños son los que muestra el catálogo indexado de Common Voice 27.0 y deben reconfirmarse en la ficha individual al seleccionar y descargar la versión exacta. Son tamaños de paquetes de voz, no conteos de palabras ni documentos literarios.

| Código objetivo | Idioma | Locale(s) listados en Common Voice 27.0 | Tamaño catalogado | Observación de variante |
|---|---|---|---:|---|
| en | Inglés | en | 88.43 GB | Revisar acentos/locale en metadatos de clips. |
| zh | Chino mandarín | zh-CN, zh-TW, zh-HK | 21.40 GB; 2.96 GB; 3.43 GB | Separar China/Taiwán/Hong Kong; no asumir que zh-HK sea mandarín sin auditar lengua hablada y script. |
| es | Español | es | 48.38 GB | Verificar región/acento por clip cuando exista metadato. |
| fr | Francés | fr | 28.55 GB | Revisar variedad regional. |
| de | Alemán | de | 34.82 GB | Revisar variedad regional. |
| ru | Ruso | ru | 6.61 GB | Revisar variedad y metadatos. |
| ja | Japonés | ja | 14.36 GB | Revisar cobertura de registros y transcripción kana/kanji. |
| pt | Portugués | pt | 4.85 GB | El locale general no acredita por sí solo balance pt-BR/pt-PT; auditar acentos y procedencia. |
| it | Italiano | it | 9.82 GB | Revisar variedad regional. |
| ar | Árabe | ar | 3.30 GB | No asumir MSA ni dialecto; clasificar por hablante/clip. |
| ko | Coreano | ko | 208.48 MB | Revisar cobertura regional. |
| nl | Neerlandés | nl | 3.17 GB | Revisar neerlandés de Países Bajos/Bélgica. |
| hi | Hindi | hi | 546.57 MB | Revisar variedad regional y escritura de las transcripciones. |
| bn | Bengalí | bn | 24.85 GB | Verificar Bangladesh/India y escritura. |
| ur | Urdu | ur | 5.79 GB | Verificar escritura Nastaliq y variedad. |
| tr | Turco | tr | 2.79 GB | Revisar variedad regional. |
| pl | Polaco | pl | 4.49 GB | Revisar variedad regional. |
| sv | Sueco | sv-SE | 1.19 GB | Locale sueco de Suecia; no asumir cobertura de finlandssvenska. |
| fa | Persa | fa | 10.46 GB | Revisar iraní/dari/tajik; no colapsar persian varieties. |
| id | Indonesio | id | 1.43 GB | Revisar regiones y registros. |
| vi | Vietnamita | vi | 462.06 MB | Revisar norte/centro/sur. |
| el | Griego | el | 772.78 MB | Revisar griego moderno y regiones. |
| he | Hebreo | he | 143.78 MB | Revisar hebreo moderno y posibles préstamos/cambios de código. |
| uk | Ucraniano | uk | 2.67 GB | Revisar variantes regionales y contexto de grabación. |
| ro | Rumano | ro | 1.08 GB | Revisar Rumanía/Moldavia. |
| cs | Checo | cs | 5.57 GB | Revisar variedad regional. |
| th | Tailandés | th | 8.38 GB | Revisar variedad y transcripción; no inferir segmentación por espacios. |
| da | Danés | da | 323.76 MB | Revisar variedad regional. |
| no | Noruego | nb-NO, nn-NO | 52.40 MB; 38.95 MB | Mantener Bokmål y Nynorsk como locales separados. |
| ta | Tamil | ta | 8.58 GB | Revisar India/Sri Lanka/Singapur y script/variedad. |

## 3. Licencia, derechos y privacidad

- El catálogo de la versión 27.0 lista CC0-1.0 para los datasets citados. La documentación Common Voice señala que las frases deben ser de dominio público para ser incorporadas, y que el titular de un texto debe aceptar el waiver CC0 correspondiente.
- La documentación indica que las grabaciones y frases de los conjuntos de idiomas se publican bajo CC0, pero advierte que un dataset de dominio específico puede tener otra licencia; confirmar la ficha exacta de cada paquete antes de usarlo.
- Common Voice prohíbe intentar identificar a los hablantes. No reconstruir identidades ni cruzar clips con datos demográficos.
- No incorporar campos demográficos al corpus de producto. Si se requieren análisis de acento, limitarse a los metadatos estrictamente necesarios, con evaluación de privacidad y sin identificación.
- El catálogo y la licencia global no sustituyen la comprobación de la licencia del dataset concreto, release, locales, consentimiento, condiciones de uso y avisos vigentes.

## 4. Idoneidad por familia de datos

| Familia requerida por el plan de 30 idiomas | Idoneidad de Common Voice |
|---|---|
| Voz y pronunciación | **Candidato adecuado** para evaluación de voz/ASR, tras inspección del audio y licencia de release. |
| Texto transcrito de frases habladas | **Complementario** para ortografía y evaluación de frases cortas; no equivale a documentos originales largos. |
| Léxico/frecuencia | Parcial; el texto comunitario no es un diccionario ni una muestra equilibrada. |
| Segmentación de oración | Candidato para frases y transcripciones; requiere validar exactitud de cada transcripción. |
| Segmentación de documento/capítulo | No adecuado: clips/frases no constituyen documentos narrativos completos. |
| Morfología/sintaxis gold | No garantizado; no contiene por defecto anotación morfosintáctica adjudicada. |
| Narrativa, diálogo y continuidad | No adecuado como fuente principal; prompts leídos no preservan discurso narrativo extenso. |
| OCR/escritura visual | No adecuado: los archivos son voz MP3 y texto asociado, no páginas/escaneos. |
| Variantes regionales | Potencial, sujeto a metadatos y revisión; la etiqueta de locale no basta para validar dialecto de cada clip. |

**Conclusión:** Common Voice puede llenar una parte de la familia voz/pronunciación y servir como referencia externa de transcripciones breves. No satisface el umbral mínimo de tres documentos auténticos, dos fuentes, dos géneros y test documental disjunto para corpus literario. No sustituye los recursos propios que Área 1 debe recibir por creación del equipo o encargo con derechos expresos a favor del proyecto.

## 5. Procedimiento propuesto antes de cualquier descarga

1. Seleccionar release 27.0 y locale(s) explícitos por idioma; no usar un enlace genérico de “latest”.
2. Guardar ficha de dataset, licencia visible, versión, locale, fecha de acceso, tamaño anunciado y terms vigentes.
3. Cualquier adquisición y uso debe realizarse por la vía de acceso autorizada por Mozilla Data Collective (MDC), en almacenamiento privado y controlado que cumpla los términos y la política de retención; nunca publicar, espejar ni redistribuir copias.
4. Conservar el archivo publicado intacto y sus checksums; registrar tamaño real, archivos y número de filas/clips después de adquisición.
5. Verificar correspondencia TSV↔MP3, duplicados, transcripciones vacías, clips repetidos, errores y consentimiento/condiciones.
6. Excluir o aislar metadatos demográficos; nunca intentar identificar hablantes.
7. Etiquetar cada recurso como dato externo con release, locale y finalidades autorizadas; nunca como `owned-language-pack` ni corpus propio.
8. No usar el staging de paquetes propios, cuyo contrato exige recursos creados por el equipo o encargados con derechos a favor del proyecto. La adquisición primaria corresponde a Área 2; Área 3 consume el paquete/manifiesto autorizado y verifica la finalidad aprobada.
9. Área 3 no declara adquisición hasta recibir DTO, evidencia de licencia y reporte verificable de la adquisición del productor autorizado.

## 6. Estado de adquisición tras esta auditoría

- Presencia catalográfica Common Voice 27.0: 30/30 idiomas objetivo.
- Variantes/locale mapeados preliminarmente: 30/30; las variantes reales de hablantes no están gold-adjudicadas.
- Fichas individuales descargadas/archivadas por el proyecto: 0.
- Datasets descargados: 0.
- Archivos MP3/TSV inspeccionados: 0.
- Hashes locales: 0.
- Corpus Common Voice admitidos en evaluación: 0.
- Paquetes propios Área 1 READY_OFFLINE: 0/30.
- G-DATA-30: BLOQUEADA; Puerta A abierta.

## 7. Fuentes primarias

- Mozilla Common Voice datasets: https://commonvoice.github.io/common-voice-docs/en/datasets/
- Mozilla Common Voice data rights / CC0 waiver: https://commonvoice.github.io/common-voice-docs/en/datasets/data-rights/
- Mozilla Data Collective, catálogo Common Voice 27.0: https://commonvoice.mozilla.org/en/datasets
- Anuncio de release 27.0 y 5.0, 18-09-2026: https://discourse.mozilla.org/t/common-voice-scripted-speech-v27-0-and-spontaneous-speech-v5-0-released/149490

## 8. Referencias de revisión

El catálogo consultado muestra, entre otros, los siguientes locale y tamaños: en, zh-CN/zh-HK/zh-TW, es, fr, de, ru, ja, pt, it, ar, ko, nl, hi, bn, ur, tr, pl, sv-SE, fa, id, vi, el, he, uk, ro, cs, th, da, nb-NO, nn-NO y ta. Las referencias web de la revisión están asociadas al catálogo Common Voice 27.0 y sus páginas oficiales de derechos.

## Addendum de restricciones de distribución — 2026-11-30

Una revisión adicional de fichas individuales de Mozilla Data Collective (por ejemplo, Common Voice Scripted Speech 27.0 - Adja, Dameli, Dhatki, Fang, Loarki, Torwali y otras) muestra, además de CC0-1.0, la prohibición explícita de intentar identificar hablantes y de **re-host o re-share** el dataset. La ficha de cada locale/release debe comprobarse por separado; no asumir que la licencia CC0 elimina estas condiciones de plataforma/uso. La documentación general también confirma CC0 para los datasets de idioma y exige que los textos aportados por titulares se dediquen al dominio público mediante el waiver correspondiente. Véanse las fuentes oficiales indicadas en la revisión web del 2026-11-30.

**Nota histórica sustituida por la corrección de términos del apartado siguiente y por la política vigente de COMPRENSIÓN-30:** se mantienen las prohibiciones de copiar a repositorios, bibliotecas compartidas o servicios públicos, espejar, re-hostear, re-compartir, redistribuir o identificar hablantes. No usar el staging de paquetes propios. La exigencia general de aclaración escrita del steward y el estado `blocked-terms-review` para todo uso quedaron sustituidos: el acceso ordinario debe seguir la vía MDC y las condiciones oficiales del release; revisar individualmente cualquier condición específica que exceda o limite el uso previsto.

**No cambia la clasificación:** Common Voice es una fuente externa de voz/frases para ASR, no corpus literario propio ni documento de continuidad. Descargas/inspección/admisión continúan en cero.

## Corrección de interpretación de términos Mozilla — 2026-11-30

La lectura directa de los términos legales oficiales aclara el alcance: Common Voice se ofrece bajo CC0 para uso computacional; el acceso de terceros a los datasets debe realizarse exclusivamente a través de Mozilla Data Collective y Mozilla pide no publicar, distribuir ni espejar datasets en otras plataformas/servicios. También se prohíbe intentar determinar la identidad de hablantes. Por tanto, no debe describirse como “inutilizable” ni exigir una aclaración individual del steward como requisito general para el uso computacional ordinario. La condición correcta es: descargar/usar únicamente mediante MDC, mantenerlo fuera de repositorios y espejos, no redistribuir, no intentar identificar hablantes y respetar cualquier licencia específica distinta que muestre una ficha concreta. La política de retención/custodia interna debe seguir los términos aplicables y las obligaciones de privacidad.

Esto **no** autoriza su ingreso al intake `stage:own-data` ni a `own-language-packs`: no es contenido creado/encargado con derechos a favor del proyecto. Puede ser candidato externo para desarrollo, entrenamiento, calibración, regresión o evaluación de voz/ASR en un entorno controlado, sujeto a que los términos del release cubran la finalidad concreta y a los controles de privacidad indicados. El estado de descargas/admisión del proyecto no cambia: 0. Fuente primaria: https://commonvoice.mozilla.org/terms/en.html; FAQ de no-rehosting: https://community.mozilladatacollective.com/faq-why-cant-i-re-host-or-share-common-voice-datasets-that-i-download-from-mdc/.
