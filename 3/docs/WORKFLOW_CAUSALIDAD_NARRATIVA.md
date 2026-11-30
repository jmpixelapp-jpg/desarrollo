# Integración de causalidad anotada en el workflow editorial

**Fecha:** 2026-11-30. **Operación interna:** `narrative-causality-findings`.

## Entrada explícita
La fuente exige `coverage` (`complete-document` o `partial`), `events` y `links`. Los eventos declaran identidad, línea temporal, estado, orden y evaluación de causa. Los vínculos declaran extremos, relación, estado y evidencia textual propia. Se aplican los límites y validaciones de `narrative-causality-audit.ts`.

## Composición
1. Ejecuta `auditNarrativeCausality` sobre el snapshot resuelto.
2. Reutiliza `adaptNarrativeCausalityReportToEditorialFindings`.
3. Agrega los hallazgos al lote editorial y genera el informe priorizado.
4. Propaga exclusiones ambiguas como cobertura parcial y omisiones.

## Garantías
- Correlación no se convierte en causalidad.
- La ausencia de causa solo produce señal con cobertura declarada completa.
- No se extraen eventos, causas, intenciones ni cronología del texto.
- Todas las salidas permanecen `candidate/unreviewed`; el manuscrito no se modifica.
- El host invoca la fuente expresamente. No existe conexión automática de productor upstream.

## Pruebas
Se añadieron casos de vínculo temporal invertido con tres evidencias, parcialidad por evento ambiguo y rechazo de entrada sin cobertura/vínculos. CI pendiente hasta que termine la ejecución del commit.
