# Propuesta de integración de navegación EPUB desde el lector anfitrión

**Área propietaria del adaptador:** 1.  
**Dependencia de producción:** lector EPUB anfitrión, fuera de `1/`.  
**Estado:** contrato de consumo implementado en Área 1; emisión desde el lector anfitrión pendiente de coordinación.  
**Restricción:** este documento es una propuesta; no autoriza ni realiza cambios en `base de datos/Motor-Literario/typescript`, `2/` o `3/`.

## 1. Situación observada

El lector anfitrión inspeccionado en la auditoría de reutilización ya valida el contenedor ZIP, el paquete OPF, el manifest y el spine lineal. Entrega texto por recurso, referencias XHTML y saltos de página. No entrega todavía un árbol normalizado de navegación EPUB. Por ello, Área 1 no puede reconstruir un TOC fiable a partir de los títulos del spine ni duplicar un parser XHTML/NCX.

El adaptador de Área 1 ya puede recibir un sidecar opcional `source.navigation`. La ausencia de esa propiedad significa **no informado**, no **ausente**. Esta distinción evita afirmar cobertura que el lector no reportó.

## 2. Forma de salida propuesta

El lector propietario debe resolver el documento de navegación declarado por el OPF y producir una estructura serializable compatible con `CanonicalEpubNavigationSource` en `src/canonical-epub-adapter.ts`:

- `status`: `complete`, `partial` o `not-present`.
- `archivePath`: ruta ZIP normalizada del archivo nav XHTML o NCX; no se declara para `not-present`.
- `entries`: arreglo de nodos con `entryId`, `listKind`, `order`, `parentEntryId` opcional, `title`, `href` original y `target`.
- `omittedEntries`: número de entradas que no pudieron analizarse o conservarse.

`listKind` es `toc`, `page-list` o `landmarks`. El destino se declara como uno de estos tipos:

| Tipo | Datos requeridos | Significado |
|---|---|---|
| `linear-spine` | `archivePath`, `spineIndex`; `elementId` opcional | Destino verificado en un recurso lineal del spine |
| `nonlinear-resource` | `archivePath`; `spineIndex` opcional; `elementId` opcional | Recurso existente no representado como documento lineal |
| `unresolved` | Ningún locator resuelto | href conservado, destino no probado |
| `external` | Ningún locator interno | URI externo retenido como metadato; nunca se abre |

El adaptador coteja los destinos `linear-spine` contra el índice y la ruta de los documentos ya importados. Los destinos no lineales no reciben un `documentId` inventado. Los no resueltos deben acompañarse de estado `partial`. Los enlaces externos se limitan a `http`, `https` y `mailto` y no generan peticiones.

## 3. Decisiones de fidelidad

1. Mantener la jerarquía de TOC como sidecar con IDs, padres y orden explícito.
2. No inferir `chapter`, `part` o `volume` a partir del nivel del árbol, el título o la posición en el spine.
3. No usar la etiqueta de navegación como evidencia textual del capítulo; es una etiqueta de navegación y puede diferir del cuerpo.
4. Mantener separado TOC, page-list y landmarks.
5. Diferenciar `not-present`, `partial` y no informado.
6. Preservar href y fragmento original, sin abrir destinos ni depender de servicios externos.

Una futura promoción de nodos a contenedores editoriales requiere una semántica explícita y una evidencia verificable adicionales, con revisión de contrato antes de cambiar el modelo de libro.

## 4. Cambios requeridos en el lector anfitrión

El responsable del lector debe, en su propio ámbito:

- localizar el recurso de navegación que declara el OPF;
- procesar nav XHTML de EPUB3 y NCX de EPUB2 sin duplicar la lógica ZIP existente;
- resolver href relativos respecto del archivo de navegación y del OPF según corresponda, preservando el href fuente;
- determinar si cada destino corresponde a un item lineal, recurso no lineal, enlace externo o destino no resuelto;
- conservar fragmentos/IDs cuando estén disponibles;
- entregar la jerarquía con IDs estables y órdenes hermanos explícitos;
- distinguir ausencia confirmada de parser no ejecutado, navegación parcial y entradas omitidas;
- propagar warnings/omisiones sin degradar silenciosamente a `complete`.

La ruta auditada como propietaria es `base de datos/Motor-Literario/typescript/src/narrative-epub-ingestion.ts`. Área 1 no la modifica ni la importa.

## 5. Pruebas de aceptación para la integración futura

- EPUB3 con un TOC anidado, page-list y landmarks;
- EPUB2 con NCX anidado;
- href con fragmento y destino a mitad de documento;
- recurso no lineal en la navegación;
- href relativo con segmentos `../` ya resuelto a ruta ZIP canónica;
- destino externo permitido y esquema activo no permitido;
- destino inexistente o fragmento inválido, con estado parcial;
- nav declarado pero malformado, sin convertirlo en ausencia;
- EPUB sin nav, confirmado como `not-present`;
- EPUB cuya navegación no se ha leído, sin propiedad `navigation`;
- IDs duplicados, padre huérfano, ciclo, orden hermano duplicado y profundidad excesiva;
- JSON round-trip y consistencia de rutas/índices con el spine real.

La CI de Área 1 valida hoy el adaptador con fixtures serializables, no la ejecución del parser propietario. El cierre productivo exige pruebas del lector real en su paquete anfitrión y una prueba integrada de extremo a extremo aprobada por los responsables.

## 6. Estado y siguiente paso

La extensión de Área 1 queda preparada para recibir el sidecar normalizado y valida sus invariantes. El siguiente paso externo es coordinar la emisión de `source.navigation` en el lector anfitrión. Hasta entonces, la capacidad queda **implementada en el adaptador pero no integrada con un EPUB real**.
