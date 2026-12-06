> **Alcance y vigencia (2026-12-06):** este plan regula la adquisición de corpus original propio y gold humano para los paquetes de Área 3. Las frases «no usar corpus externos como sustituto» y «no usar ... como si fueran corpus propios» significan que los datos externos no se contabilizan como originales propios ni gold humano; **no prohíben** su uso separado para entrenamiento, calibración, regresión o evaluación de componentes propios. Ese uso está autorizado y se rige por [POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md](POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md), con revisión de derechos por fuente.

# Plan operativo de adquisición de corpus propios — 30 idiomas

**Fecha:** 2026-11-30  
**Prioridad:** P0 para el frente de obtención de datos originales propios. La adquisición avanza en paralelo con interpretación y otras tareas independientes; los gates condicionan la aceptación dependiente, no el inicio de desarrollo.  
**Área responsable de adquisición y custodia DATA-30:** 2.  
**Área 1 (RUNTIME-30):** aporta procesamiento lingüístico/estructural según contratos; su staging de recursos de runtime no sustituye la adquisición primaria.  
**Área 3:** especifica evidencia de comprensión, audita DTOs y acepta/rechaza para sus usos.  
**Estado:** plan y expediente de solicitud; no acredita que autores hayan sido contactados, que existan encargos ni que se hayan recibido documentos.

## 1. Objetivo

Construir treinta paquetes lingüísticos con textos originales creados por el equipo o por colaboradores contratados/encargados expresamente para el proyecto, con derechos documentados a favor del proyecto. No usar corpus externos de terceros como sustituto de estos recursos propios. Los datasets externos (UD, Common Voice, OPUS u otros) pueden utilizarse por una vía separada para desarrollo, entrenamiento, calibración, regresión y evaluación de componentes propios cuando sus condiciones concretas lo permitan, conforme a docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md. No sustituyen los paquetes originales propios ni el gold humano requerido por este plan.

El intake primario de originales propios corresponde a DATA-30 (Área 2), conforme a `2/docs/DATA_178_DATA30_SIX_STEP_ACQUISITION_RUNBOOK.md`, `DATA_179` y `DATA_180`, con staging privado y custodia en Área 2. Área 1 puede aportar procesamiento runtime mediante contrato; su herramienta `stage:own-data` para paquetes de runtime no sustituye el intake DATA-30. Área 3 no implementa lectores de originales ni recalcula hashes.

## 2. Lote mínimo por variante BCP 47

**La unidad de cobertura es cada variante objetivo, no solo el idioma base.** El validador/intake de DATA-30 (Área 2) exige, para cada tag declarado en `targetVariantTags`: 

- al menos **3 documentos originales distintos**;
- al menos **3 fuentes independientes**;
- al menos **2 titulares/creadores distintos**;
- al menos **2 géneros o registros**;
- exactamente cobertura de las tres particiones `development`, `validation` y `test`, con al menos un documento y una fuente distinta por partición;
- no reutilizar una misma fuente entre particiones, ni dividir una obra en fragmentos para aparentar independencia.

Por tanto, el mínimo técnico de arranque para el catálogo actual es **97 variantes × 3 documentos = 291 documentos originales**. Este es un suelo de validación estructural, no una recomendación de tamaño suficiente para entrenar un modelo ni la cobertura completa de todas las familias de recursos. El número de documentos debe crecer por variante según la prioridad maestra y los resultados de evaluación.

Para cada variante, el lote mínimo se distribuye así:

| Documento | Partición | Requisito |
|---|---|---|
| DOC-A | development | Original completo; fuente independiente A |
| DOC-B | validation | Original completo y distinto; fuente independiente B |
| DOC-C | test | Original completo, sellado; fuente independiente C |

La combinación de titulares debe cumplir al menos dos titulares/creadores por variante; tres fuentes no implican necesariamente tres titulares. No se puede reutilizar el mismo texto, obra, traducción, adaptación ni material derivado para cubrir variantes distintas.

Además:
- textos escritos originalmente en la variante objetivo, no traducción automática ni retraducción;
- variante regional, locale y script declarados por cada autor y revisados por dos lingüistas competentes;
- derechos expresos documentados para el proyecto, incluidos los usos previstos, reproducción, almacenamiento, transformación técnica, evaluación y conservación; el alcance exacto debe aprobarse legalmente;
- revisión de privacidad y ausencia de datos personales no necesarios;
- original recuperable, bytes intactos, hashes del original y del texto canónico calculados por el productor DATA-30 (Área 2), usando las capacidades de procesamiento acordadas con Área 1 cuando corresponda;
- dos revisores gold independientes y adjudicación documentada cuando el recurso sea de evaluación gold.

La distribución por variante es un mínimo de recepción. No se debe solicitar un único paquete de tres documentos para todo un idioma cuando ese idioma tenga más de una variante objetivo. No se debe pedir a una IA que fabrique contenido y presentarlo como dato real de autor humano.

## 3. Derechos y consentimiento: evidencia mínima por creador

El expediente de cada encargo debe identificar:
1. identidad contractual del creador/titular (custodiada fuera del repositorio público);
2. título/ID y descripción del material encargado;
3. declaración de creación original y de que el colaborador puede conceder los derechos;
4. idioma, variante, script y género de la obra;
5. permiso/licencia firmado a favor del proyecto, con alcance, territorio, plazo, modalidades de uso, almacenamiento, modificación técnica, evaluación y distribución si se contempla;
6. restricciones, atribución, exclusividad/no exclusividad, remuneración y fecha;
7. garantías y procedimiento ante reclamaciones;
8. referencia segura al contrato y persona responsable de revisión legal.

No copiar un modelo de licencia de Internet como si fuese asesoramiento legal. La forma final debe ser revisada por la persona autorizada del proyecto. No guardar nombres, firmas, direcciones ni contratos privados en repositorio público; registrar solo referencias seguras y el resultado de revisión.

## 4. Brief de creación para autores

Cada encargo debe incluir:
- escribir directamente en el idioma/variante solicitado;
- no traducir textos protegidos ni adaptar obras ajenas;
- no incluir citas extensas ni material de terceros;
- entregar una obra completa y original, no frases de prueba;
- identificar género, público, región/variante, registro y script;
- evitar datos personales reales de terceros;
- incluir declaración de autoría y fecha;
- entregar el archivo fuente en formato acordado, sin normalización previa;
- permitir que dos revisores lingüísticos revisen idioma, variante, script y anotaciones;
- mantener separados los documentos y las versiones para evitar contaminación de particiones.

El brief no debe exigir un estilo uniforme artificial. Debe buscar variación natural de registro y formas lingüísticas sin inventar una representación dialectal que el autor no pueda acreditar.

## 5. Familias de recursos que deben cubrirse progresivamente

El lote mínimo de tres documentos por variante no agota todas las familias exigidas por la prioridad maestra. Para cada idioma se abrirán recursos propios separados, con derechos y procedencia independientes cuando corresponda:

| Familia | Recurso encargado/creado | Control |
|---|---|---|
| Prosa/narrativa | Obras originales completas | Género, variante, continuidad y split |
| Diálogo | Conversación/dramatización original escrita para el proyecto | Turnos, puntuación, registro; no datos reales de terceros |
| No ficción | Ensayo, explicación o crónica original | Vocabulario y estructura expositiva |
| Poesía | Texto poético original | Versificación, puntuación y saltos de línea |
| Léxico | Glosario original elaborado por especialistas | Lemas, definiciones, ejemplos originales y fuentes |
| Morfología | Paradigmas y ejemplos redactados/revisados por especialistas | Rasgos, formas, excepciones y revisión doble |
| Sintaxis | Ejemplos anotados y justificación | Esquema propio, acuerdo y adjudicación |
| Ortografía/escritura | Pares de ejemplos y casos difíciles | Unicode, diacríticos, combinantes, script y variante |
| OCR de referencia | Páginas creadas para el proyecto y transcripciones | Imagen original, transcripción y coordenadas si aplica |
| Gold | Anotaciones de unidades/documentos originales | Dos revisores, adjudicación y test reservado |

No declarar cubiertas estas familias solo porque se haya recibido el lote inicial de tres documentos. La matriz de cobertura debe mostrar cada familia y variante de forma independiente.

## 6. Matriz de recepción por idioma

Todos los estados comienzan en `NOT_REQUESTED`. Cambiar un estado solo al recibir evidencia verificable. Los IDs de paquete siguen el registro operativo de DATA-30 (Área 2) y el catálogo compartido vigente de 97 variantes.

| Código | Idioma | Variantes | Brief enviado | Fuentes/titulares por variante | Documentos originales mínimos (3 × variantes) | Géneros por variante | Derechos revisados | Gold adjudicado | Staging Área 2 | READY_OFFLINE DATA-30 |
|---|---|---:|---|---|---:|---|---|---|---|---|
| en | Inglés | 5 | NOT_REQUESTED | 0/3 fuentes; 0/2 titulares | 0/15 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| zh | Chino mandarín | 9 | NOT_REQUESTED | 0/3 fuentes; 0/2 titulares | 0/27 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| es | Español | 5 | NOT_REQUESTED | 0/3 fuentes; 0/2 titulares | 0/15 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| fr | Francés | 4 | NOT_REQUESTED | 0/3 fuentes; 0/2 titulares | 0/12 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| de | Alemán | 4 | NOT_REQUESTED | 0/3 fuentes; 0/2 titulares | 0/12 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| ru | Ruso | 3 | NOT_REQUESTED | 0/3 fuentes; 0/2 titulares | 0/9 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| ja | Japonés | 2 | NOT_REQUESTED | 0/3 fuentes; 0/2 titulares | 0/6 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| pt | Portugués | 3 | NOT_REQUESTED | 0/3 fuentes; 0/2 titulares | 0/9 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| it | Italiano | 3 | NOT_REQUESTED | 0/3 fuentes; 0/2 titulares | 0/9 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| ar | Árabe | 5 | NOT_REQUESTED | 0/3 fuentes; 0/2 titulares | 0/15 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| ko | Coreano | 3 | NOT_REQUESTED | 0/3 fuentes; 0/2 titulares | 0/9 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| nl | Neerlandés | 3 | NOT_REQUESTED | 0/3 fuentes; 0/2 titulares | 0/9 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| hi | Hindi | 2 | NOT_REQUESTED | 0/3 fuentes; 0/2 titulares | 0/6 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| bn | Bengalí | 3 | NOT_REQUESTED | 0/3 fuentes; 0/2 titulares | 0/9 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| ur | Urdu | 3 | NOT_REQUESTED | 0/3 fuentes; 0/2 titulares | 0/9 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| tr | Turco | 2 | NOT_REQUESTED | 0/3 fuentes; 0/2 titulares | 0/6 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| pl | Polaco | 2 | NOT_REQUESTED | 0/3 fuentes; 0/2 titulares | 0/6 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| sv | Sueco | 3 | NOT_REQUESTED | 0/3 fuentes; 0/2 titulares | 0/9 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| fa | Persa | 3 | NOT_REQUESTED | 0/3 fuentes; 0/2 titulares | 0/9 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| id | Indonesio | 2 | NOT_REQUESTED | 0/3 fuentes; 0/2 titulares | 0/6 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| vi | Vietnamita | 2 | NOT_REQUESTED | 0/3 fuentes; 0/2 titulares | 0/6 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| el | Griego | 3 | NOT_REQUESTED | 0/3 fuentes; 0/2 titulares | 0/9 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| he | Hebreo | 2 | NOT_REQUESTED | 0/3 fuentes; 0/2 titulares | 0/6 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| uk | Ucraniano | 2 | NOT_REQUESTED | 0/3 fuentes; 0/2 titulares | 0/6 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| ro | Rumano | 3 | NOT_REQUESTED | 0/3 fuentes; 0/2 titulares | 0/9 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| cs | Checo | 2 | NOT_REQUESTED | 0/3 fuentes; 0/2 titulares | 0/6 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| th | Tailandés | 2 | NOT_REQUESTED | 0/3 fuentes; 0/2 titulares | 0/6 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| da | Danés | 2 | NOT_REQUESTED | 0/3 fuentes; 0/2 titulares | 0/6 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| no | Noruego | 6 | NOT_REQUESTED | 0/3 fuentes; 0/2 titulares | 0/18 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| ta | Tamil | 4 | NOT_REQUESTED | 0/3 fuentes; 0/2 titulares | 0/12 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |

## 7. Flujo de trabajo y criterios de estado

1. **Brief preparado:** especificación lingüística y de derechos aprobada por el proyecto.
2. **Encargo confirmado:** creador y titular aceptan el alcance del encargo; todavía no hay datos recibidos.
3. **Documento recibido:** archivo original en custodia privada y referencia de contrato.
4. **Derechos revisados:** responsable autorizado confirma alcance y compatibilidad con el proyecto.
5. **Revisión lingüística:** dos revisores registran idioma base, variante, script, dirección, género y observaciones.
6. **Adjudicación:** desacuerdos resueltos y evidencia preservada.
7. **Staging DATA-30 (Área 2):** el productor usa el intake privado de originales propios, conserva bytes, verifica derechos y calcula hashes. Área 1 aporta el procesamiento runtime cuando lo requiera el contrato. Área 3 no ejecuta ni simula este paso.
8. **Auditoría del paquete:** Área 2 ejecuta su auditoría de adquisición/ingesta DATA-30; los resultados se comparten mediante DTO. Los estados de paquetes de runtime de Área 1 son independientes.
9. **Readiness Área 3:** se verifica la evidencia serializada; `candidate-ready` solo permite revisión independiente.
10. **READY_OFFLINE DATA-30:** únicamente Área 2 puede declarar el estado del paquete de datos después de sus controles de derechos, custodia, integridad y revisión aplicables. Área 1 puede mantener un estado separado para sus paquetes de runtime; no se intercambian ambos gates.

## 8. Reglas de no aceptación

- No usar Common Voice, UD, OPUS, Wikipedia, traducciones automáticas ni corpus descargados como si fueran corpus propios.
- No usar archivos de terceros sin cesión/permiso expresos compatibles.
- No inferir que “público”, “gratuito”, “CC0”, “CC BY” o “disponible para descarga” significa que cumple el requisito de titularidad propia.
- No guardar contratos, nombres, datos de contacto ni manuscritos sensibles en GitHub público.
- No contar fragmentos de una misma obra como documentos independientes.
- No repartir una misma obra entre development/validation/test.
- No declarar un idioma completo por recibir tres documentos si faltan familias obligatorias, variantes o gold.
- No reducir umbrales ante escasez de autores; documentar el bloqueo y continuar búsqueda/encargo.

## 9. Próximas acciones reales

- Área 2/proyecto: designar responsable de encargos y custodio privado de contratos.
- Proyecto: aprobar brief y plantilla contractual con revisión legal.
- Proyecto: localizar y contratar, para cada variante, al menos tres fuentes originales independientes y dos titulares/creadores competentes; documentar el plan de reclutamiento sin registrar contactos inexistentes.
- Creadores: producir textos originales por encargo y entregar originales.
- Área 2: recibir/adquirir originales autorizados, custodiar, verificar integridad y generar manifiestos/snapshots DATA-30.
- Área 3: revisar DTO y evidencia, informar brechas por idioma y familia.

## 10. Estado de partida

**Snapshot histórico de adquisición al 2026-11-30:** no se habían registrado autores contactados, encargos aceptados, contratos recibidos ni nuevos archivos de corpus. La matriz partía de 0/30 idiomas, 0/97 variantes y 0/291 documentos mínimos; es una herramienta de control, no un reporte de adquisiciones realizadas. Ese recuento debe actualizarse solo con evidencia de recepción verificable. La puerta G-DATA-30 condiciona la aceptación de los paquetes y las integraciones que dependan de ellos; no detiene el desarrollo ni la interpretación paralela de COMPRENSIÓN-30 con entradas autorizadas disponibles, fixtures sintéticos identificados o datasets externos admitidos por la política específica.


## Corrección de alcance de recepción — unidad por variante

La redacción anterior de este plan describía tres documentos por idioma. Esa formulación era insuficiente frente al contrato operativo de recepción de DATA-30 (Área 2), que exige tres documentos, tres fuentes independientes, dos titulares y dos géneros por cada tag objetivo. Esta versión sustituye esa interpretación: el mínimo se calcula por variante BCP 47. Para el catálogo de 97 tags, el piso agregado es 291 documentos, con una distribución propia por variante y sin reutilizar obras entre variantes o particiones. Los contadores de la matriz son metas mínimas, no datos recibidos.
