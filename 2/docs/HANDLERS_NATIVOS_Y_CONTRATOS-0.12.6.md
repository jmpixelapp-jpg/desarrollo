# Handlers nativos y contratos de entrada — 0.12.6

**Área:** 2 — Inteligencia narrativa  
**Paquete/adaptador:** 0.12.6  
**Registro:** 0.2.0  
**Planificador:** 0.2.0  
**Ejecutor:** 0.1.0  
**Conjunto de handlers:** 0.2.0  
**Contrato común:** 1.0.0, sin cambios  
**Estado:** diez handlers nativos conectados; 20 pruebas de integración definidas en el archivo de handlers. La suite completa contiene 410 declaraciones en 15 archivos. La ejecución integral sigue pendiente.

## 1. Alcance de esta versión

La API de selección del conjunto nativo es explícita:

- `getBuiltInNarrativeHandlerModuleIds()`
- `getBuiltInNarrativeHandlers(requestedModuleIds?)`
- `getUnavailableBuiltInNarrativeHandlerModuleIds()`
- `NARRATIVE_BUILT_IN_HANDLER_SET_VERSION`

El host debe autorizar y seleccionar módulos, construir el plan, suministrar artefactos y confirmar dependencias externas. La función de selección no ejecuta tareas ni accede a datos por sí sola.

El conjunto actual contiene diez handlers. El único módulo del registro que no cuenta con handler nativo es `reviewed-descriptive-references`; requiere perfiles aprobados y snapshots históricos de procedencia suministrados por un sistema de revisión.

## 2. Inventario de handlers

| Módulo | Función conectada | Entradas principales | Artefactos de salida |
|---|---|---|---|
| `canonical-document-adapter` | `adaptCanonicalTextDocument` | Modelos documentales canónicos por documentId; idioma/título opcionales explícitos | `narrative.document-snapshot-set`, `narrative.canonical-document-structure` |
| `canonical-book-adapter` | `adaptCanonicalBook` | `canonical.book-model`, modelos documentales por referencia | Snapshot set, `narrative.ordered-document-snapshots`, `narrative.canonical-book-structure` |
| `canonical-epub-import-adapter` | `adaptCanonicalEpubImport` | Sobre de `canonical.epub-import-result` con resultado de importación | Snapshot set, `narrative.epub-spine-document-snapshots`, `narrative.epub-source-references`, `narrative.epub-page-breaks` |
| `entity-mentions` | `discoverEntityMentions` | Snapshot + catálogo de entidades del mismo proyecto | `narrative.entity-mention-candidates` |
| `descriptive-mentions` | `discoverDescriptiveMentionCandidates` | Snapshot + catálogo | `narrative.descriptive-mention-candidates` |
| `pronoun-antecedents` | `discoverPronounAntecedentCandidates` | Snapshot + catálogo + referencias pronominales explícitas | `narrative.pronoun-antecedent-candidates` |
| `relative-clause-candidates` | `discoverRelativeClauseCandidates` | Snapshot + catálogo | `narrative.relative-clause-candidates` |
| `shared-subject-candidates` | `discoverSharedSubjectCandidates` | Snapshot + catálogo | `narrative.shared-subject-candidates` |
| `verbal-ellipsis-candidates` | `discoverVerbalEllipsisCandidates` | Snapshot + catálogo | `narrative.verbal-ellipsis-candidates` |
| `implicit-subject-candidates` | `discoverImplicitSubjectCandidates` | Snapshot; idioma explícito | `narrative.implicit-subject-candidates`, `narrative.implicit-subject-clause-relations` |

Todos los resultados narrativos siguen sujetos al estado y a los límites de sus extractores. Un handler no convierte candidatos en hechos confirmados, no muta el manuscrito y no completa evidencia que falte.

## 3. Conexión del análisis de antecedentes pronominales

### 3.1 Límite funcional

El extractor `discoverPronounAntecedentCandidates` no busca pronombres en texto crudo. Recibe `ExplicitPronounReference[]` ya identificadas por una capa previa. El handler incorpora el extractor al DAG sin atribuirse la detección inicial.

La dependencia externa exigida por el registro y reconfirmada por el ejecutor es:

`explicit-pronoun-reference-provider`

Sin esa dependencia, el plan queda bloqueado. Declarar el artefacto como disponible no sustituye la confirmación de la dependencia externa durante la ejecución.

La confirmación de dependencia es declarativa: el runner reconfirma el nombre de la dependencia proporcionada por el caller, mientras los artefactos iniciales se registran con `producedBy: "caller"`. El contrato actual no autentica el proceso que generó las referencias ni verifica una versión ejecutable del proveedor. La revisión de proyecto, revisión y offsets demuestra consistencia respecto del snapshot, no la procedencia real del detector.

### 3.2 Artefacto de entrada

ID: `narrative.explicit-pronoun-references`

Forma serializable:

```ts
{
  documents: Array<{
    documentId: string;
    references: Array<{
      role: "speaker" | "addressee";
      pronoun: string;
      evidence: {
        documentId: string;
        revision: number;
        start: number;
        end: number;
        excerpt: string;
      };
      resolutionStatus: "unresolved";
    }>;
  }>;
}
```

La evidencia usa offsets UTF-16 absolutos de la instantánea vigente. No se aceptan campos adicionales, getters, arrays dispersos ni referencias con estado ya resuelto.

### 3.3 Validación de frontera

Antes de llamar al extractor, el handler comprueba:

1. Cobertura exacta de los documentos solicitados y ausencia de IDs duplicados.
2. Identidad de cada documento respecto del snapshot del mismo proyecto.
3. Rol limitado a `speaker` o `addressee`.
4. Estado de entrada exactamente `unresolved`.
5. Revisión igual a la del snapshot usado en la misma ejecución.
6. Offset inicial/final entero, válido y dentro del texto original.
7. Igualdad exacta entre `excerpt` y `snapshot.text.slice(start, end)`.
8. Límite por documento de referencias y presupuestos de ventana/valoraciones.

El extractor vuelve a validar idioma, forma pronominal, duplicación de spans y evidencia. La comparación de candidatos conserva las limitaciones ya declaradas: mismo párrafo, menciones de personaje anteriores y una ventana UTF-16 configurable.

### 3.4 Salida e interpretación

La salida se publica por documento dentro de `narrative.pronoun-antecedent-candidates`. Conserva el rol, pronombre, evidencia, candidatos nominales, distancia UTF-16 y los estados:

- `single-candidate`: se encontró una sola mención candidata; no demuestra correferencia.
- `ambiguous`: se encontraron varios candidatos; no se elige uno automáticamente.
- `unresolved`: no se encontró una mención elegible; no demuestra inexistencia semántica de antecedente.

La compatibilidad gramatical continúa como `not-assessed`; `resolutionStatus` permanece `not-confirmed`. No se infiere identidad del hablante ni continuidad del narrador.

### 3.5 Atomicidad y límites

El presupuesto `references` se aplica por documento. Si se excede, el handler devuelve `partial` y no publica el lote. Si el extractor no evalúa todas las referencias por límite de `assessments`, también se devuelve `partial` y se suprime el artefacto. No se presenta un subconjunto como resultado completo.

## 4. Adaptadores canónicos de libro y EPUB

Se confirma que ambos adaptadores tienen handlers nativos, además del adaptador documental.

### Libro

- Entradas: `canonical.book-model` y `canonical.text-document-models-by-reference`.
- El handler aplica los presupuestos de documentos, contenedores, nodos y texto.
- Valida proyecto, documentos, revisiones y el orden del libro.
- Produce un snapshot documental, documentos ordenados y estructura de libro.
- Un resultado parcial no se publica como conjunto completo.

### EPUB

- Entrada: `canonical.epub-import-result`, sobre exacto con estado `complete` o `partial` y un `CanonicalEpubImportResult`.
- Comprueba que el estado externo coincide con el estado interno.
- Valida proyecto, número/orden de documentos del spine e igualdad con el plan y sus revisiones.
- Conserva referencias a recursos, page breaks y separadores en artefactos independientes.
- Un import parcial, rechazado o incoherente no se eleva a completo ni produce un snapshot set completo.

Estos handlers adaptan modelos ya producidos por Área 1. No leen ZIP, EPUB, XHTML ni bytes directamente.

## 5. Orden y responsabilidad del host

**Procedencia externa:** el runner no recibe actualmente un sello de productor verificable para los artefactos iniciales. Por tanto, una dependencia declarada y un payload correcto no prueban por sí mismos que un módulo autorizado haya detectado los spans. La integración real requiere un contrato versionado del proveedor, identidad/versión del productor y una ejecución cruzada reproducible.\n\nEl host debe:

1. Confirmar una solicitud explícita y el alcance de proyecto/documentos/revisiones.
2. Proporcionar los artefactos iniciales adecuados.
3. Declarar y reconfirmar las dependencias externas necesarias.
4. Crear el plan con módulos autorizados.
5. Seleccionar solo los handlers de los módulos incluidos.
6. Ejecutar el runner y conservar estados, warnings, omissions y procedencia.

No hay ejecución autónoma, persistencia, reanudación, caché, invalidación, concurrencia ni interrupción forzada de un handler no cooperativo.

## 6. Pruebas y estado de verificación

- `tests/built-in-handlers.test.mjs`: 20 declaraciones.
- Pruebas pronominales de integración: selección del handler, referencia válida, dependencia externa ausente, revisión obsoleta y presupuesto de valoraciones; además, comprobaciones cruzadas de la integración.
- Adaptadores de libro y EPUB: fixtures de libro, envelope de importación, orden del spine, consistencia de estados y propagación parcial.
- Suite total de Área 2: **410 declaraciones en 15 archivos** (conteo estático del árbol de pruebas en `main`).

**No se ejecutó ninguna de esas 410 pruebas en este ciclo.** Tampoco se ejecutaron `npm ci`, `npm run typecheck` ni `npm run build`. El paquete requiere TypeScript `^5.9.3`; el compilador global del entorno es 5.8.3. El entorno no pudo resolver `github.com`, por lo que no se obtuvo un checkout local reproducible.

Se identificó además que el workflow actual `.github/workflows/motor-literario-typescript.yml` no incluye rutas `2/**` en sus filtros de push/pull_request y su working-directory apunta al paquete de Área 1. Por tanto, ese workflow no valida esta carpeta. La corrección del workflow debe hacerse coordinadamente fuera del alcance de esta carpeta; no se modificó ningún archivo fuera de `2/`.

## 7. Versiones y siguiente trabajo

| Componente | Versión |
|---|---:|
| Paquete/adaptador | 0.12.6 |
| Registry | 0.2.0 |
| Planner | 0.2.0 |
| Runner | 0.1.0 |
| Built-in handler set | 0.2.0 |
| Contrato común | 1.0.0 |

Siguientes prioridades:

1. Ejecutar instalación reproducible, typecheck, build y las 410 pruebas con TypeScript 5.9.x sobre el mismo commit.
2. Probar el pipeline de libro y EPUB contra productores reales de Área 1 y el consumidor de Área 3 usando un mismo snapshot.
3. Definir y probar el contrato/versionado del proveedor real de referencias pronominales; el handler actual valida y consume ese artefacto, pero no detecta los pronombres en texto crudo.
4. Integrar perfiles descriptivos revisados solo cuando el host entregue perfiles aprobados y snapshots históricos verificables.
5. Mantener los inventarios de gapping y sujeto implícito sin ampliaciones hasta disponer de corpus anotado y métricas de precisión/recobrado.
