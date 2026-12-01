# Plan operativo de adquisición de corpus propios — 30 idiomas

**Fecha:** 2026-11-30  
**Prioridad:** P0 — obtención de datos reales antes de interpretación.  
**Área responsable de adquisición:** 1.  
**Área 3:** especifica evidencia, audita y acepta/rechaza.  
**Estado:** plan y expediente de solicitud; no acredita que autores hayan sido contactados, que existan encargos ni que se hayan recibido documentos.

## 1. Objetivo

Construir treinta paquetes lingüísticos con textos originales creados por el equipo o por colaboradores contratados/encargados expresamente para el proyecto, con derechos documentados a favor del proyecto. No usar corpus externos de terceros como sustituto de estos recursos propios. Los datasets externos (UD, Common Voice, OPUS u otros) permanecen aislados como referencia, solo cuando sus condiciones concretas lo permitan.

El intake de Área 1 `stage:own-data` acepta archivos locales creados por el equipo o recibidos mediante encargo con derechos documentados a favor del proyecto. No descarga datos ni genera textos. Área 3 no debe implementar lectores, parsers ni recalcular hashes.

## 2. Lote mínimo por idioma

Para cada idioma se solicita un lote inicial de **3 documentos originales independientes**, preparado para cumplir:
- al menos 2 creadores/titulares independientes;
- al menos 2 géneros o registros distintos;
- 3 documentos fuente distintos y sin reutilizar capítulos/fragmentos de una misma obra entre splits;
- particiones documentales: development, validation y test;
- test con documento completo que no aparezca en development/validation;
- textos escritos originalmente en el idioma objetivo, no traducción automática ni retraducción;
- variante regional, locale y script declarados por cada autor y revisados por dos lingüistas competentes;
- derechos expresos documentados para el proyecto, incluidos los usos previstos, reproducción, almacenamiento, transformación técnica, evaluación y conservación; el alcance exacto debe aprobarse legalmente;
- revisión de privacidad y ausencia de datos personales no necesarios;
- original recuperable, bytes intactos, hashes del original y del texto canónico calculados por Área 1;
- dos revisores gold independientes y adjudicación documentada cuando el recurso sea de evaluación gold.

### Distribución de ejemplo (no es una asignación de autores ni evidencia)

| Documento | Fuente/creador | Género | Split | Requisito |
|---|---|---|---|---|
| DOC-A | Creador A | Narrativa o prosa | development | Obra original completa e independiente |
| DOC-B | Creador A o B | Diálogo, ensayo, crónica u otro género distinto | validation | Obra completa distinta, sin reutilizar contenido de DOC-A |
| DOC-C | Creador B (independiente de A) | Uno de los géneros anteriores u otro | test | Obra completa distinta y sellada fuera de train/dev |

La distribución definitiva debe asegurar dos fuentes/propietarios independientes y dos géneros. No dividir una sola obra en tres para simular documentos independientes. No se debe pedir a una IA que fabrique contenido y presentarlo como dato real de autor humano.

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

El lote inicial de tres documentos no agota todas las familias exigidas por la prioridad maestra. Para cada idioma se abrirán recursos propios separados, con derechos y procedencia independientes cuando corresponda:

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

Todos los estados comienzan en `NOT_REQUESTED`. Cambiar un estado solo al recibir evidencia verificable. Los IDs de paquete siguen la lista oficial de Área 1.

| Código | Idioma | Brief enviado | Creador A / fuente 1 | Creador B / fuente 2 | 3 originales | 2 géneros | Derechos revisados | Gold adjudicado | Staging Área 1 | READY_OFFLINE |
|---|---|---|---|---|---|---|---|---|---|---|
| en | Inglés | NOT_REQUESTED | PENDIENTE | PENDIENTE | 0/3 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| zh | Chino mandarín | NOT_REQUESTED | PENDIENTE | PENDIENTE | 0/3 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| es | Español | NOT_REQUESTED | PENDIENTE | PENDIENTE | 0/3 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| fr | Francés | NOT_REQUESTED | PENDIENTE | PENDIENTE | 0/3 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| de | Alemán | NOT_REQUESTED | PENDIENTE | PENDIENTE | 0/3 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| ru | Ruso | NOT_REQUESTED | PENDIENTE | PENDIENTE | 0/3 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| ja | Japonés | NOT_REQUESTED | PENDIENTE | PENDIENTE | 0/3 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| pt | Portugués | NOT_REQUESTED | PENDIENTE | PENDIENTE | 0/3 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| it | Italiano | NOT_REQUESTED | PENDIENTE | PENDIENTE | 0/3 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| ar | Árabe | NOT_REQUESTED | PENDIENTE | PENDIENTE | 0/3 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| ko | Coreano | NOT_REQUESTED | PENDIENTE | PENDIENTE | 0/3 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| nl | Neerlandés | NOT_REQUESTED | PENDIENTE | PENDIENTE | 0/3 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| hi | Hindi | NOT_REQUESTED | PENDIENTE | PENDIENTE | 0/3 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| bn | Bengalí | NOT_REQUESTED | PENDIENTE | PENDIENTE | 0/3 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| ur | Urdu | NOT_REQUESTED | PENDIENTE | PENDIENTE | 0/3 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| tr | Turco | NOT_REQUESTED | PENDIENTE | PENDIENTE | 0/3 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| pl | Polaco | NOT_REQUESTED | PENDIENTE | PENDIENTE | 0/3 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| sv | Sueco | NOT_REQUESTED | PENDIENTE | PENDIENTE | 0/3 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| fa | Persa | NOT_REQUESTED | PENDIENTE | PENDIENTE | 0/3 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| id | Indonesio | NOT_REQUESTED | PENDIENTE | PENDIENTE | 0/3 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| vi | Vietnamita | NOT_REQUESTED | PENDIENTE | PENDIENTE | 0/3 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| el | Griego | NOT_REQUESTED | PENDIENTE | PENDIENTE | 0/3 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| he | Hebreo | NOT_REQUESTED | PENDIENTE | PENDIENTE | 0/3 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| uk | Ucraniano | NOT_REQUESTED | PENDIENTE | PENDIENTE | 0/3 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| ro | Rumano | NOT_REQUESTED | PENDIENTE | PENDIENTE | 0/3 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| cs | Checo | NOT_REQUESTED | PENDIENTE | PENDIENTE | 0/3 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| th | Tailandés | NOT_REQUESTED | PENDIENTE | PENDIENTE | 0/3 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| da | Danés | NOT_REQUESTED | PENDIENTE | PENDIENTE | 0/3 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| no | Noruego | NOT_REQUESTED | PENDIENTE | PENDIENTE | 0/3 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |
| ta | Tamil | NOT_REQUESTED | PENDIENTE | PENDIENTE | 0/3 | 0/2 | PENDIENTE | PENDIENTE | NO | NO |

## 7. Flujo de trabajo y criterios de estado

1. **Brief preparado:** especificación lingüística y de derechos aprobada por el proyecto.
2. **Encargo confirmado:** creador y titular aceptan el alcance del encargo; todavía no hay datos recibidos.
3. **Documento recibido:** archivo original en custodia privada y referencia de contrato.
4. **Derechos revisados:** responsable autorizado confirma alcance y compatibilidad con el proyecto.
5. **Revisión lingüística:** dos revisores registran idioma base, variante, script, dirección, género y observaciones.
6. **Adjudicación:** desacuerdos resueltos y evidencia preservada.
7. **Staging Área 1:** productor usa su intake local, conserva bytes y calcula hash. Área 3 no ejecuta ni simula este paso.
8. **Auditoría del paquete:** Área 1 ejecuta su auditoría de recursos propios; los resultados se comparten mediante DTO.
9. **Readiness Área 3:** se verifica la evidencia serializada; `candidate-ready` solo permite revisión independiente.
10. **READY_OFFLINE:** únicamente Área 1 puede declarar el estado después de sus controles y revisión humana.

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

- Área 1/proyecto: designar responsable de encargos y custodio privado de contratos.
- Proyecto: aprobar brief y plantilla contractual con revisión legal.
- Proyecto: localizar y contratar dos creadores competentes por idioma o documentar un plan de reclutamiento; no registrar contactos inexistentes.
- Creadores: producir textos originales por encargo y entregar originales.
- Área 1: recibir archivos locales, verificar integridad y generar manifests.
- Área 3: revisar DTO y evidencia, informar brechas por idioma y familia.

## 10. Estado de partida

A la fecha de este plan no se han registrado autores contactados, encargos aceptados, contratos recibidos ni nuevos archivos de corpus. La matriz comienza en 0/30 y es una herramienta de control, no un reporte de adquisiciones realizadas. G-DATA-30 continúa bloqueada y la interpretación profunda permanece detenida.
