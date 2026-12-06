# DATA-30 — estado de entrenamiento y bloqueo de nueve tareas
Fecha de verificación: 2026-12-06 10:41 UTC
Rama: `work/data30-neural-engine-main-20261206`

## Orden de trabajo
Mantener un único motor con parámetros compartidos y entrenamiento multitarea intercalado. Las nueve capacidades objetivo son:
1. `language-recognition`
2. `morphology`
3. `syntax`
4. `semantics`
5. `context`
6. `comprehension`
7. `generation`
8. `translation`
9. `regional-variant`

El objetivo es que las nueve actualicen el mismo modelo en una planificación conjunta, no nueve modelos independientes. La ejecución conjunta no debe confundirse con competencia demostrada: se requieren datos supervisados específicos y evaluación separada por tarea e idioma/tag.

## Estado verificado de GitHub Actions

### Ejecución de siete objetivos/proxies
- Run: [47638027343](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47638027343)
- Estado a las 10:41 UTC: `in_progress`.
- Job: `146045642965`.
- Instalación de dependencias y pruebas/type checks: completadas con éxito.
- Paso de preparación de proxies y entrenamiento: todavía `in_progress`.
- Verificación del checkpoint, publicación del artefacto y limpieza: pendientes.
- No se pudo recuperar el log descargable (GitHub respondió `BlobNotFound`).
- No hay artefactos publicados en la consulta actual.
- Esta ejecución usa siete objetivos disponibles/proxies débiles; no acredita entrenamiento válido de las nueve capacidades.

### Ejecución estricta de nueve objetivos
- Run: [47638939755](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47638939755)
- Estado a las 10:41 UTC: `pending`, sin jobs creados todavía; está en cola detrás del grupo de concurrencia de DATA-30.
- La inspección directa de la rama confirmó que falta el archivo obligatorio:
  `2/.private-training-corpus/neural-engine/nine-task/train.jsonl` (GitHub Contents API: 404).
- El workflow está diseñado para detenerse explícitamente si falta ese dataset; no sustituye la supervisión de nueve tareas con los siete proxies.
- No se lanzó una ejecución duplicada ni se canceló la ejecución activa.

## Qué impide afirmar que las nueve habilidades están entrenándose
1. No existe todavía el dataset privado de nueve tareas en la ruta requerida.
2. La auditoría exige ejemplos reales con supervisión específica, revisión verificada, procedencia/licencia compatible, hash y cobertura exacta de 97 tags fuente y destino por tarea.
3. Semántica y traducción siguen sin supervisión adecuada en los proxies existentes; los otros proxies también son aproximaciones débiles y no gold.
4. El motor experimental aún requiere objetivos/cabezas especializados y métricas independientes por tarea. La salida de una auditoría estructural no equivale a validar la calidad semántica de las etiquetas.
5. No existe checkpoint de nueve tareas ni métricas verificadas publicadas a esta hora.

## Próximos pasos obligatorios
1. Dejar que termine la ejecución activa de siete objetivos; inspeccionar conclusión, checkpoint, métricas y artefactos. No elevar proxies a resultados lingüísticos reales.
2. Adquirir corpus externos permitidos y registrar fuente, licencia, idioma/tag, versión, identificadores, hashes y atribución.
3. Incorporar anotaciones supervisadas auténticas para las nueve tareas. Empezar con recursos que cubren algunos idiomas, pero declarar cobertura parcial; no fabricar cobertura de 97 tags.
4. Crear y revisar el dataset privado exigido por el workflow; preservar splits train/dev/test y no introducir validation/test en entrenamiento.
5. Fortalecer los objetivos específicos del motor y su evaluación por tarea/tag.
6. Ejecutar la auditoría; solo cuando pase, permitir que la ejecución estricta entrene las nueve tareas sobre parámetros compartidos.
7. Publicar evidencia reproducible: configuración, resumen de datos sin exponer corpus privado, métricas por tarea/tag, hash del checkpoint y limitaciones.

## Criterio de comunicación
Hasta que existan logs, checkpoint y métricas verificables, informar que la preparación o el entrenamiento están en curso/bloqueados según corresponda. No afirmar que el motor ya aprendió las nueve capacidades ni que DATA-30 cubre los 30 idiomas/97 tags.
