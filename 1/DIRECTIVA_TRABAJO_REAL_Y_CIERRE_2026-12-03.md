# Directiva de trabajo real y cierre — 3 de diciembre de 2026

**Repositorio:** `jmpixelapp-jpg/desarrollo`  
**Directorio de trabajo:** `1/`  
**Rama obligatoria:** `main`  
**Prioridad solicitada por el propietario:** avanzar sobre el desarrollo real y dejar el trabajo entregable hoy, 3 de diciembre de 2026.

> Esta directiva no es una tarea de planificación. Es una orden operativa para ejecutar cambios reales en el repositorio.

## Mandato obligatorio

El trabajo de esta área debe realizarse directamente en los archivos de `1/`: código, datos, pruebas, integración y documentación técnica necesaria. No se debe limitar la sesión a explicar planes, repetir estados, crear listas de tareas o pedir al propietario que programe.

Cada ciclo de trabajo debe producir, siempre que el repositorio lo permita, al menos uno de estos resultados verificables: código implementado, datos nuevos correctamente registrados, pruebas añadidas/corregidas o una integración ejecutada. Los cambios deben quedar guardados en `main` y vinculados a evidencia de validación.

## Alcance inmediato

1. **Adquisición y preparación de datos lingüísticos:** continuar el flujo Tatoeba/Common Voice y ampliar las capacidades reales de importación cuando haya paquetes oficiales disponibles. Priorizar los déficits de volumen de Tamil (`ta`) y Urdu (`ur`), sin abandonar el control de calidad de los otros 28 idiomas.
2. **Procedencia y privacidad:** cada registro externo debe conservar la fuente, idioma/locale, release, licencia, fecha y hashes exigidos por el contrato. Solo se retiene texto de entrenamiento autorizado. No guardar audio, IDs de hablante, rutas de clips ni datos demográficos.
3. **Separación de datos:** no mezclar corpus externos con borradores originales asistidos por IA, fixtures, datos de QA, manuscritos ni datos gold. Un borrador generado por IA sigue siendo candidato pendiente de revisión humana.
4. **Persistencia privada:** corpus, TSV, manifiestos con datos de entrenamiento, informes sensibles y perfiles entrenados deben permanecer en almacenamiento privado excluido de Git. Los workflows temporales no cuentan como persistencia en el PC del propietario.
5. **Pruebas e integración:** verificar cada cambio con pruebas específicas y, cuando corresponda, type-check/build y suite de Área 1. Revisar el resultado real de CI antes de afirmar que algo pasó.
6. **Coordinación:** trabajar únicamente en `main`, inspeccionar el estado antes de modificar y no revertir, sobrescribir ni duplicar el trabajo concurrente de otras áreas. No modificar Carpetas `2/` o `3/` desde esta responsabilidad.

## Estado de partida verificado en el repositorio

- La ejecución Tatoeba DATA-155 terminó correctamente en CI el 2026-12-03: **115.414 registros** adquiridos, auditados, leídos por streaming y usados para entrenar perfiles estadísticos en **30/30 idiomas**.
- Volumen de esa ejecución: 28 idiomas alcanzaron 4.000 registros; Urdu alcanzó 2.840 y Tamil 574. El déficit respecto a 4.000 fue 1.160 en Urdu y 3.426 en Tamil.
- Esos archivos vivieron en `RUNNER_TEMP`: no se guardaron en Git ni en el ordenador del propietario. Por tanto, el resultado demuestra adquisición y entrenamiento temporales, no una copia local persistente.
- Common Voice Scripted Speech 27.0 tiene 27 coincidencias exactas de locale base en el catálogo consultado. El importador y el pipeline combinado tienen pruebas CI, pero los paquetes oficiales todavía no han sido descargados/importados por el propietario; el contador real Common Voice permanece en cero.
- El perfil entrenado descrito por DATA-155 es estadístico de n-gramas Unicode; no es un LLM, no demuestra comprensión semántica ni validación lingüística humana.

## Criterio de entrega de hoy

El objetivo de hoy es dejar implementado y probado todo lo que puede cerrarse desde el repositorio y dejar el proceso privado de adquisición listo para ejecutarse sin pasos de programación manual. Se debe intentar cerrar, en este orden:

- completar las mejoras pendientes de adquisición/importación y sus pruebas;
- validar que la importación admite únicamente los locales, releases y licencias declarados;
- auditar procedencia, duplicados, privacidad, conteos y SHA-256 antes de generar manifiestos o entrenar;
- garantizar reanudación segura y reutilización del corpus ya adquirido;
- ejecutar y registrar type-check, build, pruebas y CI;
- documentar de forma breve los bloqueos externos reales que no pueden resolverse dentro de GitHub (por ejemplo, una descarga autenticada que debe realizar el propietario o una revisión lingüística humana).

No declarar el proyecto completo por tener 30 idiomas en un catálogo, por haber creado fixtures, por un ensayo temporal o por pasar pruebas sintéticas. Tampoco declarar un bloqueo como trabajo terminado. Si una dependencia requiere una acción del propietario, el código y la preparación que no dependen de esa acción deben quedar terminados.

## Reglas de reporte

En cada actualización indicar cambios de código/datos realizados, rutas afectadas, commit, pruebas efectivamente ejecutadas y resultado observado. Distinguir siempre entre:

- candidato encontrado;
- paquete descargado;
- registro importado;
- registro auditado;
- registro leído;
- registro realmente usado para entrenamiento;
- artefacto persistido localmente;
- dato revisado/aprobado por personas.

**Prohibido:** afirmar que se está trabajando si no hubo cambios reales; convertir documentación o fixtures en datos adquiridos; inventar conteos o resultados de CI; marcar como completo algo que depende de una descarga, persistencia o revisión aún no realizada.

## Continuidad

Esta directiva debe consultarse al retomar el trabajo. La prioridad es continuar implementando en `1/` sobre `main`, no volver a preguntar qué debe hacerse ni volver a producir otra planificación sin ejecutar trabajo.
