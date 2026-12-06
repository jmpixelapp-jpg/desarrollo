> **REGLA MAESTRA VIGENTE — 2026-12-04:** las carpetas 1/ (RUNTIME-30), 2/ (DATA-30) y 3/ (COMPRENSIÓN-30) se desarrollan simultáneamente. Esta área no espera el cierre de RUNTIME-30 para iniciar/continuar DATA-30, y el gate DATA-30 no puede ordenar a Área 3 que detenga su desarrollo independiente. El orden RUNTIME-30 → DATA-30 → COMPRENSIÓN-30 rige integración y aceptación dependiente, no el inicio del trabajo. Los gates solo limitan aceptación e integración que requiera esa entrada. Cualquier mandato histórico que diga “solo después de la puerta RUNTIME-30” o “primero DATA-30 y después comprensión” queda sustituido como regla de inicio. Política completa: [DESARROLLO_PARALELO_3_AREAS.md](../DESARROLLO_PARALELO_3_AREAS.md).

---

> **REGLA TRANSVERSAL VIGENTE — 2026-12-04:** las carpetas 1 (RUNTIME-30), 2 (DATA-30) y 3 (COMPRENSIÓN-30) trabajan simultáneamente. Ninguna espera el cierre de otra para desarrollar componentes, pruebas, datos, análisis o documentación independientes. Los gates son criterios separados de aceptación; las dependencias técnicas solo condicionan la integración que realmente las necesita. Los registros históricos de este documento no reactivan reglas secuenciales. Autoridad: [arquitectura maestra](../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md).

## DATA-130 — matriz de fuentes externas integrada (3 de diciembre de 2026)

- PR #205 fusionada; commit `8fc8ec35246570558665da8659be1ba37b9eb7c3`.
- Informe `sourceCoverageMatrix`: 30 idiomas base + 97 tags exactos, con fuente y estado separados para Tatoeba, Common Voice y PleIAs.
- Anti-inferencia: Tatoeba no provee conteos regionales; Common Voice distingue página/listado/importación; PleIAs requiere recibo privado por tag; candidatos descartados por versión no cuentan como cobertura.
- CI Área 2→3 #47205392116 y transversal #47205392139, ambas `success`.
- Se mantiene `all30LanguageExternalCoverage=false` y `all97TargetTagExternalCoverage=false` hasta que los recibos reales acrediten cobertura.

## DATA-129 — snapshot completo de adquisición por tag (3 de diciembre de 2026)

- PR #191 fusionada; commit `9bcd77eba2e78d8146799ddce639e5029ef5a186`.
- El test de adquisición emite desglose de los 97 tags con métricas estructurales y residuos; pruebas de reconciliación comprueban 20 documentos completos por tag y sumas globales exactas.
- CI Área 2→3 #47202122986 y transversal #47202122995 en `success`: Área 2 1.167, Área 3 2.455, integración 2→3 16, integración transversal 23; cero fallos.
- 13 tags conservan residuos no resueltos: 9 zh, 2 ja, 2 th; total 21.834 grafemas. Mantener abierta la revisión de segmentación CJK/Thai, sin atribuir automáticamente los residuos a errores lingüísticos.
- Datos agregados persistidos en `reports/data30-acquisition-ci-2026-12-03.json`; tabla completa en `docs/DATA_128_DATA30_ACQUISITION_CI_SNAPSHOT_2026-12-03.md`.
- No modificar las puertas por este resultado. La ejecución completa de adquisición no equivale a validación nativa/humana ni cierra DATA-30; Common Voice continúa sin importación local en este snapshot. COMPRENSIÓN-30 continúa desarrollándose en paralelo y consume progresivamente las entradas disponibles, sin declarar aceptación antes de cumplir sus propios criterios.

## DATA-127 / DATA-128 — cierre técnico del día (3 de diciembre de 2026)

- DATA-127 integrado en PR #188, commit `53bbaa9bf866c452e5b399bf648b3b3151947fe8`; el auditor lista y valida candidatos no equivalentes sin contarlos como locales/importaciones v27. CI Área 2→3 #47200779548 y transversal #47200779508 `success`.
- DATA-128 conserva un resumen CI del corpus principal DATA-30: 1.940 documentos (600 base, 1.340 regionales), 1.940 textos únicos, 1.940 completos, 0 parciales, 30 idiomas/97 tags, 0 discrepancias de escritura/dirección.
- Señales a corregir: 21.834 grafemas no resueltos (42,28/1.000); zh 13.138, ja 2.943, th 5.753. Mantener los tres idiomas en la cola de revisión y segmentación. El detalle de 30 idiomas y 10 tags con tasas más altas está en `docs/DATA_128_DATA30_ACQUISITION_CI_SNAPSHOT_2026-12-03.md`.
- CI Área 2 1.167/1.167, Área 3 2.453/2.453 e integración 2→3 16/16, sin fallos. Estas pruebas y los contadores de adquisición no son una validación lingüística humana; no cambian los gates.

## Mejoras diagnósticas recientes (3 de diciembre de 2026)

- **DATA-125 integrado:** auditor de calidad con distribución de familia/género por cada idioma base y tag; incluye tags sin documentos, salida agregada privada y pruebas deterministas. PR #187, commit `6f4275cf40d208c7993b96ded3310680d4f95003`; CI transversal #47199556241 y Área 2→3 #47199556251, ambas `success`.
- **DATA-126 integrado:** auditor de cobertura externa distingue evidencia de catálogo Common Voice v27.0 por locale y disponibilidad real de importación. Registra `th` con página individual y `nb-NO`/`nn-NO` como listados; el recibo local sigue en 0 documentos Common Voice importados. PR #185, commit `a20ad8dc1bcd42dc904a44c6de64ca6a3771bab9`; CI transversal #47199707407 y Área 2→3 #47199707410, ambas `success`.
- Ninguna mejora cambia las puertas DATA-30 ni certifica calidad lingüística humana. La taxonomía refleja metadatos declarados; la evidencia de publicación externa no equivale a descarga/importación.

# Carpeta 2 — Adquisición propia de datos en 30 idiomas

**Responsabilidad vigente:** desarrollo autónomo dentro de 2/.  
**Dependencia externa para comenzar o probar:** ninguna.  
**Tecnología:** TypeScript/JavaScript puro.  
**Regla de alcance:** todos los archivos de implementación, pruebas, recursos, informes y documentación de esta continuidad permanecen dentro de 2/.

## Orden maestra de trabajo simultáneo — 2026-12-06

El propietario ordena desarrollar en paralelo todas las líneas de DATA-30. Ninguna línea debe esperar a que otra termine por completo; solo la integración que depende de una entrada concreta queda condicionada por esa entrada.

Líneas simultáneas obligatorias:
1. **Adquisición original propia:** ampliar borradores originales asistidos por IA con etiqueta de procedencia; mantener separado el intake de originales humanos firmados.
2. **Adquisición externa autorizada:** descubrir, revisar licencias/términos, descargar e importar solo las fuentes que tengan autorización específica para el uso concreto. Mantener staging privado, versiones, hashes y trazabilidad.
3. **Preparación lingüística:** UTF-8, Unicode, grafemas, scripts, direcciones, líneas, párrafos, diálogos, puntuación, números, spans y segmentación por lengua/escritura.
4. **Calidad e integridad:** deduplicación exacta/normalizada/cercana, validación de hashes, registros incompletos, procedencia, presupuestos y controles anti-symlink/path traversal.
5. **Entrenamiento y evaluación:** perfiles y componentes propios alimentados solo con corpora cuyas licencias permitan esa operación; particiones train/validation/holdout por documento y tag; informes de rendimiento por idioma.
6. **Validación lingüística por IA:** ejecutar diagnósticos propios por idioma/tag, registrar incertidumbre y abstención, separar calidad superficial de juicio semántico/dialectal y no presentar al modelo como revisión humana o gold.
7. **Documentación e integración:** registrar cada cambio, prueba, artefacto, limitación, resultado y próximo paso; integrar contratos conforme existan entradas válidas.

Los 30 idiomas y 97 tags son el catálogo objetivo, no una afirmación de cobertura. Una tarea puede procesar una parte del catálogo y declarar exactamente qué tags faltan. Los gates son criterios de aceptación, nunca excusas para suspender tareas independientes.

---

## Responsabilidad

Construir el recorrido propio que recibe texto fuente con idioma y variante declarados y obtiene, conserva y versiona señales de adquisición para los 30 idiomas. Incluye:

- perfiles ejecutables por idioma: escrituras permitidas, dirección esperada y estrategia de unidades;
- contraste entre idioma declarado y escritura/dirección observadas, con estados consistent, mixed, mismatch, unverifiable y partial;
- observaciones escalares, grafemas, offsets UTF-16 absolutos y fragmentos literales;
- estructura de líneas, párrafos, espacios y candidatos de oración;
- unidades ortográficas, sílabas candidatas o tramos no resueltos conforme a cada escritura;
- citas, puntuación y secuencias numéricas conservadas como spans;
- entrada por lote, control de presupuesto, integridad, hashes, recibos y procedencia;
- separación y versionado de QA sintético propio, texto original humano autorizado y anotaciones gold revisadas.

## Independencia de otras carpetas

El desarrollo de esta área no espera a RUNTIME-30, G-DATA-30, manifiestos, paquetes, extractores ni cambios de las carpetas 1 o 3. El equipo de 2/ crea sus propios perfiles, reglas, datos de prueba, extractores, contratos locales y métricas dentro de esta carpeta. No editar archivos fuera de 2/ ni modificar trabajo de otras áreas.

La integración con otros paquetes puede realizarse posteriormente mediante contratos versionados; no es un requisito previo para implementar o probar el recorrido de adquisición de 2/.

## Qué significa dato real y cómo separar las procedencias

- **Fixtures sintéticos de QA:** datos fabricados para comprobar el software. Solo cuentan como pruebas; nunca como corpus ni cobertura lingüística.
- **Originales del proyecto asistidos por IA:** contenido redactado para el proyecto y etiquetado como `assistant-generated-original-project-writing`. Es original del proyecto, pero no autoría humana, revisión nativa, gold ni certificación lingüística.
- **Material externo licenciado:** textos realmente adquiridos de la fuente oficial bajo una licencia y términos que permitan la operación concreta. Se registran en su propio manifiesto, con fuente, ID/obra/edición/revisión, licencia, jurisdicción, locale exacto, versión, fecha, hash, transformación, finalidad y partición. Se mantienen separados de `original-written-*`, del intake humano y de gold. Solo se usan las rutas y guards aprobados por el registro DATA-30; una licencia CC0/PD no elimina condiciones de acceso o prohibiciones de re-host/redistribución del proveedor.
- **Originales humanos propios:** solo entran en el corpus humano tras acreditar autoría, derechos/consentimiento, procedencia, firma exigida, tag exacto y revisiones independientes. No se inventan autores, firmas, claves confiables, revisores ni adjudicaciones.

La prohibición histórica de importar materiales externos quedó sustituida para DATA-30 por `OWNER-LICENSED-EXTERNAL-DATA-2026-12-04` y DATA-159. Consultar [PROJECT_PERMISSIONS.md](../PROJECT_PERMISSIONS.md), [AGENTS.md](../AGENTS.md), [DATA-159 autorización externa](docs/DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md) y `data/external-training-sources/registry.json`. No ejecutar pipelines legacy si no cumplen los controles actuales de fuente/operación.

## Contadores separados

- **PROFILE-30:** perfiles de adquisición propios presentes en código y consumidos por los extractores. En DATA-40: **30/30 implementados**.
- **PROFILE-CHECK-30:** pruebas técnicas de coherencia de escritura para cada perfil, usando fixtures originales propios. Estas pruebas no son corpus empírico.
- **G-EXTRACT-30:** adquisición integral evaluada con fuentes humanas autorizadas, cobertura de familias, variantes, anotación, métricas y revisión. No se eleva por la existencia de perfiles o fixtures.
- **Corpus humano/gold:** se cuenta solo cuando la autoría y revisión reales estén acreditadas.

Ningún contador se modifica manualmente para aparentar progreso.

## Aceptación por idioma

Un idioma se considera con perfil implementado cuando: (1) tiene una entrada propia en el catálogo de perfiles; (2) el observador de superficie consulta ese perfil con texto de entrada; (3) el extractor de unidades elige su estrategia a través del mismo perfil; (4) la salida identifica el perfil y su versión; (5) hay pruebas por idioma de escritura coherente, offsets y reconstrucción literal; (6) mismatch, mezcla, falta de letras y lectura parcial producen estados explícitos; y (7) typecheck, build y suite de 2/ pasan en el mismo commit.

El estado de perfil implementado no significa que todas las particularidades dialectales, léxicas, morfológicas o sintácticas estén cubiertas.

## Próximos trabajos simultáneos y dependencias

- Continuar ampliando perfiles y reglas por idioma/variante sin inferir cobertura que no esté demostrada.
- Mantener activos en paralelo importadores externos autorizados y sus revisiones por fuente, junto con la adquisición y preparación de originales propios.
- Ejecutar sobre cada lote disponible UTF-8/Unicode, grafemas, párrafos, diálogos, puntuación, segmentación, integridad, duplicados y métricas por tag.
- Entrenar y evaluar perfiles/componentes propios en cuanto exista un volumen y partición válidos para la fuente, idioma y tarea; los perfiles de bajo volumen permanecen provisionales.
- Ejecutar diagnóstico lingüístico por IA sobre muestras y resultados por idioma; los dictámenes que exijan hablantes nativos, autoría humana o revisión jurídica quedan pendientes de personas reales.
- Documentar continuamente cada cambio, prueba, métricas, fallo y próximo paso. No esperar a cerrar una línea para avanzar las otras.
- Integrar contratos y abrir gates solo cuando se cumplan sus pruebas y evidencias específicas. La falta de una fuente, credencial o revisión humana no detiene trabajos técnicos independientes.
