# DATA-185 — unificar el workspace predeterminado de cobertura e intake

**Fecha:** 4 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Estado:** implementación en rama; validación CI pendiente.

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

## Validación pendiente

Ejecutar la prueba focal `node --test 2/tests/report-original-source-coverage.test.mjs`, la suite completa de Área 2 y los workflows aplicables sobre este commit. No declarar el cambio validado hasta observar resultados CI del SHA exacto de esta rama.

## Próximos pasos

1. Confirmar la prueba focal y la suite completa.
2. Confirmar en CI que el informe DATA-51 predeterminado observa el mismo workspace que DATA-179/180.
3. Integrar mediante PR sin tocar el contenido de otros workspaces ni las ramas de adquisición simultáneas.
