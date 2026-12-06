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

## Particiones y cobertura por tag

La inspección detectó que las particiones heredadas no sirven para entrenar variantes: los 450 documentos `development` cubren solo los 30 tags base; los 194 `validation` y 1.296 `test` sí incluyen los 97 tags. Entrenar con el campo heredado dejaría fuera del optimizador las 67 variantes regionales.

Para evitar ese sesgo, el preparador **no reutiliza el split heredado como split final**. Crea una partición nueva, determinista y estratificada por cada tag exacto: 14 documentos para desarrollo/entrenamiento, 3 para validación y 3 para test, en cada uno de los 97 tags.

| Partición DATA-212-v1 | Documentos | Cobertura |
|---|---:|---|
| development / entrenamiento | 1.358 | 97/97 tags, 14 por tag |
| validation | 291 | 97/97 tags, 3 por tag |
| test | 291 | 97/97 tags, 3 por tag |
| **Total** | **1.940** | **97/97 tags** |

El manifiesto conserva el valor heredado como `originalPartition` y registra la política `DATA212-v1`, hashes y tag exacto. Los archivos separados se guardan en `.private-training-corpus/neural-engine/owned-text-continuation/`; validation y test no se pasan al optimizador. Los datos y checkpoints no se incorporan a Git.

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

El segundo comando prepara los archivos y ejecuta ocho épocas sobre los 1.358 documentos de `development`, con cobertura 97/97 tags, únicamente con la tarea `generation`. La ejecución debe realizarse en una máquina con Node.js y el repositorio disponible. La validación y el test permanecen excluidos del optimizador.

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
