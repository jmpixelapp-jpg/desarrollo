# Registro histórico — bloqueo de COMPRENSIÓN-30 sustituido

> **ESTE DOCUMENTO NO ES UNA INSTRUCCIÓN OPERATIVA VIGENTE.** Su decisión histórica de bloquear el inicio de COMPRENSIÓN-30 quedó revocada el 4 de diciembre de 2026 y no debe utilizarse para detener trabajo.

## Regla vigente

Las carpetas 1 (RUNTIME-30), 2 (DATA-30) y 3 (COMPRENSIÓN-30) desarrollan, prueban y documentan sus componentes **simultáneamente y de forma continua**. Ninguna carpeta espera a que otra termine una fase para comenzar o continuar trabajo independiente.

Las dependencias reales se resuelven mediante contratos versionados, adaptadores, fixtures propios identificados y pruebas de integración progresivas. Si un DTO, snapshot o documento todavía no existe, se registra esa dependencia concreta y se continúa con los módulos, pruebas unitarias y tareas que no dependan de él.

RUNTIME-30 y DATA-30 condicionan únicamente las integraciones y declaraciones de aceptación que requieran sus entradas reales. No bloquean la implementación de COMPRENSIÓN-30. COMPRENSIÓN-30 mantiene sus propios criterios de evaluación, evidencia y revisión independiente; trabajar en paralelo no equivale a declarar aceptación.

Autoridad vigente: [arquitectura maestra](../../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md), [mandato de Carpeta 3](../INSTRUCCIONES_IA.md), [responsabilidad de COMPRENSIÓN-30](../RESPONSABILIDAD_Y_PLAN_FASE_3_COMPRENSION_30.md) y [estado de las tres áreas](../../ESTADO_INICIAL_FASES_30_IDIOMAS.md).

## Valor histórico

El contenido anterior documentaba los bloqueos, métricas y dependencias observados antes de la decisión del propietario. Se conserva en el historial de Git; sus cifras no deben interpretarse como estado actual ni sus instrucciones como vigentes.
