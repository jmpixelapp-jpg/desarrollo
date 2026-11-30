# Auditoría de extractores y registro versionado — 0.12.2

**Área propietaria:** 2 — Inteligencia narrativa  
**Versión de paquete/adaptador:** 0.12.2  
**Contrato común:** 1.0.0 (sin cambios)  
**Estado:** inventario funcional estático implementado; compilación, pruebas y ejecución siguen pendientes.

## 1. Objetivo

Dejar un inventario verificable de los módulos actuales de `2/src/` antes de construir un DAG/orquestador. El registro permite consultar versión, operación, capacidad anunciada, entradas, salidas, idiomas, dependencias internas/externas, presupuestos, pruebas declaradas y limitaciones.

La nueva API está en `src/extractor-registry.ts`:

- `NARRATIVE_MODULE_REGISTRY`
- `getNarrativeModuleRegistry()`
- `getNarrativeModuleById(id)`

La metadata se construye a partir de las constantes de versión y presupuesto exportadas por cada módulo para reducir la duplicación manual. La colección y sus campos anidados se congelan. No ejecuta extractores, no crea un plan de trabajo y no asegura que una dependencia se haya ejecutado.

## 2. Inventario de módulos

| ID | Rol / versión | Idioma o perfil | Entrada principal | Dependencia crítica | Pruebas definidas |
|---|---|---|---|---|---:|
| `entity-mentions` | Extractor 0.1.0 | Formas entregadas por catálogo; límites Unicode | Instantánea + catálogo del proyecto | Evidencia/contrato | 9 |
| `descriptive-mentions` | Extractor 0.1.0 | Léxico ES/PT/EN cerrado | Instantánea + catálogo | `entity-mentions` | 11 |
| `reviewed-descriptive-references` | Extractor 0.2.0 | Perfiles revisados por persona | Instantánea + catálogo + perfiles + instantáneas fuente | `entity-mentions` y revisión humana | 23 |
| `pronoun-antecedents` | Extractor 0.1.0 | Inventario ES/PT/EN | Instantánea + catálogo + referencias pronominales | `entity-mentions` y proveedor externo de pronombres | 21 |
| `relative-clause-candidates` | Extractor 0.2.0 | Inventarios ES/PT/EN | Instantánea + catálogo | `entity-mentions` | 31 |
| `shared-subject-candidates` | Extractor 0.1.0 | Inventarios ES/PT/EN | Instantánea + catálogo de personas | `entity-mentions` | 22 |
| `verbal-ellipsis-candidates` | Extractor 0.1.1 | Inventarios ES/PT/EN | Instantánea + catálogo de personas | `entity-mentions` | 30 |
| `implicit-subject-candidates` | Extractor 0.1.6 | Inventarios ES/PT | Instantánea | Evidencia/contrato | 63 |
| `canonical-document-adapter` | Adaptador 0.1.0 | Idioma declarado por caller o `und` | CanonicalTextDocumentModel 1.0.0 | Productor de Área 1 | 42 |
| `canonical-book-adapter` | Adaptador 0.1.0 | Idioma por documento | CanonicalBookModel 1.0.0 + modelos por referencia | Adaptador de documento y productor de Área 1 | 42 |
| `canonical-epub-import-adapter` | Adaptador 0.1.0 | Metadatos de idioma por documento | CanonicalEpubImportResult 1.0.0 | Adaptadores documento/libro y productor EPUB de Área 1 | 26 |

**Total actual:** 11 módulos registrados, 8 extractores narrativos, 3 adaptadores de entrada y 329 declaraciones de prueba repartidas en 12 archivos. Las cifras describen pruebas escritas, no pruebas aprobadas.

## 3. Dependencias y flujo observado

```mermaid
flowchart TD
  E[contracts.ts + evidence.ts]
  C[canonical-document-adapter]
  B[canonical-book-adapter]
  P[canonical-epub-import-adapter]
  N[entity-mentions]
  D[descriptive-mentions]
  R[reviewed-descriptive-references]
  A[pronoun-antecedents]
  L[relative-clause-candidates]
  S[shared-subject-candidates]
  V[verbal-ellipsis-candidates]
  I[implicit-subject-candidates]
  E --> C --> B --> P
  E --> N
  N --> D
  N --> R
  N --> A
  N --> L
  N --> S
  N --> V
  E --> I
  X[Proveedor de referencias pronominales explícitas] --> A
```

- `contracts.ts` y `evidence.ts` son base compartida: tipos serializables, validación de instantáneas/solicitudes y creación/validación de evidencia UTF-16.
- Los seis módulos nominales/estructurales indicados dependen del resultado de `discoverEntityMentions`, directa o indirectamente, y vuelven a consumir entradas/catálogos propios. El registro expresa dependencia lógica; todavía no hay un ejecutor que pase automáticamente resultados entre etapas.
- `pronoun-antecedents` no detecta pronombres. Recibe `ExplicitPronounReference[]` y declara `grammaticalCompatibility: "not-assessed"`. La detección que genera esas referencias es una dependencia externa no resuelta en este paquete.
- `implicit-subject-candidates` no depende del catálogo de personajes; su salida permanece como sujeto gramatical candidato con referente `unresolved`.
- La cadena canónica es entrada/adaptación, no extracción narrativa: documento → libro → bundle EPUB. Cada adaptador valida y preserva datos del productor; no abre el archivo fuente.

## 4. Contratos de operación y capacidades

El adaptador actual anuncia las capacidades de extracción registradas:

- `entity-mention-linking.exact-catalog`
- `descriptive-mention-candidates.apposition`
- `descriptive-reference-linking.approved-profiles`
- `pronoun-antecedent-candidates.explicit-references`
- `relative-clause-candidates.explicit-incises`
- `relative-clause-candidates.parenthetical-and-restrictive`
- `shared-subject-candidates.coordinated-predicates`
- `verbal-ellipsis-candidates.prepositional-gapping`
- Cuatro capacidades de sujeto implícito: onset, coordinación, subordinación y comparación morfológica principal-subordinada.

Se añade `narrative-extractor-registry.versioned-metadata` para indicar que el inventario consultable forma parte del paquete. Los contratos canónicos anunciados continúan siendo `canonical-text-document.v1.0.0`, `canonical-book.v1.0.0` y `canonical-epub-import.v1.0.0`.

Los nombres de operación aceptados por `validateRequest` permanecen limitados a las ocho operaciones de extracción actuales. Consultar el registro es una API de metadatos, no una operación que analice manuscritos.

## 5. Presupuestos y límites destacados

Los valores completos de presupuesto por módulo están expuestos por el registro y se importan de las constantes del código. Principales topes observados:

| Módulo | Presupuesto relevante |
|---|---|
| Evidencia común | Texto documental 2.000.000 unidades UTF-16; excerpt 10.000 |
| Menciones nominales | 5.000 fichas; 100 alias/ficha; 10.000 formas; patrón 250.000; 10.000 menciones |
| Descripciones en aposición | 2.000 candidatos por defecto; 5.000 máximo |
| Referencias descriptivas revisadas | 5.000 coincidencias; 5.000 perfiles; 100 etiquetas/perfil; 20 variantes/etiqueta; 500 instantáneas fuente |
| Antecedentes pronominales | Lookback 1.200 UTF-16 por defecto, 20.000 máximo; 5.000 referencias y evaluaciones |
| Cláusulas relativas | 2.000 candidatos por defecto/5.000 máximo; tramo 240/600 UTF-16 |
| Sujeto compartido | 1.000/3.000 candidatos; oración 1.200/10.000 UTF-16 |
| Gapping | 500/2.000 candidatos; oración 1.200/10.000 UTF-16 |
| Sujeto implícito | 1.000/3.000 candidatos; oración 1.200/10.000 UTF-16 |
| Adaptador documental | 50.000 nodos por defecto/100.000 máximo; 10.000 incidencias; 262.146 checkpoints |
| Adaptador de libro | 1.000/10.000 documentos; 10.000/250.000 contenedores; 50.001/260.001 nodos; texto 25M/100M unidades |
| Adaptador EPUB | 2.000 documentos; 250.000 referencias; 100.000 page breaks; 2.000 separadores; texto 25M/100M unidades |

El registro distingue presupuestos por defecto y máximos donde el módulo los define. No agrega ni sustituye el límite global de procesamiento del futuro orquestador.

## 6. Hallazgos de la auditoría funcional

1. La arquitectura ya contiene varios extractores reutilizables; no se justifica crear otro detector nominal general sin revisar primero `entity-mentions`.
2. La atribución pronominal tiene una brecha upstream: se necesita un productor explícito de pronombres con idioma, rol/evidencia, offsets y abstención; el módulo actual no lo sustituye.
3. Los extractores de cláusulas, sujetos compartidos, gapping y sujeto implícito usan inventarios cerrados y heurísticas. Su presencia no equivale a parser sintáctico ni a cobertura completa de ES/PT/EN.
4. La vinculación descriptiva revisada tiene un límite humano intencional: solo consume formas y variantes aprobadas con procedencia verificable.
5. Los adaptadores documentales/canónicos preservan contratos, pero todavía falta prueba runtime real contra los productores de Área 1.
6. No existe todavía un DAG/planificador que valide dependencias, calcule coste agregado, reutilice caché por revisión, propague cancelación y reporte etapas ejecutadas/omitidas/fallidas.

## 7. Verificación y pruebas

Se añadió `tests/extractor-registry.test.mjs` con 9 pruebas para:
- IDs estables y únicos;
- inmutabilidad de la colección y sus metadatos;
- consulta por ID y manejo de IDs desconocidos;
- resolución de dependencias internas;
- dependencia externa del detector de pronombres explícitos;
- cobertura lingüística estrecha declarada sin inflar a 30 idiomas;
- correspondencia entre capacidades/contratos del adaptador y el registro;
- presencia de versión, pruebas y presupuestos coherentes;
- orden y dependencias entre los tres adaptadores canónicos.

**Pruebas definidas en el paquete:** 329 declaraciones en 12 archivos.  
**Pruebas ejecutadas en esta entrega:** ninguna.  
**Typecheck/build:** no ejecutados.

La terminal no puede resolver `github.com`; no se pudo obtener un checkout local. Además, el TypeScript global disponible es 5.8.3, mientras el paquete declara TypeScript `^5.9.3`. No se afirma que el paquete compile ni que las pruebas pasen.

## 8. Siguiente trabajo

1. Obtener un checkout reproducible con Node 22.13+ y TypeScript 5.9.x; ejecutar `npm ci`, `npm run typecheck`, `npm run build` y `npm test` sobre el mismo commit.
2. Corregir los fallos concretos que aparezcan, sin ampliar gramáticas antes de medir precisión/recobrado.
3. Auditar el proveedor de pronombres de entrada y documentar la interfaz requerida antes de implementar o duplicar esa detección.
4. Convertir el registro en la base para un DAG, añadiendo después coste, caché, invalidación, cancelación y estado por ejecución. El registro actual solo aporta metadatos estáticos.

## 9. Archivos y versión

- Nuevo: `src/extractor-registry.ts`.
- Nuevo: `tests/extractor-registry.test.mjs`.
- Modificados: `src/index.ts`, `src/adapter.ts`, `package.json`, `tests/implicit-subject-candidates.test.mjs`, `ESTADO_Y_PROGRESO.md`, `PLAN_DE_TRABAJO.md`, `BITACORA_DE_DESARROLLO.md` y `docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md`.
- Paquete/adaptador: `0.12.2`.
- Contrato común: `1.0.0`, sin cambios.
