# Registro de fuentes candidatas para corpus auténticos — 30 idiomas

> **REGISTRO DE CANDIDATOS — USO CONDICIONADO:** la autorización del propietario para COMPRENSIÓN-30 permite utilizar corpus externos como datos de desarrollo, entrenamiento, calibración y evaluación. Este registro no aprueba por sí solo ninguna fuente. Antes de descargar o procesar, verificar derechos del texto y de las anotaciones, licencia, jurisdicción, privacidad, finalidad, procedencia y condiciones de acceso. Política: [POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md](POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md).


**Fecha del registro base:** 2026-11-30  
**Naturaleza:** bitácora de investigación y snapshots de candidatos; sus conteos describen las verificaciones realizadas en cada fecha y no deben presentarse como estado actual sin revalidación.  
**Política vigente:** corpus externos como datos pueden evaluarse para desarrollo, entrenamiento, calibración, regresión y evaluación conforme a `POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md`; cada fuente/release/finalidad requiere admisión individual. El código y los analizadores del producto siguen siendo propios.

> **Aclaración de alcance:** los valores históricos `0 descargados`, `0 admitidos`, `0/30` y `0/97` son fotografías del inventario al momento de cada auditoría. No constituyen una prohibición general ni certifican el estado presente. La autorización del propietario no cambia por sí sola esos contadores: solo se actualizan con evidencia de adquisición, revisión de derechos, admisión y uso. Los requisitos de originales propios y gold humano se contabilizan por separado y no se sustituyen automáticamente con corpus externos.

## Fuentes generales investigadas

1. **Universal Dependencies (UD):** índice público de treebanks con más de 200 treebanks en más de 150 lenguas. Cada treebank tiene procedencia, género, método de anotación y condiciones propias; no se debe suponer una licencia uniforme ni que todos los textos sean originales/no paralelos. Fuente: https://universaldependencies.org/
2. **Leipzig Corpora Collection:** ofrece corpus comparables en texto plano; la descripción indica que los datos se extraen de prensa o web y que se muestrean/filtran oraciones. Es candidato para muestras de texto auténtico, pero cada descarga requiere comprobar release, fuente, derechos, restricciones y contenido. Fuente: https://cls.wortschatz-leipzig.de/en
3. **OPUS:** colección heterogénea con corpus de subtítulos, documentación, traducciones y rastreos web. OPUS-100 es explícitamente English-centric y mezcla fuentes distintas; no sirve por sí solo como prueba de producción nativa monolingüe ni como corpus literario equilibrado. Solo considerarlo para experimentos paralelos/alineación cuando los derechos de cada subcorpus estén revisados. Fuentes: https://opus.nlpl.eu/ y https://opus.nlpl.eu/OPUS-100

## Treebanks UD identificados como candidatos concretos

| Idioma | Recurso descrito por UD | Observación de adecuación |
|---|---|---|
| es | AnCora; COSER; GSD; PUD | AnCora/GSD y corpus oral COSER permiten diversidad; PUD es paralelo y no debe ser única fuente |
| zh | Chinese-CFL; PUD | Chinese-CFL son ensayos de aprendices de mandarín como lengua extranjera; no representa por sí solo prosa nativa. PUD es paralelo |
| ar | PADT; NYUAD; PUD; MADAR (variedad levantina) | Separar árabe estándar, dialectos y corpus paralelo; comprobar derechos del origen Penn/PADT |
| hi | HDTB; Convers; PUD | HDTB es recurso de dependencias; PUD paralelo. Verificar origen, licencia y equilibrio |
| ur | UDTB | Conversión de Urdu Dependency Treebank; verificar licencia y material original |
| fa | PerDT; Seraji; HPT; IPerUDT; PUD | Recursos con conversiones/revisiones; verificar datos base, licencia y particiones |
| ta | MWTT; TTB | MWTT contiene 536 frases tomadas principalmente de una gramática y asignadas a test; TTB es treebank derivado. No equivale a corpus literario amplio |
| th | TUD; TDT; PUD | TUD declara fuentes Thai National Corpus y Wikipedia; TDT nueve artículos de prensa; PUD paralelo |

Estas descripciones se basan en la página de idiomas/treebanks de UD. Los nombres son pistas de localización, no autorizaciones ni evidencia de que los datos se hayan descargado.

## Matriz de búsqueda por idioma

En todos los casos la primera búsqueda será en el catálogo de Leipzig y en el índice UD; si no existe un recurso adecuado, buscar corpus institucionales, nacionales o comunitarios con licencia explícita. La columna indica una tarea de búsqueda, no disponibilidad confirmada.

| Código | Idioma | Búsqueda de corpus auténtico y cobertura que debe comprobarse | Estado |
|---|---|---|---|
| en | Inglés | Leipzig + UD; separar prosa, prensa, oral y web por release | POR VERIFICAR |
| zh | Chino mandarín | Leipzig + UD; Hans/Hant, región, mandarín nativo frente a L2 | POR VERIFICAR |
| es | Español | AnCora/COSER/Leipzig; España y América, oral y escrito | CANDIDATOS UD IDENTIFICADOS |
| fr | Francés | Leipzig + UD; Francia y variedades francófonas | POR VERIFICAR |
| de | Alemán | Leipzig + UD; Alemania, Austria, Suiza, registros | POR VERIFICAR |
| ru | Ruso | Leipzig + UD; registros, fuentes y periodos | POR VERIFICAR |
| ja | Japonés | Leipzig + UD; mezcla Han/Kana y registros | POR VERIFICAR |
| pt | Portugués | Leipzig + UD; pt-BR y pt-PT separados | POR VERIFICAR |
| it | Italiano | Leipzig + UD; regionalismos y oral/escrito | POR VERIFICAR |
| ar | Árabe | PADT/NYUAD/MADAR/Leipzig; MSA y dialectos separados | CANDIDATOS UD IDENTIFICADOS |
| ko | Coreano | Leipzig + UD; Hangul/Hanja y registro | POR VERIFICAR |
| nl | Neerlandés | Leipzig + UD; neerlandés y flamenco anotados | POR VERIFICAR |
| hi | Hindi | HDTB/Leipzig; Devanagari, registros y regiones | CANDIDATOS UD IDENTIFICADOS |
| bn | Bengalí | Leipzig + UD; Bangladesh/India y variantes | POR VERIFICAR |
| ur | Urdu | UDTB/Leipzig; escritura, registros y variedades | CANDIDATOS UD IDENTIFICADOS |
| tr | Turco | Leipzig + UD; Turquía y comunidades de diáspora | POR VERIFICAR |
| pl | Polaco | Leipzig + UD; registros y diacríticos | POR VERIFICAR |
| sv | Sueco | Leipzig + UD; Suecia y Finlandia-sueco | POR VERIFICAR |
| fa | Persa | PerDT/Seraji/Leipzig; Irán, Afganistán/Dari y Tayikistán/Tayiko separados | CANDIDATOS UD IDENTIFICADOS |
| id | Indonesio | Leipzig + UD; indonesio estándar y variedades regionales | POR VERIFICAR |
| vi | Vietnamita | Leipzig + UD; regiones y registro | POR VERIFICAR |
| el | Griego | Leipzig + UD; griego moderno y registros | POR VERIFICAR |
| he | Hebreo | Leipzig + UD; hebreo moderno, niqqud y registros | POR VERIFICAR |
| uk | Ucraniano | Leipzig + UD; registros y variación regional | POR VERIFICAR |
| ro | Rumano | Leipzig + UD; Rumanía/Moldavia y diacríticos | POR VERIFICAR |
| cs | Checo | Leipzig + UD; registros y textos originales | POR VERIFICAR |
| th | Tailandés | TUD/TDT/Leipzig; corpus sin segmentación por espacios | CANDIDATOS UD IDENTIFICADOS |
| da | Danés | Leipzig + UD; Dinamarca y registros | POR VERIFICAR |
| no | Noruego | Leipzig + UD; Bokmål/Nynorsk por separado | POR VERIFICAR |
| ta | Tamil | MWTT/TTB/Leipzig; tamil moderno escrito, regiones y registros | CANDIDATOS UD IDENTIFICADOS |

## Protocolo para admitir una descarga

No descargar ni incorporar un paquete hasta registrar:
- nombre exacto de colección y versión/release;
- autoría/proveedor, URL estable y fecha de acceso;
- descripción de fuentes y géneros, lengua original o traducción, método de muestreo;
- licencia exacta del dato, atribución, restricciones comerciales/redistribución y uso permitido;
- checksum de cada archivo original, tamaño y formato;
- privacidad, datos personales, condiciones de conservación y eliminación;
- idiomas/variantes/scripts reales comprobados por muestra y revisores;
- particiones oficiales y riesgo de fuga entre documentos;
- decisión de admisión: aceptado, parcial, solo investigación, bloqueado o rechazado.

La licencia del software/índice no se asume como licencia del corpus. Una etiqueta UD o una traducción alineada tampoco demuestra que el texto sea originalmente producido en la lengua objetivo.

## Estado real de adquisición

- Colecciones auténticas descargadas y verificadas en esta tanda: **0**.
- Colecciones candidatas identificadas con descripciones específicas UD: **8 idiomas** (es, zh, ar, hi, ur, fa, ta, th).
- Otros idiomas: fuentes candidatas generales por investigar; disponibilidad y licencias no confirmadas.
- Idiomas acreditados como corpus real completo: **0/30**.
- Próximo paso material: autorización de uso y descarga controlada de las colecciones candidatas, revisión de licencia y entrega a Área 1 para extracción propia y emisión de snapshots/digests.


## Verificación de licencias y releases — 2026-11-30

- **Universal Dependencies:** la descarga pública más reciente localizada es UD 2.19, publicada el 15 de noviembre de 2026, con 402 treebanks en 226 idiomas. La documentación oficial indica que cada treebank tiene su propia licencia y que algunas solo permiten uso no comercial; se debe leer `LICENSE.txt` y el campo `License:` del README del treebank exacto antes de aprobarlo. Además, la licencia de anotaciones puede no cubrir los textos originales subyacentes. Referencias: https://universaldependencies.org/download.html y https://universaldependencies.org/contributing/licensing.html.
- **Leipzig:** la página oficial de condiciones de uso devolvió una protección anti-bot durante la consulta, por lo que no se pudo comprobar directamente el texto completo de condiciones. Un catálogo público de metadatos describe que los corpus descargables se publican bajo CC BY, mientras que ciertos usos de datos servidos por interfaz/servicios quedan sujetos a límites no comerciales y permiso escrito para uso comercial. No generalizar esa licencia a toda fuente subyacente: verificar el aviso del corpus/release exacto y las condiciones vigentes antes de descargar o redistribuir. Referencias de consulta: https://wortschatz.uni-leipzig.de/en/usage y https://sprogteknologi.dk/dataset/leipzig-corpora-collection.
- **Decisión de admisión:** no se incorpora UD treebank con NC ni con licencia/rights incongruentes con el destino del producto. No asumir que CC BY de anotaciones sanea derechos del texto fuente. Para Leipzig, no usar como corpus de entrenamiento/redistribución hasta verificar condiciones exactas y si el proyecto puede cumplir atribución y restricciones aplicables.
- **OPUS:** cada subcorpus tiene su propia procedencia y condiciones; la colección agregada no proporciona una licencia única que permita aceptar todo el conjunto.

### Advertencia estructural de Leipzig

La FAQ oficial de Leipzig explica que gran parte del material procede de documentos web protegidos, que se divide en oraciones y se ordena aleatoriamente para no reconstruir la estructura original; los textos completos no están disponibles en esa colección. Por ello, aunque puede ser útil para distribución léxica, ortografía de superficie, coocurrencias o análisis de oración, **no es una fuente suficiente para continuidad, trama, correferencia entre capítulos, voz sostenida ni interpretación narrativa de documentos completos**. Para esas tareas se necesitan obras/documentos completos con derechos compatibles y referencias recuperables. Fuente: https://wortschatz.uni-leipzig.de/de/documentation/faq.


## Fuente adicional: United Nations Parallel Corpus

**Referencia:** https://www.un.org/dgacm/content/uncorpus  
La ONU describe su corpus paralelo v1.0 como registros oficiales y documentos parlamentarios en dominio público, principalmente en sus seis idiomas oficiales: árabe, chino, inglés, francés, ruso y español. El contenido cubre 1990–2014 y contiene traducciones humanas alineadas a nivel de oración.

**Uso candidato:** evaluación de alineación y consistencia de traducción en seis de los 30 idiomas, con etiqueta explícita de documento traducido y dirección fuente/destino.

**No usar como corpus monolingüe original para todos los idiomas:** las versiones paralelas traducidas no son evidencia de producción originalmente escrita en cada lengua. Debe distinguirse qué versión es el documento fuente y cuáles son traducciones. No sirve por sí solo para cubrir géneros literarios o variantes regionales.

**Estado:** no descargado ni incorporado. Revisar licencia, versión, derechos, atribución y metadatos por documento antes de admisión. La condición de dominio público declarada por la ONU es un candidato fuerte, pero no reemplaza el control de procedencia y custodia definido para el proyecto.



## Fuentes institucionales adicionales — 2026-11-30

Para los ocho idiomas sin presencia en las listas Common Corpus/MOT se documentó investigación dirigida en `docs/NUEVAS_FUENTES_PRIMARIAS_CANDIDATAS_8_IDIOMAS.md`.

- **sv:** Språkbanken (Project Runeberg y documentos del Riksdag; catálogo declara CC BY 4.0 en recursos concretos), ParlaMint 5.0 y ParlSpeech V2.
- **he:** htext con releases CC0, CC BY y CC BY-SA separados por derechos de cada obra; Knesset Corpus como candidato parlamentario, licencia de release pendiente.
- **cs/da:** ParlaMint 5.0 (CC BY 4.0), ParlSpeech V2 (CC0) y ParlLawSpeech 2026 (datos abiertos, revisar release exacto).
- **no:** ParlaMint 5.0 y Norwegian Parliamentary Debates Dataset; confirmar licencia y cobertura Bokmål/Nynorsk.
- **hi/ta:** Wikisource como índice de obras previamente publicadas, con verificación de originalidad y licencia por obra; no se seleccionaron textos concretos.
- **ro:** Wikisource por obra; JRC-Acquis solo auxiliar paralelo/traducido, no corpus original automático.

No descargar ni incorporar sin revisión de derechos, procedencia, originalidad y privacidad por registro. La búsqueda no cambia el estado: 0 documentos admitidos, 0/30 corpus reales.

## Evaluación dirigida adicional: hi, ro y ta — 2026-11-30

Ver `docs/EVALUACION_CANDIDATOS_EXTERNOS_HI_RO_TA_2026-11-30.md` para cuatro fichas nuevas y las condiciones de admisión.

- **hi:** IIT Bombay English-Hindi Corpus v2.0 declara 45.075.242 oraciones monolingües hindi y CC BY-NC 4.0 para la compilación, pero advierte que las fuentes incorporadas mantienen licencias propias. Candidato solo para evaluación no comercial tras revisión por fuente; no apto para paquetes funcionales propios.
- **ro:** ELRC_1144 describe un corpus monolingüe rumano de webs culturales públicas, pero el catálogo consultado no publica licencia del contenido. `Access Rights: public` no equivale a dominio público ni permiso comercial; estado bloqueado por derechos.
- **ta:** Thamizhmalai declara Apache-2.0 en la tarjeta, pero su descripción de páginas públicas no demuestra derechos de las obras subyacentes; estado bloqueado por procedencia. Tamil Literature Corpus declara CC BY-NC-SA 4.0 y 4.839.830 palabras; solo candidato no comercial, con titularidad/colaboradores por verificar.
- No se descargó ninguno de los cuatro candidatos. No existen hashes locales ni admisión.
- Los manifiestos propios de Área 1 para hi/ro/ta siguen con `resources: []`; el registro maestro de paquetes está en `tracking-only`. Los corpus externos no pueden sustituir los datos creados/encargados con derechos del proyecto requeridos para esos paquetes.

**Estado:** fuentes candidatas adicionales 4 fichas / 3 idiomas; corpus reales acreditados 0/30; Puerta A abierta.

## Auditoría de catálogo UD 2.19 para los 30 idiomas — 2026-11-30

Ver `docs/AUDITORIA_COBERTURA_UD_2_19_30_IDIOMAS.md`. La ficha CLARIN de Universal Dependencies 2.19 enumera nominalmente los 30 idiomas objetivo; el release oficial contiene 402 treebanks en 226 lenguas (15-11-2026). Esto convierte UD 2.19 en un índice de búsqueda 30/30, no en cobertura de corpus admitidos. Cada treebank conserva licencia propia; algunas son NC, y la licencia de anotaciones puede no cubrir textos fuente. Las muestras web barajadas y las anotaciones sin palabras no sirven para continuidad documental. No se descargó el release ni se aprobó treebank alguno.

**Conteo actualizado:** presencia nominal en índice UD 2.19: 30/30; treebanks aprobados: 0; descargas: 0; corpus reales completos acreditados: 0/30. Las variantes pendientes incluyen Hans/Hant y mandarín frente a otras lenguas siníticas (zh), MSA/dialectos (ar), griego moderno/antiguo (el), hebreo moderno/antiguo (he), Bokmål/Nynorsk (no), pt-BR/pt-PT y otras variantes regionales.

## Selección de un treebank UD por idioma y auditoría de README — 2026-11-30

Ver `docs/SELECCION_PRELIMINAR_TREEBANKS_UD_30_IDIOMAS.md`. Se eligió un treebank nominal por cada código objetivo y se recuperaron 29/30 README oficiales para leer License y Genre. Dutch-Alpino se localizó en el índice pero su README no pudo recuperarse, por lo que no se infiere licencia.

**Candidatos seleccionados:** en EWT; zh GSD; es AnCora; fr GSD; de GSD; ru SynTagRus; ja GSD; pt Bosque; it ISDT; ar PADT; ko GSD; nl Alpino; hi HDTB; bn BRU; ur UDTB; tr IMST; pl PDB; sv Talbanken; fa PerDT; id GSD; vi VTB; el GUD; he HTB; uk IU; ro RRT; cs CAC; th TUD; da DDT; no Bokmaal; ta TTB.

**Hallazgos README:** licencias mixtas; 10 treebanks seleccionados declaran NC (ru, it, ar, hi, ur, tr, pl, he, uk, ta). Bengali-BRU y Greek-GUD declaran grammar-examples, insuficientes como corpus literario amplio. Tamil-TTB declara news. Las declaraciones License no prueban derechos de los textos subyacentes.

**Estado:** README recuperados 29/30; LICENSE.txt inspeccionados 0; derechos de textos acreditados 0; descargas 0; treebanks admitidos 0; corpus completos 0/30.

## Verificación de LICENSE.txt — 2026-11-30

Se recuperaron y leyeron 29/30 archivos LICENSE.txt de los treebanks seleccionados. Dutch-Alpino permanece sin README/LICENSE accesibles mediante la consulta. El detalle y los bloqueos están en `docs/SELECCION_PRELIMINAR_TREEBANKS_UD_30_IDIOMAS.md`.

**Conflictos críticos:**
- Italian-ISDT: README declara CC BY-NC-SA 3.0 y LICENSE inicia con la misma declaración, pero el propio archivo incorpora un texto legal CC BY-SA 3.0 (sin NC). No elegir una versión por inferencia; bloquear hasta aclaración del titular.
- Turkish-IMST: README declara CC BY-NC-SA 4.0, pero LICENSE.txt indica CC BY-NC-SA 3.0. Bloqueado hasta aclaración.
- Turkish-IMST deriva de IMST/MST y exige cita académica; revisar además derechos del corpus base.

Diez candidatos seleccionados declaran NC en README: ru, it, ar, hi, ur, tr, pl, he, uk y ta. Para uso comercial se consideran no aptos bajo esa licencia salvo autorización alternativa válida. Los otros 19 tampoco quedan automáticamente aprobados: falta acreditar derechos de texto fuente, finalidad, procedencia, privacidad y continuidad.

**Conteo:** README 29/30; LICENSE.txt 29/30; conflictos de licencia identificados 2; descargas 0; derechos de texto fuente acreditados 0; treebanks admitidos 0; corpus propios completos 0/30.

## Corrección de recuperación README y control Includes text — 2026-11-30

Se reintentó la recuperación de los 30 repositorios UD probando README.md y README.txt, además de LICENSE.txt. Resultado corregido: **30/30 README y 30/30 LICENSE**. Dutch-Alpino usa README.txt; su ficha oficial confirma CC BY-SA 4.0, Genre news e Includes text: yes. La cifra anterior 29/30 era un falso negativo por asumir README.md.

El campo `Includes text` declara `yes` en los 30 treebanks seleccionados. Es solo un indicador de que el paquete incluye texto, no prueba de derechos del texto fuente ni permiso de reutilización comercial. Derechos del texto subyacente aprobados: 0/30; descargas: 0.

Hallazgos:
- Chinese-GSD es Traditional Chinese. Chinese-GSDSimp es una conversión automática del GSD tradicional a simplificado con OpenCC y correcciones manuales; no representa origen simplificado independiente.
- Portuguese-Bosque mezcla portugués europeo (CETEMPúblico) y brasileño (CETENFolha): separar por variante/documento.
- English-EWT declara CC BY-SA 4.0 para anotaciones/database rights, pero los textos de LDC2012T13 pueden incluir derechos de Google, Yahoo!, University of Pennsylvania y autores originales; bloquear hasta revisión por fragmento/titular.
- Dutch-Alpino sí está recuperado, con README.txt y LICENSE.txt.
- Chinese-GSD y Japanese-GSD tienen valores Parallel no triviales en README (`zhgsd`, `jagsd`); no inferir semántica sin confirmación.
- Bengali-BRU y Greek-GUD siguen siendo grammar-examples, no corpus literarios amplios.

Informe: `docs/SELECCION_PRELIMINAR_TREEBANKS_UD_30_IDIOMAS.md`. Estado de admisión y adquisición no cambia: 0 treebanks aprobados; 0 corpus descargados; 0/30 corpus propios completos.

## Auditoría de procedencia y continuidad — 2026-11-30

Informe detallado: `docs/AUDITORIA_PROCEDENCIA_CONTINUIDAD_TREEBANKS_UD_30.md`. Hallazgos confirmados en README: English-EWT contiene textos de origen LDC con posibles titulares múltiples; Spanish-AnCora declara licencia GNU heredada del dataset original mientras metadatos UD muestran CC BY 4.0; French-GSD y Thai-TUD declaran oraciones barajadas; Ukrainian-IU y Romanian-RRT presentan riesgos de documentos repartidos entre splits; Portuguese-Bosque mezcla pt-PT/pt-BR; Chinese-GSDSimp deriva del GSD tradicional; Dutch-Alpino comparte secciones de origen entre train/dev/test; Polish-PDB combina fuentes y traducciones.

No se confunde `Includes text: yes` con derechos o integridad documental. Estado: derechos fuente aprobados 0/30; candidatos admitidos 0; descargas 0.

## Nueva fuente complementaria: Mozilla Common Voice 27.0 — 2026-11-30

Se documentó `docs/AUDITORIA_COMMON_VOICE_27_0_30_IDIOMAS.md`. La búsqueda en el catálogo oficial del Mozilla Data Collective encontró Common Voice Scripted Speech 27.0 para los 30 idiomas objetivo, listados como CC0-1.0. Los locales incluyen zh-CN/zh-TW/zh-HK y nb-NO/nn-NO; se deben preservar por separado. La documentación describe pares MP3 + fila TSV con texto y ruta.

**Alcance:** voz y frases transcritas para evaluación ASR/pronunciación y texto corto; no documentos literarios completos, corpus narrativos, anotación morfosintáctica gold ni evidencia de continuidad. La disponibilidad de un locale no demuestra representatividad dialectal. La documentación de derechos exige que las frases incorporadas sean de dominio público y que el titular acepte el waiver CC0; comprobar ficha y términos de cada dataset/release. No intentar identificar hablantes y no trasladar datos demográficos.

**Estado histórico de adquisición:** presencia catalográfica 30/30; fichas archivadas 0; descargas 0; archivos inspeccionados 0; hashes locales 0; recursos admitidos 0; READY_OFFLINE propios 0/30. La etiqueta `external-evaluation-only` de esta anotación inicial queda sustituida como limitación general: Common Voice puede considerarse como dato externo para desarrollo, entrenamiento, calibración, regresión o evaluación de componentes propios cuando los términos concretos del dataset/release lo permitan. No es paquete propio ni reemplazo de corpus literario.

## Ruta de adquisición propia por encargo — 2026-11-30

Se creó `docs/PLAN_OPERATIVO_ADQUISICION_CORPUS_PROPIO_30_IDIOMAS.md`, que especifica los encargos de textos originales, derechos expresos, matriz de 30 idiomas, mínimos documentales, variantes, géneros, particiones y doble revisión. Las fuentes externas UD/OPUS/Common Voice se evalúan individualmente por release, licencia, derechos de los textos subyacentes, privacidad, procedencia, continuidad y finalidad. Cuando una fuente/release supera esa revisión, puede admitirse como dato externo para los usos permitidos por sus términos y por la política vigente de COMPRENSIÓN-30; no se convierte por ello en corpus propio ni en gold humano. Common Voice conserva sus restricciones específicas de acceso, no redistribución y uso de voz/frases cortas descritas en su auditoría. Estado histórico del plan de corpus propio: autores/contratos/documentos recibidos 0, paquetes propios 0/30.

## Auditoría de Leipzig Corpora Collection — 30/30 en el catálogo, sin adquisición

Ver `docs/AUDITORIA_LEIPZIG_CORPORA_30_IDIOMAS.md`. La lista oficial de idiomas muestra presencia de los 30 códigos objetivo, pero eso no confirma una descarga concreta por idioma ni sus términos. Leipzig fragmenta documentos web en oraciones y las ordena aleatoriamente; no entrega documentos completos ni continuidad narrativa. Puede ser candidato para evaluación externa de oración/frecuencia léxica, nunca como único corpus de contexto largo o gold. Derechos por descarga siguen pendientes: FAQ oficial y catálogo externo muestran condiciones que requieren comprobar licencia exacta y términos de cada corpus. No descargado, no hash, no admitido.

## Alcance por variante — LNG-011C.1

La auditoría `docs/AUDITORIA_VARIANTES_OBJETIVO_30_IDIOMAS.md` es un snapshot del 2026-11-30: transcribió 93 tags `targetVariantTags` en los 30 manifiestos Área 1 y registró 0/93 con evidencia; no cubría todavía el catálogo ampliado. El catálogo funcional posterior se reconcilió a 97 variantes, como se explica abajo y en `docs/REGISTRO_OPERATIVO_97_VARIANTES_ADQUISICION_REAL.md`. Los encargos y la evaluación deben reportar cobertura por etiqueta, no solo por idioma base. Para Leipzig, ver el addendum de licencia en `docs/AUDITORIA_LEIPZIG_CORPORA_30_IDIOMAS.md`: el catálogo y los términos disponibles distinguen usos de interfaz y descargas; licencia exacta por archivo no verificada.

## Common Voice 27.0 — locales MDC identificados por idioma base

Ver `docs/AUDITORIA_COMMON_VOICE_27_0_LOCALES_30_IDIOMAS.md`. La consulta de catálogo identificó al menos un locale Scripted Speech 27.0 para cada uno de los 30 idiomas base; noruego aparece como `nb-NO` y `nn-NO`. No inferir cobertura regional a partir de locales genéricos. Puede considerarse como dato externo para desarrollo, entrenamiento, calibración, regresión o evaluación de componentes propios de voz/ASR cuando los términos del dataset/release lo permitan; no es corpus propio, no sustituye documentos largos/gold, no se re-hostea ni redistribuye y no se identifican hablantes. Estado de adquisición al corte de la ficha: no descargado, no inspeccionado, sin hashes ni DTO.


## Reconciliación del catálogo BCP 47 — 2026-12-01

El catálogo vigente de Área 3 fue reconciliado a 97 variantes en 30 idiomas. El registro operativo por variante está en `docs/REGISTRO_OPERATIVO_97_VARIANTES_ADQUISICION_REAL.md`. Las referencias históricas a 93 variantes en esta documentación quedan sustituidas por 97; el alcance noruego `nb`/`nn` ya está representado de forma explícita. La reconciliación del contador no implica adquisición: 0/97 variantes con corpus originales aceptados.
