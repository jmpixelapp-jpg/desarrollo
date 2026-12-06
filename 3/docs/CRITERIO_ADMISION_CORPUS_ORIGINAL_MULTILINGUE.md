# Criterio de admisión y análisis de corpus original multilingüe

**Área:** 3 — Análisis literario, continuidad y evaluación  
**Rama:** `main`  
**Alcance declarado:** 30 idiomas, 97 variantes  
**Estado de partida registrado:** 0 documentos originales recibidos; 0/97 variantes admitidas  
**Tipo de documento:** contrato operativo para admisión de corpus original propio/humano; no define la política general de corpus externos ni acredita adquisición.

## 1. Propósito y límites de Área 3

**Alcance de este documento:** admisión de corpus originales propios y evidencia humana. No impone una prohibición general de corpus externos; estos se rigen por docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md.

Área 3 analiza snapshots y evidencias que le entrega el anfitrión/Área 1. No rastrea fuentes externas, no descarga textos, no crea documentos de autores en nombre de terceros y no sustituye la cadena de custodia de la ingesta.

La admisión de un idioma o variante en este paquete significa que existe evidencia de corpus original suficiente y validada para habilitar pruebas lingüísticas de esa variante. No significa que una etiqueta esté simplemente declarada en un catálogo.

## 2. Regla de originalidad

Solo puede tratarse como corpus real de producción un documento:

1. redactado originalmente para este proyecto por un autor humano, o encargado expresamente a un autor humano;
2. acompañado de autorización/cesión/licencia escrita que cubra los usos previstos;
3. con identidad de procedencia y cadena de custodia verificable;
4. recibido por el flujo de ingesta del proyecto, sin copiarlo ni reescribirlo en Área 3;
5. conservado íntegro, con hash criptográfico y metadatos de versión;
6. revisado por una persona competente en el idioma y variante correspondientes.

No se admiten como **corpus original propio ni como gold humano independiente**: textos generados por IA, traducciones automáticas, textos de demostración, ejemplos inventados, material público de terceros, corpus descargados o fragmentos de libros ajenos. Los corpus externos pueden utilizarse por separado para entrenamiento/evaluación de componentes propios conforme a docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md, pero no se convierten por ello en originales propios ni en gold humano adjudicado. Los fixtures sintéticos solo pueden existir en pruebas y deben estar etiquetados inequívocamente como sintéticos; nunca cuentan para cobertura de corpus.

## 3. Evidencia mínima que Área 3 exige por documento

El DTO de ingesta que se conecte a Área 3 debe aportar, directamente o mediante un manifiesto verificable:

- `documentId`, `projectId`, `revision` y versión del contrato;
- idioma y tag de variante declarados, sin inferirlos a partir del texto;
- identificador de autor o código de autor seudonimizado;
- declaración de creación original/encargo y fecha de recepción;
- referencia al instrumento de derechos, alcance permitido y estado de revisión;
- hash SHA-256 del archivo recibido y hash del texto extraído;
- formato original, codificación, estado de decodificación y normalización aplicada;
- texto extraído y mapa de offsets reversible cuando haya transformaciones;
- informe de integridad Unicode, incluidos caracteres no válidos, sustituciones y normalización;
- revisión humana lingüística: idioma/variante, revisor, fecha, alcance y resultado;
- advertencias, omisiones y limitaciones de extracción.

La ausencia de cualquiera de los datos críticos de procedencia, derechos, integridad o revisión mantiene el documento fuera del conjunto admitido. No se completa información faltante mediante suposiciones.

## 4. Estados de admisión

| Estado | Significado | Uso en análisis |
|---|---|---|
| `not-received` | No se ha recibido documento original | No habilita cobertura |
| `quarantined` | Recibido, pero falta evidencia crítica o hay una discrepancia | Excluido |
| `integrity-checked` | Hash, extracción y Unicode comprobados | Aún no habilita competencia lingüística |
| `rights-checked` | Derechos/procedencia documentados | Aún requiere revisión lingüística |
| `human-reviewed` | Revisión lingüística humana completada | Candidato a admisión |
| `accepted` | Todas las puertas anteriores superadas | Puede alimentar evaluación de esa variante |
| `rejected` | No cumple los criterios o carece de autorización | Excluido |

El estado de una variante se calcula desde documentos admitidos, no desde la mera existencia de un manifiesto. Un solo documento no demuestra por sí solo cobertura suficiente para todos los géneros, registros o fenómenos lingüísticos.

## 5. Puertas de validación antes de activar reglas lingüísticas

1. **Procedencia:** autoría/encargo y recepción verificables.
2. **Derechos:** autorización válida para los usos del proyecto.
3. **Integridad:** hashes reproducibles; extracción fiel; Unicode válido; transformaciones trazables.
4. **Identidad lingüística:** idioma y variante confirmados por revisión humana, no solo por autodetección.
5. **Evidencia:** offsets UTF-16 absolutos y extractos que coinciden exactamente con el snapshot, según `CONTRATO_INTEGRACION.md`.
6. **Representatividad:** revisión humana de la suficiencia del material para el alcance lingüístico que se pretende evaluar.
7. **Reproducibilidad:** versión del corpus, reglas, configuración y resultados registradas.

Si una puerta falla, Área 3 debe abstenerse de afirmar cobertura o precisión para esa variante. Los resultados experimentales deben permanecer marcados como tales.

## 6. Reglas de análisis multilingüe en Área 3

- No reutilizar reglas de español o inglés como si fueran universales.
- No inferir concordancia, segmentación, puntuación o límites de oración con reglas de otro idioma sin validación específica.
- Cada regla lingüística debe declarar idiomas/variantes admitidos, versión, evidencia requerida y limitaciones conocidas.
- Una regla nueva requiere fixtures de prueba separados del corpus de producción, revisión lingüística y pruebas de regresión.
- Los hallazgos deben conservar idioma/variante, versión del analizador y evidencia exacta.
- Si la regla no está validada para la variante, devolver estado no disponible/parcial con motivo; no producir una corrección categórica.
- No alterar el manuscrito ni generar sustituciones automáticas.

## 7. Registro de cobertura

La cobertura se reporta en dos niveles independientes:

- **Recepción/admisión de corpus:** documentos y variantes que superaron las puertas de procedencia, derechos, integridad y revisión humana.
- **Capacidad analítica:** operaciones de Área 3 realmente implementadas y validadas para cada variante.

No sumar variantes declaradas como variantes cubiertas. No sumar fixtures sintéticos como corpus recibido. No inferir que una operación está validada para las 30 lenguas porque compile o pase pruebas genéricas.

**Snapshot de partida:** 30 idiomas / 97 variantes declaradas; 0 documentos originales recibidos; 0/97 variantes admitidas. Este valor debe actualizarse únicamente con evidencia de ingesta verificable.

## 8. Próximo trabajo técnico en Área 3

1. Conectar el manifiesto validado de Área 1 mediante un DTO versionado y sin dependencias circulares.
2. Añadir un validador de admisión en el límite de Área 3 que rechace estados no admitidos, tags no declarados, hashes ausentes y revisiones inconsistentes.
3. Mantener una matriz idioma-variante-operación con estados `unavailable`, `experimental` y `validated`.
4. Añadir pruebas de contrato para documentos admitidos, en cuarentena, manipulados, con Unicode inválido y con offsets desalineados.
5. Habilitar reglas lingüísticas únicamente tras revisión humana de corpus original suficiente para cada variante.

Este documento no afirma que esos pasos estén implementados ni que se haya adquirido corpus. Registra los criterios que deben cumplirse antes de hacerlo.
