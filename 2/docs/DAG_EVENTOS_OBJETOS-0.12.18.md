# Etapa DAG de menciones objeto–acción — 0.12.18

**Área:** 2 — Inteligencia narrativa  
**Módulo:** object-event-mentions  
**Operación del proveedor:** narrative-object-event-mentions  
**Versión del paquete:** 0.12.18  
**Registro:** 0.3.0 · **Contrato común:** 1.0.0  
**Estado:** implementación y pruebas validadas por CI sobre cc7018cfb42b48c1d11c37a054d12386d660fe96.

## Propósito y separación semántica

Esta etapa ejecuta el descubridor léxico existente mediante el planificador y el runner de primera parte. No introduce un algoritmo distinto ni interpreta una coocurrencia como relación sintáctica. El resultado es un conjunto de propuestas `review-required` o `ambiguous`; no produce eventos confirmados, no decide quién actuó, no resuelve posesión y no infiere cronología o causalidad.

La revisión explícita `narrative-object-event-review` continúa separada y provider-only. Para integrarla en el DAG habrá que definir un artefacto de decisiones humanas versionado, procedencia de esas decisiones y comportamiento de revisión obsoleta. La operación `narrative-action-relations` también queda fuera del DAG hasta definir sus propias entradas y salidas.

## Descriptor de módulo

| Campo | Valor |
|---|---|
| ID estable | `object-event-mentions` |
| Operación | `narrative-object-event-mentions` |
| Ruta | `src/narrative-object-event-mentions.ts` |
| Handler | Primera parte, en `getBuiltInNarrativeHandlers` |
| Lenguaje | Catalog-driven; la disponibilidad real depende de datos y léxico aportados |
| Capacidad | `narrative-object-event-mentions.object-action-cooccurrence` |
| Default / máximo candidates | 5.000 / 5.000 por invocación |
| Contrato común | 1.0.0, sin cambios |

## Artefactos de entrada

| Artifact ID | Scope | Payload mínimo | Validación |
|---|---|---|---|
| `narrative.document-snapshot-set` | documents | `{documents: DocumentSnapshot[]}` | El runner y el handler exigen proyecto, documentos y revisiones exactos del plan |
| `narrative.object-catalog` | project | `{contractVersion:"1.0.0",objects:[{projectId,id,canonicalName,aliases?}]}` | Versión exacta, IDs únicos, mismo proyecto, alias únicos, arrays densos |
| `narrative.object-action-lexicon` | project | `{contractVersion:"1.0.0",entries:[{phrase,eventKind}]}` | Versión exacta, campos explícitos; el productor verifica kinds y duplicados |
| `narrative.object-event-context-markers` | project | `{contractVersion:"1.0.0",markers:[{phrase,kind}]}` | Versión exacta; kinds negation/modality/conditional/reported; hasta 2.000 marcadores |

Los tres contratos de proyecto se entregan por el caller; el módulo no inventa objetos ni clases de acción. Los artefactos deben corresponder al mismo projectId que el snapshot y la solicitud.

## Artefacto de salida

`narrative.object-event-mention-discoveries`, scope documents:

```ts
interface NarrativeObjectEventMentionDiscoveriesArtifactPayload {
  contractVersion: "1.0.0";
  documents: Array<{
    documentId: string;
    revision: number;
    discovery: NarrativeObjectEventMentionDiscovery;
  }>;
}
```

La propiedad `discovery` conserva `extractorVersion`, `status` (`complete|partial`), candidatos con evidencia UTF-16, advertencias, omisiones y `processedSentences`. La evidencia se crea sobre el snapshot original y debe seguir satisfaciendo `text.slice(start,end) === excerpt`.

## Presupuesto y atomicidad

El límite `candidates` se aplica acumulativamente a los documentos recorridos en la invocación del handler, no se reinicia por capítulo. Si un descubrimiento individual alcanza su límite, o si el presupuesto global se agota antes de procesar documentos restantes, el handler devuelve `partial`, warnings y omissions, con `artifacts: []`. No se propaga una colección aparentemente exhaustiva.

El runner preserva el estado parcial y bloquea consumidores posteriores de ese artefacto, según sus reglas existentes.

## Pruebas de aceptación

- Registro de módulo, capacidades, inputContracts y presupuestos coherentes.
- Plan schedulable al aportar los cuatro artefactos; plan blocked si falta alguno.
- Ejecución de primera parte sobre snapshot real y artefactos serializables.
- Evidencia exacta, IDs del objeto y tipo de evento, estado candidato y revisión documental.
- Rechazo de objeto perteneciente a otro proyecto y de versión incorrecta de contrato.
- Truncamiento acumulado: la etapa es partial y no publica el artefacto incompleto.
- Auditoría runtime distingue ruta provider+runner del módulo.

## Límites y siguiente trabajo

- La detección sigue siendo coocurrencia léxica dentro de una oración; no hay parser de dependencias ni garantía semántica.
- Alias y léxico son entradas explícitas y dependientes del proyecto/idioma; no se demuestra cobertura de 30 idiomas.
- El handler no toma decisiones de revisión ni produce eventos `supported`.
- No hay benchmarks de libros reales ni precisión/recobrado anotados.
- Siguiente etapa: modelar decisiones explícitas como artefacto versionado y especificar el DAG de revisión; después evaluar si `narrative-action-relations` puede componerse en una etapa propia.


## Versionado del runtime

- Paquete/adaptador: 0.12.18.
- Conjunto de handlers de primera parte: 0.4.0 (se añadió un ID ejecutable).
- Esquema del registro: 0.3.0 (sin cambio estructural).
- Contrato común: 1.0.0 (sin cambio).
