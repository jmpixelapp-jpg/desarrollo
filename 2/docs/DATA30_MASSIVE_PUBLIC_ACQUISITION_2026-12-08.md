# DATA-30 — adquisición pública MASSIVE 1.1 (Área 2)

**Estado:** importador implementado; adquisición real pendiente de ejecutar en Actions.  
**Acceso:** público, sin API key, secretos, login ni credenciales.  
**Destino:** workspace efímero privado del runner; nunca se versionan los textos ni anotaciones.

## Corrección operativa

Common Voice v27 queda fuera de la ruta crítica de adquisición: su catálogo puede consultarse públicamente, pero su descarga actual requiere MDC y términos de acceso. DATA-30 no dependerá de esa clave. Se priorizan fuentes de descarga pública directa, como Tatoeba CC0 y MASSIVE 1.1, y adquisición directa desde APIs públicas de Wikisource.

## MASSIVE 1.1: fuente y alcance

- Archivo oficial: https://amazon-massive-nlu-dataset.s3.amazonaws.com/amazon-massive-dataset-1.1.tar.gz
- Repositorio original: https://github.com/alexa/massive
- Dataset y esquema: https://huggingface.co/datasets/AmazonScience/massive
- Licencia declarada por el publicador: CC BY 4.0; se conserva atribución de Amazon y cita de FitzGerald et al. (ACL 2023).
- Acceso de descarga: HTTPS público; no usa API key ni login.
- 29 tags exactos del catálogo 30/97; representan 28 idiomas base. MASSIVE no tiene tag exacto para checo ni ucraniano.
- Etiquetas reales incluidas: `intent`, `scenario`, `annot_utt` y `slot_method`.
- Se conservan train/dev/test como train/validation/test. No se mezclan particiones.
- Se excluyen `worker_id` y `judgments`; no se importan identificadores de anotadores.
- El corpus solo se admite para clasificación de intención/escenario y anotación de slots. No es supervisión de character, memory, event, dialogue, reference, temporal, causal o coherence.

## Implementación en Área 2

- `scripts/acquire-massive-1.1-auxiliary.mjs`: descarga la release oficial, calcula SHA-256, valida el origen HTTPS y el contenido de licencia del archivo, inspecciona entradas tar, extrae solo 29 JSONL exactos y normaliza etiquetas.
- `data/external-training-sources/registry.json`: registra origen, release, atribución, tags, campos incluidos/excluidos y límites de uso.
- `tests/acquire-massive-1.1-auxiliary.test.mjs`: valida mapeo exacto 29/28, preservación de etiquetas/particiones y exclusión de identificadores.
- `.github/workflows/area2-massive-1.1-public-acquisition.yml`: workflow manual público, sin secretos; ejecuta adquisición en runner efímero y publica solo el informe agregado.
- `package.json`: comandos `acquire:massive-1.1` y `test:massive-1.1`.

## Protección de datos y trazabilidad

El texto de las utterances y anotaciones permanece solo en `.private-training-corpus/massive-1.1/` del runner. El artefacto de Actions contiene únicamente conteos agregados, SHA-256 del archivo fuente, locales y particiones. No se publica JSONL, texto, worker IDs ni juicios por anotador. El checksum se calcula de nuevo en cada descarga y queda en el informe.

## Estado de entrenamiento

La adquisición y preparación están implementadas, pero todavía no se afirma que MASSIVE haya sido descargado ni entrenado. El primer run debe demostrar número de registros real por tag y partición, hash del archivo, bytes preparados y éxito del control de privacidad. Después se integra la supervisión de intención/slots en el entrenador auxiliar; no se debe etiquetar con estos datos el motor narrativo de ocho tareas.

## DATA-148: revisión asistida por IA

La revisión de obras de Wikisource será realizada por el asistente con evidencia por obra, no se exigirá un revisor humano inexistente. Cada decisión deberá quedar marcada explícitamente como `assistant-ai-reviewed`, con URL de evidencia, jurisdicción, fecha, razonamiento y nivel de confianza. Esto no se presentará como revisión humana independiente ni como dictamen jurídico. Se admitirán únicamente obras cuya situación de dominio público/licencia pueda fundamentarse con evidencia concreta; casos ambiguos se mantienen en cuarentena. Para las 97 variantes se exigirá evidencia regional explícita; no se inferirá una variante a partir del idioma base.

## Próximos pasos

1. Ejecutar el workflow manual MASSIVE 1.1 y comprobar el informe real.
2. Integrar la supervisión auxiliar de intención/slots sin mezclarla con las ocho tareas narrativas.
3. Adaptar el importador Wikisource para admitir revisiones asistidas por IA, con evidencia por obra y separación clara de incertidumbre.
4. Preparar lotes por idioma base primero; medir tags regionales solo con evidencia exacta.
5. Continuar la adquisición Tatoeba CC0 y otras fuentes públicas directas sin credenciales.


## Resultado de adquisición real — 2026-12-08

**Workflow:** https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47988652508  
**Resultado:** SUCCESS. Se descargó el archivo oficial desde S3 público, se validó la licencia incluida, se prepararon las 29 ediciones exactas y se publicó solo el informe agregado.

- Archivo fuente: 40.251.390 bytes.
- SHA-256: `4cba5faa11c71437928e17cb1b9b3d8b8e727e7ea363a3a9a8045e19c0491577`.
- Registros reales preparados: **479.109**.
- Idiomas base representados: **28 de 30**.
- Tags exactos representados: **29 de 97**.
- Registros por tag: 16.521 en cada una de las 29 ediciones.
- Particiones preservadas: train 333.906; validation 58.957; test 86.246.
- 60 clases de intención observadas.
- 18 escenarios observados.
- Los datos de anotación de slots se conservaron en staging privado; `worker_id` y `judgments` se excluyeron.
- El archivo preparado quedó en el runner efímero y fue eliminado al terminar el job. No se publicó texto ni JSONL.
- Artefacto agregado: `data30-massive-1.1-aggregate-report` (1.931 bytes).

El resultado demuestra adquisición/preparación real y cobertura exacta de 29 tags del conjunto. **No demuestra entrenamiento neuronal ni comprensión narrativa**: MASSIVE solo aporta supervisión de intención, escenario y slots. El split test queda separado para evaluación futura y no debe utilizarse para ajustar el entrenamiento.


## Otra adquisición pública sin credenciales: Tatoeba CC0

El workflow [47988351690](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47988351690) finalizó **SUCCESS** durante la validación de la rama. Se usa exclusivamente la exportación oficial `sentences_CC0.csv`; no se sustituye por el archivo general CC BY. La ejecución produce un perfil estadístico auxiliar y un informe agregado; el texto bruto permanece fuera de Git.

Métricas verificadas del snapshot 2026-12-08:
- 86.954 frases aceptadas, 475.361 registros rechazados, 0 duplicados.
- 20 idiomas base representados, 10 ausentes.
- 0 variantes regionales exactas demostradas.
- 5 perfiles alcanzaron el umbral provisional; 15 perfiles quedaron con volumen insuficiente.
- Holdout de identificación de idioma: 8.651 casos; 8.509 correctos; accuracy 0,983586. Es un baseline de identificación superficial de idioma, no comprensión ni entrenamiento neuronal.

Tatoeba CC0 y MASSIVE se mantienen como fuentes auxiliares distintas: Tatoeba aporta frases sin etiquetas narrativas; MASSIVE aporta etiquetas de intención/slots/escenario.


## Entrenamiento neuronal auxiliar: primera medición y corrección

La primera ejecución de la cabeza neuronal MLP con 333.906 ejemplos reales terminó correctamente, pero la evaluación no fue suficiente para considerarla utilizable:
- validation: accuracy 0,3292; macro-F1 0,2050 (58.957 ejemplos).
- test reservado: accuracy 0,3335; macro-F1 0,2087 (86.246 ejemplos).

**Diagnóstico:** la vectorización inicial tomaba los primeros 16 n-gramas distintos y representaba principalmente el prefijo de cada utterance, ignorando buena parte de las frases. No se promueve ese checkpoint como modelo válido.

**Corrección implementada:** ahora la extracción cuenta n-gramas a lo largo de toda la utterance, selecciona las características más frecuentes, usa 24 características, embedding de 24 dimensiones y capa oculta de 48 neuronas. Se amplía a tres épocas con selección/early stopping únicamente sobre validation; test permanece reservado y se evalúa una sola vez después de seleccionar el checkpoint. La nueva versión se identifica como `data30-massive-intent-mlp-2`.

La siguiente ejecución debe demostrar una mejora real en validation y test. Si no mejora, se mantiene como experimento fallido y se continúa ajustando sin promocionarlo. El modelo sigue limitado a clasificación auxiliar de intención; no es COMPRENSIÓN-30.


## Reentrenamiento verificado en el HEAD 2b2f093 — 2026-12-08

**Ejecución:** [GitHub Actions #47991541328](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47991541328)  
**Commit:** `2b2f093228da58a98f4111bfbc7e9501c0af4141`  
**Resultado del job:** SUCCESS. Se ejecutaron, en el mismo runner efímero, descarga pública, preparación, entrenamiento neuronal y verificación del artefacto privado.

Resultados comprobados en los logs del job:

- Registros MASSIVE adquiridos: **479.109**, 29 locales exactos y 28 idiomas base.
- JSONL preparado en staging privado: **355.117.899 bytes**.
- SHA-256 del archivo oficial: `4cba5faa11c71437928e17cb1b9b3d8b8e727e7ea363a3a9a8045e19c0491577`.
- Ejemplos de entrenamiento: **333.906**; validation: **58.957**; test reservado: **86.246**.
- Modelo generado: `data30-massive-intent-mlp-2`, artefacto de **4.074.458 bytes**.
- Validation accuracy: **0,356429**.
- Test accuracy: **0,362672**; test macro-F1: **0,298805**.
- Baseline de clase mayoritaria en test: accuracy **0,070276**, macro-F1 **0,002226**.
- La verificación confirmó que test no se usó para optimización, que el modelo y el informe coinciden con las particiones, y que el modelo no almacena utterances ni identificadores de trabajadores.

**Comparación con la primera ejecución:** test accuracy pasó de 0,3335 a 0,3627 y macro-F1 de 0,2087 a 0,2988. La mejora es medible frente al experimento anterior y frente al baseline mayoritario; aun así, el modelo se mantiene como clasificador auxiliar experimental de intención, no como modelo narrativo ni prueba de comprensión. No se entrenó la cabeza de slots ni las ocho tareas narrativas.

**Cobertura y límites:** 29/97 tags exactos es cobertura de la fuente MASSIVE, no cobertura completa de las 97 variantes. Dos idiomas base (checo y ucraniano) no están representados por MASSIVE. No se infieren sus datos desde otros locales. Tatoeba CC0 sigue siendo una fuente auxiliar separada y sus 20 idiomas base / cero variantes regionales exactas no se suman como cobertura supervisada de intención.

**Siguiente trabajo:** mejorar el clasificador auxiliar sin consultar test durante el ajuste; medir matriz de confusión y rendimiento por locale/clase; adquirir fuentes PD/CC0 con etiquetas y cobertura complementarias para los idiomas ausentes o débiles; mantener la supervisión de intención separada de la supervisión narrativa. En paralelo, continuar el contrato de alimentación narrativa solo con etiquetas respaldadas por evidencia verificable. Los textos externos y el modelo permanecen en staging/artefactos privados del runner; no versionar el corpus ni los datos de entrenamiento.


## Reentrenamiento neuronal v4 verificado — 2026-12-08

**Run:** https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47993190383 — SUCCESS. **Artefacto:** https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47993190383/artifacts/16137128087.

- MASSIVE 1.1 descargado desde el S3 oficial público, sin API key ni credenciales; 479.109 registros, 29 tags exactos y 28 idiomas base.
- Particiones preservadas: 333.906 train, 58.957 validation y 86.246 test.
- Modelo propio `data30-massive-intent-mlp-4`, 10 épocas, mejor checkpoint en época 10. Test no intervino en selección ni calibración.
- Validation accuracy: 0,425751; test accuracy: 0,434385; test macro-F1: 0,393017.
- Baseline de clase mayoritaria en test: accuracy 0,070276; macro-F1 0,002226.
- Checkpoint: 4.068.506 bytes; SHA-256 `cf3e3764d55126cc357219aa7de04853b30269d9b458f3218d520951d163f22c`.
- Artefacto de Actions: 1.834.077 bytes; SHA-256 `204c28b3d5d5e192ed4ff0e53eae8891c1787705bdb47f18490c0f2c64394e97`.
- Texto de utterances y anotaciones solo en staging privado efímero; el artefacto contiene informe agregado, modelo propio y atribución CC BY 4.0. No conserva worker IDs ni juicios por anotador.

**Alcance:** clasificador auxiliar de intención. No entrena las ocho tareas narrativas ni prueba comprensión de obras. La cobertura MASSIVE no incluye checo ni ucraniano; sus 29 tags no equivalen a 97 variantes regionales. Siguiente mejora de evaluación: publicar métricas desglosadas por locale y clase sin exponer ejemplos fuente, y adquirir corpus narrativos con derechos revisados para ampliar el feed de ocho tareas.
