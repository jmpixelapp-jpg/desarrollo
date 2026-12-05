# DATA-184 — límites atómicos del presupuesto UTF-16 en la estructura de fuente

**Fecha:** 5 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Base inspeccionada:** `main` en `74845407f21315366e487a311bcd4be38e12a8f9`  
**Rama de trabajo:** `area2/data184-utf16-structure-budget-boundaries`  
**Estado:** cambio de código y regresiones incorporados; CI de la rama pendiente.

## Problema reproducido por inspección

El escáner de líneas comprobaba el presupuesto antes de leer el carácter actual, pero no comprobaba el ancho completo del separador o punto de código que empezaba dentro del presupuesto:

- Un `CRLF` podía empezar en la última unidad permitida y consumirse como dos unidades, declarando procesado un offset superior a `maxTextUnits`.
- Un punto de código suplementario podía cruzar el límite UTF-16. La salida debía conservar el par sustituto completo o dejarlo íntegramente pendiente; nunca emitir la mitad como texto preparado.

## Cambio aplicado

En `src/source-structure-observations.ts`:

1. El escáner calcula el ancho del separador antes de consumirlo.
2. Si un `CRLF` cruza el límite, detiene el escaneo al inicio de la línea actual y no emite ni la línea incompleta ni el separador parcial.
3. Antes de avanzar un punto de código, comprueba que sus unidades UTF-16 completas caben en el presupuesto.
4. Conserva las líneas y separadores completos ya procesados antes del punto de corte.
5. La versión del observador cambia de `0.2.2` a `0.2.3`.

No se modifica el texto fuente ni se normaliza su contenido.

## Regresiones añadidas

`tests/source-structure-observations.test.mjs` añade tres escenarios: CRLF que cruza el límite; línea completa previa seguida de CRLF que queda pendiente; y par sustituto Unicode cuyo segundo elemento cae fuera del presupuesto. Las aserciones verifican offsets, superficies literales y que `processedTextUnits` nunca supere el límite.

## Validación y límites

- Cambio y pruebas guardados en esta rama.
- Build y suite de Área 2 todavía pendientes de CI; no declarar PASS antes de una ejecución no cancelada.
- Las pruebas son sintéticas y mecánicas; no certifican calidad lingüística, naturalidad ni gold.
- No cambia el inventario de escritos, la cobertura de idiomas/tags ni los gates DATA-30/G-EXTRACT-30.
- No se descargó texto externo en este cambio. La autorización DATA-159 y las restricciones posteriores del `README.md`/bloqueo global contienen instrucciones incompatibles; los importadores genéricos siguen bloqueados.

## Próximos pasos

1. Validar build y suite de Área 2 en CI sobre el HEAD de esta PR.
2. Revisar el resto de límites UTF-16 en lectores de citas, números y unidades para evitar cortes a mitad de grafema.
3. Resolver la política vigente de las fuentes externas en una autorización específica de DATA-30; no activar importadores genéricos ni contar corpus externo como original.
4. Continuar midiendo cobertura exacta 30/97 sin inferir tags regionales a partir del idioma base.
