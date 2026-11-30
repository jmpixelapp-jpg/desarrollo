# Orquestación explícita de fuentes editoriales

**Área propietaria:** Carpeta 3  
**Versión:** 0.1.0  
**Operación:** `editorial-analysis-workflow`

## Objetivo

Conectar resultados de analizadores que ya disponen de adaptador editorial al agregador y al informe priorizado, evitando que el anfitrión tenga que construir manualmente `options.sources` para este primer conjunto de fuentes.

La operación se ejecuta únicamente cuando el anfitrión recibe una solicitud explícita `editorial-analysis-workflow`. No se activa al cargar un libro ni por ejecutar otra auditoría.

## Fuentes admitidas en esta entrega

| Operación fuente | Entrada explícita | Conversión editorial |
|---|---|---|
| `narrative-perspective-audit` | `options.events` | `adaptNarrativePerspectiveReportToEditorialFindings` |
| `narrative-open-thread-findings` | `options.report` | Adaptador de hilos abiertos existente |

Se admite una o ambas fuentes por solicitud. Cada fuente requiere `sourceId` único y opciones propias. No se permite repetir una operación en el mismo workflow.

## Contrato de solicitud

```ts
{
  requestId: string,
  projectId: string,
  documentIds: [string],
  operation: "editorial-analysis-workflow",
  options: {
    sourceRequests: [
      {
        sourceId: string,
        operation: "narrative-perspective-audit" | "narrative-open-thread-findings",
        options: Record<string, unknown>
      }
    ]
  }
}
```

- `sourceRequests` debe contener entre 1 y 2 elementos.
- `sourceId` no puede estar vacío y tiene un máximo de 80 caracteres.
- Cada fuente debe pertenecer a la lista admitida; otras capacidades no se ejecutan como fallback.
- Se exige un único snapshot, coincidente con el proyecto y documento solicitados.
- Las entradas pasan por la validación propia de cada handler/adaptador.
- El workflow conserva advertencias, omisiones, limitaciones, hallazgos y estado parcial por fuente.
- La agregación rechaza IDs de fuente o hallazgos duplicados; no fusiona ni promueve diagnósticos.
- La cancelación se comprueba antes y después de cada fuente y antes de componer el informe.

## Límites deliberados

Esta primera versión no ejecuta `text-quality`, `style-metrics`, recurrencia de entidades ni recurrencia de afirmaciones dentro del informe editorial. Sus salidas actuales no son todavía hallazgos compatibles con la taxonomía editorial 1.1.0, o carecen de un adaptador de hallazgos validado. Convertir métricas o reportes brutos directamente en hallazgos inventaría una semántica que no está definida.

Tampoco ejecuta auditores narrativos no registrados en el registro snapshot-first. Una operación ausente sigue fallando cerrada.

La confianza continúa sin calibrar y la prioridad sigue derivándose únicamente de la gravedad ya declarada por cada adaptador. No se genera una batería automática de análisis.

## Pruebas de aceptación añadidas

- Ejecución conjunta de las dos fuentes admitidas.
- Conservación de procedencia y evidencia UTF-16 exacta.
- Propagación de cobertura parcial desde upstream.
- Rechazo de IDs duplicados y operaciones no admitidas.
- Cancelación antes de iniciar fuentes.

La validación de typecheck, build, suite y workflows de integración debe registrarse para el commit concreto; la existencia de estas pruebas no equivale a su ejecución.
