# DATA-211 — preparación y preflight del entrenamiento real del motor multitarea

**Fecha:** 2026-12-06  
**Alcance:** exclusivamente DATA-30 (`2/`). No modificar RUNTIME-30 (`1/`) ni COMPRENSIÓN-30 (`3/`).  
**Estado:** preparación e inventario realizados; entrenamiento lingüístico real BLOQUEADO por requisitos de datos/objetivos aún no satisfechos. No se lanzó un entrenamiento con datos sintéticos ni se generó un checkpoint que pudiera confundirse con aprendizaje real.

## 1. Motor que se pretende entrenar

Motor: `scripts/data30-multitask-neural-engine.mjs`, versión experimental `0.1.0`.

Las nueve tareas que deben aprender coordinadamente, compartiendo embeddings, codificador y decodificador, son:

1. reconocimiento lingüístico;
2. morfología;
3. sintaxis;
4. semántica;
5. contexto;
6. comprensión;
7. generación;
8. traducción;
9. variantes regionales.

El motor actual usa ejemplos supervisados `inputText/targetText`, valida tags exactos contra el catálogo 30/97 y ejecuta un calendario round-robin. No implementa todavía un objetivo autosupervisado de modelado de lenguaje que permita convertir texto bruto en entrenamiento válido sin etiquetas.

## 2. Inventario de datos disponible

### Corpus propio de escritos originales

El registro `data/original-written-corpus-30/registry.json` declara 1.940 escritos únicos: 30 idiomas base, 67 tags regionales y 97 tags en total, con 20 escritos por tag.

Clasificación obligatoria conservada:
- contenido original del proyecto asistido por IA;
- no es escritura humana;
- no es gold;
- no contiene material de terceros;
- no es elegible para intake de producto.

**Uso admisible en la preparación:** candidato para una futura etapa de auto-supervisión de texto, siempre que primero se implemente y valide ese objetivo, se mantengan particiones por documento y fuente y no se use como evaluación independiente. El registro no contiene etiquetas gold para las nueve tareas.

### Piloto asistido por IA

`data/assistant-generated-corpus-pilot/` declara expresamente que es QA mecánico, no corpus humano, no gold y no apto para intake productivo. No usarlo como evidencia de competencia lingüística ni como sustituto de datos supervisados.

### Fuentes externas autorizadas

- **Mozilla Common Voice v27.0:** el registro autoriza texto de frases CC0-1.0 solamente, excluyendo audio e identificadores/metadatos de hablantes. La descarga desde Mozilla Data Collective requiere que el propietario complete el acceso correspondiente, acepte los términos aplicables y configure de forma segura la credencial. No se ha descargado ni importado ningún paquete en esta ejecución. No solicitar ni almacenar claves en el repositorio.
- **Wikisource:** solo se admite cada obra tras revisión individual de derechos, jurisdicción, edición, revisión de MediaWiki, licencia de transcripción y tag exacto; las variantes regionales necesitan revisión específica por obra. No hay manifiestos de obras aprobadas entregados para iniciar una importación real.
- **PleIAs Common Corpus:** la adquisición de texto completo continúa bloqueada por el límite de lectura de grupos Parquet documentado en el registro. La inspección de metadatos/footer no equivale a adquirir texto. No eludir el límite.

## 3. Por qué no se inició entrenamiento real

No se dispone todavía de un conjunto JSONL de entrenamiento multitarea que cumpla simultáneamente:
- ejemplos legítimos para las nueve tareas;
- procedencia y licencia verificables por registro;
- tags de origen y destino exactos del catálogo;
- separación de entrenamiento/validación/prueba por documento y fuente;
- anotaciones fiables para morfología, sintaxis, semántica, contexto, comprensión, traducción y variantes;
- política de privacidad y filtrado aplicable;
- cobertura documentada sin inferir variantes desde tags base.

Los escritos propios disponibles no contienen las etiquetas supervisadas necesarias. Convertirlos mecánicamente en nueve tareas copiando el texto como objetivo sería una prueba de reconstrucción, no demostraría comprensión, traducción ni dominio de variantes. Tampoco sería válido llamar entrenamiento lingüístico real a una ejecución sobre fixtures sintéticos.

## 4. Puertas de salida obligatorias

### DATA-211A — datos y trazabilidad
- Crear manifiesto por ejemplo con dataset/source ID, registro/obra, URL, licencia, versión/revisión, idioma/tag exacto, SHA-256, partición, clasificación de autoría y fecha de adquisición.
- Rechazar datos sin procedencia/licencia, tags inferidos, duplicados entre particiones y datos fuera de alcance.
- Mantener corpus y checkpoints en workspace privado, nunca en Git.

### DATA-211B — auto-supervisión y objetivos
- Implementar modelado autoregresivo de texto bruto para preentrenamiento, sin presentar ese objetivo como comprensión.
- Diseñar objetivos separados y medibles para reconocimiento, morfología, sintaxis, semántica, contexto, comprensión, generación, traducción y variantes.
- Permitir compartir parámetros, pero conservar pérdidas, pesos, contadores y métricas independientes por tarea.
- Añadir batching, clipping de gradiente, límites de memoria, checkpoints reanudables, semillas y registro de configuración.
- Evitar que tareas con más ejemplos dominen el ciclo; documentar muestreo y ponderación.

### DATA-211C — evaluación
- Particionar por documento/fuente antes de generar ejemplos derivados, evitando fuga entre entrenamiento y prueba.
- Evaluar por tarea, idioma base y tag regional exacto.
- Mantener conjuntos de evaluación independientes y etiquetados por su procedencia/calidad.
- Informar tamaño de muestra, métricas, errores, límites e intervalos; no inferir competencia a partir de pérdida de entrenamiento.

### DATA-211D — lanzamiento
El lanzamiento real solo se habilita cuando:
1. el preflight de procedencia/licencias aprueba todos los registros;
2. están disponibles los objetivos necesarios para las nueve tareas;
3. train/validation/test no presentan fuga;
4. las nueve tareas tienen datos suficientes y medibles;
5. pruebas, build y evaluación previa están aprobados.

La primera ejecución será una corrida controlada y reproducible. Se conservarán en privado checkpoint, hashes, configuración, logs y métricas. El entrenamiento completo se ampliará únicamente tras revisar estabilidad y resultados.

## 5. Estado verificable en esta fecha

- Motor multitarea experimental implementado en PR #395.
- Build/type-check de DATA-30: success en el workflow observado.
- Job de suite/integración cruzada: seguía en ejecución al redactar esta ficha; no declarar CI global completa hasta que el workflow termine.
- Corpus externo descargado/importado para esta corrida: **ninguno**.
- Entrenamiento neuronal con corpus real: **no iniciado**.
- Checkpoint lingüístico real producido: **ninguno**.
- Competencia demostrada en 30 idiomas/97 tags: **ninguna afirmación**.

## 6. Próximo trabajo

1. Completar la implementación de auto-supervisión y preflight de procedencia en DATA-30.
2. Preparar Common Voice con acceso del propietario y manifiestos por locale, sin incluir audio ni metadatos de hablantes.
3. Preparar el intake Wikisource únicamente con obras individualmente revisadas.
4. Crear anotaciones supervisadas trazables para las ocho capacidades no cubiertas por el modelado de texto bruto.
5. Ejecutar validación independiente, luego una primera corrida controlada de las nueve tareas en el mismo ciclo compartido.

**Regla:** no sustituir ningún bloqueo de datos/licencias/anotaciones con datos inventados, no llamar gold a material asistido por IA y no afirmar que el motor fue entrenado hasta que exista un registro reproducible de una corrida real.


## Actualización de adquisiciones externas — 2026-12-06

La afirmación de la sección 5 “ninguno” se refiere al lote histórico/run descrito en esa sección. Después se realizó una nueva tanda de adquisición externa en la rama fix/data30-source-intake-20261206:
- Tatoeba CC0: 86.963 oraciones, 20/30 idiomas base.
- Wikidata Lexemes CC0: 10.568/345/666 ejemplos train/dev/test, 30/30 base para morfología.
- Wikidata estructurado CC0: 870 relaciones, 29/30 base.
- UN Parallel Corpus v1.0: 60.000 ejemplos source-annotated de traducción a partir de 2.000 alineaciones muestreadas, 30 direcciones y seis idiomas oficiales.
- Wikidata exact BCP-47, PD Text Corpus y Midvash continuaban en ejecución al último control.

Bitácora: [DATA30_EXTERNAL_ACQUISITIONS_PROGRESS_2026-12-06.md](DATA30_EXTERNAL_ACQUISITIONS_PROGRESS_2026-12-06.md). La nueva adquisición no valida nueve capacidades: no se ha confirmado un entrenamiento mixto, ni checkpoint ni evaluación. El preentrenamiento conjunto permanece en espera de fuentes [47723327295](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47723327295).
