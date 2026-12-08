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

En la última consulta de esta bitácora, el trabajo había completado checkout, configuración de Node.js e instalación de dependencias; la descarga y preparación seguían en ejecución. No se registra aún un resultado final ni se afirma que el nuevo corpus haya sido adquirido o entrenado hasta que Actions termine y se inspeccionen el informe y el artefacto.

## 4. Qué aprende y qué no aprende esta ejecución

El importador genera un perfil de frecuencias de n-gramas de caracteres con partición determinista de holdout. Su función es una línea base estadística auxiliar de superficie/identificación de idioma. No es el motor neuronal, no crea etiquetas narrativas, no demuestra comprensión y no debe confundirse con entrenamiento de las ocho tareas del motor recurrente.

La exportación CC0 contiene frases, no anotaciones adjudicadas para character, memory, event, dialogue, reference, temporal, causal o coherence. Por tanto, no se asignan etiquetas narrativas automáticas ni se presenta este material como gold. Para alimentar esas tareas se necesita un corpus con anotaciones compatibles y procedencia verificable, o una capa de anotación interna explícitamente sintética y evaluada como tal.

## 5. Cobertura y límites

- El registro histórico Tatoeba del 2026-12-03 cubrió 20 idiomas base en la preparación, pero solo 5 alcanzaron el umbral provisional de volumen del perfil estadístico; 10 idiomas estaban ausentes. Ese resultado no se transfiere al snapshot nuevo.
- Las etiquetas regionales no se infieren a partir de códigos base ISO 639-3.
- Common Voice v27.0 tiene evidencia pública de al menos el dataset Thai `th` y CC0-1.0. El importador exige un manifiesto de licencia por locale y filtra solo frases `is_used=true` con `clips_count>=1`. La descarga desde MDC exige una API key y aceptación de términos; la credencial debe permanecer en un secreto del entorno, nunca en Git ni en logs.
- La lista de locales publicada no equivale a recibos de adquisición. Se necesitan importes reales por idioma/tag, conteos y evaluación.

## 6. Próximos pasos paralelos

1. Esperar el resultado del workflow Tatoeba nuevo; si falla, corregir el fallo observado y volver a ejecutar solo tras revisar el motivo.
2. Medir el nuevo snapshot por 30 idiomas, 97 tags, documentos, puntos de código, volumen de train/holdout y ausencias.
3. Incorporar más fuentes PD/CC0 con licencias por obra, empezando por idiomas ausentes o con volumen bajo.
4. Obtener acceso legítimo a MDC mediante el usuario del proyecto y configurar `MDC_API_KEY` como secreto de Actions; luego preparar un manifiesto exacto por locale y procesar solo los campos de texto aprobados.
5. Diseñar el contrato DATA-30 → motor neuronal para anotaciones compatibles con las ocho tareas. Mantener el corpus CC0 de frases separado hasta que existan etiquetas válidas.
6. Ejecutar pruebas de integración, entrenamiento neuronal y evaluación fuera de muestra únicamente cuando el paquete de ejemplos cumpla el contrato del motor.

## 7. Integridad y separación

Los corpus externos permanecen separados del inventario de originales DATA-30, de escritos humanos propios, de escritos asistidos por IA y de datos sintéticos. Ninguna ejecución de adquisición cambia automáticamente gates ni cobertura de comprensión. No versionar textos externos brutos, extractos ni paquetes privados.
