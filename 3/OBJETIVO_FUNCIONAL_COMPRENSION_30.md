# COMPRENSIÓN-30 — mandato funcional, alcance y criterios de aceptación

**Estado:** objetivo normativo obligatorio de producto y desarrollo; no equivale a capacidad ya terminada.  
**Fecha de incorporación:** 2026-12-05.  
**Área propietaria:** carpeta `3/` — COMPRENSIÓN-30.  
**Áreas colaboradoras:** `1/` RUNTIME-30 y `2/` DATA-30, con trabajo simultáneo.

## 1. Mandato inequívoco

El propósito central de COMPRENSIÓN-30 es que el motor **interprete y razone sobre escritos completos**, no que se limite a detectar palabras, etiquetar fragmentos, validar estructuras o acumular analizadores aislados.

Toda implementación, planificación, revisión y priorización de la carpeta `3/` debe contribuir de forma demostrable a estas siete capacidades:

1. **Personajes y evolución:** identificar personajes y sus distintas denominaciones; reconstruir identidad, roles, relaciones, objetivos, motivaciones, decisiones, cambios de estado y evolución a través de escenas, capítulos y documentos. Distinguir lo que el narrador afirma, lo que otro personaje cree y lo que la evidencia permite sostener.
2. **Conocimiento de cada personaje y su momento de adquisición:** mantener qué información conoce, desconoce, sospecha o cree cada personaje; cuándo y por qué vía pudo adquirirla; quién se la comunicó, qué vio o dedujo; y cómo cambia ese estado. No atribuir conocimiento antes de una evidencia compatible ni confundir la verdad narrativa con la creencia de un personaje.
3. **Referencias y diálogos directos e indirectos:** resolver nombres, alias, pronombres, referencias descriptivas, elipsis y alusiones a entidades, hechos u objetos; atribuir hablantes, destinatarios y turnos; interpretar preguntas, respuestas, discurso referido e indirecto, implicaturas y contexto conversacional. Mantener alternativas cuando la evidencia no permita decidir.
4. **Acontecimientos y cronologías:** reconstruir acontecimientos, participantes, estados previos y posteriores, orden temporal, simultaneidad, duración, retrospecciones, anticipaciones y cronologías alternativas. Diferenciar orden de exposición, tiempo del relato y tiempo de la historia.
5. **Causalidad, contradicciones y consecuencias:** razonar sobre causas, condiciones, motivos, medios, resultados y consecuencias; separar causalidad explícita de hipótesis; detectar contradicciones entre afirmaciones, perspectivas, cronologías y estados; explicar qué evidencia entra en conflicto y qué consecuencias narrativas se derivan sin inventar enlaces.
6. **Coherencia global de escritos completos y capítulos:** integrar señales locales en una interpretación persistente a nivel de obra/proyecto; conectar capítulos, escenas, tramas y subtramas; conservar identidades, estados, conocimiento, referencias, cronologías, cabos abiertos y cambios retrospectivos; revisar cómo una revelación posterior modifica interpretaciones previas sin borrar la evidencia histórica.
7. **Validación independiente multilingüe:** demostrar las capacidades anteriores con evaluación independiente por cada uno de los 30 idiomas y las 97 variantes/tags objetivo. Separar resultados por idioma, variante, fenómeno, longitud y tipo de escrito. La cobertura sintética, los perfiles declarados y los tests de código no sustituyen escritos reales admitidos ni anotación humana independiente.

Estas siete capacidades son el criterio rector del producto. La infraestructura, los validadores, los índices, los adaptadores, los detectores y los tests unitarios son medios habilitadores: **no son por sí solos el resultado de COMPRENSIÓN-30**.

## 2. Descomposición de desarrollo obligatoria

El trabajo se organizará en líneas funcionales conectadas, que avanzan en paralelo cuando sus contratos lo permitan:

| Línea | Resultado funcional exigido | Evidencia mínima de implementación |
|---|---|---|
| Modelo de historia y personajes | Expediente longitudinal por personaje, identidad, roles, relaciones, objetivos y cambios | Estado versionado con evidencias por capítulo/escena y pruebas de cambios, alias y homónimos |
| Memoria y conocimiento | Trayectoria epistemológica por personaje e información | Registro de adquisición, fuente/canal, momento narrativo, incertidumbre y pruebas de filtración temporal |
| Referencias y diálogo | Cadenas referenciales y estructura conversacional contextual | Enlaces entre menciones/turnos/preguntas/respuestas, discurso indirecto y abstención ante ambigüedad |
| Eventos y tiempo | Grafo de acontecimientos y cronologías | Participantes, orden temporal, intervalos, flashbacks, simultaneidad y cronologías separadas |
| Causalidad y consistencia | Grafo de relaciones causales, contradicciones y consecuencias | Evidencia de ambos extremos, tipo de relación, explicación y distinción entre correlación e inferencia |
| Integración global | Interpretación coherente acumulada de obra y capítulos | Ejecución multidocumento, actualización por nueva evidencia y conservación de versiones/interpretaciones |
| Evaluación independiente | Medición reproducible por idioma y variante | Gold independiente, adjudicación, particiones sin fuga, métricas por fenómeno y análisis de errores |

No se aceptará como cierre de una línea la mera existencia de un archivo, interfaz, esquema o test que solo compruebe que una función devuelve un resultado. Debe probarse el comportamiento semántico descrito y sus límites.

## 3. Comportamiento de razonamiento requerido

- Cada conclusión debe enlazar evidencia textual exacta y su documento, revisión, capítulo/escena y posición.
- Distinguir hechos narrados, afirmaciones de personajes, creencias, hipótesis del analizador y conclusiones respaldadas.
- Conservar estados `supported`, `candidate`, `ambiguous` o equivalentes; abstenerse cuando falte evidencia.
- No convertir coincidencia temporal en causalidad; no convertir una mención en identidad confirmada; no convertir una sospecha en conocimiento.
- Las conclusiones globales deben poder rastrearse hasta evidencias locales y explicar contradicciones, incertidumbres y cambios de interpretación.
- Una nueva revisión o capítulo no debe reescribir silenciosamente la historia anterior: registrar qué interpretación cambia, por qué y con qué evidencia nueva.
- Nunca modificar automáticamente el manuscrito ni el canon del proyecto.

## 4. Contrato de colaboración de las tres carpetas

- **`1/` RUNTIME-30:** aporta texto canónico, estructura, capítulos/bloques, offsets y metadatos de idioma/variante con trazabilidad. Debe preservar el texto fuente y sus límites; no se le exige resolver la interpretación literaria final.
- **`2/` DATA-30:** aporta candidatos y relaciones narrativas estructuradas —entidades, identidades, acciones, eventos, participantes, relaciones y tiempo— con evidencia, procedencia, estado e incertidumbre. No debe presentar candidatos como verdad confirmada.
- **`3/` COMPRENSIÓN-30:** consume esas entradas y desarrolla la interpretación longitudinal, memoria/conocimiento, diálogo contextual, causalidad, contradicciones, consecuencias, coherencia multidocumento y evaluación.

Las tres áreas trabajan simultáneamente. Una dependencia ausente limita únicamente la integración que la necesita; no detiene el desarrollo independiente. Mientras una entrada upstream no esté disponible, se desarrollan contratos locales, algoritmos, pruebas de regresión y adaptadores con ejemplos originales sintéticos claramente etiquetados. No se declarará integrada una vía que no haya ejecutado el productor y consumidor reales.

## 5. Validación y definición de terminado

La aceptación debe cubrir **cada capacidad y cada idioma/variante objetivo**, no solo contar tests o idiomas registrados.

### 5.1 Evaluación funcional
- Casos de obra completa con varios capítulos, escenas, personajes y referencias recurrentes.
- Casos de conocimiento adquirido, transmitido, deducido, ocultado, olvidado o contradicho.
- Casos de diálogo directo, indirecto, turnos incompletos, preguntas/respuestas y atribución ambigua.
- Casos de orden no lineal, retrospecciones, eventos simultáneos y cronologías alternativas.
- Casos de causalidad explícita, causalidad no demostrada, contradicción y consecuencias.
- Casos de revelación posterior que obligan a revisar una hipótesis anterior conservando trazabilidad.
- Pruebas adversariales de homónimos, pronombres ambiguos, narradores no fiables, información parcial y evidencia incompatible.

### 5.2 Evaluación independiente
- Gold preparado por anotadores competentes en el idioma/variante correspondiente, con dos revisiones independientes y adjudicación de desacuerdos.
- Particiones de desarrollo y prueba separadas por obra/fuente para evitar fuga de pasajes o anotaciones.
- Métricas de precisión, recall, F1, exactitud de enlaces, orden temporal, atribución de conocimiento, consistencia global y calibración/abstención, según aplique.
- Informe de errores cualitativo y cuantitativo por idioma, variante, fenómeno, género y longitud.
- Registrar procedencia, derechos, privacidad, revisión, hashes y versión de los materiales de evaluación según las políticas vigentes del repositorio.
- Los datos sintéticos sirven para pruebas deterministas y regresiones; nunca se contabilizan como corpus humano, gold independiente ni aceptación lingüística.

### 5.3 Regla de cierre
COMPRENSIÓN-30 solo podrá declararse terminado cuando las siete capacidades estén implementadas e integradas, y exista evidencia independiente suficiente para los 30 idiomas y las 97 variantes objetivo conforme a los umbrales previamente documentados. Una suite verde, una demo en un solo idioma, un pipeline que recorre módulos o una cobertura sintética no satisfacen este criterio. Publicar por separado progreso de código, cobertura funcional, cobertura lingüística y validación humana; no resumirlos en un porcentaje engañoso.

## 6. Orden práctico de ejecución

1. Mantener una matriz de trazabilidad capacidad → módulos reales → pruebas → evidencia gold → idiomas/variantes → estado/bloqueos.
2. Desarrollar primero el circuito de interpretación longitudinal: personaje/identidad → evento → referencia/diálogo → adquisición de conocimiento → actualización temporal → contradicción/causalidad → síntesis global.
3. Convertir los casos que cruzan varios capítulos en pruebas integrales originales, no solo en pruebas aisladas de helpers.
4. Corregir defectos semánticos observados en los módulos existentes y conectar los resultados a una salida de interpretación explicable.
5. En paralelo, preparar contratos de entrada y salida con Áreas 1 y 2 y mantener pruebas E2E reales cuando sus productores estén disponibles.
6. Preparar evaluación independiente por idioma y variante; informar honestamente cualquier idioma sin datos o revisores.

## 7. Restricciones de integridad

Cumplir siempre las políticas vigentes de `PROJECT_PERMISSIONS.md` y `3/docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md` para COMPRENSIÓN-30, así como las directivas aplicables de cada área. El propietario autoriza el uso de corpus externos como datos de desarrollo, entrenamiento, calibración, regresión y evaluación cuando los derechos y términos de cada fuente cubran la operación concreta. Esta autorización no permite incorporar software, código, modelos, pesos ni servicios de terceros. No copiar obras ni incorporar datos fuera de las vías autorizadas. No inventar anotadores, firmas, procedencias, resultados ni validaciones.

## 8. Documentos y seguimiento

Este documento es la referencia funcional central de COMPRENSIÓN-30. Debe enlazarse desde `3/INSTRUCCIONES_IA.md`, `3/PLAN_DE_TRABAJO.md`, `3/ESTADO_Y_PROGRESO.md` y `3/README.md`. Las bitácoras deben registrar avances contra las siete capacidades y citar código, pruebas y commits concretos. Si otro documento histórico contradice el objetivo funcional aquí definido, se conserva como historial, pero no se usa para reducir el alcance obligatorio.
