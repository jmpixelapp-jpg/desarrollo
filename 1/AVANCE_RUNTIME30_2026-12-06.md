# Avance técnico RUNTIME-30 — 2026-12-06

## Alcance de este avance

Se continúa el desarrollo en `main`, dentro de `1/`, sin abrir ramas. El ciclo mantiene activos los motores estadístico, neuronal y lingüístico especializado, junto con la integración y sus pruebas.

## Corrección lingüística incorporada

- Se corrigió la segmentación de oraciones del preentrenamiento especializado para que no dependa de espacios después de signos de puntuación.
- Esto es importante para chino, japonés y tailandés, donde los límites de oración pueden aparecer sin espacios.
- La prueba de los nueve objetivos especializados ahora comprueba que los textos CJK/tailandeses con puntuación contigua produzcan más de una oración.
- Se corrigió el comentario que describía erróneamente ocho objetivos: el esquema actual contiene nueve.

## Límites de interpretación

El proceso especializado sigue siendo preentrenamiento autosupervisado basado en patrones distribucionales. Sus señales no son etiquetas gold ni reglas gramaticales revisadas. En particular, coocurrencia no basta para afirmar roles semánticos, idiomaticidad o normas culturales. Los perfiles privados no se conectan automáticamente a inferencia de producción.

## Validación y ejecución

- Compilación y validación de allowlist del ciclo previo: completadas correctamente.
- Los cambios de segmentación dispararon nuevas ejecuciones de CI.
- A la hora de registrar este documento, el workflow de regresiones sintéticas estaba ejecutando typecheck/build; el workflow de entrenamiento con las 30 fuentes autorizadas estaba en cola.
- Por tanto, todavía no se declara aprobado el ciclo completo ni se atribuyen métricas nuevas al entrenamiento.
- No se publican textos de corpus, OCR ni checkpoints privados.

## Commits de este avance

- `5c817b59b74d1990cf723d46250404e915010778` — corrección inicial y ajuste de la prueba especializada.
- `6ca5db8fa986100cc48e2519b88104544808114e` — comprobación explícita de límites de oración en CJK/tailandés.
- `3379d5a7464ebf05fdf1e2d094a9cc5991797308` — corrección efectiva del separador para puntuación sin espacios.

## Siguiente trabajo técnico

1. Confirmar build y regresiones tras la corrección.
2. Confirmar adquisición y entrenamiento reales en los 30 idiomas, con limpieza del runner.
3. Medir por idioma y por motor; separar loss de entrenamiento, holdout y métricas lingüísticas revisadas.
4. Desarrollar evaluación lingüística con ejemplos contrastivos y anotación revisada antes de promover señales a recursos de inferencia.
5. Extender el motor neuronal más allá de la predicción de siguiente carácter, manteniendo arquitectura propia y evaluación independiente por idioma.


## Auditoría operativa adicional — 2026-12-06

### Registro de fuentes y permisos

- Se corrigió `PROJECT_PERMISSIONS.md` en el commit `39fabe3fbb5a4cdde45dc744e8e09f4d43449609`: el registro versionado contiene 136 entradas, no 91.
- Desglose del registro: 102 archivos CC0 de obras del repositorio literario fijado, 31 archivos CC0 del recolector de oraciones Common Voice (incluidas dos variantes noruegas), dos obras de Project Gutenberg y un escaneo indonesio de dominio público.
- Hay entradas para los 30 idiomas base, con distribución desigual. La presencia en la allowlist no acredita adquisición ni entrenamiento: cada entrada debe pasar las comprobaciones individuales del pipeline.
- No se agregaron fuentes durante esta auditoría.

### CI y entrenamiento real

- Workflow `47722119763`: compilación TypeScript, verificaciones de autorización/licencias y regresiones sintéticas RUNTIME-30 completadas con éxito.
- Workflow `47722119769`: suite de regresiones de Área 1 completada con éxito.
- Workflow `47722119800`: la instalación, compilación y verificación de allowlist/entrenador finalizaron correctamente; el paso privado combinado de adquisición, entrenamiento estadístico, neuronal y especialista seguía en ejecución al registrar esta actualización.
- Por tanto, no se atribuyen todavía cantidades de obras adquiridas, muestras entrenadas, métricas holdout ni checkpoint persistido a la ejecución `47722119800`. Deben tomarse del informe final de ese workflow.

### Estado de cobertura y límites

- El motor neuronal propio existente es `runtime30-position-aware-char-context-v4` (v0.4.0): predictor de siguiente grafema con ventana contextual posicional. Es una base neuronal funcional, no un LLM ni un modelo de comprensión lingüística general.
- El entrenamiento está organizado por 30 idiomas base. Las variantes regionales pueden usar explícitamente el modelo de idioma base cuando no existe embedding exacto; el runtime registra esa resolución como `base-language-fallback`. Esto no debe presentarse como entrenamiento independiente de las 97 variantes.
- El motor especialista produce perfiles autosupervisados distribucionales para nueve capas. Esas señales no son anotaciones lingüísticas gold ni análisis revisados; sin recursos exactos revisados, el runtime debe abstenerse.
- La persistencia de checkpoints privados solo se considera confirmada cuando la ejecución demuestre almacenamiento privado cifrado y recuperación posterior. Si el almacenamiento remoto no está configurado, el workflow entrena desde cero y elimina los artefactos temporales al terminar.


## Actualización de evidencia — 2026-12-07

La ejecución privada [#47738179735](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47738179735) finalizó con éxito: 136 entradas autorizadas, 30/30 idiomas base entrenados en los motores estadístico y neuronal y 30/30 con señales del preentrenamiento especialista. El entrenamiento neuronal registró 1.426.353 ejemplos, una época y NLL de holdout 3,3919186. La cobertura de ocurrencias del vocabulario 4.096 fue 99,80 %, pero la cobertura de caracteres distintos fue 77,54 %; coreano, griego, chino y japonés muestran las brechas mayores.

Se implementó después una ampliación del presupuesto neuronal a 8.192 y pruebas para aceptar ese límite y rechazar 8.193. Su CI y nuevo ciclo real están pendientes; no se anticipa resultado.

La integración cruzada #47738179681, Área 1 #47738179715 y regresiones/política #47738179673 terminaron con éxito para el commit evaluado. Estos son resultados técnicos, no aceptación lingüística.

**Persistencia:** el almacén privado cifrado no estaba configurado. Checkpoint y bundle se generaron temporalmente y fueron eliminados; no hay persistencia ni recuperación incremental acreditada.

**Cobertura:** 30/30 idiomas base tienen entrenamiento real acreditado para este ciclo. No se acredita entrenamiento independiente ni aceptación de las 97 variantes. El especialista continúa siendo autosupervisado y distribucional, no gold ni comprensión profunda. Ver [informe actualizado](RUNTIME30_ENTRENAMIENTO_REAL_Y_COBERTURA_2026-12-07.md).
