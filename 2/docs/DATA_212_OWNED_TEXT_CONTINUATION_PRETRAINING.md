# DATA-212 — preentrenamiento de continuación de texto del corpus propio

**Fecha:** 2026-12-06  
**Alcance:** exclusivamente DATA-30 (`2/`).  
**Estado:** preparador y ruta de entrenamiento añadidos en la rama de PR #395; ejecución real todavía no confirmada desde el entorno remoto.

## Qué se preparó

Se añadió `scripts/prepare-owned-text-continuation.mjs`, que lee los 15 shards del corpus original propio y comprueba:
- identidad del dataset y consistencia con el registro;
- 1.940 documentos, 97 tags exactos y 30 idiomas base;
- unicidad de documentId, sourceId y hash de texto;
- particiones declaradas y ausencia de sourceId compartidos entre particiones;
- procedencia asistida por IA, no humana, no gold, sin material de terceros y no elegible para intake de producto;
- tag exacto en el catálogo DATA-30.

Para cada documento crea un par de continuación: prefijo como entrada y sufijo como objetivo. Usa segmentación Unicode por idioma cuando está disponible. El manifiesto conserva ID de documento/fuente, shard, partición, tag, género, hash SHA-256 y clasificación de autoría.

## Particiones observadas en los 15 shards

| Partición | Documentos | Uso |
|---|---:|---|
| development | 450 | Única partición de entrenamiento |
| validation | 194 | Reservada; no se pasa al optimizador |
| test | 1.296 | Reservada; no se pasa al optimizador |
| **Total** | **1.940** | |

El preparador genera archivos separados `development.jsonl`, `validation.jsonl` y `test.jsonl` en el workspace privado `.private-training-corpus/neural-engine/owned-text-continuation/`. El manifiesto también queda privado. Los datos y checkpoints no se incorporan a Git.

## Motor y comandos

Se corrigió el calendario del motor para permitir un subconjunto de tareas declarado:
- las tareas activas se intercalan en el mismo conjunto de parámetros;
- las tareas ausentes se registran como `null`, no como pérdida cero;
- la pérdida media se calcula solo sobre tareas activas;
- el checkpoint identifica el modo como `shared-parameter-task-subset` y enumera las tareas realmente entrenadas;
- el modo por defecto sigue exigiendo las nueve tareas; `--allow-task-subset` es explícito.

Comandos desde la raíz:

```bash
npm --prefix 2 run prepare:owned-text-continuation
npm --prefix 2 run train:owned-text-continuation
```

El segundo comando prepara los archivos y ejecuta ocho épocas sobre los 450 documentos de `development`, únicamente con la tarea `generation`. La ejecución debe realizarse en una máquina con Node.js y el repositorio disponible. La validación y el test permanecen excluidos del optimizador.

## Interpretación correcta

Esto es **preentrenamiento experimental de continuación de texto** con escritos originales asistidos por IA. No es corpus humano ni gold y no demuestra comprensión, razonamiento, traducción, morfología, sintaxis, semántica, reconocimiento lingüístico ni dominio regional. Tampoco convierte las otras ocho tareas en capacidades aprendidas. Para esas tareas se necesitan objetivos y anotaciones independientes, trazables y evaluables.

## Estado verificable y bloqueo operativo

- Preparador añadido.
- El motor admite una tarea activa sin falsear métricas de tareas ausentes.
- Prueba unitaria del modo parcial añadida.
- Los comandos npm quedan registrados.
- **No se afirma que el entrenamiento se haya ejecutado:** este chat puede modificar el repositorio y revisar CI, pero no dispone de un ejecutor arbitrario para lanzar el comando npm en el workspace privado del proyecto. CI de tests no equivale a entrenamiento.
- **No hay checkpoint real producido por esta etapa** hasta que el comando se ejecute y el manifiesto de salida registre sus hashes, configuración y métricas.

## Siguiente trabajo

1. Ejecutar la suite y el build de DATA-30 para validar la implementación.
2. Ejecutar el comando de preentrenamiento en un runner autorizado con el repositorio y Node.js.
3. Revisar pérdida, estabilidad, vocabulario, tamaño del checkpoint y métricas por tag; conservar artefactos fuera de Git.
4. Añadir un evaluador que use `validation.jsonl` sin actualizar pesos y reporte resultados por tag.
5. Preparar objetivos y conjuntos trazables para las ocho tareas restantes; después integrar las nueve tareas en entrenamiento compartido y evaluarlas por separado.
