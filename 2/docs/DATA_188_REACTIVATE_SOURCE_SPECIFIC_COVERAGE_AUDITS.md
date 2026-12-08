# DATA-188 — reactivación de auditorías locales de cobertura externa y solapamiento

**Fecha:** 2026-12-08  
**Área:** 2 — DATA-30  
**Rama:** main

## Problema corregido

Dos herramientas de auditoría propias de DATA-30 seguían invocando el hard-stop histórico de RUNTIME-30 (external-corpus-policy.mjs), a pesar de que DATA-159 autoriza el uso de corpus externos para desarrollo, entrenamiento y evaluación bajo controles por fuente y licencia.

- audit-external-training-coverage.mjs no podía medir las recepciones y brechas 30/97.
- audit-cross-source-owned-overlap.mjs no podía comparar los preparados privados con los escritos originales para detectar posibles solapamientos.

La restricción global era incorrecta para estas operaciones de solo lectura y control de calidad.

## Cambios realizados

1. Retirado el hard-stop de RUNTIME-30 de ambos auditores de DATA-30.
2. Los comandos npm ahora invocan las implementaciones locales de Área 2.
3. Los auditores conservan sus validaciones internas: esquema del registro externo, estados de fuente, licencias admitidas, procedencia, tags exactos, integridad, límites de tamaño, rutas privadas y privacidad de los informes.
4. Reactivada la prueba de solapamiento entre corpus. El fixture agregado de cobertura externa permanece excluido temporalmente porque su distribución detallada Tatoeba corresponde al snapshot 2026-12-03, mientras el registro ya declara la importación 2026-12-08.
5. Actualizada la prueba de entrypoints para comprobar que las auditorías locales no dependen del hard-stop global.
6. El workflow de integración Área 2–3 ejecuta ahora el auditor de solapamiento de forma explícita; cuando el runner no dispone de staging privado, informa que no pudo evaluar corpus externos en lugar de declarar cero solapamientos.

## Límites de seguridad y alcance

Este cambio no habilita una descarga nueva, no cambia licencias, no aprueba obras individuales, no habilita el texto completo de PleIAs, no permite reutilizar para entrenamiento snapshots históricos de Tatoeba y no modifica las restricciones específicas de Common Voice o Wikisource. Solo vuelve ejecutables dos auditorías que leen recibos y corpus ya admitidos y aplican sus propias comprobaciones.

Los corpus privados siguen fuera de Git. Los informes agregados no deben exponer textos, identificadores individuales, hashes por documento ni rutas privadas.

## Validación

La prueba audit-cross-source-owned-overlap.test.mjs vuelve a formar parte de npm test --prefix 2. La prueba external-training-coverage-audit.test.mjs sigue temporalmente retirada hasta conciliar el recibo de distribución Tatoeba con la última importación; no se oculta esa discrepancia ni se usa el snapshot antiguo como si fuera actual. La validación integral queda a cargo del workflow Area 2-3 narrative integration disparado por estos cambios.

## Próximo paso

Ejecutar ambos auditores con los recibos privados disponibles y utilizar la matriz resultante para priorizar nuevas adquisiciones verificables en los idiomas y tags con menor cobertura.
