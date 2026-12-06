> **DIRECTIVA RUNTIME-30 — 2026-12-06:** no habrá validación humana externa obligatoria. El asistente asume evaluación lingüística por IA para las cinco capas, 30 idiomas y 97 variantes. La política canónica es [RUNTIME30_AI_EVALUATION_POLICY.md](1/docs/RUNTIME30_AI_EVALUATION_POLICY.md); prevalece sobre las menciones históricas a revisores humanos de esta arquitectura. Esta decisión aplica solo a RUNTIME-30 y no altera las puertas de DATA-30 ni COMPRENSIÓN-30.

> **REGLA MAESTRA VIGENTE — 2026-12-04:** las carpetas 1/ (RUNTIME-30), 2/ (DATA-30) y 3/ (COMPRENSIÓN-30) se desarrollan simultáneamente y de forma continua. Ninguna espera el cierre o gate de otra para iniciar/continuar tareas independientes. RUNTIME-30 → DATA-30 → COMPRENSIÓN-30 ordena la integración y aceptación dependiente, no el inicio del trabajo. Los gates solo limitan la aceptación de su propia área y la integración que realmente dependa de una entrada faltante. Las órdenes históricas de espera o bloqueo quedan sustituidas como instrucciones operativas. Política completa: [DESARROLLO_PARALELO_3_AREAS.md](DESARROLLO_PARALELO_3_AREAS.md).

---

# Arquitectura operativa y reparto definitivo de las tres carpetas

**Fecha:** 1 de diciembre de 2026  
**Entrega objetivo:** 3 de diciembre de 2026  
**Modo operativo vigente (4 de diciembre de 2026): desarrollo paralelo permanente de las áreas 1, 2 y 3.** La prioridad de producto sigue siendo RUNTIME-30 → DATA-30 → COMPRENSIÓN-30 para la integración y aceptación final, pero ninguna fase debe esperar a que otra termine para desarrollar trabajo independiente.

Política operativa completa y prevalente: [DESARROLLO_PARALELO_3_AREAS.md](DESARROLLO_PARALELO_3_AREAS.md).

## 1. Modo operativo: desarrollo paralelo y puertas independientes

Las áreas 1, 2 y 3 trabajan simultáneamente desde el inicio y durante todo el proyecto. Ninguna puerta de salida bloquea la implementación, las pruebas unitarias, la documentación, la adquisición lícita ni la evaluación independiente de otra área.

### Área 1 — RUNTIME-30

Desarrolla el procesamiento real de los 30 idiomas: entrada Unicode, preservación de texto y offsets, procesamiento específico de escritura/idioma, salida estructurada, pruebas específicas y ejecución en el pipeline principal. No basta con catálogo, manifiesto, selector, perfil, fixture, código admitido o prueba de JSON. Deben informarse capacidades soportadas, omisiones y límites.

**Puerta de aceptación RUNTIME-30:** 30/30 idiomas con procesamiento integrado y probado según criterios publicados por idioma. Esta puerta condiciona la declaración de runtime aceptado y las integraciones que dependan de sus contratos; no detiene el trabajo independiente de Áreas 2 y 3.

### Área 2 — DATA-30

Produce, recibe, adquiere y prepara escritos en los 30 idiomas en paralelo con Área 1. Puede desarrollar importadores, manifiestos, almacenamiento, trazabilidad, validación de licencias, segmentación y datasets sin esperar a RUNTIME-30. Cuando consuma el runtime, usa la versión disponible y registra sus límites; integra progresivamente las mejoras posteriores.

**Puerta de aceptación DATA-30:** documentos disponibles e ingeridos en los 30 idiomas, con procedencia, permisos, integridad y clasificación honestas. Esta puerta condiciona la declaración de DATA-30 aceptado y la disponibilidad de entradas completas; no detiene el desarrollo independiente de Áreas 1 y 3.

### Área 3 — COMPRENSIÓN-30

Desarrolla desde ahora la comprensión lingüística y narrativa sobre contratos, documentos y datos disponibles, propios, sintéticos claramente etiquetados y externos cuyo uso esté autorizado. Implementa y prueba interpretación de escritos completos, personajes, referentes, acontecimientos, causalidad, diálogos, relaciones, tramas, cronologías y comprensión contextual. No espera a que RUNTIME-30 o DATA-30 alcancen su aceptación final: integra sus contratos y datos progresivamente, registrando adaptadores, entradas parciales y límites.

**Puerta de aceptación COMPRENSIÓN-30:** comprensión integrada y evaluada por idioma y fenómeno para los 30 idiomas, con evidencia y revisión independiente. No se declara aceptación por fixtures sintéticos, datos parciales o métricas superficiales.

### Reglas comunes de coordinación

- Desarrollo, pruebas unitarias, análisis, documentación y preparación de datos: simultáneos e independientes cuando no exista dependencia técnica real.
- Integración entre áreas: progresiva, mediante contratos versionados, adaptadores y pruebas de integración; una dependencia no bloquea módulos que puedan avanzar sin ella.
- Aceptación y declaraciones de cobertura: cada área conserva sus propios gates. No se rebajan criterios ni se anticipa una aceptación por trabajar en paralelo.
- Si una entrada o contrato aún no está disponible, se registra el bloqueo exacto, se usa un contrato/fixture claramente identificado para desarrollar el consumidor y se continúa con tareas independientes. No se simula evidencia real.


#### Alcance de DATA-30

- textos originales creados para el proyecto o textos aportados/autorizados por el propietario;
- narración, diálogo, descripción, exposición, poesía, instrucciones y otros tipos;
- metadatos de idioma, variante/script, autoría, procedencia, permisos, privacidad, hash, versión, fecha, revisión y estado;
- almacenamiento, integridad, deduplicación, trazabilidad, segmentación documental y exportación para Área 3.

Solo utilizar, copiar o procesar corpus, libros, artículos, diálogos y datasets externos cuando la licencia/derechos cubran la operación y se registre su procedencia conforme a `PROJECT_PERMISSIONS.md` y `AGENTS.md`. No atribuir autoría humana a textos generados por IA. Los textos sintéticos propios son datos originales de QA/desarrollo, no corpus humano ni gold.

#### Alcance de COMPRENSIÓN-30

- léxico, morfología, sintaxis, semántica y pragmática según evidencia;
- contexto, narración, descripción, exposición y diálogo;
- interpretación de escritos completos, personajes, referentes, acontecimientos, causalidad, diálogos, relaciones y perspectivas;
- voces, conocimiento, secretos, mentiras, recuerdos y revelaciones;
- tramas, subtramas, conflictos, cronologías, líneas temporales, continuidad y consecuencias;
- resultados explicables con evidencia, offsets UTF-16, confianza, incertidumbre, omisiones y abstenciones.

Las métricas superficiales y los recuentos no equivalen a comprensión. Las puertas de salida de DATA-30 y COMPRENSIÓN-30 se mantienen como criterios de aceptación independientes; no son requisitos para iniciar ni continuar desarrollo en paralelo.

## 2. Reparto definitivo por carpeta

### Carpeta 1 — Runtime funcional de los 30 idiomas (Fase 1)

Responsable de:
- procesamiento multilingüe real en runtime;
- Unicode, preservación de texto, escrituras complejas y offsets;
- segmentación/tokenización por idioma/escritura;
- reglas propias de puntuación, límites y señales lingüísticas;
- recursos y perfiles lingüísticos versionados;
- análisis lingüístico básico y capacidades específicas implementadas;
- APIs, contratos, pruebas individuales y contador RUNTIME-30.

No adquiere corpus ni realiza comprensión literaria profunda.

### Carpeta 2 — Adquisición y preparación de escritos (Fase 2)

Responsable de:
- producción de textos originales de QA en 30 idiomas, marcados sintéticos;
- recepción de textos del propietario con permiso explícito;
- procedencia, autoría, derechos, privacidad, hashes y cadena de custodia;
- clasificación por idioma, variante, género y tipo de texto;
- integridad, deduplicación, almacenamiento, versionado y recuperación;
- datasets serializados para Área 3 y contador DATA-30.

No declara que comprende el contenido por adquirirlo, segmentarlo o catalogarlo.

### Carpeta 3 — Comprensión de escritos (Fase 3)

Responsable de:
- interpretación lingüística y literaria;
- extracción y comprensión de entidades, referentes, acciones, eventos, estados y relaciones;
- personajes, animales, objetos, lugares, interacciones, diálogos y perspectivas;
- tramas, subtramas, causalidad, cronologías, continuidad y coherencia;
- evaluación por idioma/fenómeno y contador COMPRENSIÓN-30.

Consume capacidades de Área 1 y datos de Área 2. No vuelve a adquirir fuentes.

## 3. Contratos entre carpetas

- Área 1 → Área 2: capacidad/versión de procesamiento, idioma, escritura, segmentación, offsets y límites.
- Área 2 → Área 3: documentos y datasets versionados, idioma/variante, fragmentos, procedencia, permisos, hashes, estructura y estado de revisión.
- Área 3 → anfitrión: interpretaciones, hallazgos, entidades/relaciones/eventos candidatos, evidencia, localizadores, confianza, incertidumbre y omisiones.
- Correcciones de adquisición regresan a Área 2 mediante una solicitud explícita; ninguna área modifica silenciosamente la fuente.

Contratos deben incluir, cuando corresponda: projectId, documentId, revisionId, language, script, sourceId, provenance, contentHash, offsetEncoding=UTF-16, status, warnings, omissions, processorVersion y schemaVersion.

## 4. Contadores separados

| Contador | Qué mide | Responsable |
|---|---|---|
| RUNTIME-30 | Idiomas con recorrido real integrado y probado | Carpeta 1 |
| DATA-30 | Idiomas con escritos adquiridos, almacenados e ingeridos con procedencia | Carpeta 2 |
| COMPRENSIÓN-30 | Idiomas con comprensión integrada y evaluada | Carpeta 3 |

No sumar por código, perfil, fixture, texto sintético aislado, tokenizador desconectado ni métrica superficial. Publicar numerador, denominador, criterio y evidencia. La cobertura de recursos léxicos/ortográficos 30/30 ya existente no demuestra por sí sola ninguno de estos tres contadores.

## 5. Alcance general del producto

El producto también contempla crear idiomas ficticios, mundos, mapas, personajes, animales, criaturas, objetos, lugares e imágenes, y gestionar interacciones, cronologías y tramas. Estas capacidades se desarrollan conforme al reparto de responsabilidades y al plan vigente, sin imponer una espera global entre áreas. Las prioridades ordenan la integración y la aceptación dependiente, no el inicio del trabajo.

## 5A. Backlog transversal de capacidades completas del programa

Estas funciones forman parte del producto y no se descartan. Se planifican en paralelo cuando sean independientes; las integraciones que dependan de RUNTIME-30, DATA-30 o COMPRENSIÓN-30 respetan sus contratos y gates correspondientes.

Permisos y uso de datos externos: se aplica `OWNER-LICENSED-EXTERNAL-DATA-2026-12-04` de `PROJECT_PERMISSIONS.md`; cada uso requiere licencia/derechos por operación, manifiesto y procedencia. Esta autorización de datos no concede permiso para copiar código o modelos de terceros.

| Capacidad del producto | Carpeta responsable | Alcance |
|---|---|---|
| Crear idiomas ficticios | 1/ | Constructor de fonología, escritura, gramática, morfología, sintaxis, vocabulario, pronunciación, dialectos y diccionarios propios. |
| Crear universos, mapas y geografía | 2/ | Modelado y creación de mundos, continentes, regiones, rutas, ciudades, mapas, capas, leyendas, coordenadas, versiones e importación/gestión de activos. |
| Crear/gestionar imágenes de personajes, animales, criaturas, objetos y lugares | 2/ + anfitrión | Subsistema visual propio, activos/versiones y asociación con entidades. El generador y el render deben ser componentes ejecutables demostrados; metadatos o prompts no equivalen a imágenes generadas. |
| Comprender personajes, diálogos, interacciones y relaciones | 3/ | Identidad, participantes, acciones, estados, relaciones, perspectivas, conocimiento, memoria y evolución. |
| Comprender trama, subtramas, cronologías y continuidad | 3/ | Eventos, causalidad, líneas temporales, consecuencias, conflictos, misterios, coherencia y cabos abiertos. |
| Interfaz, navegación, presentación, persistencia y sincronización | Runtime anfitrión | Conecta las tres carpetas, muestra mapas/activos y administra proyectos; no sustituye la lógica de dominio. |

La generación de imágenes y mapas debe desarrollarse de forma propia conforme a la política del repositorio. Si una capacidad no está implementada, debe permanecer marcada como pendiente; no simularla mediante fichas o campos vacíos. Su planificación y desarrollo pueden avanzar en paralelo cuando no dependan técnicamente de las tres áreas prioritarias.

## 6. Reglas obligatorias

- Lista fija de 30 idiomas; no añadir ni sustituir sin autorización.
- Desarrollo original. Incorporar datos externos solo cuando su licencia/derechos permitan el uso concreto y exista manifiesto trazable; no copiar código, modelos, pesos o programas de terceros sin licencia/permiso compatible.
- Los textos sintéticos se etiquetan como sintéticos.
- No presentar datos de IA como humanos, empíricos o gold.
- No confundir adquisición con comprensión.
- No declarar comprensión por ejecutar métricas superficiales.
- No alterar manuscritos ni canon automáticamente.
- Mostrar partial, unknown, unresolved, unsupported o abstención cuando corresponda.
- Cada sesión debe producir código/datos/pruebas que hagan avanzar una o más áreas en paralelo; la documentación acompaña, no reemplaza.

## 7. Lista oficial e inmutable de 30 idiomas

1. Inglés — en
2. Chino mandarín — zh
3. Español — es
4. Francés — fr
5. Alemán — de
6. Ruso — ru
7. Japonés — ja
8. Portugués — pt
9. Italiano — it
10. Árabe — ar
11. Coreano — ko
12. Neerlandés — nl
13. Hindi — hi
14. Bengalí — bn
15. Urdu — ur
16. Turco — tr
17. Polaco — pl
18. Sueco — sv
19. Persa — fa
20. Indonesio — id
21. Vietnamita — vi
22. Griego — el
23. Hebreo — he
24. Ucraniano — uk
25. Rumano — ro
26. Checo — cs
27. Tailandés — th
28. Danés — da
29. Noruego — no
30. Tamil — ta

## 8. Método de trabajo

1. Leer esta arquitectura y las instrucciones del área.
2. Identificar las áreas activas en paralelo y registrar solo dependencias técnicas concretas; no crear bloqueos por orden de fase.
3. Inspeccionar código, consumidores y pruebas antes de mover módulos.
4. Implementar una unidad funcional, conectarla al pipeline y probarla.
5. Actualizar el contador solo con evidencia.
6. Registrar commit, pruebas, resultados, limitaciones y siguiente tarea.
7. No detener ni posponer el desarrollo independiente de ninguna carpeta por una puerta pendiente. Las puertas gobiernan exclusivamente aceptación y las integraciones que dependan de esa salida.


## 9. Ampliación de RUNTIME-30 — cinco frentes lingüísticos (directiva 2026-12-04)

La prioridad RUNTIME-30 incluye ahora, de forma explícita, el desarrollo práctico de: comprensión morfológica y sintáctica completa; interpretación contextual de significados; relaciones gramaticales y semánticas; tratamiento de ambigüedad, expresiones idiomáticas, pragmática y matices culturales; y evaluación lingüística interna por IA a cargo del asistente, con revisión adversarial, corrección y regresiones. No se exige validación humana externa.

Esta ampliación se refiere a capacidades de análisis lingüístico que el runtime debe exponer con evidencia, incertidumbre, abstención y localizadores de texto. No cambia la separación de responsabilidades. El orden RUNTIME-30 → DATA-30 → COMPRENSIÓN-30 solo ordena la integración y aceptación dependiente, no el inicio del trabajo. Tampoco mueve a Carpeta 1 la comprensión narrativa profunda de personajes, eventos, causalidad, perspectivas, cronologías, tramas o continuidad, que continúa asignada a Carpeta 3. El runtime entrega estructuras lingüísticas locales; no emite conclusiones narrativas ni reescribe manuscritos.

El estado, las brechas, el esquema de validación y los criterios de aceptación de cada frente quedan definidos en [RUNTIME30_CINCO_CAPAS_LINGUISTICAS.md](1/docs/RUNTIME30_CINCO_CAPAS_LINGUISTICAS.md). La ampliación no equivale a implementación completa: los borradores y kits existentes permanecen como candidatos, y la evaluación IA debe registrarse separadamente por idioma, variante y capa conforme a [RUNTIME30_AI_EVALUATION_POLICY.md](1/docs/RUNTIME30_AI_EVALUATION_POLICY.md). Los requisitos históricos de gold humano no son una puerta de RUNTIME-30.
