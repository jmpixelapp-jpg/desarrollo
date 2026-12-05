# DATA-186 — fuente única de verdad para el workspace privado de adquisición

**Fecha:** 4 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Estado:** implementación en PR #350; CI del nuevo HEAD pendiente.

## Problema práctico

DATA-185 corrigió el informe de cobertura para que leyera el intake v2, pero la revisión ampliada encontró otras dos constantes independientes con el mismo path en el preparador y en el importador JSONL. Aunque las rutas coincidían, podían divergir otra vez si cada script cambiaba de versión por separado.

## Cambio realizado

Se crea `2/scripts/source-intake-workspace-path.mjs`, que exporta `DEFAULT_SOURCE_INTAKE_WORKSPACE` como única fuente de verdad.

Los cuatro flujos ahora comparten esa constante:

- Preparación: `prepare-original-source-intake.mjs`.
- Auditoría: `audit-original-source-intake.mjs`.
- Persistencia desde JSONL: `ingest-source-corpus-jsonl.mjs`.
- Cobertura: `report-original-source-coverage.mjs`.

Se conservan los nombres de constantes exportados previamente por los scripts para no romper consumidores existentes. La opción explícita `--workspace` sigue permitiendo aislar pruebas y usar un workspace distinto cuando el comando la autoriza.

## Regresión automatizada

Nuevo test `tests/source-intake-workspace-path.test.mjs`:

1. Comprueba que preparación, auditoría, ingesta y cobertura resuelven exactamente la misma ruta.
2. Comprueba que el nombre final es `.private-source-intake-v2`.
3. Comprueba que el CLI de cobertura hereda el default canónico.
4. Comprueba que el CLI JSONL hereda ese default si se solicita persistencia privada.
5. Comprueba que un `--workspace` explícito conserva su valor.

## Seguridad y alcance

- No abre, lee, reubica ni sobrescribe documentos del workspace.
- No migra ni elimina el workspace v1.
- No cambia esquemas JSONL, hashes, firmas, validación de derechos ni estados de revisión.
- No modifica las puertas G-DATA-30/G-EXTRACT-30.
- No habilita descargas o procesamiento de corpus externo.
- Los manifiestos con revisión declarada aún requieren autenticación de atestaciones y revisión independiente; este cambio no amplía confianza.

## Archivos

- Nuevo: `2/scripts/source-intake-workspace-path.mjs`.
- Nuevo: `2/tests/source-intake-workspace-path.test.mjs`.
- Modificados: preparador, auditor, importador JSONL y reporte de cobertura.

## Validación pendiente

Ejecutar build y suite de Área 2, más workflow Área 2→3, sobre el HEAD que incluye DATA-186. La validación previa de DATA-185 no debe extrapolarse a este nuevo código.

## Próximo paso

Si CI pasa, conservar ambos incrementos DATA-185/DATA-186 en PR #350 y esperar el check transversal general, que en el ciclo anterior estaba bloqueado por errores TypeScript independientes de Área 1.
