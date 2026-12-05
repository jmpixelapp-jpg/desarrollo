# Referencias metodológicas para COMPRENSIÓN-30

**Fecha:** 2026-12-05  
**Ámbito:** exclusivamente Área 3 (carpeta 3/)  
**Tipo:** investigación bibliográfica y guía de diseño; no es corpus, dataset, fixture ni evaluación.

## 1. Regla de uso de fuentes externas

Las publicaciones y páginas enumeradas aquí se consultan únicamente como referencias metodológicas para diseñar componentes originales. No se descargan ni incorporan sus textos o datasets al repositorio, no se procesan como corpus y no se utilizan para fixtures, evaluación o entrenamiento. Los ejemplos ejecutables del proyecto deben ser originales y estar identificados como sintéticos cuando corresponda.

La regla vigente del proyecto prevalece: contenido de terceros, aunque sea público, CC0 o de licencia abierta, no se reutiliza como material del producto. La validación lingüística real requiere obras originales creadas para el proyecto y autorización válida de sus autores.

## 2. Hallazgos técnicos de la investigación

### 2.1 Identidad, personajes y referencias

La resolución de correferencia no consiste únicamente en detectar pronombres: exige identificar menciones, agrupar las que apuntan a una misma entidad y tratar las menciones implícitas o nulas cuando la lengua las permite. La tarea multilingüe CRAC 2025 incluye 17 lenguas y destaca diferencias tipológicas, anotaciones heterogéneas y menciones cero.

**Consecuencia de diseño:** COMPRENSIÓN-30 debe mantener menciones, candidatos de identidad, grupos confirmados, referencias ambiguas y evidencia como objetos distintos. No debe convertir una coincidencia nominal o pronominal en identidad confirmada.

Referencia: Novák et al. (2025), *Findings of the Fourth Shared Task on Multilingual Coreference Resolution*.  
https://aclanthology.org/2025.crac-1.9/

### 2.2 Personajes y encuadre narrativo

SemEval-2025 Task 10 separa el encuadre de entidades, la clasificación narrativa y la extracción de justificaciones. El valor metodológico para COMPRENSIÓN-30 es separar la entidad de la función o perspectiva que se le atribuye en un contexto.

**Consecuencia de diseño:** el expediente de un personaje debe diferenciar identidad, rol, relación, acción, perspectiva y afirmación atribuida. Una descripción del narrador y una creencia expresada por otro personaje no deben fusionarse como un único hecho.

Referencia: Piskorski et al. (2025), *SemEval 2025 Task 10: Multilingual Characterization and Extraction of Narratives from Online News*.  
https://aclanthology.org/2025.semeval-1.331/

### 2.3 Coherencia: entidades y relaciones discursivas

La investigación EMNLP 2025 sobre modelado conjunto de entidades y relaciones discursivas señala que evaluar solo continuidad de entidades o solo relaciones discursivas deja fuera información complementaria.

**Consecuencia de diseño:** la coherencia no debe calcularse como una puntuación léxica única. Debe combinar, con trazabilidad, continuidad de entidades, relaciones discursivas, eventos, cronología y vínculos entre capítulos. Los indicadores locales no prueban por sí solos coherencia global.

Referencia: Liu y Strube (2025), *Joint Modeling of Entities and Discourse Relations for Coherence Assessment*.  
https://aclanthology.org/2025.emnlp-main.1113/

### 2.4 Evaluación de discurso y temporalidad

BeDiscovER organiza tareas de comprensión discursiva en cinco áreas: marcadores discursivos, razonamiento temporal, reconocimiento de relaciones discursivas, orden de oraciones y análisis del discurso conversacional. Su análisis informa que los modelos aún tienen dificultades con dependencias largas y fenómenos discursivos sutiles.

**Consecuencia de diseño:** la evaluación de COMPRENSIÓN-30 debe separar fenómenos y longitudes, e incluir dependencias entre capítulos, orden de la historia frente al orden de exposición, diálogo y relaciones discursivas. Un buen resultado en tareas cortas no puede extrapolarse a una obra completa.

Referencia: Li y Carenini (2026), *BeDiscovER: The Benchmark of Discourse Understanding in the Era of Reasoning Language Models*.  
https://aclanthology.org/2026.eacl-long.207/

## 3. Aplicación a las siete capacidades del producto

| Capacidad | Desarrollo y comprobación exigidos |
|---|---|
| Personajes e identidad | Resolver menciones con alternativas; separar alias, homónimos, roles y cambios de estado; conservar evidencia por capítulo. |
| Conocimiento y memoria | Registrar quién conoce qué, cuándo y por qué canal; distinguir conocimiento, creencia, sospecha e inferencia; impedir filtraciones temporales. |
| Referencias y diálogo | Resolver pronombres, elipsis, menciones indirectas, hablante, destinatario, pregunta, respuesta y discurso referido; abstenerse ante ambigüedad. |
| Eventos y cronología | Mantener tiempo de historia y orden de exposición por separado; representar intervalos, simultaneidad, retrospecciones y líneas alternativas. |
| Causalidad y contradicción | Separar causa explícita, condición, motivo, correlación e hipótesis; enlazar cada conflicto con evidencias de ambos extremos. |
| Coherencia global | Integrar expedientes y grafos por obra; revisar interpretaciones ante nuevas revelaciones sin borrar estados previos ni su procedencia. |
| Evaluación lingüística | Medir por cada pareja exacta idioma-variante, fenómeno y longitud; informar not-evaluated cuando falten documentos o gold humano adjudicado. |

## 4. Trabajo simultáneo y contratos de integración

Las líneas pueden desarrollarse en paralelo, pero comparten identificadores estables de proyecto, documento, revisión, personaje, evento, cronología y evidencia.

1. **Identidad y evolución:** expediente longitudinal y comparación de estados entre capítulos.
2. **Memoria y conocimiento:** trayectorias epistemológicas, transmisiones y restricciones temporales.
3. **Referencias y diálogo:** cadenas de referencia, atribución conversacional y alineación con conocimiento.
4. **Eventos y cronología:** grafo de eventos, relaciones temporales y orden de exposición.
5. **Causalidad y consistencia:** enlaces causales con evidencia, contradicciones y propagación de consecuencias.
6. **Integración de obra:** síntesis multidocumento, dependencias entre tramas y revisión retrospectiva de interpretaciones.
7. **Evaluación:** inventario 30/97, aislamiento por variante, gold humano independiente y métricas desglosadas.

Una integración solo se considera ejecutada cuando se invocan los productores y consumidores reales con contratos compatibles. La existencia de adaptadores, tipos o informes no demuestra que los analizadores comprendan el texto.

## 5. Pruebas originales obligatorias

Los fixtures sintéticos originales deben cubrir, al menos:

- Un personaje con alias y cambio de rol, junto a un homónimo que no debe fusionarse.
- Un secreto comunicado en un capítulo y conocido por un personaje solo después de esa comunicación.
- Una referencia pronominal con dos antecedentes posibles, que debe permanecer ambigua.
- Una respuesta vinculada a una pregunta anterior y otra vinculada a una pregunta de otra línea temporal.
- Un evento narrado retrospectivamente cuyo orden de exposición no coincide con el orden de la historia.
- Dos afirmaciones incompatibles con evidencias exactas y perspectivas distintas.
- Una revelación posterior que cambia una hipótesis previa, preservando la interpretación y evidencia anteriores.
- Una consecuencia que depende de una causa no demostrada: el sistema debe abstenerse de afirmar causalidad.

Estas pruebas comprueban contratos y regresiones de software. No cuentan como textos humanos, gold, cobertura lingüística ni resultados empíricos.

## 6. Criterios para declarar progreso

- **Implementado:** código fuente incorporado.
- **Integrado:** productor y consumidor ejecutados conjuntamente.
- **Probado:** pruebas ejecutadas y resultado registrado.
- **Validado lingüísticamente:** evaluación independiente con material original autorizado y gold humano adjudicado en el idioma y variante correspondientes.
- **Completo:** cumplimiento funcional de las siete capacidades, con evidencia reproducible y cobertura aceptada para los 30 idiomas y 97 variantes.

No se debe usar el número de archivos, commits, tests sintéticos o etiquetas catalogadas como sustituto de comprensión narrativa real.

## 7. Referencias bibliográficas

- Novák et al. (2025). https://aclanthology.org/2025.crac-1.9/
- Piskorski et al. (2025). https://aclanthology.org/2025.semeval-1.331/
- Liu y Strube (2025). https://aclanthology.org/2025.emnlp-main.1113/
- Li y Carenini (2026). https://aclanthology.org/2026.eacl-long.207/
