# DATA-143 — presupuesto global de reintentos y circuito de adquisición

**Área:** Carpeta 1  
**Rama:** `main`  
**Estado:** implementación publicada; CI de la regresión del circuito en curso  
**Fecha:** 2026-12-02

## Problema corregido

DATA-141 limitaba una espera de `Retry-After` por respuesta, pero una secuencia de varios `429` en distintas páginas/licencias podía consumir múltiples periodos de espera. Los fallos por timeout o HTTP 5xx también podían repetirse a través de los 30 idiomas sin un presupuesto compartido.

## Contrato nuevo

- La adquisición completa comparte un solo presupuesto de espera, predeterminado en **120.000 ms**.
- Se descuentan de ese presupuesto los `Retry-After`, los backoffs de HTTP transitorio y la pausa de reintento por timeout.
- Cuando una espera solicitada supera el tiempo restante, se registra `retry-budget-exceeded` y se abre el circuito.
- Dos timeouts consecutivos dentro de una consulta abren el circuito como `upstream-timeout`.
- Tras abrirse el circuito, las demás lenguas se registran como no consultadas por `retry-budget-exhausted`; no se siguen enviando peticiones al origen.
- Los informes contienen presupuesto máximo/usado/restante y estado de bloqueo, no texto de oraciones.

## Configuración de DATA-138

El ensayo ampliado utiliza:
- timeout por petición: **15.000 ms**;
- presupuesto acumulado de espera: **60.000 ms** para toda la ingesta de los 30 idiomas;
- páginas de hasta 1.000 registros;
- progreso seguro por página e idioma.

## Pruebas

Las regresiones verifican:
1. Una respuesta `HTTP 503` no supera el presupuesto total.
2. Al agotar el presupuesto, no se consultan las demás lenguas.
3. Dos timeouts consecutivos abren el circuito y evitan consultas repetidas.
4. Un `Retry-After: 3600` queda bloqueado sin esperar una hora.
5. Los reintentos HTTP 429/503 recuperables siguen funcionando cuando hay presupuesto suficiente.

## Concurrencia del workflow

El workflow de Área 1 asigna un grupo de concurrencia dedicado a ejecuciones marcadas como live corpus. Las ejecuciones nuevas del mismo grupo cancelan la anterior, evitando que dos adquisiciones especiales consuman la API al mismo tiempo. El grupo se añadió después del intento `#47026061185`; no se afirma que pueda cancelar retroactivamente esa ejecución.

## Límites

Un circuito abierto deja la adquisición parcial y bloquea auditoría final/lector/entrenamiento. No se rebajan los requisitos de licencia, atribución, privacidad o QA. Los registros parciales no se cuentan como corpus disponible ni como entrenamiento terminado.

## Evidencia CI

Workflow Área 1 [#47026616652](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47026616652): `success`, type-check/build y suite **1.761/1.761 PASS**, 0 fallos y 0 cancelaciones. La integración cruzada [#47026616684](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47026616684) seguía en ejecución al documentar este estado; no se declara aprobada todavía.

## Resultado de integración cruzada

La suite de Área 1 pasó en [#47026616652](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47026616652): 1.761/1.761, 0 fallos. El workflow cruzado [#47026616684](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47026616684) terminó `failure` únicamente en la suite unitaria de Carpeta 3: `3/tests/multilingual-modality-candidates.test.mjs`, test 955, que espera un punto final en la oración completa (`The rule says you must wait and leave.`) pero recibe el texto sin ese punto. Las suites de Carpetas 1 y 2 y la prueba de integración real entre áreas terminaron `success`. No se modificó Carpeta 3 desde este frente.
