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
