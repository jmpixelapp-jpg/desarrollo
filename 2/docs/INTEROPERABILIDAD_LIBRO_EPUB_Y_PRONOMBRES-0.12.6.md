# Interoperabilidad de libro, EPUB y referencias pronominales — 0.12.6

**Área:** 2 — Inteligencia narrativa  
**Paquete/adaptador:** 0.12.6  
**Registro:** 0.2.0  
**Planificador:** 0.2.0  
**Ejecutor:** 0.1.0  
**Handlers nativos:** 0.2.0  
**Contrato común:** 1.0.0, sin cambios  
**Estado:** tres handlers incorporados y 20 pruebas de integración definidas; ejecución pendiente.

## 1. Objetivo

Se amplía el conjunto de handlers nativos para completar tres rutas distintas:
- libro canónico, con jerarquía y orden editorial;
- importación EPUB producida por Área 1, con spine y referencias XHTML;
- antecedentes pronominales, siempre que otro proveedor entregue referencias explícitas ya localizadas.

El paquete ofrece diez handlers nativos. Solo queda fuera `reviewed-descriptive-references`, porque sus entradas requieren perfiles aprobados por personas y fuentes históricas verificables.

La selección sigue siendo explícita: el host solicita los IDs, construye el DAG, suministra artefactos y ejecuta el runner. Los handlers no abren ficheros ni descubren proveedores.

## 2. Adaptador de libro canónico

**Módulo:** `canonical-book-adapter`  
**Dependencia externa declarada:** `Area-1 canonical book and document producers`

Artefactos requeridos:
- `canonical.book-model`: el modelo canónico de libro.
- `canonical.text-document-models-by-reference`: `{ documents: [{ model, language? }] }`, un modelo de texto por cada referencia documental.

El handler llama a `adaptCanonicalBook` con los presupuestos registrados:
- `documents`
- `containers`
- `nodes`
- `textUnits`

El adaptador verifica la identidad del libro, jerarquía, `readingOrder`, referencias, procedencia y coincidencia de los modelos documentales. El handler comprueba además que el resultado adaptado tiene exactamente los `documentIds` y revisiones del plan y que el orden coincide con el contexto.

Artefactos producidos:
- `narrative.document-snapshot-set`: snapshots en orden editorial;
- `narrative.ordered-document-snapshots`: snapshot, bookNodeId, parentId, order y título por documento;
- `narrative.canonical-book-structure`: identidad, estructura, integridad y versiones del modelo.

No se infieren capítulos ni se utiliza el orden de llegada de los modelos como sustituto del orden editorial. La salida parcial no genera ningún artefacto propagable.

## 3. Adaptador de importación EPUB de Área 1

**Módulo:** `canonical-epub-import-adapter`  
**Dependencia externa declarada:** `Area-1 canonical EPUB import producer`

Área 1 exporta `buildCanonicalEpubImport(input)` y devuelve el tipo discriminado `CanonicalEpubImportBuildResult`:

```ts
{ status: "complete" | "partial", result: CanonicalEpubImportResult }
| { status: "rejected", error: { code: string; message: string } }
```

El artefacto que recibe Área 2, `canonical.epub-import-result`, debe contener la salida serializable exacta de la rama aceptada: `{ status, result }`. El handler rechaza:
- estados externos distintos de `complete` o `partial`;
- ausencia de `result`;
- discrepancia entre `status` del envelope y `result.status`;
- libro, spine o documentos que no coinciden exactamente con `documentIds`;
- proyecto o revisiones distintas a las del plan.

A continuación llama a `adaptCanonicalEpubImport({ importResult, ...budgets })`. Área 2 no vuelve a abrir ni descomprimir el ZIP, no analiza XHTML y no vuelve a extraer texto. El adaptador valida la relación entre el libro canónico, los documentos derivados, el spine, los rangos globales, las evidencias locales, los source references, las marcas de página y los separadores intercapítulo.

Presupuestos utilizados:
- `documents`
- `sourceReferences`
- `pageBreaks`
- `separators`
- `textUnits`

Artefactos producidos cuando el resultado completo es consistente:
- `narrative.document-snapshot-set`: snapshots por documento del spine;
- `narrative.epub-spine-document-snapshots`: metadatos de fuente, documentos del spine con adaptación y separadores;
- `narrative.epub-source-references`: referencias XHTML asociadas al documentId;
- `narrative.epub-page-breaks`: marcas de página ligadas al documento.

Los separadores entre capítulos conservan su scope `combined-epub-text`; no se presentan como evidencia local de un documento. Las referencias XHTML conservan offset UTF-16 del documento y del markup, locator, spineIndex y excerpt.

**Atomicidad:** un resultado EPUB `partial` no se promueve a snapshot set completo. El handler devuelve `partial`, diagnósticos y ningún artefacto; el runner no propaga el lote. Esto cubre, entre otros casos, recursos no lineales del spine omitidos por el productor.

## 4. Antecedentes pronominales con proveedor explícito

**Módulo:** `pronoun-antecedents`  
**Dependencia externa declarada:** `explicit-pronoun-reference-provider`

El handler existe, pero no detecta pronombres en texto crudo. Requiere:
- `narrative.document-snapshot-set`;
- `narrative.entity-catalog`;
- `narrative.explicit-pronoun-references`.

Forma del payload del proveedor:

```ts
{
  documents: [{
    documentId: string,
    references: [{
      role: "speaker" | "addressee",
      pronoun: string,
      evidence: {
        documentId: string,
        revision: number,
        start: number,
        end: number,
        excerpt: string
      },
      resolutionStatus: "unresolved"
    }]
  }]
}
```

La validación exige cobertura exacta de los documentos, unicidad, rol admitido, `resolutionStatus: unresolved`, revisión coincidente y excerpt idéntico a `snapshot.text.slice(start, end)`. Se reconfirma `explicit-pronoun-reference-provider` tanto en el plan como al iniciar la ejecución.

El handler llama a `discoverPronounAntecedentCandidates` y genera `narrative.pronoun-antecedent-candidates`. Las salidas son candidatos de antecedente: la resolución no se confirma y la compatibilidad gramatical no se inventa. Si falta el proveedor, el plan queda bloqueado; si las referencias son antiguas o inexactas, el handler falla y no emite candidatos.

**Límite de procedencia:** el runner reconfirma `explicit-pronoun-reference-provider`, pero los artefactos iniciales tienen `producedBy: "caller"`. El contrato actual no autentica el proceso que detectó cada pronombre ni acredita una versión del proveedor. Por ello, la revisión de evidencia garantiza correspondencia literal con la revisión del snapshot, pero no certifica quién produjo la referencia. La integración upstream real y su contrato versionado siguen pendientes.

## 5. Cobertura del conjunto nativo

Los diez IDs disponibles:
1. `canonical-document-adapter`
2. `canonical-book-adapter`
3. `canonical-epub-import-adapter`
4. `entity-mentions`
5. `descriptive-mentions`
6. `pronoun-antecedents`
7. `relative-clause-candidates`
8. `shared-subject-candidates`
9. `verbal-ellipsis-candidates`
10. `implicit-subject-candidates`

Único módulo sin handler:
- `reviewed-descriptive-references`: exige perfiles validados por personas y snapshots históricos fuente; no se crea un handler vacío ni se simula esa revisión.

`NARRATIVE_BUILT_IN_HANDLER_SET_VERSION` pasa a `0.2.0`. El paquete y el adaptador pasan a `0.12.6`; registro y planificador permanecen en `0.2.0`, ejecutor `0.1.0`, contrato común `1.0.0`.

## 6. Pruebas

`tests/built-in-handlers.test.mjs` contiene **20 pruebas** para inventario/selección, proveedor pronominal, revisión y presupuesto de referencias, adaptación de libro, envelope EPUB, preservación de spine/referencias/page breaks, estado parcial, mismatch de status, conjunto de documentos y la integración documental previa.

La suite del paquete queda en **410 declaraciones en 15 archivos**. La comprobación estática confirma nombres de prueba únicos. Son declaraciones definidas, no resultados de ejecución.

## 7. Límites pendientes

- El pipeline de Área 1 → Área 2 está conectado por contrato, pero todavía no se ha ejecutado en el mismo proceso sobre un EPUB real/fixture compartido.
- El handler pronominal requiere implementar/proporcionar la detección y localización de referencias upstream; no busca pronombres en texto crudo.
- El enlazador de perfiles descriptivos revisados sigue pendiente por dependencia de revisión humana.
- Si un EPUB se importa parcialmente, la salida del lote no se propaga; una política de consumo parcial exigiría un contrato de estado/coverage distinto.
- No hay persistencia/reanudación, caché, invalidación, concurrencia ni cancelación forzada.
- Los artefactos de salida contienen metadatos y evidencia del adaptador; el host sigue siendo responsable de la procedencia real y permisos de los datos suministrados.

## 8. Verificación

No se ejecutaron `npm ci`, `npm run typecheck`, `npm run build` ni `npm test`. El paquete exige TypeScript `^5.9.3`; el global disponible es 5.8.3 y el entorno no consigue resolver `github.com` para obtener dependencias/checkout reproducible. La revisión actual cubre contratos, scopes, dependencias externas, versiones, exports, pruebas declaradas y documentación, pero no equivale a compilación ni ejecución runtime.

## 9. Archivos

- Modificado: `src/built-in-handlers.ts` (versión de conjunto 0.2.0).
- Modificado: `tests/built-in-handlers.test.mjs` (20 casos).
- Modificados: `package.json` y `src/adapter.ts` (0.12.6), `tests/extractor-registry.test.mjs`.
- Actualizados: `ESTADO_Y_PROGRESO.md`, `PLAN_DE_TRABAJO.md`, `docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md`, `BITACORA_DE_DESARROLLO.md` y documentación de handlers de 0.12.5.
