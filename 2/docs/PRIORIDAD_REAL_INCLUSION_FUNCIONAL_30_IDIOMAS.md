> **ENMIENDA DEL PROPIETARIO (2026-12-02):** se autoriza el uso de corpus externo exclusivamente para entrenamiento auxiliar. La excepción afecta solo a DATOS; la prohibición de copiar código, añadir dependencias funcionales y usar modelos/APIs/servicios externos permanece. Fuentes, licencia y procedencia se filtran por documento; los archivos se aíslan en `2/.private-training-corpus/`, no se mezclan con DATA-30/QA/gold y no elevan gates. Common Voice solo sentence CC0, sin audio/identificadores/demografía; FineWeb2 en revisión de derechos CommonCrawl.

 > **ACLARACIÓN DE PRECEDENCIA — 2026-12-06:** esta prioridad mantiene el desarrollo de código propio, pero las prohibiciones generales de corpus externos que aparecen en su texto quedaron supersedidas por DATA-159 y PROJECT_PERMISSIONS.md. DATA-30 puede utilizar corpus externos para desarrollo, pruebas, evaluación y entrenamiento bajo revisión de licencia/derechos/términos/privacidad por fuente y release. La evaluación lingüística la realiza IA conforme a DATA-189; no se exige revisión nativa humana. Mantener separados código propio, originales humanos, originales asistidos por IA, corpus externos y fixtures.

> **CORRECCIÓN VIGENTE DEL PROPIETARIO:** la prioridad que se ejecuta aquí es desarrollar exclusivamente la carpeta 2/. No hay que esperar a Carpeta 1 ni utilizarla como requisito para implementar, ejecutar o probar los extractores de Área 2. No editar carpetas ajenas. Los perfiles, extractores, métricas y pruebas se desarrollan dentro de 2/ con texto original propio y entradas directas del programa.

# MANDATO P0 — INCLUSIÓN FUNCIONAL REAL DE LOS 30 IDIOMAS

**Área:** 2 — Inteligencia narrativa y adquisición de señales de texto  
**Rama:** main  
**Ubicación:** `2/docs/PRIORIDAD_REAL_INCLUSION_FUNCIONAL_30_IDIOMAS.md`  
**Estado:** ORDEN PERMANENTE / PRIORIDAD MÁXIMA  
**Origen:** instrucción explícita del propietario, 2026-12-01.

> **Orden del propietario:** «quiero que sumes los 30 idiomas de verdad de forma tangible, que realmente el programa trabaje con los 30 idiomas».

Esta orden cambia la selección diaria de tareas. El resultado esperado no es añadir más declaraciones de idioma, plantillas, manifiestos, scripts de auditoría ni documentos de planificación: es conseguir que el programa procese texto real de cada uno de los 30 idiomas y obtenga señales útiles, trazables y específicas de su escritura y estructura.

## 1. Objetivo no negociable

Construir, dentro de `2/`, un flujo de adquisición ejecutable que funcione con entradas reales en los 30 idiomas de la lista canónica. El flujo debe recibir una instantánea de texto en el idioma declarado y obtener, sin modificar el original:

1. escritura/script observado, mezcla de escrituras, dirección fuerte aproximada y regiones no clasificadas;
2. puntos de código, grafemas y offsets UTF-16 trazables al texto original;
3. líneas, párrafos, separadores y candidatos de límites de oración;
4. unidades ortográficas o candidatos de segmentación apropiados a la escritura, conservando tramos no resueltos en vez de inventar palabras;
5. puntuación, delimitadores de cita y secuencias numéricas como spans literales;
6. variantes, advertencias, límites, abstenciones y rangos no procesados explícitos;
7. una salida estructurada conectada al flujo de adquisición del programa, no solo una función aislada nunca utilizada.

El sistema debe ejecutar estas capas para texto que el usuario introduzca en cualquiera de los 30 idiomas. La detección del idioma no se debe fingir: el código base/variante declarado por la fuente se usa como entrada y cualquier inferencia futura debe ser una señal separada con confianza y abstención.

## 2. Métricas propias de adquisición de Carpeta 2

Los contadores que gobiernan este trabajo son internos de 2/ y no dependen de ningún runtime ni paquete externo:

- **PROFILE-30:** número de perfiles propios por idioma consumidos por el observador y el segmentador. Corte DATA-40: **30/30 perfiles implementados en código**.
- **PROFILE-CHECK-30:** cobertura de pruebas técnicas por perfil, con fixtures propios y revisión de spans/offsets. Las pruebas no son corpus humano ni gold.
- **G-EXTRACT-30:** validación integral de extracción por idioma con texto humano autorizado, anotación/revisión, métricas por familia y variante y CI reproducible. Estado empírico: **0/30 integralmente acreditados**.
- **Corpus humano/gold:** solo aumenta con texto humano cuya autoría, permiso y revisión reales estén verificados.

**PROFILE-30 no equivale a extracción integral ni a validación empírica.** El cambio DATA-40 implementa el perfil y lo conecta a dos extractores; no autoriza a marcar G-EXTRACT-30 ni corpus humano como completados. La ausencia de recursos o trabajo en otra carpeta no bloquea nuevas implementaciones propias en 2/.

Un perfil solo se considera implementado cuando el extractor lo consume, devuelve su identidad/versión y pasa pruebas de escritura coherente, mezcla/mismatch, escritura esperada, offsets y límites. La inclusión de un código en un array o una prueba que solo acepta el código no basta.

## 3. Recorrido mínimo común y especialización por idioma

Implementar primero un núcleo común que preserve el texto y produzca las señales compartidas. Después añadir estrategia específica por idioma/script. Cada idioma debe usar un perfil verificable que describa al menos:

- código base, tags BCP 47 cubiertos y variantes pendientes;
- escritura(s), dirección y marcas relevantes;
- reglas de agrupación/unidades aplicadas y su alcance;
- reglas de puntuación y límites de texto;
- signos de cita y secuencias numéricas pertinentes;
- tratamiento de diacríticos, marcas combinantes, ligaduras, joiners y controles;
- regiones no reconocidas y condiciones de abstención;
- límites conocidos, módulos ejecutados y versión.

No es requisito inventar lemas ni forzar una separación léxica cuando no existe soporte propio suficiente. Sí es requisito que el programa obtenga señales reales del texto y marque con precisión qué quedó sin resolver. La conservación de un tramo desconocido es una salida de adquisición válida; llamarlo palabra conocida sería un error.

## 4. Secuencia de trabajo obligatoria por familias

Usar el código existente y agrupar tareas para compartir ingeniería sin borrar las diferencias entre idiomas. Orden inicial:

1. **Latinos y vietnamita (16):** en, es, pt, fr, de, it, nl, tr, pl, sv, id, vi, ro, cs, da, no.
2. **Cirílico y griego (3):** ru, uk, el.
3. **CJK y coreano (3):** zh, ja, ko.
4. **RTL (4):** ar, ur, fa, he.
5. **Índicos (3):** hi, bn, ta.
6. **Tailandés (1):** th.

La agrupación reduce trabajo repetido de Unicode, pero las pruebas, estados y evidencias se registran individualmente por cada idioma. La lista anterior es orden inicial de ejecución, no autorización para marcar grupos completos simultáneamente.

## 5. Prioridad de cada sesión

Cuando el propietario diga «continúa», «sigue» o equivalente, la IA debe:

1. Leer este mandato y las instrucciones de `2/INSTRUCCIONES_IA.md`.
2. Revisar PROFILE-30 y G-EXTRACT-30; seleccionar la siguiente brecha ejecutable dentro de 2/, sin esperar a otras carpetas.
3. Inspeccionar los módulos y pruebas existentes; reutilizar el código propio antes de crear duplicados.
4. Implementar una capacidad ejecutable que acerque el programa al funcionamiento real de uno o varios idiomas.
5. Añadir pruebas de comportamiento y una prueba integrada. No usar las pruebas como corpus ni como gold.
6. Ejecutar las comprobaciones disponibles. Si no pueden ejecutarse, decirlo sin declarar éxito.
7. Actualizar la matriz por idioma, PROFILE-30, G-EXTRACT-30, estado, plan, bitácora e instrucciones.
8. Continuar con la siguiente brecha funcional. No esperar una nueva instrucción del propietario si el plan ya define el trabajo.

### Trabajo que no debe desplazar el objetivo

Mientras 2/ tenga brechas funcionales por idioma, **no detener el desarrollo por requisitos, datos, herramientas o estados ajenos a esta carpeta**. Priorizar reglas de adquisición, extracción observable, spans, control de mezclas, offsets, presupuestos y pruebas específicas. No convertir la sesión en documentación auxiliar si puede cerrarse una brecha funcional.

Prioridad del código:
1. recorrido integrado que funcione con texto real en cada idioma;
2. perfil y procesamiento específico de escritura/variante;
3. segmentación/unidades y señales de superficie correctas, preservando unresolved;
4. cobertura de scripts mixtos, Unicode, offsets, límites y presupuestos;
5. pruebas individuales e integración;
6. recursos propios adicionales solo donde hagan falta para una capacidad concreta y su estado sea explícito.

## 6. Regla sobre contenido y recursos

Se mantiene la política de código propio: algoritmos, importadores, extractores, reglas y capacidades funcionales no delegan en programas, modelos, APIs o servicios de terceros. Los corpus externos pueden utilizarse en DATA-30 para desarrollo, pruebas, evaluación y entrenamiento solo con autorización por fuente/release/operación y trazabilidad de derechos, licencia, términos, privacidad y atribución.

Los ejemplos mínimos escritos por el desarrollador para probar una regla se etiquetan como **fixtures técnicos propios**. No son corpus literario, no constituyen evidencia de adquisición empírica, no son gold y no se registran como datos humanos. Los borradores asistidos por IA conservan esa procedencia y no se presentan como autoría humana. La evaluación lingüística de todos los recursos se realiza por el asistente de IA conforme a DATA-189; no se exige revisión nativa humana. La revisión de derechos, privacidad y autoría permanece separada.

## 7. Secuencia de adquisición en Carpeta 2

1. Implementar perfiles y recorrido operativo propios por idioma; no esperar a otras carpetas.
2. Ejecutar observadores y extractores sobre texto recibido directamente y devolver spans, perfiles, avisos, límites y omisiones.
3. Preparar corpus originales propios y mantener cada borrador sintético separado de la autoría humana.
4. Validar extracción integral por idioma con documentos autorizados, evidencia de DATA-189, métricas por variante, pruebas de regresión y CI.
5. No abrir interpretación profunda mientras la adquisición que le sirve de base no esté validada.

El desarrollo de ingeniería y la validación empírica son estados distintos: PROFILE-30 demuestra que el código específico de perfil existe y se ejecuta; G-EXTRACT-30 exige evidencia empírica real por idioma. Ningún paso requiere modificar o esperar a otra carpeta.

## 8. Estado operativo de Área 2

- PROFILE-30: **30/30 perfiles definidos en código** en DATA-40.
- PROFILE-CHECK-30: prueba técnica para los 30 perfiles añadida; CI posterior a la corrección de expectativa de versión en curso.
- G-EXTRACT-30: **0/30 integralmente acreditados** con corpus/anotación/revisión empírica.
- Corpus humano/gold aceptado: **0** hasta que exista procedencia y revisión verificables.
- No hay dependencia de RUNTIME-30/G-DATA-30 de otra carpeta para el trabajo de ingeniería de 2/.

El contador PROFILE-30 no se puede presentar como 30 idiomas plenamente validados; solo refleja los perfiles que están presentes y son consumidos por extractores propios. La matriz debe mostrar las capacidades y brechas por idioma, sin elevar el estado empírico por fixtures.

## 9. Resultado que espera el propietario

El objetivo final de esta prioridad es que el usuario pueda entregar al programa un texto en cualquiera de los 30 idiomas y que el motor lo procese de forma efectiva, conserve sus evidencias y obtenga las señales que corresponden a ese idioma. Que la interfaz acepte el código no es suficiente. Que los spans se reconstruyan no es suficiente. Que una auditoría pase no es suficiente.

**La medida del avance será el funcionamiento demostrable del programa en más idiomas, uno por uno, hasta 30/30.**
