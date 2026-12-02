# DATA-52 — adquisición de superficie multilingüe dentro del DAG (0.1.0)

**Área:** 2 — adquisición propia en 30 idiomas  
**Paquete:** 0.17.0  
**Handler:** `src/source-surface-acquisition-handler.ts`  
**Registro:** `src/extractor-registry.ts` (módulo `source-surface-acquisition`)  
**Dispatch:** `src/built-in-handlers.ts`  
**Entrada pública:** `src/adapter.ts`  
**Pruebas:** `tests/source-surface-acquisition-handler.test.mjs`

## Propósito y alcance

DATA-52 conecta el observador propio de superficie con el planificador y el ejecutor DAG de Área 2. Es una ruta de adquisición real dentro del runtime de `2/`, no un CLI aislado ni una simple validación de que un código de idioma existe.

El módulo ejecuta, para cada documento suministrado:

1. Clasificación de puntos de código, escritura, categoría y dirección fuerte aproximada.
2. Agrupación de rangos de escritura.
3. Segmentación propia de grafemas y spans UTF-16.
4. Observación de líneas, párrafos y candidatos de estructura.
5. Unidades textuales según el perfil de adquisición del idioma: candidatos ortográficos, sílabas, eojeol, léxico interno provisional o tramos no resueltos.
6. Límites tipográficos de cita.
7. Secuencias numéricas candidatas.
8. Marcas de puntuación y spans.

La salida conserva texto literal por observación/capa y rangos UTF-16; no reescribe el original. Cada documento mantiene el idioma base y el tag BCP 47 declarados, revisión, estado completo/parcial, perfil de idioma, variantes evaluadas, advertencias y omisiones.

## Contrato de entrada

El identificador de artefacto es `narrative.source-document-snapshot-set`; versión `1.0.0`. Su payload:

```json
{
  "contractVersion": "1.0.0",
  "documents": [
    {
      "projectId": "proyecto-local",
      "documentId": "capitulo-01",
      "revision": 4,
      "language": "es",
      "languageTag": "es-MX",
      "text": "Texto original escrito para este idioma y variante.",
      "sourceFormat": "txt"
    }
  ]
}
```

`language` debe ser uno de los 30 códigos base del contrato documental de Área 2. `languageTag` se valida contra el perfil de variante correspondiente; un tag de otro idioma, como `fr-FR` con base `es`, se rechaza. Los documentos del artefacto deben coincidir exactamente con proyecto, IDs, revisiones y orden del plan. El módulo rechaza campos extra, accesores, IDs duplicados, revisiones ajenas, arrays con huecos y entradas fuera de presupuesto.

El artefacto se suministra explícitamente como entrada del caller en `initialArtifacts`; el plan declara `source-surface-acquisition` y la disponibilidad del artefacto. No se amplía `EngineLanguage` ni el contrato legacy compartido. El nuevo contrato fuente es independiente y específico de adquisición.

## Ejecución

La API pública expone `createNarrativeExecutionPlan`, `executeNarrativeExecutionPlan`, `getBuiltInNarrativeHandlers`, `SOURCE_SURFACE_ACQUISITION_INPUT_ARTIFACT` y `SOURCE_SURFACE_ACQUISITION_OUTPUT_ARTIFACT`.

```js
const documentIds = documents.map(item => item.documentId);
const documentRevisions = Object.fromEntries(
  documents.map(item => [item.documentId, item.revision])
);
const availableArtifacts = [{
  artifactId: SOURCE_SURFACE_ACQUISITION_INPUT_ARTIFACT,
  projectId,
  documentRevisions
}];

const plan = createNarrativeExecutionPlan({
  requestId: "source-acquisition-01",
  projectId,
  documentIds,
  documentRevisions,
  requestedModuleIds: ["source-surface-acquisition"],
  availableArtifacts
});

const run = await executeNarrativeExecutionPlan({
  executionId: "source-acquisition-run-01",
  plan,
  initialArtifacts: [{
    artifactId: SOURCE_SURFACE_ACQUISITION_INPUT_ARTIFACT,
    projectId,
    documentRevisions,
    payload: {
      contractVersion: SOURCE_SURFACE_ACQUISITION_CONTRACT_VERSION,
      documents
    }
  }],
  handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
  now: monotonicClock
});
```

El caller debe proveer un reloj monotónico conforme al contrato del ejecutor. El handler no realiza I/O, no accede a red ni abre archivos por su cuenta: recibe snapshots explícitos y trabaja sobre ellos.

## Artefacto de salida

El módulo publica `narrative.source-surface-observations` (versión `1.0.0`) con conteos agregados y resultado independiente por documento. El resultado por documento incluye:

- `documentId`, `revision`, `language`, `languageTag`.
- `status: complete | partial`.
- `observation`: escritura, puntos de código, spans, grafemas, estructura, unidades, citas, números, puntuación, conteos, `unprocessedRange`, warnings y omissions.
- `variantAssessment`: perfil resuelto y señales limitadas de variante.

Un stage puede concluir correctamente y publicar un artefacto cuyos documentos estén marcados partial; esa parcialidad no se oculta. Si la cancelación impide procesar todos los snapshots, el handler devuelve partial y no publica un artefacto incompleto.

## Perfiles y cobertura

El perfil propio DATA-40 aporta para cada uno de los 30 códigos base un identificador, escrituras esperadas, dirección esperada y estrategia de unidades. La evaluación comprueba que las escrituras observadas sean compatibles con el perfil; no exige que un documento use todas las escrituras permitidas (por ejemplo, un texto japonés válido puede no contener katakana).

La prueba de recorrido integra 30 snapshots base independientes en un mismo DAG y verifica por documento: reconstrucción literal de puntos de código y unidades, perfil, escritura observada permitida, dirección, grafemas, estructura, citas, números y puntuación. Otra prueba cubre `zh-Hant-TW` y `es-MX`: chino tradicional tiene la señal de variante interna actualmente desarrollada; español regional conserva explícitamente el fallback de reglas base y no se declara perfil regional validado.

**Alcance regional real:** existen reglas internas limitadas de contraste simplificado/tradicional para ocho tags chinos. Los restantes tags regionales no especializados se validan como tags compatibles pero continúan en fallback de perfil base / `not-profiled`; aceptar un tag no significa disponer de reglas regionales completas.

## Presupuestos por etapa

| Recurso | Predeterminado | Máximo |
|---|---:|---:|
| Documentos por ejecución | 30 | 100 |
| Texto agregado UTF-16 | 2.000.000 | 5.000.000 |
| Puntos de código por documento | 100.000 | 250.000 |
| Candidatos numéricos por documento | 5.000 | 10.000 |
| Marcas de puntuación por documento | 10.000 | 50.000 |

Cada documento individual sigue limitado a 2.000.000 unidades UTF-16 por el contrato del snapshot. Los límites de subcapas se propagan como `partial` con rangos y omisiones explícitos. La memoria/payload global del runner conserva además sus presupuestos transversales.

## Límites explícitos

- La dirección fuerte aproximada no es implementación completa de UAX #9.
- La segmentación de grafemas emplea rangos y reglas internas limitados; no es conformidad Unicode completa.
- Las unidades emitidas son candidatos ortográficos, sílabas, eojeol, coincidencias provisionales de un pequeño léxico interno o tramos no resueltos. No equivalen a palabras validadas, lemas, POS, morfología ni sintaxis.
- Los candidatos de puntuación y citas no confirman oraciones, diálogo, pensamiento ni hablantes.
- No se detecta automáticamente el idioma ni se valida el dialecto; se contrasta la entrada con una etiqueta declarada.
- No se ha demostrado cobertura exhaustiva de 97 tags BCP 47 ni de todas las normas regionales.
- El artefacto contiene señales de adquisición de superficie, no interpretación narrativa.

## Procedencia y puertas

Los fixtures del test son sintéticos y se usan únicamente para QA. No se crean documentos humanos ni corpus ni se incorpora material de terceros. DATA-52 demuestra la ejecución técnica del recorrido base de adquisición en los 30 perfiles; no aporta por sí solo textos originales recibidos, revisión lingüística, gold ni derechos acreditados.

Mantener separados:
- Cobertura técnica de la ruta DAG de superficie: **30/30 códigos base** cuando CI del HEAD final apruebe.
- Variantes regionales BCP 47 con reglas específicas: **parcial**; ocho tags chinos con contraste limitado y fallback explícito para el resto.
- G-DATA-30: **0/30** paquetes completos acreditados.
- G-EXTRACT-30 integral: **0/30** hasta corpus original humano, revisión competente, gold y métricas por idioma/variante/familia.
- Interpretación: **BLOQUEADA**.

El siguiente P0 no es añadir otra etiqueta de cobertura: es recibir originales auténticos del proyecto por idioma/variante y familia, ejecutar DATA-52 sobre esos snapshots y usar omisiones/errores observados para ampliar las reglas propias antes de evaluar con gold.
