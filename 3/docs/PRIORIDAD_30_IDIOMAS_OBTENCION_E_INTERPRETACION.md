> **AUTORIDAD VIGENTE:** Carpeta 3 se concentra en COMPRENSIÓN-30. Carpeta 1 posee RUNTIME-30 y Carpeta 2 posee DATA-30. Seguir [mandato operativo de Carpeta 3](../RESPONSABILIDAD_Y_PLAN_FASE_3_COMPRENSION_30.md) y [arquitectura maestra](../../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md). La adquisición de fuentes no se realiza en esta carpeta.

> **PRIORIDAD P0 PERMANENTE — LEER PRIMERO:** la tarea principal es producir contenido original y cobertura efectiva en los 30 idiomas y 97 variantes. Cada lote de prueba debe incluir los 30 idiomas; las variantes requieren textos regionales propios, no placeholders. No sustituir producción lingüística por infraestructura secundaria. Mantener separados textos sintéticos, revisión lingüística y corpus humano auténtico. Instrucción completa y estado de partida: [PRIORIDAD_OPERATIVA_INCLUSION_REAL_30_IDIOMAS.md](docs/PRIORIDAD_OPERATIVA_INCLUSION_REAL_30_IDIOMAS.md).

## Evaluación gold de interpretación — 2026-11-30

Se implementó `src/multilingual-interpretation-evaluation.ts` para medir resultados por idioma/fenómeno contra gold adjudicado, spans UTF-16 exactos, precision/recall/F1, cobertura, candidatos y abstenciones. Solo acepta documentos originales en test con integridad/derechos/privacidad declarados y gold revisado por dos personas. Es infraestructura de evaluación, no implementación de analizadores ni evidencia de comprensión 30/30. Ver `docs/EVALUACION_INTERPRETACION_MULTILINGUE_GOLD.md`. Sin corpus real, las métricas lingüísticas reales permanecen no evaluadas.

## Puerta de evidencia y candidato Common Corpus — 2026-11-30

Área 3 incorpora `src/multilingual-corpus-readiness.ts` como puerta estructural de evidencia serializada del productor. El umbral se aplica por cada variante objetivo: 3 documentos originales, 3 fuentes independientes, 2 titulares/propietarios, 2 géneros y las tres particiones; además original disponible, derechos/privacidad aprobados, doble revisión gold adjudicada, hashes original/canónico verificados y extracción completa. Con 97 variantes, el piso de recepción es 291 documentos. Resultado máximo: `candidate-ready`, que solo significa listo para revisión independiente; nunca certifica adquisición. Ver `docs/PUENTE_EVIDENCIA_CORPUS_AREA1_A_AREA3.md`.

Common Corpus se evalúa como candidato: la lista de idiomas visible enumera 12 códigos de nuestro objetivo (en, zh, es, fr, de, ru, ja, it, ar, ko, nl, pl). El campo idioma es automático y el corpus está procesado; no sustituye gold ni los originales. No se descargó ni incorporó. Ver `docs/COMMON_CORPUS_EVALUACION_CANDIDATA.md`. Adquisición real verificada sigue 0/30.

## Nueva implementación superficial y fuentes — 2026-11-30

Los perfiles iniciales y el analizador de escritura/superficie están implementados en `src/multilingual-surface-analysis.ts`; alcance y límites en `docs/INTERPRETACION_SUPERFICIAL_MULTILINGUE.md`. Esto no supone detección de idioma ni cobertura gramatical 30/30. Las fuentes candidatas y sus advertencias se registran en `docs/REGISTRO_FUENTES_CORPUS_30_IDIOMAS.md`. UD tiene treebanks de naturaleza heterogénea; Leipzig ofrece muestras de prensa/web; OPUS contiene muchos recursos paralelos/traducidos y OPUS-100 es English-centric. Ninguna colección se descarga ni incorpora hasta validar su licencia, procedencia, finalidad y privacidad. Estado de corpus real verificado sigue 0/30.

## Operativa de datos auténticos — 2026-11-30

El procedimiento de recolección, custodia, revisión de derechos, anotación gold, hashes, particiones y umbral por idioma está especificado en `docs/PLAN_ADQUISICION_DATOS_REALES_30_IDIOMAS.md`. La existencia de `language-corpus-manifest.ts` y sus pruebas no demuestra corpus real: el manifiesto valida metadatos y el evaluador valida texto suministrado, pero no obtiene ni certifica por sí solo el origen del material. En el árbol público inspeccionado de Área 1 se encontraron esos módulos y pruebas sintéticas, no una colección de corpus reales 30/30. Estado: 0/30 idiomas acreditados aquí como adquisición completa; los datos privados externos al árbol no han sido inspeccionados. No inventar fuentes, hashes, permisos ni revisiones gold.

## Restricción rectora adicional — desarrollo propio

La obtención y la interpretación de los 30 idiomas deben construirse dentro del proyecto. No incorporar lectores, OCR, detectores, segmentadores, analizadores lingüísticos, correctores, traductores, modelos preentrenados, APIs ni servicios de terceros como solución funcional. Los algoritmos, perfiles, recursos propios, motores y pruebas deben ser diseñados y desarrollados por el equipo. Leer `docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md` antes de proponer arquitectura o dependencias. Las herramientas de infraestructura actualmente usadas se mantienen inventariadas como excepciones y no acreditan independencia absoluta del toolchain.

# DIRECTRIZ PRIORITARIA — DATOS E INTERPRETACIÓN EN LOS 30 IDIOMAS

**Prioridad rectora:** máxima. **Orden obligatorio:** primero garantizar la obtención íntegra y verificable de datos en los 30 idiomas; solo después abordar la interpretación correcta de esos datos en los 30 idiomas.

Esta directriz prevalece sobre tareas secundarias de ampliación de auditorías, estilo, escritura o traducción mientras la puerta de obtención multilingüe no esté superada. Debe leerse al iniciar cada sesión de trabajo en la carpeta 3.

## 1. Catálogo oficial y orden

1. Inglés — `en`
2. Chino mandarín — `zh`
3. Español — `es`
4. Francés — `fr`
5. Alemán — `de`
6. Ruso — `ru`
7. Japonés — `ja`
8. Portugués — `pt`
9. Italiano — `it`
10. Árabe — `ar`
11. Coreano — `ko`
12. Neerlandés (holandés) — `nl`
13. Hindi — `hi`
14. Bengalí — `bn`
15. Urdu — `ur`
16. Turco — `tr`
17. Polaco — `pl`
18. Sueco — `sv`
19. Persa (farsi) — `fa`
20. Indonesio — `id`
21. Vietnamita — `vi`
22. Griego — `el`
23. Hebreo — `he`
24. Ucraniano — `uk`
25. Rumano — `ro`
26. Checo — `cs`
27. Tailandés — `th`
28. Danés — `da`
29. Noruego — `no`
30. Tamil — `ta`

Los códigos son identificadores base, no sustituyen etiquetas BCP 47. Registrar variantes regionales, escritura, dirección y configuración cuando corresponda. No asumir que `zh` equivale a una única escritura ni que `no` cubre sin distinción todas las variantes noruegas.

## 2. Secuencia no negociable

### FASE A — OBTENCIÓN Y PRESERVACIÓN DE DATOS (PRIMERO)

Completar para cada idioma, con evidencia independiente:

- lectura/decodificación fiel de formatos admitidos y reporte de pérdida;
- preservación exacta del texto fuente, Unicode, grafemas, marcas combinantes y orden;
- identificación de idioma, variante y escritura, con confianza, mezcla y abstención;
- segmentación apropiada para el idioma (incluidos CJK, tailandés, RTL y texto mixto);
- offsets UTF-16 y mapas reversibles hacia el original;
- extracción de bloques, párrafos, oraciones y estructura editorial;
- cobertura verificable de páginas/bloques/segmentos esperados, leídos, omitidos, duplicados e ilegibles;
- fixtures representativos y pruebas positivas, negativas, ambiguas, adversariales y de regresión;
- registro de recursos, versión, licencia, checksum, procedencia y limitaciones.

**En esta fase, obtener datos no significa interpretar ni completar hechos ausentes.** La salida debe preservar lo que realmente está en la fuente y señalar incertidumbre, pérdida y ausencia de cobertura. No inventar entidades, relaciones, eventos, páginas ni contenido.

### PUERTA A — NO AVANZAR SIN 30/30

La fase A solo se declara completa cuando los 30 idiomas tienen perfiles y pruebas específicas aprobadas, la cobertura de adquisición está medida, los offsets/evidencias se verifican contra el original y no quedan fallos críticos sin resolver. Un idioma con soporte parcial, solo detección de idioma o pruebas superficiales sigue pendiente. Se informarán por separado los formatos no compatibles y las limitaciones reales; no se ocultarán para declarar éxito.

### FASE B — INTERPRETACIÓN CORRECTA DE LOS DATOS (DESPUÉS)

Solo tras superar la Puerta A para los 30 idiomas, priorizar la comprensión e interpretación lingüística/narrativa de los datos en cada uno: morfología, sintaxis, semántica, referencias y correferencias, entidades, diálogo, acciones, eventos, relaciones, tiempo, causalidad, conocimiento, contexto, pragmática, registro, ambigüedad y contradicciones.

Cada interpretación debe conservar evidencia literal, offsets, revisión, procedencia, estado epistemológico (explícito/candidato/inferido/ambiguo/desconocido/contradictorio), limitaciones y confianza únicamente si está calibrada. No transformar una inferencia en hecho confirmado.

### PUERTA B — NO DECLARAR INTERPRETACIÓN COMPLETA SIN PRUEBAS 30/30

Validar cada idioma de forma independiente con corpus y casos representativos, evaluación de precisión/recall por fenómeno, falsos positivos/negativos, ambigüedad, dialectos/variantes y revisión humana cuando sea necesaria. La calidad de un idioma no se extrapola a otro.

## 3. Responsabilidades y límites de la carpeta 3

- Mantener esta prioridad visible en instrucciones, plan, estado, backlog, matriz y bitácora de `3/`.
- Ser responsable de sus propios perfiles/consumidores editoriales y de validar el flujo completo mediante contratos, fixtures y pruebas de integración.
- Consumir los resultados canónicos de ingesta de Carpeta 1 y los datos narrativos de Carpeta 2; coordinar sus requisitos y documentar bloqueos con evidencia.
- No duplicar OCR, decodificación, segmentación primaria ni la propiedad del grafo narrativo de otras áreas.
- No modificar archivos fuera de `3/`. Si una carencia pertenece a Área 1 o 2, registrar dentro de `3/` la ruta, evidencia, requisito, impacto, propuesta y prueba de aceptación; no ejecutar el cambio externo.
- No continuar ampliando tareas secundarias si existe una carencia prioritaria de obtención en cualquiera de los 30 idiomas.

## 4. Regla de continuidad para futuras sesiones

Al entrar en la carpeta 3, la IA debe:
1. Leer esta directriz y la matriz `docs/MATRIZ_COBERTURA_30_IDIOMAS.md`.
2. Revisar el estado real del código, pruebas y CI de las áreas involucradas; no confiar solo en documentación previa.
3. Identificar el primer pendiente de mayor prioridad de la Fase A y trabajar en él.
4. Documentar implementación, archivos, pruebas realmente ejecutadas, resultados, límites y commit.
5. Actualizar la matriz por idioma/operación/formato y el estado/bitácora.
6. No pasar a la Fase B hasta que exista evidencia verificable de la Puerta A completa para los 30 idiomas.

## 5. Criterios de evidencia

Un idioma solo puede figurar como validado en obtención si existe: perfil versionado; fixtures originales representativos; pruebas ejecutadas; reporte de cobertura; verificación de Unicode/segmentación/offsets; auditoría de pérdidas/omisiones; recursos y licencias documentados; CI del snapshot correspondiente. Marcar como pendiente, parcial, bloqueado o no compatible cuando corresponda. Nunca usar porcentajes agregados para ocultar un idioma sin cobertura.

**Estado al establecer esta directriz (2026-11-30):** objetivo y catálogo documentados; la obtención completa 30/30 NO está acreditada por esta modificación. Esta directriz no implementa por sí sola soporte lingüístico ni cambia estados de validación.

## 6. Avance incremental registrado — 2026-11-30

Área 3 amplió su consumidor local a los 30 códigos base y añadió una E2E con un fixture TXT UTF-8 por idioma, usando el lector real y el modelo canónico de Área 1 y comprobando offsets byte↔UTF-16 y texto exacto. La prueba se encuentra en `tests/integration/areas-1-3.multilingual-text-ingestion.integration.test.mjs`; su estado por idioma está en `docs/MATRIZ_COBERTURA_30_IDIOMAS.md`.

La E2E está **añadida pero pendiente de ejecución**: el workflow global no llega a las suites por un error de compilación de Área 2 en `2/src/narrative-graph-envelope.ts:717`. La suite local de Área 3 sí pasó 1082/1082 en CI #46544740772, pero no incluye las pruebas anidadas de integración.

Esto no valida la detección automática, la segmentación lingüística específica, OCR, ni todos los formatos. La Puerta A continúa ABIERTA y la Fase B continúa BLOQUEADA. El siguiente trabajo debe cerrar la ejecución E2E y ampliar adquisición por formato/codificación, sin modificar archivos fuera de `3/`.

## 7. Rectificación de evidencia de integración — 2026-11-30

La prueba E2E Área 1→3 inicialmente agregada se retiró porque importaba `../../../1/dist/index.js`, contrario a la regla de independencia de paquetes. La prueba nueva de `tests/multilingual-document-snapshot.test.mjs` solo valida un DTO serializado de fixture en el consumidor; no valida el lector real. No considerar LANG-01 ni adquisición 30/30 acreditados. Próximo requisito: fixtures de salida serializados, trazables y generados por Área 1, consumidos bajo el contrato común sin imports privados.

## Revisión de HEAD y CI — `d09c6aed1c96df74f191738153a357adc5adebc0`

Los workflows recientes #46546265798 (Área 2→3) y #46546265787 (integración global 1→2→3) finalizaron SUCCESS. El resultado confirma que esos pipelines pasaron, pero no aporta por sí solo evidencia 30/30 de adquisición ni cubre automáticamente todos los encodings.

La auditoría de código mantiene abierto el bloqueo UTF-32: el lector de Área 1 declara UTF-32LE/BE, mientras que los validadores del modelo canónico de Área 1 y del adaptador de Área 2 todavía excluyen esos valores y el BOM de cuatro bytes. Mantener LANG-01 pendiente y la Puerta A abierta hasta contar con pruebas trazables del recorrido completo.


## Endurecimiento de la puerta de evidencia del consumidor — 2026-11-30

El evaluador `src/multilingual-corpus-readiness.ts` v0.2.0 exige registro monolingüe y concordancia exacta de idioma gold, rechaza clasificación/base de derechos sintética, verifica coherencia rights-basis/data-classification/PII y valida sintaxis BCP 47 e identificadores ISO 15924. Los tests usan fixtures sintéticos exclusivamente para control de flujo.

La inspección del manifiesto productor LNG-003D 1.1.0 confirmó que `kind`, `goldBaseLanguages`, `rightsBasis`, `dataClassification` y `piiDisposition` deben atravesar el DTO. `sourceOrigin` y `goldAdjudicated` continúan sin campo productor explícito y bloquean una aceptación completa hasta que Área 1 emita attestations versionadas. No se modifica Área 1 desde esta carpeta.

**Resultado:** ningún idioma cambia de estado. Sigue 0/30 corpus reales completos acreditados; Puerta A ABIERTA; Fase B BLOQUEADA.


## Interpretación: informe de cobertura de 30 idiomas (2026-11-30)

La versión 0.2.0 del evaluador gold añade un resumen fijo de los 30 idiomas. La tabla incluye documentos test/evaluados, fenómenos gold disponibles, unidades analizadas/abstenidas y cobertura. Estados: `not-evaluated`, `partial`, `measured`. Un idioma medido en un fenómeno no se considera validado globalmente.

Pruebas nuevas: ausencia de gold en los 30 y gold únicamente en español (29 restantes explícitamente no evaluados). No cambia la adquisición: 0/30 corpus completos acreditados.


## 2026-11-30 — Control de alcance gold por unidad

Se actualiza la prioridad de interpretación: cada unidad debe declarar revisión gold completa o pendiente, con dos revisores distintos y adjudicación explícita. Esto es necesario para contar negativos verdaderos (fenómeno revisado, sin span positivo) sin confundirlos con falta de datos. No altera los criterios de corpus real ni habilita interpretación sin originales autorizados.


## Integridad de independencia documental — 2026-11-30

La puerta de adquisición readiness 0.3.0 agrupa extractos por documento fuente, rechaza inconsistencias de propietario/referencia/hash, invalida todos los registros de una identidad que cruza particiones y rechaza digests de original o texto canónico duplicados entre identidades diferentes. Estos controles fortalecen el umbral de adquisición, pero no autentican el origen ni sustituyen la inspección de originales.


## Cierre de falsa preparación por alcance no declarado — readiness 0.5.0

La revisión del gate 0.4.0 encontró que un DTO sin `targetVariantTagsByLanguage` podía conservar `candidate-ready` aunque `variantCoverage` figurara como `not-scoped`. Esto no cumple el criterio de evidencia de la Puerta A. Desde 0.5.0, cada idioma sin alcance explícito recibe `target-variant-scope-not-declared` y no puede alcanzar `candidate-ready`. El estado global 30/30 exige el mapa para los 30 idiomas, derivado de los manifiestos de Área 1 y no de los registros observados. Los DTO antiguos pueden leerse, pero no certifican preparación.


## Fuente candidata MOT — evaluación documental 2026-11-30

El análisis de *Multilingual Open Text Release 1* se registra en `docs/MOT_EVALUACION_CANDIDATA_30_IDIOMAS.md`. El estudio lista 16 de nuestros 30 idiomas objetivo, con noticias de VOA y conteos por idioma. No cambia el estado de adquisición: la fuente es de un proveedor/editorial principal y un género predominante; francés y portugués se orientan a audiencias africanas; la originalidad/variante/derechos deben revisarse por documento. No se descargó ni admitió contenido. Estado sigue 0/30; se requiere inventario y snapshot propio de Área 1, segunda fuente/titular, diversidad de género y alcance de variantes explícito.


## Investigación ampliada de fuentes para los ocho idiomas ausentes — 2026-11-30

Leer `docs/NUEVAS_FUENTES_PRIMARIAS_CANDIDATAS_8_IDIOMAS.md` para las rutas específicas de hi, sv, he, ro, cs, da, no y ta. Språkbanken, htext, Knesset, ParlaMint, ParlSpeech y ParlLawSpeech ofrecen candidatos con límites de release/licencia; Wikisource requiere selección de obra y verificación individual; JRC-Acquis es paralelo/traducido y no debe contar como texto monolingüe original automáticamente. Ninguna descarga ni incorporación se ha realizado. Mantener 0/30, solicitar el mecanismo de intake de Área 1 y revisar documentos originales autorizados antes de pasar a readiness.

## Verificación de candidatos externos hi/ro/ta y estado de Área 1 — 2026-11-30

La evaluación documental de cuatro recursos nuevos se encuentra en `docs/EVALUACION_CANDIDATOS_EXTERNOS_HI_RO_TA_2026-11-30.md`. IITB Hindi es CC BY-NC 4.0 para la compilación y preserva licencias por fuente; ELRC_1144 Romanian indica acceso público, pero no licencia visible; Thamizhmalai declara Apache-2.0 sin demostrar derechos de cada texto web; Tamil Literature Corpus declara CC BY-NC-SA 4.0. Ninguno se descargó ni admitió.

Se verificaron en Área 1 el registro de 30 paquetes, README, intake y manifiestos hi/ro/ta: `resources: []` en los tres, registro `tracking-only`, paquetes READY_OFFLINE 0/30 y G-DATA-30 bloqueada. La regla PROPIO-01 exige corpus creados o encargados con derechos a favor del proyecto para los paquetes funcionales; datos externos solo pueden evaluarse de forma separada. No cambia el estado de adquisición 0/30 ni se habilita interpretación.

## Actualización de inventario: UD 2.19 enumera los 30 objetivos — 2026-11-30

La auditoría `docs/AUDITORIA_COBERTURA_UD_2_19_30_IDIOMAS.md` confirma que la ficha CLARIN de UD 2.19 lista nominalmente los 30 nombres de idiomas objetivo. El release tiene 402 treebanks en 226 lenguas, pero la presencia en el catálogo no demuestra variantes correctas, tamaño mínimo, texto original continuo, derechos de las obras ni adecuación literaria. UD aplica licencias mixtas por treebank y advierte que la licencia de anotación puede no cubrir el texto fuente. Estado: 30/30 presencia nominal en índice; 0 treebanks aprobados; 0 descargas; 0/30 corpus completos admitidos. No cambia G-DATA-30 ni se habilita interpretación.

## Auditoría concreta de treebanks UD 2.19 — 2026-11-30

Se creó `docs/SELECCION_PRELIMINAR_TREEBANKS_UD_30_IDIOMAS.md` con un treebank por cada uno de los 30 idiomas. Se recuperaron 29/30 README oficiales y se registraron licencias/géneros declarados. Diez candidatos seleccionados declaran NC: ru, it, ar, hi, ur, tr, pl, he, uk y ta; no se autoriza uso comercial bajo esas licencias. Bengali-BRU y Greek-GUD son grammar-examples, no corpus literarios amplios. Dutch-Alpino queda pendiente de recuperar README. Ningún LICENSE.txt fue inspeccionado ni derechos de texto fuente acreditados. No se descargó ningún treebank. Resultado: 30 candidatos nominales, 0 admitidos, 0/30 corpus reales completos.

## Segunda comprobación de licencias UD — 2026-11-30

Se recuperaron 29/30 LICENSE.txt de los candidatos preliminares. El informe `docs/SELECCION_PRELIMINAR_TREEBANKS_UD_30_IDIOMAS.md` ahora registra ambas fuentes de metadatos. Se detectaron dos conflictos que bloquean cualquier uso: Italian-ISDT (README/cabecera NC-SA 3.0, texto legal embebido BY-SA 3.0) y Turkish-IMST (README NC-SA 4.0 frente a LICENSE NC-SA 3.0). Dutch-Alpino sigue sin README/LICENSE recuperados. No se infiere qué versión prevalece. Derechos del texto subyacente siguen sin acreditarse; 0 descargas y 0 treebanks admitidos.

## Corrección de metadatos y disponibilidad de texto UD — 2026-11-30

La auditoría repetida recuperó README/README.txt y LICENSE.txt en 30/30 candidatos. Dutch-Alpino usa README.txt, con CC BY-SA 4.0, Genre news e Includes text: yes; ya no queda como pendiente de recuperación. Los 30 README declaran Includes text: yes, pero esto no prueba derechos sobre los textos subyacentes. Derechos de fuente aprobados: 0/30.

Ajustes de cobertura:
- Chinese-GSD corresponde a Traditional Chinese. Chinese-GSDSimp se convierte desde el GSD tradicional mediante OpenCC; no es muestra originalmente escrita en simplificado.
- Portuguese-Bosque combina material europeo y brasileño; segmentar variantes antes de evaluación.
- English-EWT incorpora material LDC2012T13 con porciones de copyright de terceros; derechos de anotación no autorizan automáticamente textos.
- Italian-ISDT y Turkish-IMST siguen bloqueados por conflictos de licencia.
- Bengali-BRU y Greek-GUD son ejemplos gramaticales, no corpus literarios amplios.

Ver detalle en `docs/SELECCION_PRELIMINAR_TREEBANKS_UD_30_IDIOMAS.md`. No hay descargas ni recursos admitidos; 0/30 corpus propios acreditados.

## Nueva puerta: procedencia y continuidad documental UD — 2026-11-30

Consultar `docs/AUDITORIA_PROCEDENCIA_CONTINUIDAD_TREEBANKS_UD_30.md`. French-GSD y Thai-TUD no sirven para continuidad/contexto largo por sentence shuffle. Ukrainian-IU, Romanian-RRT y Dutch-Alpino requieren reconstruir IDs de documento y probar splits disjuntos. English-EWT tiene derechos mixtos de texto fuente; AnCora necesita aclarar licencia original GNU frente al metadato CC BY 4.0. Portuguese-Bosque se separa por pt-PT/pt-BR; Chinese-GSDSimp no cuenta como texto originalmente escrito en simplificado. Polish-PDB requiere sourceOrigin por documento.

La etiqueta `Includes text: yes` no prueba derechos ni continuidad. No descargar ni admitir hasta resolver las puertas. 0/30 corpus reales propios acreditados.

## Fuente complementaria para voz: Common Voice 27.0 — 2026-11-30

La auditoría `docs/AUDITORIA_COMMON_VOICE_27_0_30_IDIOMAS.md` documenta presencia catalográfica de Common Voice Scripted Speech 27.0 en los 30 idiomas objetivo (CC0-1.0 en el catálogo consultado). Se reserva para voz/ASR, pronunciación y transcripciones breves; no cuenta como corpus literario, documentos largos ni gold morfosintáctico. Los locales zh-CN/zh-TW/zh-HK y nb-NO/nn-NO deben conservarse separados y validarse con revisores. La licencia CC0 exige comprobar el dataset específico y la cesión CC0 de los textos; no identificar hablantes ni reutilizar datos demográficos.

No se descargó ni inspeccionó el material. 0 datasets admitidos; 0/30 paquetes propios. Esta fuente externa no altera la puerta G-DATA-30.

## Encargo de corpus originales propios — nuevo instrumento P0

El documento `docs/PLAN_OPERATIVO_ADQUISICION_CORPUS_PROPIO_30_IDIOMAS.md` concreta el mecanismo de obtención cuando no hay paquetes propios: encargar textos originales a creadores humanos competentes, con derechos expresos a favor del proyecto y custodia privada de contratos. Lote mínimo por variante: 3 documentos y 3 fuentes independientes, al menos 2 titulares/creadores, 2 géneros y una fuente por cada partición development/validation/test; revisión lingüística doble y adjudicación. La matriz de 30 idiomas comienza en `NOT_REQUESTED`; no hay autores contactados ni obras recibidas. No confundir el plan con adquisición.

## LNG-011B.2 — recepción de originales y encargo a creadores

El procedimiento de encargo está documentado en `docs/BRIEF_ENCARGO_RECURSOS_ORIGINALES_30_IDIOMAS.md` y el seguimiento de los 30 lotes en `docs/REGISTRO_OPERATIVO_RECEPCION_30_IDIOMAS.md`. Área 1 incorporó el intake local `stage-own-language-resource.mjs` y el auditor `audit-own-language-packages.mjs`. Usarlos únicamente tras comprobar autoría/encargo, derechos y privacidad. Los manifiestos remotos revisados siguen vacíos 30/30; no hay recepción ni adquisición acreditada.

## LNG-011C.1 — adquisición por variante, no solo por idioma base

Se incorpora `docs/AUDITORIA_VARIANTES_OBJETIVO_30_IDIOMAS.md`: 97 etiquetas `targetVariantTags` leídas de los 30 manifiestos de Área 1, con 0/97 variantes cubiertas y 0/30 paquetes con recursos. No marcar un idioma completo por tener solo un locale. Aclaraciones pendientes: scripts/regiones chinas, registros/dialectos árabes y alcance Bokmål/Nynorsk en noruego. La auditoría Leipzig también se actualizó para reflejar discrepancia de licencia entre catálogo de metadatos y términos de corpus descargables; no descargar hasta confirmar el archivo concreto.


## Reconciliación del catálogo BCP 47 — 2026-12-01

El catálogo vigente de Área 3 fue reconciliado a 97 variantes en 30 idiomas. El registro operativo por variante está en `docs/REGISTRO_OPERATIVO_97_VARIANTES_ADQUISICION_REAL.md`. Las referencias históricas a 93 variantes en esta documentación quedan sustituidas por 97; el alcance noruego `nb`/`nn` ya está representado de forma explícita. La reconciliación del contador no implica adquisición: 0/97 variantes con corpus originales aceptados.


## Preservación Unicode de la Fase A — 2026-12-01

Se añadió el analizador propio `src/multilingual-text-integrity.ts` como control previo de preservación del texto en los 30 idiomas. Comprueba secuencias escalares válidas, sustitutos aislados, comparación NFC sin reescritura, controles bidireccionales/invisibles, caracteres de reemplazo y mezcla de finales de línea. Es un control de integridad, no un detector de idioma, segmentador ni validador lingüístico. No cambia el estado de adquisición: siguen faltando originales humanos recibidos y evidencias verificables para cada idioma/variante.
