# Arquitectura operativa y reparto definitivo de las tres carpetas

**Fecha:** 1 de diciembre de 2026  
**Entrega objetivo:** 3 de diciembre de 2026  
**Orden confirmado por el propietario:** 30 idiomas funcionales → adquisición de datos de escritos → comprensión de esos escritos en los 30 idiomas.

## 1. Orden obligatorio de ejecución

### Fase 1 — RUNTIME-30: hacer utilizables los 30 idiomas

Primero el programa debe procesar realmente entradas en cada uno de los 30 idiomas. No basta con catálogo, manifiesto, selector, perfil, fixture, código admitido o prueba de JSON.

Cada idioma requiere un recorrido integrado y observable: entrada Unicode → preservación de texto y offsets → procesamiento específico de escritura/idioma → salida estructurada → pruebas específicas → ejecución en el pipeline principal. Deben informarse capacidades soportadas, omisiones y límites. La cobertura básica de escritura no se debe confundir con análisis gramatical completo.

**Puerta de salida:** 30/30 idiomas con procesamiento de runtime integrado y probado según criterios publicados por idioma.

### Fase 2 — DATA-30: adquisición de datos de escritos

Después de superar RUNTIME-30, Área 2 adquiere, produce y prepara escritos en los 30 idiomas:
- textos originales creados para el proyecto o textos aportados/autorizados por el propietario;
- narración, diálogo, descripción, exposición, poesía, instrucciones y otros tipos;
- metadatos de idioma, variante/script, autoría, procedencia, permisos, privacidad, hash, versión, fecha, revisión y estado;
- almacenamiento, integridad, deduplicación, trazabilidad, segmentación documental y exportación para Área 3.

Solo utilizar, copiar o procesar corpus, libros, artículos, diálogos y datasets externos cuando la licencia/derechos cubran la operación y se registre su procedencia conforme a `PROJECT_PERMISSIONS.md` y `AGENTS.md`. No atribuir autoría humana a textos generados por IA. Los textos sintéticos propios son datos originales de QA/desarrollo, no corpus humano ni gold.

**Puerta de salida:** documentos de escritos almacenados e ingeridos en los 30 idiomas, con procedencia y clasificación honestas.

### Fase 3 — COMPRENSIÓN-30: comprender los escritos

Después de RUNTIME-30 y DATA-30, Área 3 comprende los datos:
- léxico, morfología, sintaxis, semántica y pragmática según evidencia;
- contexto, narración, descripción, exposición y diálogo;
- personajes, animales, criaturas, objetos, lugares, culturas, acciones, eventos, estados y relaciones;
- voces, perspectivas, conocimiento, secretos, mentiras, recuerdos y revelaciones;
- tramas, subtramas, conflictos, causalidad, cronologías, líneas temporales y continuidad;
- reglas del mundo, geografía, evolución y consecuencias;
- resultados explicables con evidencia, offsets UTF-16, confianza, incertidumbre, omisiones y abstenciones.

Las métricas superficiales y los recuentos no equivalen a comprensión.

**Puerta de salida:** comprensión integrada y evaluada por idioma y fenómeno para los 30 idiomas.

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

El producto también contempla crear idiomas ficticios, mundos, mapas, personajes, animales, criaturas, objetos, lugares e imágenes, y gestionar interacciones, cronologías y tramas. Estas funciones permanecen en el alcance general, pero no alteran la prioridad: primero RUNTIME-30, después DATA-30, después COMPRENSIÓN-30. La comprensión de interacciones, cronologías y tramas pertenece a Carpeta 3. Los constructores visuales y de mundos se integrarán como capacidades de producto sin desplazar las tres puertas prioritarias.

## 5A. Backlog de capacidades completas del programa después de las tres puertas

Estas funciones forman parte del producto final y no se descartan. Se ejecutan sin romper el orden RUNTIME-30 → DATA-30 → COMPRENSIÓN-30.

Permisos y uso de datos externos: se aplica `OWNER-LICENSED-EXTERNAL-DATA-2026-12-04` de `PROJECT_PERMISSIONS.md`; cada uso requiere licencia/derechos por operación, manifiesto y procedencia. Esta autorización de datos no concede permiso para copiar código o modelos de terceros.

| Capacidad del producto | Carpeta responsable después de la prioridad lingüística | Alcance |
|---|---|---|
| Crear idiomas ficticios | 1/ | Constructor de fonología, escritura, gramática, morfología, sintaxis, vocabulario, pronunciación, dialectos y diccionarios propios. |
| Crear universos, mapas y geografía | 2/ | Modelado y creación de mundos, continentes, regiones, rutas, ciudades, mapas, capas, leyendas, coordenadas, versiones e importación/gestión de activos. |
| Crear/gestionar imágenes de personajes, animales, criaturas, objetos y lugares | 2/ + anfitrión | Subsistema visual propio, activos/versiones y asociación con entidades. El generador y el render deben ser componentes ejecutables demostrados; metadatos o prompts no equivalen a imágenes generadas. |
| Comprender personajes, diálogos, interacciones y relaciones | 3/ | Identidad, participantes, acciones, estados, relaciones, perspectivas, conocimiento, memoria y evolución. |
| Comprender trama, subtramas, cronologías y continuidad | 3/ | Eventos, causalidad, líneas temporales, consecuencias, conflictos, misterios, coherencia y cabos abiertos. |
| Interfaz, navegación, presentación, persistencia y sincronización | Runtime anfitrión | Conecta las tres carpetas, muestra mapas/activos y administra proyectos; no sustituye la lógica de dominio. |

La generación de imágenes y mapas debe desarrollarse de forma propia conforme a la política del repositorio. Si una capacidad no está implementada, debe permanecer marcada como pendiente; no simularla mediante fichas o campos vacíos. El backlog de esta sección se activa después de cerrar las tres puertas prioritarias, salvo que el propietario cambie expresamente el orden.

## 6. Reglas obligatorias

- Lista fija de 30 idiomas; no añadir ni sustituir sin autorización.
- Desarrollo original. Incorporar datos externos solo cuando su licencia/derechos permitan el uso concreto y exista manifiesto trazable; no copiar código, modelos, pesos o programas de terceros sin licencia/permiso compatible.
- Los textos sintéticos se etiquetan como sintéticos.
- No presentar datos de IA como humanos, empíricos o gold.
- No confundir adquisición con comprensión.
- No declarar comprensión por ejecutar métricas superficiales.
- No alterar manuscritos ni canon automáticamente.
- Mostrar partial, unknown, unresolved, unsupported o abstención cuando corresponda.
- Cada sesión debe producir código/datos/pruebas que hagan avanzar la fase activa; la documentación acompaña, no reemplaza.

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
2. Confirmar la fase activa y sus bloqueos.
3. Inspeccionar código, consumidores y pruebas antes de mover módulos.
4. Implementar una unidad funcional, conectarla al pipeline y probarla.
5. Actualizar el contador solo con evidencia.
6. Registrar commit, pruebas, resultados, limitaciones y siguiente tarea.
7. No pasar de fase si la puerta anterior sigue abierta, salvo preparación no distractora.


## 9. Ampliación de RUNTIME-30 — cinco frentes lingüísticos (directiva 2026-12-04)

La prioridad RUNTIME-30 incluye ahora, de forma explícita, el desarrollo práctico de: comprensión morfológica y sintáctica completa; interpretación contextual de significados; relaciones gramaticales y semánticas; tratamiento de ambigüedad, expresiones idiomáticas, pragmática y matices culturales; y validación lingüística independiente por hablantes competentes.

Esta ampliación se refiere a capacidades de análisis lingüístico que el runtime debe exponer con evidencia, incertidumbre, abstención y localizadores de texto. No cambia el orden RUNTIME-30 → DATA-30 → COMPRENSIÓN-30 ni mueve a Carpeta 1 la comprensión narrativa profunda de personajes, eventos, causalidad, perspectivas, cronologías, tramas o continuidad, que continúa asignada a Carpeta 3. El runtime entrega estructuras lingüísticas locales; no emite conclusiones narrativas ni reescribe manuscritos.

El estado, las brechas, el esquema de validación y los criterios de aceptación de cada frente quedan definidos en [RUNTIME30_CINCO_CAPAS_LINGUISTICAS.md](1/docs/RUNTIME30_CINCO_CAPAS_LINGUISTICAS.md). La ampliación no equivale a implementación completa: los borradores y kits existentes permanecen como candidatos, y la aceptación gold debe seguir registrándose separadamente por idioma y variante.
