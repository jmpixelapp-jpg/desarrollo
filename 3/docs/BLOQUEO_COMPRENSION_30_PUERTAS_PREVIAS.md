# Corrección de decisión — 2026-12-01\n\nEste documento conserva la evidencia de las puertas de integración que estaban pendientes en la fecha de revisión. **Su decisión de bloquear el desarrollo de Área 3 queda sustituida:** las puertas RUNTIME-30 y DATA-30 condicionan la integración y validación con datos reales, pero no impiden construir COMPRENSIÓN-30 en paralelo. Área 3 debe desarrollar sus analizadores propios con fixtures originales, sin duplicar runtime ni adquisición. No declarar aceptación integrada hasta recibir snapshots/DTOs reales y superar evaluación por idioma.\n\n---\n\n# Bloqueo operativo de COMPRENSIÓN-30 por puertas previas

**Fecha de revisión:** 2026-12-01  
**Área:** 3 — comprensión de escritos  
**Estado:** BLOQUEADA por prerrequisitos; no declarar avance COMPRENSIÓN-30.

## Decisión de secuencia

La arquitectura maestra `ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md` fija el orden obligatorio:

1. RUNTIME-30 (Área 1).
2. DATA-30 (Área 2).
3. COMPRENSIÓN-30 (Área 3).

Área 3 no debe sustituir la falta de runtime o adquisición implementando extractores duplicados, ni llamar comprensión a pruebas superficiales o fixtures. La responsabilidad de adquisición pertenece a Área 2; Área 3 consume los documentos y DTOs versionados cuando estén disponibles.

## Evidencia consultada en el repositorio

| Área | Archivo vigente consultado | Evidencia declarada | Resultado para la puerta |
|---|---|---|---|
| 1 — RUNTIME-30 | `1/ESTADO_Y_PROGRESO.md` | Catálogo 30/30 y recorrido smoke 30/30; la aceptación integral RUNTIME-30 sigue pendiente. El recorrido es técnico y usa muestras sintéticas, no certifica calidad lingüística ni variantes. | No se acredita cierre integral RUNTIME-30. |
| 1 — detalle de ejecución | `1/PLAN_DE_TRABAJO.md` | Registra pruebas de integración y CI; también enumera variantes regionales, pruebas negativas/ambiguas y calibración humana como pendientes. | CI técnica no equivale a aceptación lingüística integral. |
| 2 — DATA-30 | `2/ESTADO_Y_PROGRESO.md` | Declara G-EXTRACT-30 0/30, corpus literario/dialogal humano recibido 0 e interpretación bloqueada. Declara también RUNTIME-30 0/30 aceptados bajo su criterio de recorrido integrado. | DATA-30 no superada; bloqueo explícito. |
| 2 — plan | `2/PLAN_DE_TRABAJO.md` | Mantiene como prioridad la obtención funcional de datos en 30 idiomas y exige superar G-DATA-30 y G-EXTRACT-30 antes de interpretar. | Área 2 sigue en fase previa. |

Las declaraciones de cada carpeta pueden usar criterios/contadores distintos; no se armonizan por inferencia. Antes de abrir COMPRENSIÓN-30, el propietario del proyecto debe publicar un estado de puerta coherente y verificable para RUNTIME-30 y DATA-30.

## Consecuencia para Área 3

- No aumentar el contador COMPRENSIÓN-30 por códigos admitidos, perfiles, smoke tests, delimitadores, fixtures sintéticos o módulos exportados.
- No declarar integración narrativa 30/30 ni precisión semántica sin datos versionados y evaluación por idioma/fenómeno.
- Mantener los auditores existentes como código disponible, no como capacidad aceptada en 30 idiomas.
- No crear corpus humanos, no descargar fuentes de terceros y no modificar archivos fuera de `3/`.
- Preservar las pruebas sintéticas existentes solo como QA, claramente etiquetadas.
- La demo de coherencia global es una prueba de integración con anotaciones sintéticas; no supera ninguna puerta lingüística.

## Criterios para desbloquear esta área

1. Área 1 publica estado RUNTIME-30 por idioma, con recorrido principal integrado, pruebas específicas y CI reproducible; los estados parciales y variantes faltantes permanecen visibles.
2. Área 2 publica estado DATA-30/G-EXTRACT-30 por idioma y variante, con documentos originales propios o autorizados, procedencia, derechos/privacidad, hashes, extracción, particiones y revisiones gold cuando aplique.
3. El anfitrión entrega a Área 3 snapshots y DTOs versionados serializables, con documento/revisión/idioma/variante, evidencia UTF-16, cobertura, advertencias y omisiones.
4. Área 3 valida el contrato de entrada y comienza integración de comprensión por fenómeno, con fixtures sintéticos solo para pruebas de contrato y datos autorizados para evaluación.
5. La aceptación se mide individualmente por idioma y fenómeno; no se promedian idiomas ausentes ni se convierten faltantes en ceros.

## Acción operativa inmediata

Área 3 deja de ampliar auditorías secundarias mientras RUNTIME-30 y DATA-30 estén bloqueadas. El siguiente trabajo válido dentro de esta carpeta es mantener la interfaz de consumo preparada, revisar cambios reales de los DTOs upstream y ejecutar pruebas de integración cuando los productores publiquen entradas utilizables. Cualquier cambio de código deberá responder a una incompatibilidad demostrada o a una entrada real disponible, no a datos inventados.

## Procedencia

Revisión de documentación versionada de `1/`, `2/` y la arquitectura raíz. No se modificó código ni documentación de otras áreas. Este informe no sustituye una auditoría directa de datos privados, recursos no versionados ni CI fuera de las evidencias declaradas en esos archivos.
