# NAR-021 — sobre transversal versionado de familias de grafo (0.12.27)

**ID estable:** \`2-NAR-021-CROSS-FAMILY-ENVELOPE-01\`  
**Estado:** implementación añadida; typecheck/build/tests y CI del commit final pendientes de ejecutar.  
**Versión:** sobre 1.0.0 · **Paquete Área 2:** 0.12.27.

## Objetivo

Dar un contrato estable para transportar conjuntamente los dos agregados narrativos que ya existen, sin convertir sus nodos o aristas en una sola semántica:

1. \`narrative.action-relation-graphs\` — asociaciones agente–acción–objeto revisadas.
2. \`narrative.object-event-graphs\` — eventos de objetos confirmados por revisión.

El sobre resuelve la frontera de intercambio y validación estructural. No introduce extractores, no cambia el contrato común 1.0.0 y no modifica el contrato CAS histórico.

## API pública

Módulo: \`src/narrative-graph-envelope.ts\`; exportado desde \`src/index.ts\`.

- \`createNarrativeGraphEnvelope(input)\`: recibe el proyecto, el conjunto ordenado de documentos, el mapa exacto de revisiones y al menos uno de los dos grafos agregados.
- \`validateNarrativeGraphEnvelope(value)\`: valida un sobre recibido o rehidratado desde JSON y devuelve una copia defensiva profundamente inmutable.
- Constantes principales: \`NARRATIVE_GRAPH_ENVELOPE_CONTRACT_VERSION\`, \`NARRATIVE_GRAPH_ENVELOPE_SCHEMA_ID\` y \`NARRATIVE_GRAPH_FAMILY_IDS\`.

No se añade una operación nueva al adaptador ni un handler/DAG: el sobre es una API de composición programática sobre resultados agregados que ya fueron producidos por sus propias etapas.

## Estructura y semántica

La raíz declara \`schemaId\`, versión, scope \`known-reviewed-families\`, estado, proyecto, orden de documentos, mapa exacto de revisiones y una lista de familias discriminadas. Cada entrada conserva su \`familyId\`, \`artifactId\`, versión de agregado y grafo original.

El orden canónico de familias es \`action-relation\` y luego \`object-event\`. Las listas \`availableFamilies\` y \`missingFamilies\` deben coincidir exactamente con las entradas. Se requiere al menos una familia.

- \`status: complete\` significa únicamente que están presentes las dos familias revisadas actualmente admitidas.
- \`status: partial\` significa que falta al menos una de esas familias; \`omissions\` enumera cada ausencia como \`FAMILY_NOT_INCLUDED:<familyId>\`.
- Ninguno de esos estados significa que NAR-021 esté terminado, que el manuscrito esté completamente analizado o que no existan otras clases de conocimiento.

Los objetos de grafo permanecen dentro de su familia. No se deduplican nodos entre familias, aunque coincidan sus IDs opacos; no se fusionan personajes/objetos, no se generan alias y no se reinterpretan aristas.

## Validaciones

Antes de copiar y congelar el resultado, el validador comprueba:

- forma exacta del sobre y de cada agregado; objetos planos y propiedades de datos enumerables;
- ausencia de claves Symbol, getters/setters, huecos y propiedades adicionales en arrays;
- unicidad y orden de documentos, cobertura exacta del mapa de revisiones y concordancia de proyecto/revisión en ambos grafos;
- contratos de agregado 1.0.0, familias conocidas, artefactos correspondientes y orden canónico;
- resúmenes por documento, metadatos de revisión, contadores y concordancia de aristas/eventos por documento;
- IDs de nodo/arista no duplicados, referencias de origen/destino existentes y tipos de nodo permitidos por familia;
- referencias deduplicadas dentro de cada familia por tipo + ID opaco; los roles de participante de eventos deben apuntar al tipo correcto y cada evento debe tener exactamente un vínculo \`object\`;
- evidencia con documento/revisión exactos, offsets no negativos, final exclusivo y longitud del fragmento en unidades UTF-16;
- serialización JSON finita, sin valores no serializables ni ciclos, con profundidad máxima 32, hasta 2.000.000 valores, máximo 1.000.000 unidades por cadena y 8.000.000 unidades de texto acumuladas.

La validación del sobre no recibe texto fuente. Por ello verifica la estructura, la revisión y la aritmética UTF-16, pero **no vuelve a demostrar** que \`excerpt\` sea igual al slice literal del manuscrito. Esa garantía corresponde a los agregadores de origen, que sí reciben los snapshots exactos y revalidan la evidencia antes de producir cada grafo.

## Ejemplo

\`\`\`ts
const envelope = createNarrativeGraphEnvelope({
  projectId,
  documentIds,
  documentRevisions,
  actionRelationGraph,
  objectEventGraph
});

const restored = validateNarrativeGraphEnvelope(JSON.parse(JSON.stringify(envelope)));
\`\`\`

Se puede omitir una familia para crear un sobre parcial; se rechaza un sobre sin ninguna familia, con documentos o revisiones que no coincidan, o con grafos de otro proyecto.

## Frontera de confianza y límites

- \`reviewerId\` y \`reviewedAt\` siguen siendo metadatos caller-attested. El host debe autenticar al usuario y autorizar el proyecto.
- No hay identidad semántica, resolución de alias, inferencia causal, unión de cronologías, intervalos, estados, conocimiento, contradicciones ni canon.
- No existe persistencia física, escritura CAS, recuperación tras reinicio, backup, retención ni sincronización. El sobre es un DTO serializable en memoria.
- Las familias siguen siendo las dos implementadas; este contrato facilita añadir otras con nuevos discriminadores y versión, pero no afirma que ya estén cubiertas.
- La matriz de 30 idiomas/870 pares direccionales no cambia. El contenedor no amplía cobertura lingüística ni demuestra precisión/recobrado.

## Pruebas añadidas

\`tests/narrative-graph-envelope.test.mjs\` incorpora 10 escenarios: composición determinista de ambas familias, salida parcial, round-trip JSON y copia inmutable, aislamiento de proyecto/revisiones, endpoints/evidencia/contadores inválidos, participante objeto obligatorio, familias desconocidas/duplicadas/desordenadas y status falso, accesores/Symbols/arrays dispersos/ciclos, longitudes UTF-16 y sobre vacío.

**Resultado:** pruebas definidas; ejecución pendiente hasta CI del SHA publicado. No se afirma typecheck/build ni ejecución local.
