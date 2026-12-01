> **NOTA DE REASIGNACIÓN:** la inclusión funcional de los 30 idiomas corresponde operativamente a Carpeta 1. Carpeta 2 es responsable de DATA-30 (adquisición y preparación de escritos) una vez superada RUNTIME-30. Seguir [mandato operativo de Carpeta 2](../RESPONSABILIDAD_Y_PLAN_FASE_2_DATA_30.md) y [arquitectura maestra](../../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md). El contenido técnico de este documento puede servir como referencia de criterios, pero no cambia la propiedad de la fase.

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

## 2. Nuevo contador operativo: RUNTIME-30

Se introduce un seguimiento de ingeniería separado de las puertas empíricas ya existentes:

- **RUNTIME-30:** cantidad de idiomas para los que el programa tiene un recorrido integrado y ejecutable de adquisición básica específica del idioma.
- **G-DATA-30:** paquetes de recursos lingüísticos reales, revisados y autorizados de Área 1.
- **G-EXTRACT-30:** adquisición integral validada con las familias de datos, corpus/gold, métricas, variantes, cobertura y CI requeridos.
- **Interpretación:** permanece bloqueada hasta cumplir las puertas rectores definidas en la prioridad P0.

RUNTIME-30 no sustituye ni altera G-DATA-30 o G-EXTRACT-30. Permite medir el progreso tangible de implementación sin declarar que la calidad lingüística ya fue validada. En el corte de esta directriz, **RUNTIME-30 = 0/30 aceptados**: hay prototipos parciales y un conjunto de módulos compartidos que admite los 30 códigos, pero no existe todavía evidencia suficiente de un recorrido funcional integrado y específico para cada idioma.

### Condiciones para sumar un idioma a RUNTIME-30

Un idioma solo puede pasar a OPERATIVO cuando se cumplen **todas** estas condiciones:

- Existe un perfil/regla de adquisición implementado en código propio para el idioma, escritura y variantes acordadas; no basta con incluir el código en un array.
- El programa acepta una entrada real de ese idioma por el recorrido de adquisición integrado y ejecuta las capas requeridas, no solamente valida el parámetro `language`.
- Devuelve spans exactos, fragmentos literales, offsets UTF-16 y procedencia/revisión correctos, preservando diacríticos, signos y orden.
- Las unidades se ajustan a la escritura: los scripts sin espacios entre palabras no se fuerzan a tokenizar por espacios; las secuencias desconocidas se conservan como unresolved.
- Existen pruebas de comportamiento por idioma para texto ordinario, puntuación/citas, números, diacríticos o marcas combinantes, caracteres suplementarios y mezcla/ambigüedad pertinente.
- Existe al menos una prueba de integración que demuestra que el flujo principal invoca esas capas y devuelve datos para ese idioma.
- Build, typecheck y suite correspondiente pasan en el mismo commit que introduce el estado OPERATIVO.
- Las limitaciones se declaran. Un módulo que devuelve solo spans ortográficos no puede anunciar lematización, morfología, sintaxis o comprensión narrativa.

Si falla una condición, el estado sigue siendo PROTOTIPO/PARCIAL o PENDIENTE y no suma al contador.

### Qué no suma

No suma RUNTIME-30:
- un código admitido por un tipo, enum, catálogo o manifest;
- un paquete/locale/variante declarado sin ejecución real;
- un fixture que solo verifica reconstrucción literal o aceptación del código;
- un conjunto genérico de reglas latinas aplicado sin distinción a todos los idiomas;
- un diccionario pequeño asistido por IA presentado como recurso validado;
- una función de prueba que no está conectada al recorrido de adquisición del programa;
- un README, una ficha vacía, una auditoría, una plantilla o un contador incrementado manualmente.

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
2. Revisar RUNTIME-30 y seleccionar el siguiente idioma/capacidad que impida sumar un idioma.
3. Inspeccionar los módulos y pruebas existentes; reutilizar el código propio antes de crear duplicados.
4. Implementar una capacidad ejecutable que acerque el programa al funcionamiento real de uno o varios idiomas.
5. Añadir pruebas de comportamiento y una prueba integrada. No usar las pruebas como corpus ni como gold.
6. Ejecutar las comprobaciones disponibles. Si no pueden ejecutarse, decirlo sin declarar éxito.
7. Actualizar la matriz por idioma, RUNTIME-30, estado, plan, bitácora e instrucciones.
8. Continuar con la siguiente brecha funcional. No esperar una nueva instrucción del propietario si el plan ya define el trabajo.

### Trabajo que no debe desplazar el objetivo

Mientras RUNTIME-30 esté por debajo de 30/30, **no dedicar una sesión completa a nuevas auditorías auxiliares, formatos de informe, limpieza documental, versionados o endurecimiento de intake**, salvo que un defecto impida ejecutar, preservar o verificar datos lingüísticos en el recorrido real. Las correcciones críticas de seguridad/integridad siguen permitidas, pero no deben convertirse en el backlog dominante.

Prioridad del código:
1. recorrido integrado que funcione con texto real en cada idioma;
2. perfil y procesamiento específico de escritura/variante;
3. segmentación/unidades y señales de superficie correctas, preservando unresolved;
4. cobertura de scripts mixtos, Unicode, offsets, límites y presupuestos;
5. pruebas individuales e integración;
6. recursos propios adicionales solo donde hagan falta para una capacidad concreta y su estado sea explícito.

## 6. Regla sobre contenido y recursos

Se mantiene la política del propietario: todo el código, reglas, herramientas y contenido funcional deben ser de desarrollo propio. No se incorporarán corpus, diccionarios, traducciones, obras, paquetes, modelos, APIs, servicios ni programas de terceros. No se utilizará contenido externo en tests, fixtures, gold o evaluación.

Los ejemplos mínimos escritos por el desarrollador para probar una regla se etiquetan como **fixtures técnicos propios**. No son corpus literario, no constituyen evidencia de adquisición empírica, no son gold y no se registran como datos humanos. Los borradores asistidos por IA no se convierten en recursos funcionales ni en validación nativa. Los recursos lingüísticos propios que requieran revisión especializada se marcan pendientes hasta que exista revisión humana real.

## 7. Relación con G-DATA-30, G-EXTRACT-30 y la interpretación

El orden se vuelve explícito:

1. **Ahora:** desarrollar el runtime real de adquisición para que el programa trabaje con los 30 idiomas; seguimiento visible mediante RUNTIME-30.
2. En paralelo y sin simular resultados: preparar los recursos originales propios y las condiciones de G-DATA-30.
3. Validar la adquisición integral por idioma con corpus/mediciones/revisión requeridos para G-EXTRACT-30. Los fixtures técnicos no sustituyen ese paso.
4. Solo después de superar las puertas maestras, abrir interpretación semántica y narrativa.

No detener la implementación de runtime esperando corpus que todavía no existe. Tampoco declarar G-EXTRACT-30 completo solo porque el runtime llegue a 30/30. Son etapas distintas: funcionamiento de ingeniería primero, validación empírica integral después.

## 8. Estado inicial y reporte honesto

- RUNTIME-30: **0/30 aceptados** bajo el criterio de recorrido integrado específico.
- G-DATA-30: **0/30** paquetes completos acreditados.
- G-EXTRACT-30: **0/30** idiomas con adquisición integral validada.
- Inglés, español y portugués: existen prototipos parciales; no se declaran operativos completos.
- Los otros 27 idiomas: no tienen recorrido integral específico demostrado bajo este contrato.
- Interpretación: **BLOQUEADA**.

El contador RUNTIME-30 solo podrá aumentar junto con commit, módulos, pruebas individuales, integración y estado de CI verificables. Nunca se edita manualmente para mostrar avance. La matriz mantiene una fila por los 30 idiomas y explica qué funciones reales están habilitadas y cuáles faltan.

## 9. Resultado que espera el propietario

El objetivo final de esta prioridad es que el usuario pueda entregar al programa un texto en cualquiera de los 30 idiomas y que el motor lo procese de forma efectiva, conserve sus evidencias y obtenga las señales que corresponden a ese idioma. Que la interfaz acepte el código no es suficiente. Que los spans se reconstruyan no es suficiente. Que una auditoría pase no es suficiente.

**La medida del avance será el funcionamiento demostrable del programa en más idiomas, uno por uno, hasta 30/30.**
