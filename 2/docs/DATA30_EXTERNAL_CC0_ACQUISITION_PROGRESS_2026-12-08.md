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


## 7. Revalidación de integración y entrenamiento paralelo — 2026-12-08 04:38 UTC

### Corrección de contrato de Área 2
Se corrigió el texto de rechazo para snapshots Tatoeba históricos/sin fecha válida, conservando el requisito de snapshot CC0 fresco desde 2026-12-08 y sin admitir artefactos históricos. PR [#527](https://github.com/jmpixelapp-jpg/desarrollo/pull/527), squash commit `7d436b994e1bc0ee450ae113a8cabcbc22f9041b).

Antes de integrar la corrección se ejecutaron sobre su HEAD las dos validaciones:
- [Cross-area contract integration — SUCCESS](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47987549279): builds, suites unitarias de Áreas 1/2/3, auditoría QA y pruebas integradas.
- [Area 2→3 narrative integration — SUCCESS](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47987549300): builds, auditorías de intake, suites de Área 2/3 y pruebas integradas.

### RUNTIME-30: entrenamiento multilingüe propio en curso
La allowlist `1/data/external-corpus/authorized-literature-sources-v1.json` contiene 141 fuentes individualizadas distribuidas en los 30 idiomas base. El workflow [RUNTIME-30 run 47986783816](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47986783816) pasó instalación, compilación, validación de allowlist y creación del directorio privado; la adquisición y entrenamiento continúa en ejecución.

Este flujo entrena motores estadístico, neuronal propio de predicción de siguiente grafema y perfiles especialistas con obras de la allowlist, con salida privada y limpieza de textos/OCR. **No declarar finalizado hasta que el job termine con SUCCESS y su informe agregado confirme las fuentes/idiomas/modelos realmente entrenados.** RUNTIME-30 (Área 1) no equivale a COMPRENSIÓN-30 narrativo (Área 3).

### COMPRENSIÓN-30 narrativo: estado separado
El contrato de handoff DATA-148 continúa exigiendo paquete real privado, revisión humana independiente de derechos/privacidad por obra y capa, identidad canónica, continuidad, particiones sin fuga por obra y al menos dos obras canónicas con ejemplos train y test. El workflow privado además requiere runner `comprension30-private` y rutas privadas configuradas. Los tests de TextGrid/CoNSSA y de integración usan fixtures sintéticos y solo prueban el adaptador; no son entrenamiento narrativo externo.

Las PR [#506](https://github.com/jmpixelapp-jpg/desarrollo/pull/506) y [#511](https://github.com/jmpixelapp-jpg/desarrollo/pull/511) siguen en borrador y no deben considerarse incorporadas a main. La primera está apilada sobre la rama de paquete externo; la segunda prepara integración a main. No modificar ramas de otros colaboradores.

### MASSIVE 1.1
El issue [#526](https://github.com/jmpixelapp-jpg/desarrollo/issues/526) registra 29 coincidencias exactas de locale entre 97 tags del proyecto y los 52 locales de MASSIVE. Es candidato solo para intención/slots. Revisión por capas y admisión jurídica pendientes; no descargado ni entrenado.

### Próximos pasos priorizados
1. Esperar y auditar el resultado final de RUNTIME-30 run 47986783816; corregir cualquier error real sin relajar validaciones.
2. Ejecutar el lote Common Voice CC0 más pequeño tras configurar `MDC_API_KEY` en Actions y aceptar los términos MDC; no pegar credenciales en chat.
3. Cerrar el handoff DATA-148 con dos o más obras narrativas independientes revisadas por capa y activar el runner privado de COMPRENSIÓN-30.
4. Mantener MASSIVE como candidato hasta resolver licencias del corpus fuente, localización, anotaciones y atribución.
5. Medir por idioma/tag exacto; no convertir disponibilidad de catálogo ni cobertura base en cobertura regional demostrada.
