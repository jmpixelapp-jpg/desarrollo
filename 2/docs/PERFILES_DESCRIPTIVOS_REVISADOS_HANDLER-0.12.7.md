# Handler de perfiles descriptivos revisados — 0.12.7

**Área:** 2 — Inteligencia narrativa  
**Paquete/adaptador:** 0.12.7  
**Registro:** 0.2.0  
**Planificador:** 0.2.0  
**Ejecutor:** 0.1.0  
**Conjunto de handlers nativos:** 0.3.0  
**Contrato común:** 1.0.0, sin cambios  
**Estado:** handler nativo incorporado; pruebas de integración definidas; ejecución pendiente.

## 1. Objetivo

Se incorpora el handler nativo que faltaba en el catálogo de primera parte:

- Módulo: `reviewed-descriptive-references`
- Función real conectada: `discoverReviewedDescriptiveReferences`
- Operación: `descriptive-reference-linking`
- Artefacto producido: `narrative.reviewed-descriptive-reference-candidates`

El handler no crea perfiles ni aprueba etiquetas. Consume únicamente perfiles ya aprobados y evidencia histórica verificable. Un perfil aprobado permite generar candidatos en otro documento; nunca confirma automáticamente la identidad de una mención actual.

## 2. Artefactos de entrada

El handler exige cuatro artefactos:

1. `narrative.document-snapshot-set` — documentos objetivo del plan, con proyecto y revisiones exactas.
2. `narrative.entity-catalog` — catálogo del mismo proyecto.
3. `review.reviewed-descriptive-profiles` — payload `{ profiles: ReviewedDescriptiveProfile[] }`.
4. `narrative.source-snapshots` — payload `{ documents: DocumentSnapshot[] }` con las instantáneas históricas que respaldan las aprobaciones.

La dependencia externa `human-review-records-and-source-snapshots` se declara en el registro y debe reconfirmarse en ejecución. El caller no puede marcarla como disponible solo por haber construido un plan anterior.

## 3. Requisitos de aprobación y evidencia

Cada perfil identifica un `entityId` de tipo `character` y contiene una o más etiquetas. Cada etiqueta base o variante debe incluir:

- texto literal aprobado;
- `review.status: "approved"`;
- `review.reviewId` estable y no reutilizado dentro del perfil;
- `review.reviewedAt` como entero seguro no negativo;
- `sourceEvidence` con documentId, revisión, offsets UTF-16 y excerpt.

Las variantes morfológicas requieren revisión independiente, evidencia literal propia y dimensiones declaradas. Nunca se generan flexiones automáticamente.

El extractor valida que la instantánea fuente exista, corresponda al proyecto, documento y revisión indicados, y que el fragmento coincida exactamente con el texto de origen. Rechaza perfiles pendientes, IDs de entidad desconocidos/no-character, etiquetas repetidas, variantes mal formadas y snapshots fuente duplicados.

El wrapper vuelve a comprobar:
- proyecto y revisiones de los snapshots;
- ausencia de duplicados y de repetir el snapshot objetivo como fuente histórica;
- límites efectivos de perfiles, etiquetas por perfil, etiquetas agregadas, variantes, snapshots y texto fuente;
- tamaño del patrón tras escapar formas y contabilizar separadores.

Los límites no sustituyen la validación del extractor; son un primer control antes de crear el patrón de búsqueda.

## 4. Ejecución por documento y ambigüedad

Se ejecuta `discoverReviewedDescriptiveReferences` por cada snapshot objetivo, con `maxMatches` tomado del presupuesto efectivo de la etapa.

La salida se agrupa por documentId:
```ts
{
  documents: Array<{
    documentId: string;
    findings: EngineFinding<DescriptiveReferenceValue>[];
  }>
}
```

Se preservan:
- coincidencia textual y evidencia UTF-16 del documento objetivo;
- perfil, entidad y reviewId del origen histórico;
- `profileEvidence` de la instantánea que sustentó la aprobación;
- todos los candidatos cuando una descripción fue aprobada para varias entidades.

La aprobación histórica no confirma la nueva mención. Su estado de revisión sigue siendo `candidate`; las etiquetas compartidas siguen `ambiguous`.

Si algún documento supera `maxMatches` o el extractor informa `partial`, el handler declara el lote parcial y no emite el artefacto. El ejecutor descarta la salida parcial y no la entrega a las etapas dependientes.

## 5. Presupuestos utilizados

| Clave | Uso |
|---|---|
| `profiles` | Número máximo de perfiles del payload |
| `labelsPerProfile` | Etiquetas por perfil |
| `totalLabels` | Etiquetas base agregadas |
| `variantsPerLabel` | Variantes de cada etiqueta |
| `sourceSnapshots` | Cantidad de fuentes históricas |
| `sourceTextUnits` | Texto UTF-16 agregado de fuentes históricas |
| `labelUnits` | Longitud de cada forma aprobada |
| `patternUnits` | Longitud total del patrón escapado, incluidos separadores |
| `matches` | Hallazgos por documento objetivo |

Los valores predeterminados y máximos proceden del registro de módulos. Los presupuestos efectivos no pueden superar los máximos registrados.

## 6. Conjunto nativo actualizado

El conjunto 0.3.0 contiene once handlers:
- adaptador documental canónico;
- adaptador de libro;
- adaptador EPUB;
- menciones de entidades;
- menciones descriptivas;
- perfiles descriptivos revisados;
- antecedentes pronominales explícitos;
- cláusulas relativas;
- sujeto compartido;
- elipsis verbal;
- sujeto implícito.

`getUnavailableBuiltInNarrativeHandlerModuleIds()` devuelve una lista vacía. Esto significa que todos los IDs registrados tienen un handler de primera parte; no significa que todos los proveedores externos estén conectados o disponibles en runtime.

Dependencias externas que el host sigue suministrando:
- `human-review-records-and-source-snapshots`;
- `explicit-pronoun-reference-provider`;
- productores canónicos de libro y EPUB de Área 1.

## 7. Pruebas de integración

El archivo `tests/built-in-handlers.test.mjs` incorpora escenarios para:
- una descripción aprobada en un snapshot histórico y encontrada como candidata en otro documento;
- ambigüedad cuando dos perfiles aprobaron la misma descripción;
- bloqueo cuando falta el proveedor de aprobación/fuentes;
- rechazo de perfil pendiente y evidencia histórica no disponible.

El test de integración de Área 3 ya cubre el flujo directo Área 1 → función de Área 2 → adaptador de Área 3 para perfiles revisados, incluida la ambigüedad. Ese recorrido no equivale a ejecutar este handler mediante el runner nativo.

## 8. Verificación y límites

El inventario actual registra **419 declaraciones de prueba en 15 archivos**; el archivo de handlers tiene 29 pruebas. Tres títulos de prueba se habían repetido entre suites distintas y se renombraron para distinguir el módulo al que pertenecen. El recuento es estático; no es un resultado de ejecución.

No se ejecutaron `npm ci`, `npm run typecheck`, `npm run build` ni `npm test`. El paquete necesita TypeScript `^5.9.3`; el TypeScript global disponible es 5.8.3 y el entorno no resuelve `github.com` para obtener un checkout reproducible. No se afirma que el handler haya compilado o pasado pruebas.

Límites:
- no crea ni aprueba perfiles; requiere registros de revisión auténticos;
- no confirma el referente de una mención nueva;
- no genera paráfrasis ni inflexiones no aprobadas;
- depende de snapshots históricos íntegros y accesibles;
- no persiste ni versiona por sí mismo el sistema de revisión humana;
- el host debe autenticar el origen de los registros de aprobación y autorizar su uso.

## 9. Versiones y archivos

- Paquete/adaptador: `0.12.7`.
- Registro y planificador: `0.2.0`.
- Ejecutor: `0.1.0`.
- Conjunto de handlers: `0.3.0`.
- Contrato común: `1.0.0`.
- Modificados: `src/built-in-handlers.ts`, `tests/built-in-handlers.test.mjs`, `package.json`, `src/adapter.ts`, `tests/extractor-registry.test.mjs`.
- Documentación: esta ficha y actualizaciones de estado, plan, backlog y bitácora.
