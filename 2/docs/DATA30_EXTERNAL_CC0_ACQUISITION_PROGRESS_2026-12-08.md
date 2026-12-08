# DATA-30 — avance de adquisición externa CC0 y entrenamiento auxiliar

**Fecha:** 8 de diciembre de 2026  
**Área:** exclusivamente `2/`  
**Rama:** `main`

## 1. Revalidación de derechos y fuentes

- Tatoeba publica un archivo independiente `sentences_CC0.csv` que contiene únicamente las frases disponibles bajo CC0 1.0. El archivo general de frases está bajo CC BY 2.0 FR; no se debe intercambiar por el CC0. No se importan audio, nombres de usuario ni datos demográficos.
- Mozilla Common Voice mantiene datasets CC0-1.0 y su documentación prohíbe intentar identificar a los hablantes. Desde la versión 23, los datasets se descargan exclusivamente mediante Mozilla Data Collective (MDC).
- El catálogo y los detalles públicos de MDC no requieren autenticación; la descarga sí requiere API key, aceptación de términos y, cuando corresponda, autorización de acceso. No se automatiza ni elude ese requisito.
- PleIAs permanece bloqueado para adquisición full-text por el límite de lectura de row-group ya documentado.
- Wikisource continúa disponible únicamente con revisión de derechos por obra/edición/jurisdicción y pin exacto de página, revisión y licencia de transcripción.

Fuentes oficiales consultadas:
- Tatoeba downloads: https://tatoeba.org/en/downloads
- Common Voice datasets: https://common-voice.github.io/common-voice-docs/en/datasets/
- Common Voice data rights: https://common-voice.github.io/common-voice-docs/en/datasets/data-rights/
- MDC API docs: https://mozilladatacollective.com/api-reference/docs
- MDC Common Voice Thai v27.0: https://mozilladatacollective.com/datasets/cmu5x5tj000f2nq0755h8qcy5

## 2. Cambios ejecutados en el código

1. `2/scripts/external-training-source-policy.mjs`: se agregó una admisión limitada para una nueva importación Tatoeba CC0 fechada desde 2026-12-08. La operación solo admite `text-import`; no habilita entrenamiento desde artefactos históricos.
2. `2/data/external-training-sources/registry.json`: se separó la admisión de una descarga fresca del registro histórico del 2026-12-03. El informe histórico permanece como dato histórico, no como fuente reutilizable.
3. `2/package.json`: el comando de descarga Tatoeba vuelve a llamar al importador propio de Área 2, en vez del wrapper de bloqueo legado de Área 1.
4. `.github/workflows/area2-external-corpus-intake.yml`: se habilitó la adquisición automatizada de una nueva exportación CC0; el workflow no consume el archivo ni el modelo históricos.

La descarga continúa restringida a la URL oficial y al archivo CC0. La salida se guarda en `2/.private-training-corpus`, fuera de Git. El workflow publica solo el informe agregado y el perfil auxiliar; no publica el archivo bruto ni el JSONL preparado.

## 3. Ejecución automatizada

**Workflow:** [run 47986017106](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47986017106)  
**Commit que lo disparó:** `80c1377310644d4f5cdf878645c4dc256febf01f`  
**Etiqueta del nuevo snapshot:** `2026-12-08`

**Resultado final: success.** El workflow [run 47986017106](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47986017106) terminó correctamente el 8 de diciembre de 2026. Artefacto agregado: [tatoeba-cc0-auxiliary-model-and-report-2026-12-08](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47986017106).

Métricas verificadas en `preparation-report.json`:
- 41.873.598 bytes de exportación CC0; SHA-256 `93b98ffd37a3cf122fc7737831bea294c0f0bcee0339ad202a9fb5f43634596f`.
- 86.954 frases aceptadas; 475.361 registros rechazados; 0 duplicados.
- 20 idiomas base representados; 10 idiomas ausentes; 0 cobertura de variantes regionales exactas.
- Solo 5 perfiles alcanzaron el umbral provisional: `bn`, `en`, `fr`, `ru`, `uk`. Quince idiomas quedaron con volumen insuficiente.
- Evaluación holdout de identificación superficial de idioma: 8.651 registros evaluados, 8.509 top-1 correctos, accuracy 0,983586 y macro promedio 0,987847. Los perfiles que sí se evaluaron fueron cinco; hubo confusiones entre ruso y ucraniano. Esto es un baseline estadístico de n-gramas, no entrenamiento neuronal ni comprensión narrativa.
- Audio, identificadores de hablantes y metadatos demográficos excluidos. El texto bruto y JSONL preparado permanecieron en el workspace privado; el artefacto publicado contiene solo informe agregado y perfil auxiliar.

### Preparación del intake privado Common Voice v27.0

Se añadió `scripts/acquire-common-voice-v27-private-batch.mjs` y el workflow manual `.github/workflows/area2-common-voice-v27-private-acquisition.yml`. El lote admite hasta siete tags exactos por ejecución, revalida metadatos y CC0 en MDC, descarga solo desde la URL firmada por el API oficial, verifica tamaño y SHA-256, extrae únicamente `validated_sentences.tsv`, descarta el archivo comprimido y excluye audio/identificadores/demografía. El texto preparado y el modelo quedan en el workspace privado; el artefacto solo publica informe agregado y perfil derivado.

La suite enfocada de CI ejecutada en [run 47986556054](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47986556054) pasó las pruebas de selección de tags exactos, límite de siete descargas y manifiesto CC0 por locale. Esta es validación de código/fixtures, no una descarga Common Voice real. El workflow de adquisición todavía no se ejecutó: requiere el secreto `MDC_API_KEY` y que el usuario del proyecto acepte los términos de cada dataset en Mozilla Data Collective.

Para habilitarlo sin exponer credenciales:
1. En Mozilla Data Collective, crear la API key y aceptar los términos de los datasets que se vayan a descargar.
2. En GitHub, abrir **Settings → Secrets and variables → Actions → New repository secret** y guardar la clave con nombre `MDC_API_KEY`.
3. Ejecutar manualmente **DATA-30 — private Common Voice v27 CC0 text acquisition**. El lote inicial propuesto es `he,ko,da,vi,hi` (cinco archivos pequeños dentro de los locales identificados), con un máximo de siete por día.
4. Nunca pegar la API key en el chat, en código ni en un archivo versionado.

### Descubrimiento paralelo de Common Voice v27.0

Se implementó `scripts/discover-common-voice-v27-locales.mjs`, sus pruebas y el workflow `.github/workflows/area2-common-voice-v27-catalog.yml`. La ejecución [run 47986192787](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47986192787) terminó success: 514 registros de catálogo en seis páginas, 33 datasets CC0 v27.0 candidatos, los 30 idiomas base representados y 33 tags exactos presentes. Faltan 64 de los 97 tags regionales. La evidencia se registró en `data/external-training-sources/registry.json` con IDs, URLs, licencias y tamaños. Es catálogo público, no descarga ni recibo de importación; todos los registros mantienen `downloaded:false` y `imported:false`.

Los datasets de Common Voice v27.0 identificados tienen tamaños muy desiguales y algunos archivos son de decenas de GB. La descarga requiere una API key de MDC, aceptación de términos en la interfaz y respetar la cuota del proveedor. El catálogo público no necesita credenciales; la descarga no puede hacerse sin credencial legítima y acuerdo de términos. No se intentará eludir esos controles.

## 4. Qué aprende y qué no aprende esta ejecución

El importador genera un perfil de frecuencias de n-gramas de caracteres con partición determinista de holdout. Su función es una línea base estadística auxiliar de superficie/identificación de idioma. No es el motor neuronal, no crea etiquetas narrativas, no demuestra comprensión y no debe confundirse con entrenamiento de las ocho tareas del motor recurrente.

La exportación CC0 contiene frases, no anotaciones adjudicadas para character, memory, event, dialogue, reference, temporal, causal o coherence. Por tanto, no se asignan etiquetas narrativas automáticas ni se presenta este material como gold. Para alimentar esas tareas se necesita un corpus con anotaciones compatibles y procedencia verificable, o una capa de anotación interna explícitamente sintética y evaluada como tal.

### Diagnóstico cruzado del motor neuronal (sin modificar otra rama)

Se inspeccionó el resultado [COMPRENSIÓN-30 run 47984870601](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47984870601), ejecutado en la rama de trabajo separada `feature/comprension30-class-prior-correction-20261208` (commit `db31e3d6e04bd17332c59cfb20a3f53355338018`). La compilación y la suite completa de pruebas finalizaron correctamente, pero el entrenamiento no superó el gate de calidad. El informe registró 298 ejemplos externos, una fuente y una obra; varias cabezas no obtuvieron verdaderos positivos de la clase positiva y las restantes no superaron el baseline mayoritario. La cobertura declarada fue 30 idiomas/97 tags, pero esa cobertura no se tradujo en capacidad discriminativa.

Este resultado no se atribuye a `main` ni se modificó esa rama. Se registra como evidencia de riesgo para la integración: añadir frases sin anotaciones narrativas no resuelve el desequilibrio de etiquetas. El motor necesita múltiples obras narrativas independientes, ejemplos positivos y negativos por tarea, separación de obras entre train/calibration/test y anotaciones cuya procedencia y calidad estén explícitas. No se debe convertir Common Voice ni Tatoeba en etiquetas de personaje/memoria/evento/etc. por heurística y luego presentar esas etiquetas como gold.

## 5. Cobertura y límites

- El registro histórico Tatoeba del 2026-12-03 cubrió 20 idiomas base en la preparación, pero solo 5 alcanzaron el umbral provisional de volumen del perfil estadístico; 10 idiomas estaban ausentes. Ese resultado no se transfiere al snapshot nuevo.
- Las etiquetas regionales no se infieren a partir de códigos base ISO 639-3.
- Common Voice v27.0 tiene evidencia pública de al menos el dataset Thai `th` y CC0-1.0. El importador exige un manifiesto de licencia por locale y filtra solo frases `is_used=true` con `clips_count>=1`. La descarga desde MDC exige una API key y aceptación de términos; la credencial debe permanecer en un secreto del entorno, nunca en Git ni en logs.
- La lista de locales publicada no equivale a recibos de adquisición. Se necesitan importes reales por idioma/tag, conteos y evaluación.

## 6. Próximos pasos paralelos

1. Esperar el resultado del workflow Tatoeba nuevo; si falla, corregir el fallo observado y volver a ejecutar solo tras revisar el motivo.
2. Medir el nuevo snapshot por 30 idiomas, 97 tags, documentos, puntos de código, volumen de train/holdout y ausencias.
3. Incorporar más fuentes PD/CC0 con licencias por obra, empezando por idiomas ausentes o con volumen bajo.
4. Configurar `MDC_API_KEY` como secreto de Actions después de aceptar los términos en la cuenta del proyecto. Priorizar primero los locales de menor volumen y los paquetes más pequeños; respetar la cuota de descarga y procesar únicamente `validated_sentences.tsv` / `sentence`, sin audio ni metadatos de hablantes.
5. Diseñar el contrato DATA-30 → motor neuronal para anotaciones compatibles con las ocho tareas. Mantener el corpus CC0 de frases separado hasta que existan etiquetas válidas.
6. Ejecutar pruebas de integración, entrenamiento neuronal y evaluación fuera de muestra únicamente cuando el paquete de ejemplos cumpla el contrato del motor.

## 7. Integridad y separación

Los corpus externos permanecen separados del inventario de originales DATA-30, de escritos humanos propios, de escritos asistidos por IA y de datos sintéticos. Ninguna ejecución de adquisición cambia automáticamente gates ni cobertura de comprensión. No versionar textos externos brutos, extractos ni paquetes privados.


## 7. Revisión DATA-148 asistida por IA (sin revisor humano)

Se actualiza el procedimiento para permitir revisión por obra realizada por el asistente cuando no hay revisores humanos disponibles. El manifiesto debe declarar `reviewMethod: assistant-ai-evidence-review`, `reviewerReference: assistant-ai`, jurisdicción, fecha, URL y referencia de evidencia, razonamiento de al menos 80 caracteres y confianza `high`.

La revisión cubre autoría/identidad, fecha de fallecimiento, fecha de publicación, licencia de la obra y regla de dominio público de la jurisdicción declarada. Si faltan datos, las fechas son contradictorias, la jurisdicción no puede determinarse o la evidencia no sostiene la conclusión, el registro queda en cuarentena y no se importa.

La salida registra expresamente `assistant-ai-reviewed-not-human-or-legal-certification`. No se presenta como revisión humana independiente ni como dictamen jurídico. La admisión se limita inicialmente a tags base exactos; ninguna variante regional se infiere a partir del idioma base. La cobertura regional requiere evidencia específica del tag.


La revisión regional también admite `method: assistant-ai-locale-evidence-review` cuando el propio origen es la edición exacta solicitada (por ejemplo, `en-US`, no una edición genérica `en`). Se requiere evidencia por obra, razonamiento de al menos 80 caracteres y confianza alta. La marca resultante es `assistant-ai-locale-reviewed-not-human-native-speaker-certification`; no se atribuye validación a hablantes nativos. Si no existe edición regional exacta o el texto no permite distinguir la variante, no se cuenta ese tag.


## Snapshot ejecutado Tatoeba CC0 — 2026-12-08

**Ejecución:** [GitHub Actions #47992215208](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47992215208), SUCCESS.  
**Exportación oficial:** `https://downloads.tatoeba.org/exports/sentences_CC0.csv`.

- 86.954 registros aceptados; 475.361 rechazados por las reglas de preparación.
- 20 idiomas base presentes; solo cinco alcanzan el umbral provisional del perfil: bengalí (7.151), inglés (41.515), francés (14.202), ruso (23.127) y ucraniano (393).
- Los otros 15 idiomas quedan marcados como volumen insuficiente; no se cuentan como perfiles entrenados.
- 20/97 tags presentes solo por fallback de idioma base; **0 etiquetas regionales explícitas**. No se atribuye cobertura regional a estos registros.
- 41.873.598 bytes descargados; SHA-256 `93b98ffd37a3cf122fc7737831bea294c0f0bcee0339ad202a9fb5f43634596f`.
- Licencia: 86.954 registros CC0-1.0. Audio, IDs de hablantes y datos demográficos excluidos.
- Holdout determinista: 8.651 documentos evaluados, top-1 accuracy 98,3586 %, macro promedio 98,7847 %, sobre cinco idiomas con perfil suficiente.

El artefacto producido es un **perfil estadístico auxiliar de n-gramas**, no una red neuronal ni comprensión narrativa. Su alta accuracy se limita a identificar idioma entre cinco perfiles con volumen suficiente. No se usa para afirmar cobertura de los 30 idiomas o 97 variantes.

**Acción inmediata:** adquirir más fuentes públicas compatibles y material de mayor volumen para los 15 idiomas de bajo volumen; mantener separados los 20 idiomas presentes y los 5 perfiles entrenados. Tatoeba sigue sin proporcionar etiquetas de personaje, memoria, evento, diálogo, referencia, temporalidad, causalidad o coherencia.


## 8. Ruta pública sin claves ni revisores humanos — 2026-12-08

La adquisición narrativa de Área 2 continúa con fuentes públicas y gratuitas, sin solicitar API keys, secretos ni cuentas privadas. La revisión por obra y jurisdicción la realiza el asistente IA, dejando evidencia, razonamiento, confianza y pins exactos; no se etiqueta como revisión humana ni como certificación legal universal.

### Wikisource: seis idiomas adquiridos

[Workflow SUCCESS 47995470558](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47995470558)

- 6 páginas/fragments preparados: `de`, `en`, `es`, `fr`, `it`, `pt`.
- 6/30 idiomas base y 6/97 tags exactos; 24 idiomas base y 91 tags siguen pendientes.
- 387.843 bytes de JSONL en staging efímero del runner.
- Las seis transcripciones se verificaron por la API pública como CC BY-SA 4.0; atribución preservada.
- Artefacto publicado: informe agregado de 1.533 bytes; no contiene texto, IDs individuales ni hashes individuales.
- El texto no se incorpora a Git ni a artefactos públicos.

### MASSIVE 1.1: clasificador auxiliar real

[Workflow SUCCESS 47991994065](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47991994065), PR #539 integrada.

- 479.109 registros públicos, licencia CC BY 4.0, 29 locales exactos y 28 grupos de idioma base.
- 333.906 train / 58.957 validation / 86.246 test reservado.
- MLP v3 de seis épocas: 41,56% accuracy y 36,78% macro-F1 en test; macro-F1 de validation 35,01%.
- Solo clasificación auxiliar de intención; no son etiquetas narrativas ni comprensión de personajes, memoria, eventos, diálogo, referencias, tiempo, causalidad o coherencia.

### Common Voice y secretos

Common Voice v27/Mozilla Data Collective queda como fuente opcional fuera del camino crítico actual. Su descarga privada no es requisito para DATA-30; no se solicitará `MDC_API_KEY` ni ninguna otra clave. La adquisición pública Wikisource y MASSIVE ya funciona sin secretos.

### Límites y siguiente tramo

La adquisición real todavía no demuestra cobertura de los 30 idiomas ni de las 97 variantes. El siguiente objetivo de Área 2 es ampliar el intake público a los otros 24 idiomas base y 91 tags exactos, mantener real/sintético/derivado separado y no iniciar entrenamiento narrativo con un lote de seis páginas como si fuera cobertura completa.
