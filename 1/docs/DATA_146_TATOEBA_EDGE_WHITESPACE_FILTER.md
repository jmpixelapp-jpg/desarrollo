# DATA-146 — filtro de espacios periféricos en transcripciones Tatoeba

> **HISTÓRICO / SUPLANTADO — NO EJECUTAR:** esta ficha describe un pipeline, adquisición, auditoría o importación anterior de material lingüístico externo. La política vigente `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03` permite solo consulta lícita como referencia para desarrollo independiente; no autoriza copiar/descargar, importar, procesar, probar con texto externo, entrenar, redistribuir ni integrar esos materiales. No reutilizar corpus, perfiles o resultados históricos. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).


**Área:** Carpeta 1  
**Rama:** `main`  
**Estado:** filtro y regresión validados por Área 1 CI; integración cruzada con un fallo aislado de Carpeta 3  
**Fecha:** 2026-12-02

## Incidente de adquisición real

El ensayo temporal DATA-138 alcanzó 30/30 idiomas y aceptó **115.414 registros** antes de entrar en auditoría/lectura. La distribución fue 4.000 registros en 29 idiomas y 574 en tamil. La lectura streaming bloqueó el archivo en la línea 3.319 del idioma árabe (`invalidFields: [text]`). El contrato del lector exige que el texto no tenga espacios periféricos (`text.trim() === text`), mientras que la adquisición anterior solo comprobaba que `trim()` no dejase una cadena vacía y no modificaba el texto.

Este conjunto existió únicamente en `RUNNER_TEMP`; la ejecución terminó `failure`, no subió artifact y no dejó corpus en Git ni en el equipo local. El volumen no se declara persistido ni entrenado.

## Corrección

- El normalizador Tatoeba descarta ahora texto con espacios periféricos mediante el motivo `surrounding-whitespace`.
- No se aplica `trim()` al texto aceptado; se conserva el contenido fuente byte por byte y su SHA-256.
- El auditor Tatoeba aplica la misma condición, de modo que no se acepte un registro importado manualmente que incumpla el contrato del lector.
- El contador de descartes se refleja en `skipped` por idioma; se mantienen procedencia, licencia, atribución y demás validaciones.

## Pruebas

La suite de adquisición incluye casos de espacio inicial, espacio final, tabulación y salto de línea, además de comprobar que un registro sin espacios periféricos conserva exactamente su texto.

## Siguiente ensayo

Después de CI, repetir el flujo DATA-138 con el filtro nuevo: adquisición → auditoría → manifiesto → lector streaming → perfil estadístico Unicode. El ensayo solo se acepta si no quedan registros inválidos en ninguna fase y si el total leído coincide con el auditado y adquirido. El resultado seguirá siendo temporal del runner salvo que se ejecute la adquisición en almacenamiento privado local.

## Evidencia CI

Área 1 [#47029409057](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47029409057): `success`, **1.767/1.767 pruebas PASS**, cero fallos. Ese job verificó el filtro y los cuatro casos de espacio periférico con los fixtures de cadenas escapadas. La versión del fixture que genera tabulación/salto de línea mediante `String.fromCharCode` también terminó en Área 1 [#47029495409](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47029495409), `success`, **1.767/1.767 pruebas PASS**. La integración cruzada [#47029495383](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47029495383) falló únicamente en Carpeta 3, test 629 de clasificación de conectores temporales en español/portugués; los builds de las tres carpetas, suites de Carpetas 1/2 y la integración real entre áreas pasaron.


La regresión de ingestión contada y el control del auditor frente a hashes recalculados quedaron validados en Área 1 [#47030325941](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47030325941): `success`, **1.769/1.769 pruebas PASS**, cero fallos. La integración cruzada [#47030325885](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47030325885) seguía en ejecución al registrar este resultado.
