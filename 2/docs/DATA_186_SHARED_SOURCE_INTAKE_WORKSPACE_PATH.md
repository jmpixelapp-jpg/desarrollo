# DATA-186 — fuente única de verdad para el workspace privado de adquisición

**Fecha:** 4 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Estado:** CI de compilación y pruebas aprobada sobre el commit de código `b849340220bbc262a046759c08c5c294802fa5a2`; el HEAD documental más reciente tiene un workflow Área 2→3 en curso.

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

## Validación CI observada sobre el código DATA-186

- Workflow Área 2→3 [#47467894870](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47467894870), commit `b849340220bbc262a046759c08c5c294802fa5a2`: **SUCCESS**.
- Build independiente de Área 2: success. Build independiente de Área 3: success.
- Preparación del workspace privado de 30 idiomas/97 tags/194 slots: success.
- Auditoría de disponibilidad e integridad del intake: success.
- Auditoría de calidad del corpus original asistido por IA: success.
- Suite completa de Área 2: **1.295/1.295 pruebas aprobadas; 0 fallidas**. DATA-186 aparece como pruebas 1023 y 1024, ambas success.
- Suite completa de Área 3: **2.718/2.718 pruebas aprobadas; 0 fallidas**.
- Integración real Área 2→3: **16/16 pruebas aprobadas; 0 fallidas**.
- Adquisición externa/minería/cola de exportación permanecieron skipped por la política vigente; no se adquirió material externo.
- Tras el commit probado, solo se actualizaron documentos; el workflow Área 2→3 del HEAD documental posterior está en curso.

## Próximos pasos

1. Confirmar el workflow Área 2→3 del HEAD documental más reciente.
2. Resolver por separado los errores TypeScript de Área 1 para repetir la integración transversal.
3. Mantener PR #350 abierta hasta que los checks requeridos puedan aceptarse; no fusionar por asumir que los errores de Área 1 son irrelevantes para la puerta transversal.
