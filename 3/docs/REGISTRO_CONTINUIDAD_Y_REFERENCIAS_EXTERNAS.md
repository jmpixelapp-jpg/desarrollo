# Registro maestro de continuidad — COMPRENSIÓN-30 / evidencia humana

**Versión:** 1.0.0  
**Actualizado:** 2026-12-06  
**Repositorio:** `jmpixelapp-jpg/desarrollo`  
**Rama:** `main`  
**Estado:** registro persistente creado; no equivale a recepción ni validación de nuevas contribuciones.

> **Regla operativa vigente:** desarrollo simultáneo de las tres áreas. RUNTIME-30, DATA-30 y COMPRENSIÓN-30 avanzan juntas; los gates son criterios de aceptación, no bloqueos de inicio. Política: [DESARROLLO_PARALELO_3_AREAS.md](../../DESARROLLO_PARALELO_3_AREAS.md).

> **Instrucción para conversaciones y agentes:** recuperar este documento al continuar el trabajo. La autorización del propietario para COMPRENSIÓN-30 incluye el uso de corpus externos como datos de desarrollo, entrenamiento, calibración, regresión y evaluación, siempre sujeto a derechos y términos por fuente. Leer la política específica [POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md](POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md) y el apartado de Área 3 en `/PROJECT_PERMISSIONS.md`. Las reglas de RUNTIME-30 en `/AGENTS.md` no deben extenderse a Área 3.

## 1. Autorización vigente: alcance exacto

El propietario autorizó el uso de corpus externos en COMPRENSIÓN-30 y reafirmó expresamente esa autorización el 2026-12-06. **El permiso no se limita a consulta bibliográfica.** Puede incluir adquisición, descarga, almacenamiento controlado, procesamiento, entrenamiento de componentes propios, calibración, regresión y evaluación, cuando la licencia y los derechos de cada fuente cubran el uso previsto.

La autorización general del propietario no aprueba automáticamente cada fuente. Antes de adquirir o procesar un corpus se debe verificar el texto fuente y por separado las anotaciones, la licencia, jurisdicción, finalidad, condiciones de acceso, privacidad, procedencia, retención y restricciones. No usar fuentes con derechos inciertos o términos incompatibles. No eludir controles de acceso.

El permiso cubre datos, no software: no autoriza copiar código, incorporar bibliotecas, APIs, servicios, motores, modelos preentrenados ni pesos de terceros. Los componentes funcionales continúan siendo desarrollo propio. Área 2 conserva la adquisición primaria, preparación y custodia de paquetes compartidos. Área 3 puede investigar, seleccionar y utilizar fuentes externas admitidas bajo la autorización transversal y los derechos/términos de cada release; solo ejecuta una adquisición directa cuando un contrato/ficha de fuente y la política aplicable se la asignen expresamente. Cuando utilice el circuito de DATA-30, coordina con Área 2 y no duplica ni invade su intake/carpeta.

**Corrección de continuidad:** las instrucciones posteriores que declaraban el permiso reference-only o prohibían en general el uso de corpus externos quedan sustituidas por la política específica de COMPRENSIÓN-30. Esta corrección no libera los archivos históricos en cuarentena.

## 2. Qué puede hacerse sin volver a pedir permiso

Siempre que la consulta sea lícita y respete acceso, privacidad, términos y derechos:

- consultar páginas públicas, documentación, descripciones metodológicas, gramáticas, documentación de corpus, licencias y model cards;
- comparar explicaciones de fenómenos lingüísticos generales;
- registrar metadatos bibliográficos y notas propias breves, sin copiar pasajes ni estructuras sustanciales;
- traducir las observaciones generales en requisitos propios;
- desarrollar desde cero código, algoritmos, reglas, perfiles, diccionarios, ejemplos y pruebas originales;
- utilizar fixtures propios o sintéticos para pruebas deterministas de ingeniería; para pruebas funcionales, regresión, calibración y evaluación con datos externos, aplicar la política específica de corpus externos y aprobar individualmente la fuente/release/finalidad. Los fixtures sintéticos no sustituyen datos reales ni gold humano.

No eludir paywalls, autenticación, cuotas, controles técnicos ni restricciones de proveedores. El almacenamiento de corpus externos solo se permite en ubicaciones privadas y con controles/retención compatibles con la licencia, conforme a la política vigente; no subir corpus bruto al repositorio público.

## 3. Estado real de validación humana al corte

Las cifras siguientes se basan en los documentos vigentes del repositorio y deben actualizarse solo con evidencia verificable.

| Unidad | Objetivo / estado | Interpretación correcta |
|---|---:|---|
| Idiomas base | 30 | Alcance prioritario del producto |
| Variantes/tags objetivo | 97 | Cada tag requiere aceptación independiente |
| Espacios de revisión ciega | 194 | Dos asignaciones de revisión por variante; no son 194 documentos ni 194 personas |
| Adjudicaciones | 97 | Una por variante cuando corresponda |
| Documentos originales mínimos | 291 | Requisito estructural: 3 por variante, sin compensar una variante con otra |
| Corpus humano activo admitido | 0 | No hay paquetes humanos admitidos acreditados |
| Revisiones ciegas completadas acreditadas | 0/194 | No inferir revisiones por la existencia de prompts o expedientes |
| Variantes READY_OFFLINE | 0/97 | Aceptación humana no demostrada |
| Gold aceptado | 0 | Sin conjunto gold aprobado |

Los 30 prompts base son instrumentos originales de elicitación creados para el proyecto, pendientes de revisión humana; no son respuestas humanas ni corpus. Los expedientes regionales tampoco son aportes humanos ni variantes lingüísticamente aprobadas.

El plan de cierre vigente establece además que cada variante requiere al menos 3 documentos originales distintos, 3 fuentes independientes, 2 titulares/creadores, 2 géneros y particiones development/validation/test, con autoría, permisos, revisión y adjudicación verificables. La identidad y los consentimientos se mantienen fuera de Git; usar identificadores seudónimos y metadatos no sensibles.

## 4. Material histórico en cuarentena

El directorio `3/corpus/human/` contiene 29 archivos históricos de terceros. Su estado es **cuarentena histórica — NO USAR NI PROCESAR**. El manifiesto los marca como no utilizables. No abrir, leer, analizar, ejecutar scripts sobre ellos, convertirlos en fixtures ni reutilizar informes históricos derivados.

| Indicador | Estado |
|---|---:|
| Archivos históricos en cuarentena | 29 |
| Idiomas históricos representados | 29/30 |
| Registros actualmente utilizables | 0 |
| Muestras gold aprobadas | 0 |

La presencia de esos archivos en Git es únicamente trazabilidad histórica; no constituye permiso vigente ni corpus activo.

## 5. Registro de referencias externas identificadas

Los siguientes nombres surgieron en la investigación previa como candidatos para estudiar cobertura, metodologías, licencias y fenómenos lingüísticos. Su inclusión no significa que estén descargados, validados o aprobados para una finalidad concreta. Pueden evaluarse para adquisición/uso como datos bajo la autorización vigente de COMPRENSIÓN-30, pero cada fuente, release, texto y anotación requiere revisión individual de derechos, privacidad y condiciones antes de procesarse. Consultar la política específica de corpus externos.

| Recurso | Qué puede investigarse como referencia | Estado de esta bitácora |
|---|---|---|
| Mozilla Common Voice | Metodología de contribución de voz, idiomas/locales y documentación del dataset | Candidato de referencia; sin descarga ni admisión |
| PleIAs Common Corpus | Descripción de corpus multilingüe, metadatos de procedencia y metodología | Candidato de referencia; sin descarga ni admisión |
| OPUS-100 | Cobertura declarada y composición de corpus paralelos | Candidato de referencia; sin descarga ni admisión |
| CoVoST | Diseño de tareas voz/traducción y documentación metodológica | Candidato de referencia; sin descarga ni admisión |
| Multilingual Open Text Release 1 | Descripción de cobertura lingüística y condiciones publicadas | Candidato de referencia; sin descarga ni admisión |
| Tatoeba | Metodología comunitaria, idiomas y documentación de contribuciones | Candidato de referencia; sin descarga ni admisión |
| Universal Dependencies | Esquemas de anotación, documentación y descripción de treebanks | Candidato de referencia; sin descarga ni admisión |
| Wikisource | Metadatos bibliográficos, historia editorial y declaraciones de derechos de cada obra | Candidato de referencia; sin descarga ni admisión |

Para cada fuente registrar: proveedor/autor, título, URL oficial, release, fecha, idioma/variante, licencia del texto y anotaciones, finalidad prevista, checksum cuando se obtenga, privacidad, restricciones y decisión de admisión. No copiar código ni implementaciones.

## 6. Flujo permitido para crear evidencia propia

1. Mantener los prompts del proyecto como borradores hasta revisión competente por variante.
2. Convocar voluntarios y recibir directamente textos originales escritos por ellos, en la variante declarada, sin traducción ni generación automática.
3. Explicar finalidad, uso, retención, derechos y consentimiento; la participación es voluntaria.
4. Mantener identidades y consentimientos en un sistema privado, no en Git.
5. Verificar autoría, permiso específico, variante, privacidad e integridad antes de procesar una contribución.
6. Asignar dos revisiones ciegas independientes por variante y adjudicación cuando corresponda.
7. Conservar snapshots y hashes de contribuciones propias autorizadas, con acceso controlado.
8. Evaluar únicamente contra gold adjudicado; no promover automáticamente prompts, borradores, fixtures o textos sintéticos.
9. Actualizar contadores por evidencia y publicar limitaciones.

La contribución de una persona que lee un prompt no convierte el prompt en texto escrito por esa persona. Distinguir texto original, traducción humana, voz, transcripción y anotación.

## 7. Carriles de trabajo paralelo

- **A — Instrumentos:** revisión humana de prompts base y adaptación regional genuina, sin inventar normas ni declarar validación no realizada.
- **B — Convocatoria y recepción propia:** diseñar recepción privada, consentimiento, seudonimización y verificación de procedencia.
- **C — Revisión y gold:** asignar revisores por variante, anotación ciega y adjudicación.
- **D — Ingeniería:** mantener analizadores, contratos, reportes y CI usando fixtures propios/sintéticos.
- **E — Corpus externos:** investigación, selección y uso de datos externos conforme a la autorización vigente, licencia por fuente y manifiestos; mantener separado el uso de datos de la adopción de software o código de terceros.
- **F — Cobertura y cierre:** reconciliar los 97 tags, 30 idiomas, 194 revisiones y 97 adjudicaciones; informar pendientes por variante.

No esperar a terminar un carril para avanzar en otro cuando las dependencias lo permitan. No declarar completado un carril sin evidencia.

## 8. Protocolo obligatorio al abrir una conversación nueva

1. Abrir este registro maestro.
2. Leer `PROJECT_PERMISSIONS.md`, el apartado aplicable a Área 3 y `3/docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md`. `AGENTS.md` contiene instrucciones de RUNTIME-30 y no debe extenderse automáticamente a Área 3.
3. Leer el plan vigente `3/docs/PLAN_CIERRE_VALIDACION_HUMANA_30_IDIOMAS_97_VARIANTES.md`.
4. Comprobar los últimos commits, workflows e informes antes de afirmar el estado actual.
5. No pedir de nuevo permiso general para consultar referencias lícitas.
6. No inferir permiso para descargar, copiar, entrenar, evaluar o integrar.
7. Continuar desde el último estado verificable y actualizar este registro al completar cambios reales.
8. Distinguir explícitamente trabajo propuesto, consultado, implementado, probado, recibido, revisado y aceptado.

## 9. Referencias internas de autoridad

- `/PROJECT_PERMISSIONS.md` — política de permisos del propietario; prevalente.
- `/AGENTS.md` — instrucciones obligatorias para agentes; prevalente.
- `2/docs/DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md` — autorización de Área 2 para adquirir y usar materiales externos licenciados en desarrollo/entrenamiento cuando corresponda. El documento `DATA_159_EXTERNAL_MATERIALS_REFERENCE_ONLY_AND_INDEPENDENT_DEVELOPMENT.md` es histórico y está supersedido.
- `3/docs/PLAN_CIERRE_VALIDACION_HUMANA_30_IDIOMAS_97_VARIANTES.md` — puertas y flujo de validación humana.
- `3/corpus/human/README.md` y `manifest.json` — cuarentena histórica de 29 archivos.
- `3/INDICE_OPERATIVO.md` — índice y estado operativo de COMPRENSIÓN-30.

## 10. Regla final

**No volver a pedir la autorización general del propietario para el uso de corpus externos en COMPRENSIÓN-30. Antes de cada fuente, verificar licencia, derechos, privacidad, acceso y finalidad; no asumir que el permiso general aprueba cualquier recurso. No incorporar software ni código de terceros. Mantener separados los corpus externos, los originales propios y los fixtures sintéticos, y registrar únicamente avances comprobables.**

## 2026-12-04 — corte de continuidad técnica

- Área 3: CI SUCCESS [#47283566131](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47283566131).
- Área 2→3: CI SUCCESS [#47283566048](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47283566048), con compilaciones, suites y pruebas reales de integración completadas.
- Transversal 1→2→3: los pasos sustantivos de [#47283566205](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47283566205) terminaron success, pero la conclusión global quedó cancelled durante el cierre. Se solicitó repetir el job; no declarar CI transversal global verde hasta verificar el rerun.
- No hay issues abiertos devueltos por la consulta de repositorio.
- La validación lingüística humana sigue pendiente y no se infiere de pruebas sintéticas: 0/97 variantes READY_OFFLINE, 0/194 revisiones ciegas, 0/97 adjudicaciones y 0 gold aceptado.
- Fuente de estado operativo detallado: `3/PLAN_DE_TRABAJO.md` y `3/ESTADO_Y_PROGRESO.md`.
