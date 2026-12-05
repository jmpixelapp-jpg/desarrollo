# Permiso del propietario — uso lícito de material externo en entrenamiento y evaluación

**Decisión vigente:** `OWNER-LICENSED-EXTERNAL-DATA-2026-12-04`  
**Sustituye:** `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03` y cualquier lectura que limite el permiso a consulta de referencia.  
**Ámbito:** Motor Literario, Áreas 1, 2 y 3; objetivo de 30 idiomas.

> **Regla vigente:** el propietario autoriza expresamente buscar, adquirir, descargar, almacenar, procesar y utilizar material externo en entrenamiento y/o evaluación de RUNTIME-30, DATA-30 y COMPRENSIÓN-30, siempre que el acceso sea lícito y la licencia, el dominio público o el permiso del titular cubra cada operación concreta. No limitar el permiso a leer referencias.

Esta autorización interna no sustituye derechos de terceros ni convierte en lícito un uso que la licencia no permita. La revisión de procedencia y licencia es obligatoria por fuente y, cuando corresponda, por obra o archivo individual.

## 1. Usos permitidos cuando la fuente los autoriza

Se permite, según el permiso aplicable:

- consultar, descargar, almacenar y versionar corpus, textos, diccionarios, léxicos, transcripciones, traducciones, anotaciones, datos paralelos y recursos lingüísticos;
- preparar, normalizar y segmentar los datos para las tareas permitidas;
- crear conjuntos separados de entrenamiento, validación y evaluación;
- entrenar, ajustar o calibrar componentes/modelos del proyecto;
- evaluar componentes y registrar métricas, errores, límites y cobertura;
- mantener los datos y derivados permitidos en el repositorio o almacenamiento de trabajo, respetando las condiciones de atribución, licencia, privacidad y redistribución.

La autorización cubre tanto entrenamiento como evaluación; no obliga a usar una fuente para ambos. Cada fuente tendrá una matriz explícita de usos permitidos.

## 2. Revisión obligatoria por fuente

Antes de importar o procesar:

1. Identificar autor, titular, proveedor, título, URL, versión o commit, fecha de consulta y archivos exactos.
2. Registrar licencia y versión, enlace al texto legal, restricciones y atribución exigida.
3. Separar licencia del dataset, licencia de anotaciones y derechos de las obras/textos subyacentes. Una licencia de dataset no necesariamente relicencia obras de terceros.
4. Comprobar jurisdicción de uso y derechos por elemento cuando la colección contenga obras heterogéneas.
5. Determinar por separado si están permitidos: acceso, descarga, almacenamiento, transformación, entrenamiento, evaluación, publicación y redistribución.
6. Si la licencia es ambigua, contradictoria, no cubre el uso previsto o requiere una autorización no obtenida, poner esa fuente/operación en cuarentena y continuar con otra fuente válida.

### Reglas conservadoras por licencia

- **Dominio público:** puede usarse en los territorios donde el estado de dominio público esté comprobado. Revisar por obra/edición; no asumir que toda una colección es de dominio público.
- **CC0:** permite usos amplios; conservar procedencia y atribución cuando sea posible.
- **CC BY 4.0:** permite compartir y adaptar con atribución, enlace a licencia e indicación de cambios. Mantener atribución en los artefactos y documentación.
- **CC BY-SA:** requiere analizar las obligaciones de compartir adaptaciones bajo la misma licencia y la compatibilidad del artefacto resultante antes de incorporarlo.
- **CC BY-NC:** solo usar cuando el proyecto y el uso concreto sean no comerciales y esa condición esté verificada. Si el estatus comercial del proyecto no está claro, no incorporar.
- **CC BY-ND:** no usar para adaptaciones ni transformaciones que la licencia prohíba; no asumir que entrenamiento o procesamiento está autorizado.
- **Licencia ausente, términos de servicio restrictivos o derechos inciertos:** no descargar ni procesar para entrenamiento/evaluación hasta resolverlo.

No eludir paywalls, autenticación, límites de API, medidas técnicas ni restricciones de acceso. No adquirir datos personales o sensibles innecesarios; aplicar minimización y reglas de privacidad/consentimiento.

## 3. Separación, trazabilidad y calidad

Cada fuente incorporada debe tener un manifiesto con:

- `datasetId`, proveedor/autor, título, URL, versión/commit y fecha de adquisición;
- licencia exacta y URL, atribución, restricciones y jurisdicciones revisadas;
- rutas/IDs de archivos, hashes calculados sobre bytes almacenados y conteos;
- usos autorizados por separado: `training`, `validation`, `evaluation`, `redistribution`;
- idiomas, variantes, tareas, capas de anotación y estado de auditoría;
- transformaciones realizadas, versión del importador y split asignado.

No mezclar contadores ni etiquetas de procedencia:

- datos externos licenciados;
- datos originales sintéticos del proyecto;
- datos humanos recopilados por el proyecto con consentimiento;
- anotaciones humanas de terceros;
- datos revisados/adjudicados y datos gold.

No presentar un corpus externo como creado por el proyecto. No presentar anotaciones de terceros como validación humana propia. Evitar contaminación entre entrenamiento, validación y evaluación; mantener los splits reproducibles y documentar el criterio de separación.

## 4. Aplicación a las tres áreas

| Área | Trabajo simultáneo permitido |
|---|---|
| **1 — RUNTIME-30** | Usar recursos licenciados para probar cobertura, segmentación, normalización y comportamiento por idioma; desarrollar runtime y perfiles propios. |
| **2 — DATA-30** | Producir datos originales propios y adquirir/organizar datos externos licenciados; mantener manifiestos y splits separados. |
| **3 — COMPRENSIÓN-30** | Usar corpus y anotaciones licenciados para entrenar/evaluar entidades, correferencia, acontecimientos, causalidad, diálogos, personajes y comprensión contextual; mantener evidencia y métricas por tarea/idioma. |

Las tres áreas avanzan simultáneamente. Los gates de cada área regulan la validez de las declaraciones de cobertura o cierre, pero no detienen el desarrollo independiente de las demás.

## 5. Fuentes revisadas y decisiones

### LitBank

- Repositorio: https://github.com/dbamman/litbank
- Revisión fijada para la muestra incorporada: `3e50db0ffc033d7ccbb94f4d88f6b99210328ed8`.
- Licencia declarada del dataset: CC BY 4.0 — https://creativecommons.org/licenses/by/4.0/
- Capas: entidades literarias, eventos, correferencia y atribución de citas/diálogo.
- Alcance publicado: aproximadamente 210.532 tokens anotados, 100 obras en inglés.
- Uso autorizado en el proyecto: evaluación y, tras adaptar explícitamente las etiquetas a las tareas internas, entrenamiento/validación según CC BY 4.0 y los derechos de cada texto fuente.
- La muestra incorporada en `3/data/external-litbank/alice/` está atribuida en su README. No representa 30 idiomas.
- Obra de la muestra: Lewis Carroll, *Alice's Adventures in Wonderland* (1865). Para Brasil, la regla general del art. 41 de la Lei 9.610/1998 fija 70 años desde el 1 de enero siguiente al fallecimiento del autor; Carroll falleció en 1898, por lo que la obra original está fuera del plazo patrimonial brasileño. La licencia de anotaciones LitBank se mantiene separada.

### GLUCOSE

- Repositorio: https://github.com/ElementalCognition/glucose
- Licencia declarada: CC BY-NC 4.0.
- Aporta explicaciones causales y conocimiento de sentido común contextualizado en narrativas.
- Estado: pendiente de verificar compatibilidad no comercial del proyecto y el uso concreto. No incorporarlo hasta esa verificación.

## 6. Pipelines antiguos y controles

Los antiguos comandos genéricos que no aceptan ni validan un manifiesto de licencia pueden seguir bloqueados hasta que se adapten. Ese bloqueo es técnico y específico del pipeline; **no revoca ni restringe la autorización del propietario para usar fuentes externas lícitas**.

No se permite saltarse un control de licencia. Los nuevos importadores deben validar manifiesto, licencia, procedencia y hashes antes de habilitar entrenamiento/evaluación. Los datos de una fuente no autorizada permanecen en cuarentena.

## 7. Instrucción permanente al agente

El permiso general para uso lícito en entrenamiento y evaluación ya está otorgado; no volver a pedirlo. No obstante, verificar cada fuente y operación. Buscar alternativas cuando una licencia no permita el uso previsto. Documentar en cada sesión avances concretos en código/datos/pruebas, métricas observadas, limitaciones y próximos pasos.


### StorySparkQA — muestra de comprensión narrativa contextual

- Repositorio: https://github.com/neuhai/StorySparkQA
- Revisión fijada: `ad161e9cd2ecc1a926adc144ce39a5416996aea9`.
- Licencia del dataset/anotaciones: MIT, copyright 2024 Jiaju Chen; conservar el archivo LICENSE y el aviso de copyright.
- Muestra incorporada: `2/data/external-storysparkqa/peter-rabbit.csv`, 19 pares QA, 9 secciones, 19 conceptos y 5 tipos de relación.
- Obra subyacente: *The Tale of Peter Rabbit*, Beatrix Potter (1866–1943), primera publicación 1902, Project Gutenberg eBook #14304. La obra original en inglés está revisada como dominio público en Brasil desde 2014-01-01 bajo art. 41 de la Lei 9.610/1998 y en EE. UU. según la ficha de Project Gutenberg. La revisión no cubre ilustraciones, otras ediciones ni traducciones.
- Usos: entrenamiento/evaluación permitidos para las anotaciones MIT y la obra subyacente en los territorios revisados. En esta etapa se usa como benchmark de evaluación; no se ha ejecutado entrenamiento ni se han evaluado predicciones del modelo.
- El repositorio StorySparkQA declara 5.868 pares expertos y 278 cuentos derivados de FairytaleQA/Project Gutenberg; solo se incorporó este archivo de una obra. No importar el resto sin revisión por obra y edición.
- Limitaciones: los mantenedores describen las QA como expert-authored, pero la adjudicación independiente del proyecto está pendiente. Un concepto aparece en forma canónica y no como superficie literal en una sección; el auditor conserva esa discrepancia en vez de rechazarla.

 
## 8. Reafirmación de vigencia y resolución de conflicto (5 de diciembre de 2026)

La decisión vigente sigue siendo `OWNER-LICENSED-EXTERNAL-DATA-2026-12-04`. Sustituye explícitamente `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03`; cualquier copia histórica, automatización o guard genérico que todavía cite la política anterior debe actualizarse o seguir bloqueando solo su propio entrypoint no revisado, sin convertirlo en una prohibición global del permiso del propietario.

Esta reafirmación **no autoriza por sí sola una fuente ni un pipeline**. Cada operación concreta continúa requiriendo acceso lícito, licencia/dominio público/permiso suficiente, atribución, procedencia, privacidad, manifiesto, hashes, separación de splits y revisión por obra/edición/transcripción/anotación cuando aplique. Los entrypoints sin esos controles deben permanecer bloqueados hasta ser adaptados.


## DATA-184 — traslado a rama v4 basada en main (5 de diciembre de 2026)

- Rama actual de implementación: `data30/czech-private-acquisition-and-licensed-source-guards-v4`, creada desde la punta de `main` para conservar los seis commits concurrentes más recientes.
- PR final prevista: #347; la PR #346 corresponde a la rama v3 divergente y no debe fusionarse.
- Cambios trasladados en un commit coherente: catálogo de la fuente checa, test Unicode, workflows DATA-163 y 2→3, revisión de política licenciada y guards por fuente.
- La adquisición previa DATA-163 #47460633519 confirmó el recorrido técnico inicial de `cs-babicka-1924-pd-cc0` (477.114 bytes, 424.530 puntos/unidades, 1 documento completo, 0 parciales/omisiones, SHA-256 y evidencia CC0 coincidentes, 52 advertencias, cleanup success). **Esa ejecución pertenece a la rama inicial, no valida v4.**
- Estado de v4: revalidación DATA-163 y Área 2→3 pendientes de CI sobre su commit final. No elevar el estado hasta comprobar ambos.
- El tag probado es solo `cs`; `cs-CZ` no está acreditado. La muestra sigue test-only privada, fuera del corpus author-owned, training, gold, runtime, producto y redistribución.
- La política vigente es `OWNER-LICENSED-EXTERNAL-DATA-2026-12-04`; Tatoeba solo queda permitido por su adaptador con licencias individuales CC0/CC BY 2.0 FR. Common Voice, Wikisource, CLDR, UD y otros entrypoints sin adaptador/manifiesto propio permanecen bloqueados.
- No cambia G-DATA-30/G-EXTRACT-30 ni se habilita COMPRENSIÓN-30.
