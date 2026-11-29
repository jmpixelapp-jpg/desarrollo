# Estado y progreso — CARPETA 2 — INTELIGENCIA NARRATIVA Y BASE DE CONOCIMIENTO

**Estado:** paquete autónomo v0.4.0 implementado; verificación integral del paquete pendiente.  
**Identificador:** narrative-intelligence  
**Versión del paquete:** 0.4.0  
**Versión del contrato de integración:** 1.0.0  
**Última actualización:** 2026-11-29

## Alcance
Construir el subsistema que comprende y organiza lo que ocurre en la obra con evidencias exactas, procedencia, límites y ambigüedades visibles.

## Estado de capacidades

| Capacidad | Estado | Evidencia / ubicación | Pendiente |
|---|---|---|---|
| Instrucciones y límites de trabajo | Implementado | INSTRUCCIONES_IA.md | Revisar en cada sesión |
| Contrato común | Definido | CONTRATO_INTEGRACION.md | Mantener compatibilidad |
| Inventario del motor narrativo existente | Parcial | docs/AUDITORIA_INICIAL.md | Auditoría funcional completa |
| Paquete autónomo TypeScript/ESM | Implementado en código | package.json, tsconfig.json | Ejecutar instalación y build |
| Tipos del contrato y adaptador | Implementado en código | src/contracts.ts, src/adapter.ts, src/index.ts | Fixtures de integración |
| Validación de instantáneas y solicitudes | Implementado en código | src/evidence.ts | Pruebas de ejecución y límites |
| Evidencia exacta UTF-16 | Implementado en código | src/evidence.ts | Ampliar casos históricos y grandes |
| Vinculación literal nombre/alias | Implementado en código | src/entity-mentions.ts | Pruebas Node y cobertura Unicode adicional |
| Ambigüedad por homónimos | Implementado en código | src/entity-mentions.ts, src/descriptive-mentions.ts | Revisión humana y persistencia futura |
| Propuestas de descripciones en aposición | Implementado en código; pruebas añadidas | src/descriptive-mentions.ts | Ampliar gramática y validar el paquete completo |
| Vinculación de descripciones aprobadas entre documentos | Implementado en código; 23 pruebas aisladas añadidas | src/reviewed-descriptive-references.ts | Ejecutar suite del paquete completo e integrar perfiles desde el anfitrión |
| Antecedentes pronominales explícitos | Implementado en código; 21 pruebas aisladas añadidas | src/pronoun-antecedents.ts | Conectar referencias de la capa previa y ampliar pronombres/casos por idioma |
| Extracción de nombres no catalogados | Pendiente | — | Diseñar candidato nominal con evidencia |
| Correferencia y diálogo | Pendiente en este paquete | — | Adaptación independiente con fixtures |
| Acciones, eventos y relaciones | Pendiente en este paquete | — | Definir participantes y evidencia |
| Grafo narrativo e historial | Pendiente en este paquete | — | Diseñar composición incremental |
| Adaptador público | Implementado inicialmente | src/adapter.ts | Completar contrato operacional |

## Primera capacidad implementada

discoverEntityMentions vincula formas canónicas y alias del catálogo con apariciones del texto. Normaliza grafemas a NFC/minúsculas y mantiene un mapa a los offsets originales UTF-16. Cada hallazgo incluye fragmento literal, documento, revisión, candidatos y tipo de coincidencia. Si la forma coincide con varias fichas, devuelve ambiguous y conserva todos los IDs.

discoverDescriptiveMentionCandidates detecta aposiciones nominales con determinante que siguen inmediatamente a un nombre catalogado y están delimitadas por coma o raya. Emite la evidencia del ancla y de la descripción por separado. El resultado permanece en estado candidate (o ambiguous cuando el nombre ancla pertenece a varias fichas), no incorpora la descripción al catálogo ni confirma que sea un atributo verdadero.

discoverReviewedDescriptiveReferences busca formas descriptivas aprobadas en capítulos posteriores. Cada forma base puede declarar variantes morfológicas anidadas, pero cada variante exige su propio estado approved, reviewId, fecha y evidencia literal exacta de una instantánea comprobada. Las dimensiones morfológicas (género, número, grado, persona, tiempo u otra) son metadatos declarados en la revisión; el motor no conjuga ni genera formas. Normaliza Unicode y espacios sin perder los offsets UTF-16. Las formas compartidas producen ambigüedad y la coincidencia nueva sigue siendo candidate. No infiere paráfrasis, no confirma identidades y no modifica el manuscrito.

discoverPronounAntecedentCandidates evalúa antecedentes nominales anteriores de pronombres ya identificados por una capa previa. Limita candidatos al mismo párrafo y a una ventana UTF-16 configurable, conserva la mención más cercana de cada personaje y devuelve single-candidate, ambiguous o insufficient-evidence. No detecta pronombres por sí solo ni valora género, número o función sintáctica: una correferencia nunca se confirma automáticamente.

El paquete no realiza búsqueda difusa, no crea entidades ni fusiona identidades. Es un conjunto inicial de vinculadores de evidencia, no un extractor semántico completo.

## Límites de recursos

- Texto documental: 2.000.000 unidades UTF-16.
- Evidencia: 10.000 unidades UTF-16.
- Catálogo: 5.000 entidades, 100 alias por entidad y 10.000 formas globales.
- Patrón: 250.000 unidades.
- Hallazgos nominales por llamada: 10.000.
- Propuestas descriptivas por llamada: 2.000 por defecto, máximo configurable de 5.000.
- Perfiles revisados: 5.000; 100 formas aprobadas por perfil (base y variantes sumadas); máximo 20 variantes por forma base; 20.000 formas aprobadas agregadas.
- Instantáneas históricas de procedencia: 500 adicionales; 25.000.000 unidades UTF-16 agregadas.
- Coincidencias descriptivas por llamada: 2.000 por defecto, máximo configurable de 5.000; patrón máximo de 250.000 unidades.
- Referencias pronominales por llamada: 5.000; evaluaciones por llamada: 5.000.
- Ventana de antecedentes: 1.200 unidades UTF-16 por defecto; máximo configurable de 20.000; límiteada al mismo párrafo.
- El truncamiento genera estado partial, warning y omisión explícita.

## Validación real

- Typecheck de 2/: no ejecutado.
- Build de 2/: no ejecutado.
- Tests del vinculador nominal: añadidos, no ejecutados en el paquete.
- Pruebas del extractor de aposiciones: 8 escenarios de humo ejecutados en un harness temporal con dependencias simuladas.
- Pruebas del vinculador de perfiles aprobados: compilación TypeScript temporal correcta y 23/23 pruebas Node aprobadas con utilidades de contrato/evidencia simuladas. Incluye flexiones revisadas individualmente, rechazos de variantes no aprobadas/evidencia alterada, dimensiones, duplicados, límites y ambigüedades. No sustituye la suite completa del paquete.
- Pruebas de antecedentes pronominales: compilación TypeScript temporal estricta y 21/21 pruebas Node aprobadas con contratos, evidencia y buscador nominal simulados. No sustituye npm test del paquete completo.
- Tests del motor principal: no ejecutados en esta tanda.
- Integración cruzada: no ejecutada.
- Motivo: el acceso de GitHub disponible permite inspección y escritura remotas, pero no proporciona un checkout ejecutable. El workflow TypeScript existente no se activa con cambios bajo 2/.

La implementación no debe considerarse validada por compilación hasta ejecutar npm install, npm run typecheck y npm test desde 2/ con Node 22 o superior.

## Siguiente acción
Implementar cláusulas relativas como candidatos separados con evidencia exacta del ancla, del conector y del inciso; no extraer automáticamente los contenidos de la cláusula como hechos confirmados.
