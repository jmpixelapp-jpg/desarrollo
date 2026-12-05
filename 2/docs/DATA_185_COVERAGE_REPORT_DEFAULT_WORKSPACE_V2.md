# DATA-185 — unificar el workspace predeterminado de cobertura e intake

**Fecha:** 4 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Estado:** validación de Área 2→3 aprobada en CI; integración transversal bloqueada por errores de compilación ajenos en Área 1.

## Defecto reproducido por inspección de código

El flujo vigente de recepción prepara el workspace privado en `2/.private-source-intake-v2` y el auditor `audit-original-source-intake.mjs` usa esa misma ruta por defecto. La cola DATA-149/150 también consume el auditor y, por tanto, sigue el workspace v2.

Sin embargo, el informe DATA-51 `report-original-source-coverage.mjs` conservaba como valor por defecto `2/.private-source-intake` (workspace heredado v1). Al ejecutar `report:original-coverage` sin `--workspace`, el informe podía consultar un staging antiguo y no reflejar los recursos recibidos por el circuito actual.

## Corrección implementada

- El auditor exporta su constante `DEFAULT_WORKSPACE` como única fuente de verdad del intake.
- DATA-51 importa esa constante; deja de mantener una ruta local duplicada.
- El valor predeterminado del informe pasa automáticamente a `.private-source-intake-v2`.
- Se añade una regresión que compara las constantes del auditor y del informe, verifica el sufijo v2 y comprueba el argumento por defecto del CLI.
- La ruta `--workspace` explícita se conserva para workspaces aislados, pruebas y compatibilidad.

## Seguridad y alcance

- No se lee ni modifica ningún manuscrito del workspace privado.
- No se copia contenido ni se cambian los bytes, manifiestos, firmas, hashes o estados de recepción.
- El informe sigue omitiendo texto fuente, IDs internos y hashes.
- El cambio no altera G-DATA-30, G-EXTRACT-30 ni la elegibilidad del producto.
- Los workspaces v1 existentes no se eliminan ni se migran automáticamente.

## Archivos modificados

- `2/scripts/audit-original-source-intake.mjs`
- `2/scripts/report-original-source-coverage.mjs`
- `2/tests/report-original-source-coverage.test.mjs`

## Validación CI observada

- Workflow Área 2→3 [#47467362562](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47467362562): **SUCCESS** sobre HEAD `1e3ffb9ce71bb8630678debde59d3a08c91e4378`.
- Build de Área 2: success; build de Área 3: success.
- Preparación del workspace privado 30/97/194: success; auditoría de disponibilidad/integridad: success; auditoría del corpus asistido por IA: success.
- Suite completa de Área 2: success, incluida la nueva regresión DATA-185.
- Suite completa de Área 3 e integración real Área 2→3: success.
- Adquisición externa, minería DATA-101/110 y exportación de cola: skipped por política vigente; no equivalen a adquisición realizada.
- Workflow transversal [#47467362564](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47467362564): failure antes de ejecutar Área 2, por errores TypeScript preexistentes en `1/src/language-document-runtime.ts` y `1/src/language-semantic-relations.ts`. Este fallo no corresponde a DATA-185.

## Próximos pasos

1. Resolver por separado los errores de Área 1 y repetir el workflow transversal.
2. Revisar la PR #350 y completar los checks requeridos antes de integrar.
3. Mantener sin cambios los workspaces privados v1/v2 y no alterar corpus ni gates.
