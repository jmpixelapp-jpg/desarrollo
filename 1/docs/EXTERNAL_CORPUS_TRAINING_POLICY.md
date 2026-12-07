> **POLÍTICA DE EVALUACIÓN VIGENTE — 2026-12-06:** este documento regula exclusivamente corpus y entrenamiento. Sus menciones a doble revisión humana, gold adjudicado o aceptación humana describen un criterio anterior y no son una puerta obligatoria de RUNTIME-30. La evaluación operativa la realiza el asistente mediante IA según [RUNTIME30_AI_EVALUATION_POLICY.md](RUNTIME30_AI_EVALUATION_POLICY.md). Las restricciones de fuentes/licencias de este documento siguen vigentes.

# Política operativa de corpus externo — RUNTIME-30

> **Ampliación de autorización — 2026-12-06:** el propietario autoriza entrenamiento estadístico y neuronal privado con una cantidad ilimitada de obras/fuentes, siempre que cada obra/recurso supere una verificación individual CC0 1.0 o de dominio público comprobable, se incorpore a la allowlist versionada y exista un adaptador de adquisición seguro. Las 30 entradas iniciales no son un límite. La política normativa neuronal es [RUNTIME30_NEURAL_ENGINE_AUTHORIZATION.md](RUNTIME30_NEURAL_ENGINE_AUTHORIZATION.md). La autorización no convierte en libres los textos de una colección por el hecho de que su empaquetado o índice sea CC0.

**Política vigente:** `OWNER-CC0-PD-TRAINING-2026-12-05`  
**Alcance:** únicamente RUNTIME-30 (`1/`).  
**Registro canónico:** `1/data/external-corpus/authorized-literature-sources-v1.json`.

## Autorización vigente

Se autoriza adquirir y procesar para entrenamiento estadístico privado todas las fuentes que se incorporen al registro canónico después de verificar cada obra/recurso. No existe un límite máximo de fuentes ni de obras por idioma. El registro contiene ahora 141 entradas en 30 idiomas (102 obras MCM fijadas, 31 archivos Common Voice sentence-collector, siete títulos Project Gutenberg y un escaneo indonesio); ese número es el estado del inventario, no el alcance máximo de la autorización:

- 102 obras del repositorio `tideswellgroup/multilingual-classics-markdown`, fijado al commit `9b46e42725b2a7409d057eed93498682a3801099`, con colección CC0 1.0 y verificación de dominio público de cada obra en EE. UU.
- 31 archivos `sentence-collector.txt` de Common Voice (30 idiomas, dos variantes noruegas), fijados al commit `f7f266927a264bdaa0b4c9e495f8ab0bb4aba4b8`, con licencia CC0 1.0 del directorio `server/data`, README de procedencia y política de frases CC0.
- Siete obras concretas de Project Gutenberg, declaradas de dominio público en EE. UU. y verificadas por ficha/obra. Cinco nuevas entradas añadidas el 2026-12-07: francés, español, portugués, italiano y neerlandés.
- Un escaneo indonesio de 1918, con evidencia específica de dominio público en Indonesia; su OCR permanece señalado como no revisado.

El registro es una allowlist versionada y ampliable, no una lista cerrada. La autorización permite añadir obras y repositorios sin pedir permiso adicional por cada fuente, pero **no** habilita la adquisición automática de colecciones completas ni el uso de un adaptador genérico sin auditoría. Cada obra/recurso nuevo necesita evidencia propia de licencia, titularidad/dominio público, jurisdicción, identidad, idioma, edición y procedencia. La autorización del propietario no reemplaza la comprobación de derechos de cada fuente.

## Qué entrenamiento se permite

El pipeline dedicado puede tomar una muestra acotada por fuente (4.000 puntos de código Unicode por defecto; máximo configurable de 120.000 por fuente) y entrenar un perfil privado de frecuencias de n-gramas de caracteres Unicode de órdenes 1–3. Las claves de n-gramas se guardan como SHA-256; no se almacenan cadenas literales. El perfil se prueba dentro de `processLanguageDocument` en los 30 idiomas. El workflow RUNTIME-30 fija actualmente `--max-code-points=120000` por fuente autorizada, sujeto a que la adquisición real alcance ese tamaño.

Este resultado es **un perfil estadístico ortográfico**, no un modelo neuronal, LLM, traductor ni analizador morfosintáctico. No aprende por sí mismo lemas, flexión, árboles sintácticos, roles semánticos, sentidos, idiomatismos, pragmática o competencia cultural. El holdout del 25 % final de cada obra es una comprobación interna de una sola fuente por idioma, no gold independiente ni prueba de generalización entre géneros, épocas o regiones.

## Fuentes y operaciones bloqueadas

Solo se aceptan CC0 1.0 o dominio público verificado por obra y jurisdicción. Permanecen rechazados CC BY, CC BY-SA, CC BY-NC, CC BY-ND, PROBLEM, unknown, unverified y cualquier derecho dudoso.

Common Voice `sentence-collector.txt` sí está incorporado a la allowlist mediante un adaptador específico: 31 archivos, 30/30 idiomas, CC0 verificado en `server/data/LICENSE` y en la política oficial de contribución; el adaptador comprueba commit, ruta, tamaño y Git blob SHA-1. Solo se admiten esos archivos y se excluyen Europarl y cualquier otro archivo sin auditoría individual. La adquisición efectiva se contará tras ejecutar el pipeline. Por separado, MDC Scripted Speech v27.0 tiene 31 datasets con metadata CC0 para 30/30 idiomas y Spontaneous Speech v5.0 tiene 10 datasets para 10/30; esos archivos de audio no se han descargado ni incorporado. No re-alojar ni redistribuir los datasets MDC ni intentar identificar hablantes. Tatoeba, Universal Dependencies, LitBank, StorySparkQA, CLDR como corpus y cualquier fuente no auditada permanecen bloqueados hasta demostrar CC0 1.0 o dominio público por obra/recurso. BYOB y HPLT no se admiten en bloque: el CC0 del empaquetado no libera necesariamente los textos subyacentes. Una fuente nueva no requiere autorización adicional del propietario: requiere revisión de licencia, identidad, jurisdicción y procedencia, incorporación explícita al registro y un adaptador seguro antes de adquirirla. La auditoría ampliada del 2026-12-06 está documentada en [RUNTIME30_EXTERNAL_SOURCE_AUDIT_2026-12-06.md](RUNTIME30_EXTERNAL_SOURCE_AUDIT_2026-12-06.md). No copiar código de terceros. Una licencia CC0 aplicada solo al empaquetado/índice de un dataset no libera los textos subyacentes.

## Privacidad, persistencia y salidas

- El texto bruto se mantiene solo transitoriamente en memoria. El PDF, las páginas renderizadas y el OCR indonesio usan un temporal privado con permisos restrictivos y se eliminan al terminar la fuente.
- No versionar, registrar en logs, subir a artefactos CI ni publicar textos, frases, extractos, OCR, anotaciones o n-gramas literales.
- El perfil derivado y el reporte detallado deben escribirse fuera del repositorio, en una ruta privada. No se suben como artefactos de un repositorio público.
- La ejecución CI puede conservar únicamente su estado, hashes, contadores y métricas agregadas que no revelen texto. Al finalizar se borran el perfil y el reporte temporales.
- El perfil no se incorpora automáticamente al producto ni a la biblioteca. Cualquier integración posterior requiere revisar su contrato, integridad, privacidad y comportamiento por separado.

## Ejecución controlada

Desde la raíz del repositorio, con Node.js compatible y, para la fuente indonesia, `poppler-utils`, `tesseract-ocr` y el modelo de idioma indonesio instalados:

```bash
npm install --prefix 1 --no-audit --no-fund
npm run build --prefix 1
npm run verify:approved-literature-runtime30 --prefix 1
npm run train:approved-literature-runtime30 --prefix 1 -- --max-code-points=4000 --output=/RUTA/PRIVADA/runtime30-profile.json
```

El entrenador genera también `runtime30-profile.report.json`. Ambos archivos deben permanecer privados y fuera de Git. El workflow dedicado ejecuta el entrenamiento en un runner efímero y elimina perfil/reporte; no publica artefactos.

## Separación de evidencias y evaluación

Mantener contadores independientes para:
1. fuentes autorizadas adquiridas;
2. idiomas con perfil estadístico entrenado;
3. consumo/verificación del perfil en runtime;
4. ejecución real de cada capa lingüística;
5. evaluación IA por idioma/variante y fenómeno;
6. regresiones técnicas/CI aprobadas;
7. certificación humana externa: `not-required` / `not-in-scope`.

El éxito del entrenamiento no equivale a comprensión profunda. Una obra sin anotación lingüística no puede demostrar análisis correcto. El asistente debe realizar evaluación interna por IA según [RUNTIME30_AI_EVALUATION_POLICY.md](RUNTIME30_AI_EVALUATION_POLICY.md), con casos adversariales, errores, abstenciones y regresiones. No etiquetar resultados IA como gold humano ni como validación independiente. La evaluación humana externa no es requisito ni bloqueo; los antiguos contadores 0/30 y 0/97 se refieren a la política anterior y no miden la evaluación IA vigente.

## Integridad de los fragmentos de prueba sobre texto real

El validador RUNTIME-30 corta cada muestra transitoria con el locale exacto de la obra cuando está disponible. Primero agrupa segmentos de oración mediante `Intl.Segmenter`; si una oración supera el límite de 12.000 puntos de código, la divide por límites de grafema Unicode. Solo una secuencia patológica cuyo grafema individual supere el límite utiliza el último recurso de corte por punto de código. Se exige que la concatenación de fragmentos reconstruya exactamente la muestra y que ningún fragmento exceda el máximo.

Esto evita, en la medida que permite la segmentación ICU de la plataforma, cortar arbitrariamente los contextos que reciben morfología, sintaxis, sentido contextual, relaciones semánticas y pragmática. El reporte agregado ahora separa ocho componentes: morfología, sintaxis, relaciones gramaticales, significado contextual, relaciones semánticas, reconciliación de ambigüedad, modismos/pragmática y notas culturales. Por componente registra observaciones ejecutadas/no ejecutadas/desconocidas por fragmento e idioma y distribución de estados, sin exponer texto. Solo los estados complete, partial, unavailable y rejected cuentan como ejecución para las capas de análisis; para notas culturales también cuentan cultural-note-present-in-reviewed-resource y no-note-in-observed-candidates, porque ambos indican que el recurso pragmático se examinó. Una salida ausente o malformada queda como unknown y nunca suma como ejecución ni como una ausencia de recurso confirmada. Esto ayuda a localizar recursos faltantes y a evitar que una capa compuesta oculte la indisponibilidad de otra. Es una mejora del arnés de validación con texto literario real, no una afirmación de que ICU haya resuelto la segmentación lingüística de los 30 idiomas. Los textos siguen sin anotación gold; el resultado no valida por sí solo árboles sintácticos, sentidos, modismos ni matices culturales.
## Perfil estadístico: tamaño de muestra y ejecución automática

El workflow `.github/workflows/area-1-runtime30-licensed-literature-training.yml` solicita hasta 120.000 puntos de código por fuente autorizada (no por idioma). El mismo muestreo alimenta el perfil estadístico, el predictor neuronal propio de siguiente punto de código y los nueve perfiles especializados autosupervisados. Los motores se entrenan dentro de una misma ejecución controlada y se verifican integrados en runtime; la secuencia de entrenamiento es por etapas para respetar dependencias y uso de memoria, no una afirmación de ejecución paralela de CPU. La división no solapada reserva 25% intercalado de cada obra para diagnóstico interno; no es gold independiente ni prueba de generalización entre fuentes.

El workflow automático tiene `cancel-in-progress: false`: cambios posteriores quedan en cola y no deben abortar la adquisición ni el entrenamiento activos. El workflow redundante `.github/workflows/runtime30-authorized-literature-training.yml` queda disponible solo mediante `workflow_dispatch`, evitando dos adquisiciones automáticas simultáneas de las mismas obras. Los textos, el perfil y los informes privados siguen sujetos a almacenamiento temporal y eliminación obligatoria al terminar.
## Diagnóstico del holdout por pares de confusión y margen

Además de top-1/top-3, el informe privado del entrenador 1.1.0 registra, para cada idioma de la reserva interna, la puntuación del primer perfil, la del segundo, el margen entre ambas, la puntuación del idioma esperado y la distancia de puntuación respecto del primer perfil. También agrupa pares idioma esperado → idioma top-1 y calcula el margen medio top-1. Estos datos ayudan a localizar similitudes ortográficas entre perfiles y a decidir qué pares requieren mejores muestras o validación.

Las puntuaciones son log-verosimilitudes medias del perfil n-grama con ponderación por orden; el margen es una diferencia de puntuación, **no** una probabilidad, confianza calibrada ni una decisión de idioma. El holdout sigue siendo el 25% final de la misma única obra permitida por idioma: una medición diagnóstica interna, no generalización entre fuentes, no gold externo y no aceptación por hablantes competentes. El informe no contiene los textos fuente, n-gramas literales ni asignaciones persistentes.


## Ejecución real ampliada completada — workflow #47513452761 (2026-12-05)

La segunda adquisición/entrenamiento con la allowlist exacta terminó `success`, incluida la limpieza del runner. Métricas verificadas en el reporte del job: 30 idiomas entrenados; 150 registros; 180.000 puntos de código muestreados; 30 idiomas con perfil consumido/verificado por runtime. El perfil privado tuvo 6.898.255 bytes y SHA-256 `ff5376301a0cfb1024ec106834b6d26a510579d2cfa62ee096b784fbf2eb5b42`. El CLI usó `--max-code-points=6000`. El informe marca `rawTextPersisted=false`, `rawTextUploaded=false`, `neuralModelTrained=false`, `independentGoldValidation=false`. La tarea 9 `Remove source text, OCR and derived private profile from the public runner` terminó `success`, junto con el job y cleanup steps.

El hash sirve para verificar identidad/integridad del perfil durante la ejecución; el perfil en sí no se conserva en el repositorio ni se publica. Este segundo perfil sigue siendo una distribución estadística ortográfica de caracteres, no un modelo neuronal ni una capa de comprensión morfosintáctica, semántica o pragmática.


## Segundo entrenamiento RUNTIME-30 autorizado completado — 2026-12-05

Workflow [#47513452761](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47513452761) terminó `success`, incluida la tarea final `Remove source text, OCR and derived private profile from the public runner`. El informe verificable registra **30 idiomas**, **150 registros**, **180.000 puntos de código muestreados**, máximo configurado de 6.000 puntos por idioma, **30/30 idiomas con consumo del perfil por runtime**. El perfil privado midió **6.898.255 bytes**, SHA-256 `ff5376301a0cfb1024ec106834b6d26a510579d2cfa62ee096b784fbf2eb5b42`. El informe confirma `rawTextPersisted=false`, `rawTextUploaded=false`, `neuralModelTrained=false`, `independentGoldValidation=false`. El contenido fuente, OCR y perfil derivado fueron borrados del runner temporal; no se subieron como artefactos.

El perfil sigue siendo estadístico Unicode character n-gram 1–3, no un modelo neuronal, parser morfológico/sintáctico ni modelo semántico. La verificación de integración demuestra que el runtime consume el perfil, no que comprende el idioma. La revalidación posterior del perfil con runtime 0.6.40 sigue en cola en [#47515713529](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47515713529) y todavía no se cuenta como completada.


## Actualización del inventario 2026-12-06

El registro canónico se amplió de 91 a **105 entradas**: 102 obras del repositorio multilingüe fijado al commit aprobado, dos títulos Gutenberg y un escaneo indonesio. Se incorporaron 14 obras adicionales de japonés (4), coreano (1), tailandés (2) y chino (7), tras comprobar la coincidencia de título, autor, idioma y declaración de dominio público en el frontmatter frente al manifiesto fijado. Se excluyó expresamente *Los de abajo* de Mariano Azuela: el manifiesto advierte que la obra continúa protegida en México; no se incorpora mientras no exista una base de derechos compatible con el alcance global previsto.

La ampliación del inventario no significa que las 14 obras ya se hayan descargado ni entrenado. Su adquisición se ejecutará mediante el pipeline dedicado y se contabilizará solo tras verificar el manifiesto, frontmatter, checksum y pruebas de integridad. La evidencia de catálogo Common Voice se mantiene separada: no es parte de las 105 fuentes de entrenamiento.


Common Voice catalogado en MDC (run #9): 31 datasets Scripted Speech v27.0 / 30 idiomas; 10 datasets Spontaneous Speech v5.0 / 10 idiomas. El resultado de metadatos no habilita por sí solo la adquisición. La política oficial exige que las frases individuales sean CC0/dominio público y citen su fuente; el pipeline debe excluir filas cuya procedencia concreta no pueda verificarse.


## Incorporación controlada de Common Voice sentence-collector

El registro incorpora 31 archivos de texto `server/data/{locale}/sentence-collector.txt` de Common Voice, cubriendo los 30 idiomas objetivo (Bokmål y Nynorsk son dos locales del noruego). La licencia de `server/data` es CC0 1.0; el README oficial especifica que las frases de esa carpeta se liberan bajo CC0 y distingue los archivos Europarl. La política de contribución exige que cada frase sea PD/CC0, con cita pertinente y revisión comunitaria. Se fijó el repositorio al commit `f7f266927a264bdaa0b4c9e495f8ab0bb4aba4b8`; el validador exige exactamente la ruta `sentence-collector.txt`, hash de blob y tamaño de Git, además de las pruebas CC0. No se admiten archivos Europarl ni otros ficheros de `server/data` por inferencia.

Inventario actualizado al 2026-12-07: **141 fuentes** = 102 MCM CC0/PD + 31 Common Voice sentence-collector CC0 + 7 Gutenberg PD + 1 escaneo indonesio PD. La cifra es allowlist, no adquisición ejecutada ni entrenamiento completado.


La ejecución RUNTIME-30 anterior con 136 fuentes usó `--max-code-points=120000` por fuente, no 6.000. El muestreo distribuido conserva ventanas de inicio/centro/final y opera por iteración Unicode sin materializar matrices completas, para evitar picos de memoria con los archivos grandes de Common Voice. El límite es un máximo por fuente, no una afirmación de que se utilicen todos los bytes de cada archivo.


El adaptador Common Voice sentence-collector exige además los términos legales oficiales de Mozilla: cada contribución debe ser creación propia, no infringir derechos de terceros y quedar bajo CC0; el dataset no se puede re-alojar ni redistribuir. Se comprueban en ejecución la licencia `server/data/LICENSE`, el README fijado y `https://commonvoice.mozilla.org/terms/en.html`; se registran hashes de prueba, sin copiar los términos ni los textos fuente al runtime.


## Ampliación verificada de Project Gutenberg — 2026-12-07

Se añadieron cinco obras concretas a la allowlist versionada, cada una con ficha individual de derechos, idioma, título, autor, identificador y URL de texto plano. Las fichas de Project Gutenberg declaran expresamente `Public domain in the USA`; la descarga se mantiene limitada a esos cinco identificadores y no se habilita un rastreador general del catálogo.

- Francés — *Voyage au Centre de la Terre*, Jules Verne (ebook 4791): https://www.gutenberg.org/ebooks/4791. La ficha identifica autor, idioma francés y dominio público en EE. UU.; el enlace de texto plano es `https://www.gutenberg.org/ebooks/4791.txt.utf-8`.
- Español — *Don Quijote*, Miguel de Cervantes Saavedra (ebook 2000): https://www.gutenberg.org/ebooks/2000. La ficha identifica autor, idioma español y dominio público en EE. UU.
- Portugués — *Papeis Avulsos*, Machado de Assis (ebook 57001): https://www.gutenberg.org/ebooks/57001. La ficha identifica autor, idioma portugués y dominio público en EE. UU.; la edición fuente indica publicación original en 1882.
- Italiano — *La Divina Commedia di Dante*, Dante Alighieri (ebook 1012): https://www.gutenberg.org/ebooks/1012. La ficha identifica autor, idioma italiano y dominio público en EE. UU.
- Neerlandés — *Specialiteiten*, Multatuli (ebook 10664): https://www.gutenberg.org/ebooks/10664. La ficha identifica autor, idioma neerlandés y dominio público en EE. UU.; el texto fuente indica la edición de 1878.

La adquisición y el entrenamiento de estas cinco entradas **no** se cuentan todavía: quedan pendientes de la próxima ejecución del pipeline, que debe verificar de nuevo los derechos y la integridad del contenido. El inventario pasa de 136 a 141 recursos registrados; no significa que haya 141 libros ni que los cinco nuevos recursos ya hayan sido descargados o entrenados.
