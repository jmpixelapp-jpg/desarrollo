# DATA-241 — Auditoría de integración DATA-30 ↔ RUNTIME-30 neuronal

**Fecha:** 2026-12-07  
**Rama de trabajo:** `work/data241-neural-integration-audit-20261207`  
**Base inspeccionada:** `main` en `c15d765d886903e1259a8e7611b394688d4da00a`  
**Alcance:** auditoría de código y evidencia existente; no modifica ni reemplaza el trabajo de las áreas 1 y 3.

## 1. Resultado ejecutivo

DATA-30 ya dispone de infraestructura sustancial de adquisición, preparación, integridad Unicode, observación lingüística, extracción narrativa y trazabilidad. RUNTIME-30 dispone de un primer modelo neuronal entrenable y un orquestador que combina motor estadístico, neuronal y especialista.

La integración entre ambos todavía necesita un contrato operativo verificable de alimentación de datos y evaluación. Esta ficha no declara que esa integración completa esté terminada.

## 2. Hechos comprobados en el código

### DATA-30 / carpeta 2

Se inspeccionaron el catálogo de objetivos y los módulos/scripts existentes:

- `src/source-corpus-jsonl-ingestion.ts`, `src/source-acquisition-batch.ts`, `src/source-text-units.ts`, `src/source-language-acquisition-profiles.ts` y módulos Unicode/ortográficos.
- Importadores específicos para Wikisource y PleIAs, con manifiestos, allowlists, revisión por obra, límites de descarga y staging privado.
- Scripts de adquisición, preparación, auditoría de corpus propios y externos, deduplicación, métricas por idioma/tag y pruebas asociadas.
- El catálogo `data/source-corpus-intake/target-registry.json` es la fuente autoritativa para los 30 idiomas y 97 tags; los importadores no deben inferir una variante regional a partir del idioma base.

El paquete `2/package.json` no declara actualmente un trainer neuronal. Su responsabilidad principal es producir datos y evidencia lingüística/narrativa trazables. La ejecución neuronal está ubicada en RUNTIME-30 (carpeta 1), por lo que no se debe duplicar el motor en carpeta 2 ni romper el reparto de responsabilidades.

### RUNTIME-30 / carpeta 1

Se inspeccionó `1/src/runtime30-neural-engine.ts` y `1/src/runtime30-multi-engine-orchestrator.ts`.

El modelo neuronal existente implementa:

- embedding de caracteres/código-puntos;
- ventana contextual de 8 code points;
- embeddings de idioma y posición;
- proyección `tanh` y salida `softmax` para predicción del siguiente code point;
- entrenamiento SGD reproducible con semilla, épocas y tasa de aprendizaje;
- control de allowlist de fuentes, hash de manifiesto y prevención de replay de source IDs;
- checkpoint versionado, validación, serialización y parsing.

**Límite arquitectónico:** es un baseline neuronal propio de predicción del siguiente code point. El propio código declara que no es un LLM ni un parser. Por sí solo no demuestra comprensión semántica, razonamiento general, generación de textos extensos ni calidad multilingüe. Estas capacidades requieren tareas, cabezales/arquitecturas adicionales y evaluaciones independientes.

El orquestador ejecuta motores estadístico, neuronal y especialista en paralelo, valida procedencia/evidencia y conserva fallos parciales. No convierte puntuaciones crudas en confianza calibrada.

## 3. Evidencia de entrenamiento ya registrada (no repetir como ejecución de esta rama)

El informe transversal `2/docs/RUNTIME30_EXTERNAL_CORPUS_TRAINING_RUN_2026-12-07.md` registra el workflow 47808268438:

- 134 fuentes adquiridas y validadas; 7 fallos HTTP 504.
- 1.608 documentos; 1.157.268 ejemplos neuronales; vocabulario efectivo 6.120.
- 30/30 idiomas base entrenados.
- 47 tags observados en las fuentes, de los cuales 18 son regionales/variantes; el propio informe dice que las variantes no fueron entrenadas separadamente.
- `independentGoldValidation=false`.
- Los secretos de almacén privado estaban vacíos: el run no restauró ni persistió checkpoints.

Esto constituye evidencia documental de una ejecución real anterior, no una nueva ejecución efectuada durante esta auditoría. No permite declarar entrenamiento independiente de 97 variantes ni comprensión validada.

## 4. Hallazgo de adquisición: DATA-240

`docs/DATA_240_ROMANIAN_TAMIL_PUBLIC_DOMAIN_SOURCE_AUDIT_2026-12-07.md` identifica dos candidatos:

- Rumano: ELTeC-rom. Se necesita fijar commit/release, hash por XML, validar los registros elegibles y separar el dominio público del texto y CC BY 4.0 del marcado TEI.
- Tamil: Project Madurai. Se necesita inventario por obra, evidencia de dominio público individual, conservar encabezados/créditos y preferir Unicode.

Ambos siguen siendo candidatos. No contar sus documentos como adquiridos ni como cobertura hasta completar descarga, manifiesto, hashes, validación Unicode, revisión de derechos y split por documento. No asignar tags regionales sin evidencia independiente.

## 5. Verificación CI observada

El workflow 47817709198 (`Area 2-3 narrative integration`) terminó en `success` sobre el commit `c15d765d886903e1259a8e7611b394688d4da00a`. El job “Verify Folder 2 producers and Folder 3 consumers” terminó correctamente. Los pasos de adquisición DATA-101, DATA-110 y exportación DATA-149 aparecen como `skipped`; por tanto, ese éxito valida la integración ejecutada, no una nueva adquisición de corpus.

No se ejecutó desde esta auditoría `npm test` local de carpeta 2 ni el entrenamiento RUNTIME-30. No atribuir esas pruebas a este commit.

## 6. Trabajo paralelo inmediato

### DATA-30
1. Implementar importadores fuente-específicos para ELTeC-rom y Project Madurai con manifiestos revisados por obra, pins inmutables, hashes y staging privado.
2. Añadir tests de licencia ausente/incorrecta, deriva de revisión, TEI malformado, HTML no Unicode, traversal, UTF-8 inválido, duplicados, texto vacío y asignación regional no sustentada.
3. Ejecutar adquisición acotada, auditoría de calidad, integridad y cobertura por cada uno de los 97 tags.
4. Mantener una cola de intake humano para los tags sin evidencia suficiente; no fabricar obras ni revisiones.

### RUNTIME-30 / motor neuronal
1. Mantener la implementación del trainer y del modelo bajo la responsabilidad de carpeta 1.
2. Diseñar la evolución desde next-codepoint hacia objetivos multitarea (segmentación, predicción léxica/contextual, morfosintaxis y relaciones semánticas), con etiquetas explícitas y evidencia de procedencia.
3. Incorporar validación independiente por idioma y por tag, separación por obra/fuente y métricas por tarea; evitar fuga entre train/dev/test.
4. Configurar y probar el almacén privado cifrado de checkpoints antes de declarar aprendizaje incremental persistente.
5. Entrenar variantes por separado solo cuando exista volumen y evidencia adecuados; informar abstenciones y tags no entrenados.

### Integración DATA-30 ↔ RUNTIME-30
1. Definir adaptador versionado desde los registros de corpus externos elegibles hacia `Runtime30TrainingDocument` (`sourceId`, `languageTag`, `text`) sin perder manifiesto, licencia, revisión, partición ni hash.
2. La allowlist de entrenamiento debe derivarse del manifiesto validado, no de nombres de archivos ni de datos sintéticos.
3. Mantener corpus externos, originales humanos propios, contenido asistido por IA y gold humano en particiones y registros distintos.
4. Publicar reportes agregados sin texto fuente ni datos personales.
5. Ejecutar pruebas de contrato y una evaluación end-to-end reproducible con hashes de manifiesto y checkpoint.

## 7. Criterios de aceptación pendientes

- [ ] Importación real reproducible y con licencia demostrada para cada fuente nueva.
- [ ] Cobertura comprobada por cada uno de los 30 idiomas y 97 tags; no inferida.
- [ ] Alimentación DATA-30 → trainer con contrato versionado y trazabilidad completa.
- [ ] Checkpoint cifrado persistente, restaurable y con prevención de replay.
- [ ] Evaluación gold independiente por idioma/tag y por tarea.
- [ ] Evidencia de comprensión, razonamiento y generación separada de la métrica de predicción de caracteres.
- [ ] Pruebas de regresión, determinismo, privacidad, integridad y límites.

## 8. Límites y política de seguridad

- No descargar ni admitir obras sin una base de derechos documentada para la operación concreta.
- No convertir el permiso general del propietario en una licencia de terceros.
- No publicar corpus privados, textos fuente, identificadores personales ni claves.
- No usar los corpus de prueba DATA-163 para entrenamiento: su alcance sigue limitado a pruebas privadas.
- No modificar ramas de otros colaboradores ni sustituir políticas fuente-específicas por una autorización general.
- Los corpus externos no cuentan como escritos originales propios ni como gold humano.

**Conclusión:** la base DATA-30 y el baseline neuronal RUNTIME-30 existen; la brecha principal es la integración de datos con entrenamiento trazable y evaluación independiente, junto con cobertura regional real. Esta ficha registra la auditoría y el trabajo inmediato; no declara cerrado ninguno de esos gates.
