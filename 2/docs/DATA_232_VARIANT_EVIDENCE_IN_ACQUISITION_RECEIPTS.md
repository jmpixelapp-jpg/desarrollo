# DATA-232 — Evidencia de variante en recibos de adquisición

**Fecha:** 7 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Estado:** implementación y regresiones añadidas; validación CI pendiente.  
**Dependencia:** DATA-231, rama `area2/data231-variant-evidence-current-main-20261207`.

## Objetivo

Conectar la evaluación de variantes lingüísticas de DATA-231 con el proceso real de observación de adquisiciones. Cada recibo debe conservar el resultado de variante del documento y cada fila de cobertura debe agregar los estados por tag exacto, sin heredar una validación regional del idioma base.

## Cambios implementados

- `source-acquisition-batch.ts` consume `assessSourceLanguageVariant(language, languageTag, text)` sobre el snapshot original. El resultado se incorpora en `languageVariantAssessment` del recibo individual.
- La cobertura exacta por variante incorpora `variantAssessmentStatusCounts` para `consistent`, `mismatch`, `mixed`, `unverifiable`, `not-applicable` y `not-profiled`.
- Para perfiles con regla ortográfica limitada implementada (en esta versión, zh-Hans/zh-Hant), `mismatch`, `mixed` y `unverifiable` generan un requisito de revisión y no se consideran evidencia regional suficiente.
- Los tags regionales sin reglas propias permanecen `not-profiled`; ese estado queda visible y no se transforma en error ni en validación positiva.
- Los tags base permanecen `not-applicable`.
- Los diagnósticos conservan los contadores de pares distintos y no incluyen ni reproducen el texto fuente.
- El contrato de lote sube de versión 0.5.0 a 0.6.0.

## Pruebas añadidas

En `tests/source-acquisition-batch.test.mjs` se agregan cinco regresiones:

1. Dos pares ortográficos distintos compatibles con zh-Hans producen `consistent` y se agregan en la cobertura.
2. Grafías tradicionales en un documento declarado zh-Hans producen `mismatch` y requieren revisión.
3. Repetir cuarenta veces un único carácter no satisface el umbral de dos pares distintos: el estado es `unverifiable`.
4. Mezclar grafías simplificadas y tradicionales conserva el estado `mixed`.
5. `es-MX` continúa `not-profiled` y `zh` base `not-applicable`; ninguno se presenta falsamente como variante regional comprobada.

Los textos de estas pruebas son fixtures sintéticos. No son corpus reales, no aportan cobertura y no entrenan ningún modelo.

## Límites

- El perfil regional activo sigue siendo una señal ortográfica acotada para chino simplificado/tradicional. No es detección dialectal general, conversión de escritura ni certificación de naturalidad.
- Los otros 89 tags del catálogo sin reglas regionales específicas siguen sin perfil regional. Este cambio no amplía artificialmente esa cobertura.
- Este cambio corresponde al intake author-owned de DATA-30; no reclasifica corpus externos como originales humanos ni altera sus manifiestos/licencias.
- No descarga datos ni ejecuta entrenamiento neuronal. El cambio mejora la calidad de los recibos que pueden alimentar etapas posteriores.
- No abre G-DATA-30, G-EXTRACT-30 ni ningún gate de aceptación.

## Validación

Comando focal local: `npm --prefix 2 run build && node --test 2/tests/source-acquisition-batch.test.mjs`.  
Suite completa: `npm --prefix 2 test`.

La ejecución debe considerarse **pendiente** hasta que GitHub Actions complete build, prueba focal, suite de Área 2 e integración dependiente. La imposibilidad de ejecutar un clon local desde este entorno no se sustituye por una afirmación de pruebas exitosas.

## Dependencia y siguiente paso

La rama DATA-232 se creó desde el HEAD de DATA-231 y su PR se dirige a esa rama, no directamente a `main`. Primero debe aceptarse DATA-231; después se integra DATA-232 y se comprueba el contrato contra los recibos consumidos por COMPRENSIÓN-30.

Siguiente trabajo independiente: continuar la adquisición externa de datos con manifiestos por fuente/obra y el tratamiento privado permitido; no confundir inspección de metadatos, fixtures o registros candidatos con textos adquiridos y preparados.
