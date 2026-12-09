# DATA-30 — entrenamiento independiente y continuidad de adquisiciones (2026-12-09)

## Cambio implementado

Se modificó `.github/workflows/comprension30-external-narrative-training.yml` para que el entrenamiento autoregresivo de lenguaje no dependa del éxito de la adquisición Wikisource.

- El entrenamiento del LM puede continuar cuando Tatoeba CC0 se adquiere y valida correctamente, incluso si Wikisource no supera su gate o su paquete narrativo no se prepara.
- El paquete Wikisource se entrega al entrenador solo cuando el paso `external_package` termina correctamente; si se bloquea, el entrenador recibe la variable vacía y sigue con DATA-77 + Tatoeba.
- La verificación concilia el total de documentos y los documentos de cada fuente mediante `trainingSourceCoverage`; exige que Tatoeba y el corpus original estén presentes sin exigir un paquete narrativo de otra adquisición.
- El cambio fue integrado en `main` mediante el PR #653 (commit `46228327cdd24c911cba0286b5efb89f3a819ba9`).

## Continuidad de CI

El workflow tenía `cancel-in-progress: true`, por lo que una nueva actualización podía cancelar una adquisición/entrenamiento de hasta 45 minutos. Se cambia a `false` para no descartar una ejecución activa por un nuevo push; las nuevas ejecuciones quedan en cola según el grupo de concurrencia.

## Evidencia previa confirmada

- El smoke training DATA-30 de la revisión anterior terminó con éxito: [run 48299959664](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48299959664).
- La integración transversal de áreas terminó con éxito: [run 48299960118](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48299960118).
- La ejecución del workflow de adquisición iniciada tras el cambio quedó en cola al momento de este registro: [run 48300498289](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48300498289). No se declara todavía una nueva adquisición/entrenamiento completo con este cambio.

## Fuentes y límites

- Tatoeba CC0 se usa como corpus auxiliar de frases, no como corpus literario ni como datos de autoría propia. El snapshot previamente fijado y verificado contiene 86.954 registros en 20 idiomas base.
- Wikisource requiere revisión por obra y por capa de transcripción; su gate no se relaja.
- Common Voice v27.0 sigue requiriendo acceso autenticado a Mozilla Data Collective y manifiesto CC0 por locale. No se introduce un secreto obligatorio ni se simula una descarga.
- PleIAs Common Corpus continúa bloqueado para full-text por el límite del servicio Dataset Viewer (row group de 808.219.040 bytes frente a límite de 300.000.000); no se cuenta su inspección de metadatos como documentos adquiridos.
- La cobertura del corpus original 30/97 y la cobertura externa por fuente/tag se reportan por separado. Un tag presente no equivale a validación lingüística ni a competencia demostrada.

## Próximas acciones

1. Confirmar la ejecución del LM con DATA-77 + Tatoeba aun si Wikisource falla.
2. Usar el recibo de cobertura por fuente/tag para priorizar idiomas con menor volumen externo real.
3. Ampliar adquisición sin claves mediante fuentes CC0/dominio público con manifests verificables.
4. Mantener evaluación held-out y etiquetas humanas separadas de señales débiles; no elevar el modelo a producción por métricas de corpus.


## MASSIVE 1.1 — entrenamiento auxiliar adicional

Se reutiliza el workflow ya existente `.github/workflows/area2-massive-1.1-public-acquisition.yml` en vez de mantener un segundo workflow duplicado. La fuente MASSIVE 1.1 está registrada como CC-BY-4.0 y su importer admite 29 tags exactos en 28 idiomas base; no cubre checo ni ucraniano y no es una fuente de etiquetas narrativas.

La adquisición y entrenamiento se mantienen como componente auxiliar de intención/slots, separado del modelo autoregresivo y de las ocho tareas narrativas. Se movió el staging a `$RUNNER_TEMP/data30-massive-private`, el entrenador comparte la misma raíz privada mediante `AREA2_MASSIVE_PRIVATE_ROOT`, el artefacto publica solo pesos y recibos agregados, y un paso `always()` elimina el texto de origen y el staging incluso si falla un paso anterior.

La ejecución debe comprobar los 29 locales, 28 idiomas base, atribución CC-BY-4.0, particiones train/dev/test y test no usado para optimización. El workflow nuevo duplicado se eliminó para evitar descargas y entrenamientos redundantes. No se declara una nueva ejecución MASSIVE completada hasta que el workflow existente termine.


## Resultado de entrenamiento MASSIVE 1.1 verificado

La ejecución [DATA-30 public MASSIVE 1.1, run 48300998436](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48300998436) terminó con **success** en todos los pasos, incluyendo las pruebas de adquisición, descarga oficial, preparación, entrenamiento neuronal, verificación y publicación del artefacto.

Resultados observados en el recibo:
- 479.109 registros públicos adquiridos.
- 29 locales exactos representados en 28 idiomas base.
- 333.906 ejemplos usados en entrenamiento.
- Licencia CC-BY-4.0 y atribución conservada.
- Exactitud en validación: 42,58 %.
- Exactitud en test reservado: 43,44 %.
- Macro-F1 en test: 39,30 %.
- Test cubrió los 28 idiomas base; el test no se usó para optimización.
- Artefacto del modelo: aproximadamente 4,07 MB; no almacena las utterances originales.

Interpretación: es un entrenamiento real supervisado de un cabezal auxiliar de clasificación de intención, no una prueba de comprensión narrativa. El resultado es experimental y su rendimiento (macro-F1 0,393) requiere mejora antes de cualquier uso de producción. MASSIVE no incluye checo ni ucraniano, por lo que no se contabiliza como cobertura completa de los 30 idiomas.

El workflow existente se está ajustando para que el próximo ciclo utilice staging bajo `RUNNER_TEMP` y borre el texto fuente aun cuando falle la ejecución. La nueva ejecución de validación posterior a ese cambio está pendiente y no se confunde con el run exitoso anterior.
