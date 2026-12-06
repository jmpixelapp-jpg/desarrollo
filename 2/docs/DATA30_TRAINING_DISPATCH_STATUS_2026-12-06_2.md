# DATA-30 — despacho de entrenamiento y estado verificable
Fecha: 2026-12-06 (UTC)

## Orden de ejecución
Objetivo: entrenar un único modelo neuronal compartido mediante un calendario multitarea intercalado para las nueve habilidades:
1. language-recognition
2. morphology
3. syntax
4. semantics
5. context
6. comprehension
7. generation
8. translation
9. regional-variant

No se considera entrenamiento completo por el mero hecho de que un workflow esté en cola, que pasen las pruebas o que un auditor acepte la estructura del dataset. La finalización exige checkpoint no vacío, registro de las nueve tareas, métricas por tarea y artefacto verificable.

## Estado observado en GitHub Actions
- Run **47638027343** — [abrir ejecución](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47638027343)
  - Estado observado: `in_progress`.
  - Pruebas/tipos: completados correctamente.
  - Paso actual observado: `Prepare provenance-checked private multitask examples and train shared model`, aún en progreso.
  - Verificación de checkpoint, publicación del artefacto y limpieza: pendientes.
  - Los logs del job devolvieron `BlobNotFound`; la lista de artefactos estaba vacía al consultar.
  - Esta ejecución es la vía de siete objetivos/proxies disponible en ese momento; no demuestra entrenamiento válido de las nueve habilidades.
- Run **47638939755** — [abrir ejecución](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47638939755)
  - Workflow estricto de nueve objetivos.
  - Estado observado: `pending`; no se observó job iniciado.
  - El workflow requiere el dataset privado `2/.private-training-corpus/neural-engine/nine-task/train.jsonl`.
  - La consulta de GitHub Contents API a esa ruta devolvió 404: el archivo no está disponible en el checkout de la rama consultada.
  - La puerta del workflow debe detenerse si el archivo sigue ausente. No se debe reemplazar con proxies de siete tareas ni con ejemplos fabricados.

**Conclusión:** se ha despachado el workflow estricto y está pendiente de ejecución; todavía no hay evidencia de que las nueve habilidades estén entrenándose ni de que se haya producido un checkpoint de nueve tareas. No iniciar ejecuciones duplicadas mientras la ejecución anterior siga activa.

## Corpus externos priorizados para adquisición
- **Universal Dependencies 2.19**: release oficial del 15-11-2026, 402 treebanks y 226 lenguas. Aporta anotación morfológica y sintáctica. Cada treebank debe superar revisión individual de README, LICENSE y derechos del texto original; UD tiene licencias mixtas y no se debe asumir que toda la colección sea reutilizable. Mantener los splits originales.
  - Descarga oficial: https://universaldependencies.org/download.html
  - Licenciamiento: https://universaldependencies.org/contributing/licensing.html
- **UN Parallel Corpus v1.0**: recurso oficial de documentos y alineaciones paralelas en los seis idiomas oficiales de la ONU (árabe, chino, inglés, francés, ruso y español), útil para traducción y alineación. Registrar atribución requerida, versión, archivos de origen y alineaciones; no asumir que cubre los 30 idiomas o los 97 tags.
  - Portal: https://www.un.org/dgacm/en/content/uncorpus
  - Descargas: https://www.un.org/dgacm/en/content/uncorpus/Download

La identificación de fuentes no equivale a haberlas descargado, auditado o ingerido. En esta actualización no se afirma que se haya descargado corpus externo alguno.

## Condiciones técnicas pendientes
1. Adquirir y consolidar datos supervisados reales para cada una de las nueve tareas; no inferir semántica, QA, contexto, traducción o variante regional de metadatos/proxies.
2. Verificar licencia y derechos por fuente/treebank/documento; registrar URL, versión, autoría/atribución, hash SHA-256, idioma/tag y trazabilidad.
3. Mantener particiones train/dev/test separadas por documento y validar ausencia de contaminación.
4. Exigir cobertura real por tarea y por cada uno de los 97 tags de origen y destino; informar huecos en lugar de rellenarlos artificialmente.
5. Evolucionar el motor experimental 0.1.2: su decoder genérico de predicción de tokens no constituye por sí mismo nueve cabezales/objetivos lingüísticos especializados.
6. Añadir evaluación independiente por tarea/tag/fuente: métricas adecuadas, baselines, pruebas adversariales y revisión humana.
7. Ejecutar el workflow estricto únicamente cuando el JSONL privado esté completo y auditado. Confirmar checkpoint y artefacto antes de declarar entrenamiento.

## Próximos pasos inmediatos
1. Dejar que termine el run 47638027343; inspeccionar su conclusión, métricas y artefactos sin atribuirle competencias no medidas.
2. Resolver adquisición y anotación real de los datos que faltan para las nueve tareas; poblar el dataset privado solo con material verificable.
3. Cuando pase la auditoría estricta, dejar que el run 47638939755 procese el conjunto completo; comprobar checkpoint, logs y artefacto.
4. Documentar hashes, resultados y limitaciones en una nueva entrada, sin publicar texto privado del corpus ni checkpoints privados en el repositorio público.

## Integridad del informe
Este documento distingue entre ejecución despachada, ejecución en cola, preparación de datos, entrenamiento completado y competencia validada. No declara entrenamiento terminado ni cobertura 30/30 hasta disponer de evidencia reproducible.
