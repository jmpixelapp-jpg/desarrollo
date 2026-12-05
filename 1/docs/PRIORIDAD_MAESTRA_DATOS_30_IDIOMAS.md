> **REGLA OPERATIVA VIGENTE — 2026-12-04:** RUNTIME-30, DATA-30 y COMPRENSIÓN-30 avanzan simultáneamente. Ningún gate de una carpeta impide iniciar o continuar el desarrollo independiente de otra. Los gates condicionan únicamente la aceptación de cada área y las integraciones que necesiten entradas concretas. Las instrucciones históricas secuenciales de este documento quedan sustituidas. Autoridad: [arquitectura maestra](../../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md).

> **ACLARACIÓN OPERATIVA VIGENTE — 2026-12-01:** las notas históricas que difieren la adquisición o asignan la producción a otra área están supersedidas para el trabajo actual de Carpeta 1. Prevalece `INSTRUCCIONES_IA.md` y `docs/ORDEN_CONTENIDO_LINGUISTICO_30_IDIOMAS.md`: CONTENIDO-30 está activa. Cada continuación produce datos originales concretos en los 30 idiomas base y, después, en las 67 variantes adicionales. Esta matriz conserva la lista oficial, familias, variantes y criterios de aceptación; no se usa para posponer la escritura de contenido ni para sustituirla por instrumentos.

# Especificación maestra DATA-30 — cobertura y datos propios

**Alcance conservado para la fase DATA-30:** adquisición, verificación y preparación de datos lingüísticos para los 30 idiomas.  
**Desarrollo paralelo:** Área 2 adquiere y prepara escritos propios para los 30 idiomas y sus variantes simultáneamente con RUNTIME-30 y COMPRENSIÓN-30. La cobertura se revisa y aprueba conforme a los criterios de DATA-30.  
**Responsabilidad actual:** Carpeta 1 cierra RUNTIME-30; Carpeta 2 asume adquisición/almacenamiento de escritos en DATA-30; Carpeta 3 asume comprensión en COMPRENSIÓN-30.  
**Estado real al crear esta instrucción:** catálogo de 30 idiomas y perfiles declarativos disponibles; paquetes completos de datos lingüísticos reales: **0/30 acreditados**; corpus reales multilingües con gold revisado: **no incorporados**.  
**Este documento es una especificación de fase futura y no prevalece sobre el mandato operativo RUNTIME-30 de Carpeta 1.**

---

## 1. Instrucción que debe ejecutar cada sesión futura

Cuando se entre en `1/` y el usuario diga «continúa», «sigue» o equivalente:

1. Leer `INSTRUCCIONES_IA.md` y `docs/ORDEN_CONTENIDO_LINGUISTICO_30_IDIOMAS.md`.
2. Revisar los datos e IDs existentes y seleccionar una familia/clase que requiera contenido nuevo.
3. Crear textos o recursos lingüísticos sustantivos en los idiomas/tags correspondientes y guardarlos en `data/own-language-packs/drafts/`.
4. En tandas textuales completas, añadir contenido nuevo a cada uno de los 30 idiomas base; después ampliar cada variante con material específico.
5. Verificar IDs, cobertura, UTF-8, bytes y hashes; actualizar el inventario de contenido creado por idioma/tag/familia.
6. Registrar aparte la revisión humana, derechos, privacidad, gold y estado READY_OFFLINE; no inventar aprobaciones.
7. Documentar el lote y el siguiente contenido que falta.

**No cambiar esta prioridad por una tarea más pequeña o instrumental.** Las herramientas solo se añaden cuando protegen un lote concreto. COMPRENSIÓN-30 se desarrolla en paralelo; G-DATA-30 condiciona la aceptación de datos y la integración que dependa de ellos, no el inicio del motor de interpretación.

## 2. Qué significa «obtener los datos»

No significa únicamente:
- registrar un código BCP 47;
- crear un perfil `metadata-only`;
- declarar una escritura o dirección de texto de referencia;
- conseguir que un runtime acepte un locale;
- ejecutar `Intl.Segmenter` con un locale;
- tener unas pocas palabras indicadoras o reglas manuales;
- pasar pruebas con frases sintéticas;
- disponer de un manifiesto que describe un corpus que todavía no existe.

**Obtener los datos** significa contar con paquetes locales, versionados, identificables, íntegros, con derechos de uso revisados y cobertura documentada para cada uno de los 30 idiomas. Esos paquetes deben aportar la materia prima y los ejemplos necesarios para construir y evaluar posteriormente la interpretación lingüística.

La adquisición debe cubrir, como mínimo, estas familias:

| Familia de datos | Contenido mínimo que debe reunirse |
|---|---|
| Identidad y variantes | etiquetas BCP 47, regiones, variantes ortográficas, dialectales y de registro relevantes; no colapsar variantes diferentes |
| Escritura y ortografía | alfabetos/sistemas de escritura, inventario de caracteres, diacríticos, vocalización, combinantes, reglas ortográficas y formas Unicode válidas |
| Segmentación | datos y referencias de límites de grafema, palabra, oración y, cuando corresponda, cláusula; casos sin espacios y texto mixto |
| Léxico | diccionarios, lemas, formas flexionadas, frecuencia cuando exista, expresiones multipalabra, colocaciones, locuciones e idiomatismos |
| Morfología | categorías gramaticales, rasgos, paradigmas, flexión, derivación, afijos, composición y ejemplos revisados |
| Sintaxis | gramáticas descriptivas y corpus anotados con etiquetas/POS, dependencias o constituyentes, según disponibilidad y licencia |
| Puntuación y tipografía | signos, espacios, comillas, números, fechas, tratamientos, reglas de línea y convenciones editoriales regionales |
| Nombres y transliteración | convenciones de nombres propios, transliteraciones, variantes de escritura y criterios para conservar la forma original |
| Variación regional | muestras y datos separados por locales/variantes relevantes; no asumir que una fuente representa todo el idioma |
| Corpus de referencia | muestras representativas de prosa, narrativa, diálogo, no ficción, poesía y registros formales/informales, con etiquetas verificables |
| Gold de evaluación | conjuntos de referencia con anotaciones revisadas para medir después segmentación, morfología, sintaxis, identificación y ambigüedad |
| OCR y texto visual | muestras de página/imagen con transcripción de referencia para escrituras complejas, cuando se requiera OCR para ese idioma; no confundirlas con un motor OCR |
| Metadatos de procedencia | fuente, autor/organización, versión, fecha, licencia, permisos, atribución, checksum, tamaño, formato, cobertura y limitaciones |

Una familia puede usar varias fuentes y cada fuente debe conservar su identidad. No se fusionarán datos incompatibles para aparentar una cobertura única. Cuando un recurso no exista o no tenga licencia compatible, se registra como brecha y se busca una alternativa autorizada o se planifica creación propia con revisión competente; **no se marca como adquirido**.

## 3. Lista oficial y control de adquisición por idioma

El orden y los nombres de esta tabla conservan exactamente la lista prioritaria entregada por el usuario. Los códigos son los identificadores base actuales del catálogo. La escritura/dirección es una referencia inicial del catálogo, no detección de contenido.

| N.º | Código | Idioma | Escritura/dirección de referencia | Paquete de datos |
|---:|---|---|---|---|
| 1 | `en` | Inglés | Latn / LTR | PENDIENTE |
| 2 | `zh` | Chino mandarín | Hani; variantes Hans/Hant / LTR | PENDIENTE |
| 3 | `es` | Español | Latn / LTR | PENDIENTE |
| 4 | `fr` | Francés | Latn / LTR | PENDIENTE |
| 5 | `de` | Alemán | Latn / LTR | PENDIENTE |
| 6 | `ru` | Ruso | Cyrl / LTR | PENDIENTE |
| 7 | `ja` | Japonés | Hani + Hira + Kana / LTR | PENDIENTE |
| 8 | `pt` | Portugués | Latn / LTR | PENDIENTE |
| 9 | `it` | Italiano | Latn / LTR | PENDIENTE |
| 10 | `ar` | Árabe | Arab / RTL | PENDIENTE |
| 11 | `ko` | Coreano | Hang + Hani / LTR | PENDIENTE |
| 12 | `nl` | Neerlandés (holandés) | Latn / LTR | PENDIENTE |
| 13 | `hi` | Hindi | Deva / LTR | PENDIENTE |
| 14 | `bn` | Bengalí | Beng / LTR | PENDIENTE |
| 15 | `ur` | Urdu | Arab / RTL | PENDIENTE |
| 16 | `tr` | Turco | Latn / LTR | PENDIENTE |
| 17 | `pl` | Polaco | Latn / LTR | PENDIENTE |
| 18 | `sv` | Sueco | Latn / LTR | PENDIENTE |
| 19 | `fa` | Persa (farsi) | Arab / RTL | PENDIENTE |
| 20 | `id` | Indonesio | Latn / LTR | PENDIENTE |
| 21 | `vi` | Vietnamita | Latn / LTR | PENDIENTE |
| 22 | `el` | Griego | Grek / LTR | PENDIENTE |
| 23 | `he` | Hebreo | Hebr / RTL | PENDIENTE |
| 24 | `uk` | Ucraniano | Cyrl / LTR | PENDIENTE |
| 25 | `ro` | Rumano | Latn / LTR | PENDIENTE |
| 26 | `cs` | Checo | Latn / LTR | PENDIENTE |
| 27 | `th` | Tailandés | Thai / LTR | PENDIENTE |
| 28 | `da` | Danés | Latn / LTR | PENDIENTE |
| 29 | `no` | Noruego | Latn / LTR | PENDIENTE |
| 30 | `ta` | Tamil | Taml / LTR | PENDIENTE |

**Conteo inicial honesto:** 0/30 paquetes completos. Los 30 perfiles declarativos no cambian este conteo. La tabla se actualiza solo con evidencia de adquisición real y verificable.

## 4. Requisitos especiales que no se deben perder

La adquisición tiene que respetar particularidades y variantes; no basta con que el script principal esté presente.

- **Chino mandarín (`zh`):** separar datos de chino simplificado y tradicional, variantes regionales y convenciones de puntuación; no confundir caracteres Han con identificación automática de mandarín.
- **Japonés (`ja`):** incluir mezcla real de kanji, hiragana, katakana, romanización y préstamos; reunir datos de segmentación que no dependan de espacios.
- **Coreano (`ko`):** cubrir Hangul, composición/descomposición, jamo y usos de Hanja cuando aparezcan; separar convenciones Corea del Sur/Norte cuando se disponga.
- **Árabe (`ar`), urdu (`ur`) y persa (`fa`):** mantenerlos como tres idiomas distintos pese a compartir script; reunir datos de escritura, vocalización, formas contextuales, dirección, puntuación, números y variantes específicas. Nunca inferir cuál de los tres es por el script Arab solamente.
- **Hindi (`hi`) y bengalí (`bn`):** reunir datos propios de sus escrituras, signos, vocales, matras, ligaduras y segmentación; no transferir reglas entre Devanagari y Bengali.
- **Tailandés (`th`):** disponer de datos de segmentación de palabras y oraciones sin asumir espacios entre palabras.
- **Tamil (`ta`):** cubrir su ortografía, ligaduras, marcas combinantes y variantes regionales.
- **Vietnamita (`vi`):** cubrir tonos, diacríticos precompuestos/descompuestos, segmentación y diferencias entre palabras gráficas y unidades léxicas.
- **Ruso (`ru`) y ucraniano (`uk`):** no compartir automáticamente diccionarios, paradigmas ni datos sintácticos por el hecho de usar cirílico.
- **Portugués (`pt`), español (`es`) e inglés (`en`):** separar variantes de región; por ejemplo pt-BR/pt-PT, es-ES/es-MX/es-AR/es-419 y en-US/en-GB, con muestras y evaluación por variante.
- **Neerlandés, noruego y demás idiomas con diversidad regional:** registrar locales y convenciones admitidos sin fingir que una única muestra nacional cubre todo el idioma.

La matriz de variantes detallada se mantiene sincronizada con `MATRIZ_COBERTURA_30_IDIOMAS.md` y `OBJETIVO_30_IDIOMAS_Y_TRADUCCION.md`.

## 5. Ficha obligatoria de cada recurso

Cada recurso adquirido debe tener una entrada de inventario con estos campos. Si un campo no aplica, explicar por qué; no dejarlo ambiguamente vacío.

- `resourceId` estable y único.
- Idioma base y etiquetas BCP 47 / variantes cubiertas.
- Familia de datos de la sección 2.
- Nombre de la fuente, organización/autores y URL o referencia de origen.
- Versión exacta, edición, fecha de publicación y fecha de adquisición.
- Licencia identificada, alcance de uso/redistribución, atribución y revisión legal.
- Archivo local, formato, codificación y tamaño en bytes.
- SHA-256 calculado sobre los bytes originales; checksum de cada transformación derivada.
- Escritura(s), variante(s), región(es), género(s), registro(s) y dominio(s) cubiertos.
- Número de entradas/documentos/segmentos, distribución y omisiones conocidas.
- Política de privacidad y confirmación de que no hay datos personales no autorizados.
- Conversión aplicada, herramienta/version, pérdidas conocidas y vínculo con el original.
- Responsable de revisión, evidencia de control de calidad y fecha de próxima revisión.
- Estado por separado: localizado, derechos aprobados, adquirido, íntegro, normalizado, revisado, listo para uso offline.

No incluir solo el hash calculado de un texto sin conservar su procedencia. Un checksum demuestra integridad frente al valor fijado, no autenticidad de la fuente.

## 6. Puerta obligatoria G-DATA-30

**Criterios históricos de aceptación integrada de interpretación:** los puntos siguientes pueden condicionar la aceptación basada en datos completos, pero no bloquean el desarrollo paralelo de COMPRENSIÓN-30.

1. Los 30 idiomas de la tabla tienen un paquete de datos versionado; ninguno queda como `PENDIENTE`, `metadata-only` o sustituido por un idioma próximo.
2. Todas las familias de recursos obligatorias están cubiertas o tienen una excepción aprobada y una alternativa de datos propia realmente incorporada. Una explicación de que «no se encontró» no cierra la brecha.
3. Cada archivo tiene procedencia, versión, fecha, licencia y uso permitido revisados, tamaño y SHA-256 verificados.
4. Los datos están normalizados a un formato interno documentado sin destruir el original y sin perder referencias a bytes, registros, segmentos y offsets.
5. Las variantes regionales relevantes y las escrituras adicionales aparecen identificadas y no se mezclan silenciosamente.
6. Existen corpus reales legalmente utilizables y gold de evaluación por idioma, con particiones `development`, `validation` y `test` sin fuga de documentos.
7. Los gold que requieran juicio lingüístico tienen revisión competente independiente y registro de adjudicación. El manifiesto de corpus de área 1 ya exige revisiones y evidencia; los fixtures sintéticos no satisfacen este requisito.
8. Los recursos son utilizables localmente/offline en el entorno previsto; el runtime no depende de servicios remotos ni de descargas en ejecución.
9. Se ha generado un informe que permita auditar 30/30 idiomas, recurso por recurso, con conteos, hashes, licencias, brechas y decisiones.
10. La CI comprueba de forma reproducible integridad, estructura, parseo de los formatos de datos y ausencia de archivos ajenos al manifiesto.

**Criterio de cierre:** 30/30 paquetes completos y verificables, todos los datos obligatorios revisados, corpus/gold disponibles y CI aprobada. Hasta entonces el estado global será `DATA_30_INCOMPLETA` y la fase de interpretación no puede declararse iniciada como prioridad del proyecto.

## 7. Fase siguiente — interpretación correcta de los 30 idiomas

Esta fase solo comienza al registrar formalmente G-DATA-30. Utilizará los recursos adquiridos para implementar y evaluar, por idioma y variante:

1. identificación de idioma, variante y mezcla por libro/documento/capítulo/bloque/oración, con confianza calibrada y abstención;
2. tokenización y segmentación de palabra, oración y unidades propias de cada escritura;
3. morfología, lemas, POS, rasgos, flexión y derivación;
4. sintaxis, dependencias/constituyentes, concordancia, orden, elipsis y construcciones;
5. léxico, colocaciones, expresiones idiomáticas y polisemia;
6. nombres propios, transliteración, alias y ambigüedades;
7. puntuación, ortografía, pragmática, registro, dialecto y convenciones culturales documentadas;
8. diálogo, citas, alternancia de idiomas y referencias entre segmentos;
9. evaluación comparativa en corpus separados de entrenamiento/validación/test, con métricas y revisión humana;
10. adaptación incremental por versión de datos sin alterar el manuscrito original ni perder offsets/procedencia.

La interpretación no será una única puntuación global para 30 idiomas: cada idioma y variante necesita informes, errores, límites y estado propios. Los datos nunca autorizan a inventar significado, resolver ambigüedades sin evidencia ni modificar el libro automáticamente.

## 8. Normas de obtención, privacidad y dependencias

- No introducir código de terceros, paquetes de runtime externos ni servicios remotos obligatorios. La implementación de procesamiento continúa en TypeScript/JavaScript puro y offline.
- Los conjuntos de datos externos solo se incorporan cuando su licencia permite expresamente el uso previsto, almacenamiento local y redistribución si el repositorio los va a contener. Debe constar la revisión de derechos. Una fuente gratuita no implica licencia libre.
- Si una licencia impide versionar el contenido en Git, guardar únicamente los metadatos permitidos y documentar cómo obtener una copia autorizada fuera del repositorio; no automatizar una descarga remota en runtime ni fingir que el paquete está completo.
- Para datos no disponibles con licencia adecuada, usar creación propia, anotación humana o recursos autorizados alternativos. No saltarse el requisito ni usar obras protegidas como corpus de prueba sin permiso.
- Excluir información personal identificable no autorizada. Separar datos de evaluación, datos de runtime y muestras de desarrollo.
- No conservar secretos, credenciales, cuentas ni información sensible en manifests.
- Preservar el dato original y todas las transformaciones; no normalizar destructivamente.
- No confundir «corpus descargado» con «recurso correcto»: verificar composición, calidad, representatividad, duplicación, idioma, variantes y anotaciones.

## 9. Estado actual y siguiente trabajo concreto

La infraestructura, los manifiestos y los verificadores no sustituyen el contenido de idioma. El trabajo inmediato es producir recursos lingüísticos propios en archivos de datos y conservarlos como borradores hasta cumplir el contrato de cada familia.

LNG-011A.2 es una tarea histórica de reconocimiento de fuentes, no el siguiente trabajo de cada sesión. El inventario de treebanks y demás fuentes externas se conserva como referencia, pero PROPIO-01 y AUT-DATA-30 gobiernan la producción actual: no importar contenido de terceros ni detenerse a auditar nuevas fuentes externas cuando se puede crear contenido original.

Siguiente tarea obligatoria: producción lingüística directa. Crear cuatro textos originales nuevos por cada uno de los 30 idiomas base (120 registros), con cuatro clases distintas y redacción directa en cada lengua. Después ampliar las 67 variantes con muestras específicas, no con un simple cambio de tag, y producir recursos de léxico, morfología, sintaxis, nombres/transliteración, escritura, puntuación, narrativa y diálogo. Guardar en data/own-language-packs/drafts/, con IDs únicos, idioma/tag, autoría asistida, revisión pendiente, byteLength y hashes.

Los borradores asistidos son contenido original creado para el proyecto y se suman al contador de contenido propio producido. No se suman al contador separado de corpus empírico humano, gold o pares aprobados. Derechos, privacidad y revisión competente siguen siendo obligatorios antes de integrar/aprobar. COMPRENSIÓN-30 se desarrolla en paralelo con contratos y datos disponibles; G-DATA-30 condiciona la aceptación de datos y las integraciones que requieran entradas completas, no el inicio del motor de interpretación.

## 10. Referencias de trabajo

- `INSTRUCCIONES_IA.md` — orden de arranque y prioridades.
- `OBJETIVO_30_IDIOMAS_Y_TRADUCCION.md` — alcance funcional transversal.
- `MATRIZ_COBERTURA_30_IDIOMAS.md` — cobertura por idioma y operación.
- `LANGUAGE_RUNTIME_PROFILE.md` — estado real metadata-only de los perfiles.
- `LANGUAGE_CORPUS_MANIFEST.md` — manifiestos, derechos, privacidad, particiones, integridad y gold.
- `LANGUAGE_SEGMENTER.md` — límites de `Intl.Segmenter`/ICU y necesidad de evaluación por idioma.
- `INVENTARIO_MAESTRO_CAPACIDADES.md` y `ESPECIFICACION_Y_BACKLOG_TECNICO.md` — registro de capacidad, responsable, dependencias y aceptación.


## 11. LNG-011A — reconocimiento inicial de fuentes (2026-11-30)

**Resultado:** el inventario de fuentes candidatas está documentado en `docs/INVENTARIO_FUENTES_DATOS_30_IDIOMAS.md`. Se confirmó que UD 2.19 lista al menos un treebank para los 30 códigos del objetivo y que su formato de distribución incluye CoNLL-U y metadata; la política de UD exige leer la licencia de cada treebank. La colección mezcla licencias y algunas son NonCommercial; además, una licencia de anotación no garantiza que el texto subyacente pueda redistribuirse. Por tanto los 30 treebanks están en estado CANDIDATO, no APROBADO ni ADQUIRIDO.

También se registraron como candidatas CLDR 49 (internacionalización/locales, con cobertura variable), OMW/Cygnet (redes léxico-semánticas, cobertura por wordnet), OPUS-100 (paralelo inglés-céntrico y no balanceado) y Common Voice (voz/transcripciones, no prosa literaria). No se incorporó contenido ni código externo.

**Evidencia y decisión de estado:**
- Cobertura de catálogo UD 2.19: 30/30 idiomas aparecen con treebanks en la tabla oficial de la release.
- Recursos descargados y empaquetados para uso de este proyecto: 0.
- Recursos con derechos revisados y aprobados para este proyecto: 0 acreditados.
- Paquetes de datos completos: 0/30.
- Corpus reales/gold aprobados: no incorporados.

**Próximo paso:** LNG-011A.2 — revisar uno por uno los repositorios, licencias, fuentes de texto, tamaños, géneros, variantes y divisiones train/dev/test. No iniciar la descarga de un componente cuya licencia o derechos de fuente estén sin resolver. El requisito de propiedad/autorización del proyecto prevalece sobre la conveniencia de una fuente disponible públicamente.

Fuentes y criterios completos: `docs/INVENTARIO_FUENTES_DATOS_30_IDIOMAS.md`.


## Resultado LNG-011A.2 — revisión documental inicial de licencias, 2026-11-30

Se creó `docs/AUDITORIA_LICENCIAS_UD_30_IDIOMAS.md`, con candidatos por cada uno de los 30 códigos, referencias exactas a README/LICENSE de la release UD 2.19, licencias declaradas, límites de tamaño/género/variantes y bloqueos de procedencia. Los SHA son de metadata README/LICENSE, no de archivos de datos.

**Hallazgos principales:** se seleccionaron candidatos no-NC para la mayoría de los idiomas, pero quedan sin aprobación porque la licencia del treebank no prueba por sí sola que el texto original sea redistribuible. Spanish-AnCora tiene una discrepancia entre el campo CC BY 4.0 y la nota de que hereda GNU del corpus original. Urdu-UDTB es NC-SA 4.0; ALIF es BY-SA 4.0 pero el preview declara 5.000 ejemplos en train; Maḵẖzan declara 6,26M palabras y permite análisis/desarrollo, pero no redistribuir texto bruto. Bengalí (BRU), griego (GUD), turco (GB), tailandés (TDT) y tamil (MWTT) tienen candidatos con cobertura reducida. Norwegian Bokmål y Nynorsk deben seguir separados.

**Política pendiente que no se puede saltar:** comprobar si se autoriza data externa BY/SA como datos separados del runtime o si la restricción de proyecto propio/no terceros exige crear/encargar los corpora con derechos del proyecto. No integrar ningún dataset antes de esa decisión documentada y del permiso del texto fuente.

**Progreso honesto:** 30/30 idiomas con candidatos de datos anotados identificados; 0 recursos con permiso final acreditado para el proyecto; 0 archivos de corpus descargados; 0 checksums de datos; 0/30 paquetes completos. G-DATA-30 BLOQUEADA.

**Siguiente paso histórico de LNG-011A.3 (corte 2026-11-30; no es la tarea operativa actual):** derechos del texto fuente y compatibilidad de licencia. Este inventario se conserva como referencia; no reiniciar la auditoría de treebanks al recibir «continúa». La tarea vigente es la producción de contenido nuevo descrita en la sección 11 y en docs/ORDEN_CONTENIDO_LINGUISTICO_30_IDIOMAS.md.


## 12. Estado de adquisición y regla de terceros

La revisión de candidatos no ha aprobado por sí misma la incorporación de datasets externos. Antes de cualquier descarga/uso operativo se debe documentar si el requisito del proyecto de mantener todo propio/no incorporar terceros afecta también a los **datos** o solo al código. Si los datos externos están prohibidos, la vía válida es corpus originales creados/encargados con derechos concedidos al proyecto y revisión lingüística propia; los recursos públicos serán solo referencia no incorporada. Si se permite usar data externa, deben aprobarse fuente y licencia por componente, texto subyacente, atribución, ShareAlike, redistribución y uso comercial. No asumir permiso por tener una licencia visible en el treebank.


## 13. Aclaración vinculante del propietario — software propio y datos propios

El propietario confirma que **todo el Motor Literario es desarrollo propio**. No se debe adoptar, integrar, envolver, ejecutar ni llamar programas de terceros para resolver capacidades del producto. Quedan prohibidos paquetes funcionales, bibliotecas, frameworks, SDK, parsers, segmentadores, motores OCR/traducción, modelos preentrenados, APIs y servicios externos. Lectores, algoritmos, extractores, validadores, herramientas y motores deben diseñarse y escribirse dentro de este repositorio por nuestro equipo. La norma completa es `docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md` (PROPIO-01).

Los datos externos no son programas, pero no son datos creados por el proyecto. Solo pueden conservarse como material de referencia/evaluación, separado del runtime, después de revisar permisos y conservar procedencia/licencia. Los paquetes funcionales y corpus propios deben crearse, encargarse o recopilarse con derechos otorgados al proyecto; ninguna fuente externa se convierte en paquete propio por copiarla. No usar manuscritos de usuarios para entrenamiento/evaluación sin autorización explícita.

### Subcapa CLDR 49 — referencia real, no paquete completo

Se incorporó como **referencia externa aislada** un snapshot de 30/30 archivos locale CLDR 49 más fallback root y licencia completa. Se fija al commit `96e54b273d2da4ec6fbad350ba19ff23fa24a588`; los tamaños, SHA-256 y condiciones están en `data/reference/cldr/49/MANIFEST.json` y `docs/CLDR49_DATOS_REFERENCIA_30_IDIOMAS.md`. El adquisidor/verificador es código propio (`scripts/acquire-cldr-reference-data.mjs`) sin dependencias de terceros.

**Restricción:** estos XML no se importan en runtime ni se presentan como creación propia; solo sirven para referencia/auditoría/evaluación. Aportan una subcapa de internacionalización, no corpus literarios, léxico completo, morfología/sintaxis anotada ni gold. Por tanto, **G-DATA-30 permanece BLOQUEADA en 0/30 paquetes completos**.

### Próximo trabajo obligatorio

Diseñar y desarrollar el sistema propio para crear/encargar/adquirir legalmente datos originales por idioma y variante; crear corpus reales con permiso explícito, anotación competente, particiones y gold, empaquetado, checksum y verificación offline. Continuar sin comenzar LNG-012.


## 14. Preparación de adquisición local — LNG-011B.2 (2026-11-30)

Se implementó `scripts/stage-own-language-resource.mjs`, una entrada local para recursos escritos/encargados con derechos cedidos al proyecto. Copia sin normalizar, calcula SHA-256, comprueba identidad de idioma/variante y metadatos de derechos, privacidad y revisión, y mantiene el manifiesto protegido contra escrituras simultáneas y sobrescrituras.

**Esto no cambia el estado de adquisición:** si no se han incorporado archivos reales y autorizados, los paquetes permanecen en 0/30. Las plantillas vacías y el snapshot CLDR externo de referencia no cuentan como contenido propio. El CLI deja revisiones en `pending` por defecto y exige adjudicación para gold; no crea corpus ni certifica calidad.

La siguiente acción es suministrar/crear/encargar los archivos auténticos con derechos documentados por idioma y variante, incorporarlos con `stage:own-data`, ejecutar `audit:own-data` y revisar las brechas de las 14 familias. G-DATA-30 continúa pendiente de aceptación; LNG-012 se desarrolla en paralelo y su integración/aceptación con datos completos espera únicamente las entradas que requiera.


## 15. LNG-011B.3 — corpus con inventario auténtico por documento (2026-11-30)

Se exige JSONL 1.0.0 para las familias literarias, diálogo y gold. Los registros son documentos individuales con `documentId`, variante BCP 47, escritura, dirección, género, proveedor, titular, referencia de cesión, originalidad, idioma base, privacidad, estado de disponibilidad y partición. Los contadores ya no se admiten como prueba declarativa: se derivan de los documentos.

**Umbral de cada variante:** tres documentos originales únicos, tres fuentes independientes, dos titulares de derechos, dos géneros y documentos separados por fuente en `development`, `validation` y `test`. No se permite que una fuente pase entre particiones, ni siquiera cuando se repite en otra variante. La escritura declarada debe aparecer en el texto mediante propiedades Unicode del runtime; Arab/Hebr requieren dirección RTL y las escrituras LTR no pueden declararse RTL. Gold exige aprobación y adjudicación por documento más la revisión del recurso.

La salida añade `documents[]` serializable con identidad, titular/proveedor, variante, escritura, dirección, clasificación, derechos, privacidad, hashes y tamaños del texto literal, estado de revisión gold y referencia de snapshot. La evidencia de hash de texto se refiere al texto UTF-8 conservado en JSONL; no sustituye el hash del archivo original de un libro PDF/DOCX ni certifica extracción OCR. Se documenta la frontera en `docs/AREA1_AREA3_JSONL_EVIDENCE_BRIDGE.md`.

**Noruego:** se registran explícitamente `nb`/`nb-NO` (Bokmål) y `nn`/`nn-NO` (Nynorsk) dentro del grupo `no`. Cada una requiere datos propios, no una equivalencia por etiqueta. Árabe, urdu y persa se mantienen como tres idiomas distintos con escritura Arab/RTL; chino simplificado y tradicional como variantes Han.

**Estado:** 0/30 paquetes completos y 0 corpus reales agregados en esta tanda. Las pruebas contienen fixtures sintéticos y no se cuentan como datos. G-DATA-30 continúa BLOQUEADA; LNG-012 continúa bloqueada.


## LNG-011B.4 — recepción incremental sin reducir cobertura

El archivo JSONL de literatura, diálogo o gold debe pasar `--variant-tags` con el subconjunto exacto de etiquetas que cubre el recurso. Se permite recibir una o varias variantes en cada lote; cada etiqueta seleccionada debe cumplir por sí misma los mínimos de corpus, fuentes, titulares, géneros y particiones. Las etiquetas no seleccionadas siguen pendientes y se recibirán en recursos/lotes posteriores.

El manifiesto mantiene el catálogo completo de variantes; la cobertura se agrega mediante pares familia × variante. G-DATA-30 sigue requiriendo todas las 14 familias en todas las 97 etiquetas objetivo. No rebajar el alcance ni inferir cobertura por región/idioma vecino.


## Reconciliación de alcance 97 aplicada en Área 3

La discrepancia entre el snapshot 93 y los 97 tags del catálogo propietario fue corregida en Área 3. La nota histórica es `docs/PROPUESTA_RECONCILIACION_VARIANTES_AREA3_97.md`. El catálogo consumidor reconoce `nb`/`nb-NO` y `nn`/`nn-NO` como variantes independientes del grupo `no`. No queda pendiente el ajuste de scope; permanece pendiente la adquisición de datos para esas y todas las demás variantes.


## Auditoría completa del alcance — esquema 1.1.0

El auditor emite el inventario de pares `family@variantTag` faltantes y cobertura por variante. Esta matriz sustituye la inspección manual del número agregado de ausencias para seleccionar cada próximo encargo y para revisar lotes de una variante.


## Regla de no inflar cobertura — auditoría 1.1.0

G-DATA-30 no se calcula desde recursos listados en el manifiesto solamente. Para cada par familia × variante se registran por separado declaración, verificación SHA-256/longitud y aprobación. Los tres contadores globales tienen listas explícitas de faltantes, no verificados y no aprobados. Un hash incorrecto o una revisión `pending` no cuentan como obtención aceptada.


## Evidencia de auditoría 1.1.0 — 2026-12-01

La salida de cobertura granular está implementada y probada en CI #46563430660. La auditoría separa recurso declarado, bytes verificados y revisión aprobada. El alcance maestro sigue siendo 30 grupos, 97 tags y 1358 pares familia×variante. El resultado 0/30 completo no ha cambiado; la mejora es de trazabilidad, no de cantidad de datos.

Antes de recibir corpus auténticos, el siguiente control es comprobar que cada `rightsGrantReference` y `sourceOwnerId` corresponde a un expediente de cesión real con derechos directos, alcance de uso/almacenamiento y cobertura de variante. La evaluación humana sigue siendo necesaria.

## LNG-011B.6 — ampliación de referencia CLDR regional sin promoción

Se adquirieron 29 XML adicionales de CLDR 49 con contenido regional/script para 18 grupos de idioma, 6.140.835 bytes, fijados al commit `96e54b273d2da4ec6fbad350ba19ff23fa24a588`. Los detalles y checksums están en `data/reference/cldr/49/VARIANT_MANIFEST.json`; la verificación se ejecuta con `npm --prefix 1 run verify:cldr-variant-reference`. La clasificación y las 34 plantillas de identidad/4 alias pendientes están explicadas en `docs/CLDR49_VARIANTES_REGIONALES_ADQUIRIDAS.md`.

Esta mejora aumenta la referencia externa regional; **no** aumenta la adquisición de paquetes propios. El estado de G-DATA-30 sigue siendo 0/30 paquetes propios completos. No presentar CLDR como léxicos, corpus literarios, morfología, sintaxis o gold, y no usarlo en runtime.

## LNG-011B.7 — recursos suplementarios CLDR 49

Se incorporaron 7 recursos oficiales suplementarios (1.244.989 bytes) para likely-subtags/alias, metadatos, periodos del día, rasgos gramaticales, numeración y pluralización. Manifiesto `data/reference/cldr/49/SUPPLEMENTAL_MANIFEST.json`; verificación `npm --prefix 1 run verify:cldr-supplemental-reference`; detalle `docs/CLDR49_SUPPLEMENTAL_ADQUIRIDOS.md`.

Esta adquisición sirve como referencia para resolver etiquetas y convenciones regionales, pero sigue siendo externa y aislada. No cuenta como léxico, gramática completa, corpus o gold propios, no se usa en runtime y no cambia el estado 0/30 de paquetes propios completos. Los alias pendientes deben resolverse con trazabilidad; no declarar una variante por inferencia sin documentar la cadena de herencia.

## LNG-011B.8 — alias y herencia regional

La fuente suplementaria CLDR 49 se utilizó para documentar y probar zh-CN→zh_Hans_CN, zh-TW→zh_Hant_TW, zh-HK→zh_Hant_HK y no-NO→no_Latn_NO. La auditoría no crea archivos ni promueve tags heredados. Su código, test y procedimiento están en `scripts/audit-cldr-locale-aliases.mjs`, `tests/cldr-locale-aliases.test.mjs` y `docs/CLDR49_ALIAS_HERENCIA_4_ETIQUETAS.md`.

Las etiquetas zh-CN/zh-TW y no-NO no tienen contenido regional independiente en el snapshot; zh-HK sí. Mantener la separación entre alias, archivo directo, contenido propio del locale y herencia. G-DATA-30 continúa 0/30 paquetes propios completos; las referencias CLDR no modifican ese contador.

## LNG-011B.9 — actualización del snapshot de referencia CLDR

Se incorporaron los 20 XML suplementarios oficiales de CLDR 49 (2.231.696 bytes), registrados en `SUPPLEMENTAL_MANIFEST.json` y verificados con `npm --prefix 1 run verify:cldr-supplemental-reference`. Incluyen datos útiles para identidad/locale, aliases, convenciones, numeración, reglas de plural y metadatos regionales.

Esta adquisición externa no satisface las 14 familias por variante de los paquetes propios ni los requisitos de corpus/gold. No modificar el conteo de 0/30 paquetes funcionales completos ni avanzar a LNG-012.

## LNG-011B.10 — datos Unicode transversales adquiridos como referencia

Se añadió un subconjunto UCD 18.0.0 de 28 archivos (10.214.045 bytes), fijado al commit `013a5971c6dd7b2129a4048a58a0db38d289f2dd`, con SHA-256 y Git blob SHA por archivo y Unicode License V3 preservada. Manifiesto `data/reference/ucd/18.0.0/MANIFEST.json`; verificación `npm --prefix 1 run verify:ucd-reference`.

UCD proporciona propiedades de caracteres y escrituras, normalización, bidi, shaping, segmentación Unicode y datos Emoji. Es referencia técnica transversal; no es léxico, morfología completa, sintaxis, corpus literario, diálogo ni gold. No cambia el estado de paquetes propios 0/30 ni habilita LNG-012.

---

## Anexo vinculante del propietario — adquisición de datos estrictamente originales (2026-11-30)

La directriz vigente del propietario es: **proyecto 100 % original; no incorporar contenido de terceros**. Esta regla es más estricta que la antigua vía de evaluación externa descrita en otras secciones. Desde esta fecha:

1. No descargar, copiar, importar ni empaquetar datasets, corpus, léxicos, anotaciones, modelos o ejemplos textuales de terceros, aunque sean públicos, gratuitos, abiertos o solo de evaluación.
2. Las referencias previas a UD, CLDR, UCD/Unicode, IANA, OMW/Cygnet, OPUS, Common Voice y otros repositorios quedan como antecedentes de inventario, no como autorización de adquisición ni como contenido admisible para el paquete propio.
3. Los recursos funcionales solo pueden proceder de material original creado por el equipo del proyecto o encargado expresamente para el proyecto con cesión documentada de los derechos necesarios. No se aceptan traducciones, adaptaciones, textos copiados ni corpus sintéticos generados para aparentar documentos auténticos.
4. No fabricar sourceId, titulares, contratos, fechas, revisores, evidencias de privacidad ni adjudicaciones. Un marcador, una plantilla, un hash o una prueba sintética no equivale a adquisición.
5. El ingreso se hace con el flujo existente `stage:own-data`, a partir de archivos originales realmente disponibles, conservando los bytes y verificando SHA-256. Cada recurso queda pendiente de revisión hasta que existan evidencias humanas y documentales reales.
6. No iniciar LNG-012 ni declarar datos adquiridos hasta cubrir materialmente las familias y variantes de G-DATA-30.

**Auditoría del snapshot de main revisado el 2026-11-30:** los 30 paquetes `data/own-language-packs/packages/{code}/manifest.json` son plantillas sin recursos y no hay archivos de recursos propios registrados. El inventario exige 97 variantes, 14 familias por variante y 1.358 pares familia × variante. El estado de adquisición propia continúa en **0/30**.

**Hallazgo de cumplimiento:** el árbol también contiene 125 archivos binarios/de texto de referencia de terceros fuera de los paquetes propios: 91 bajo CLDR, 31 bajo UCD y 3 bajo fixtures IANA. Están separados de los paquetes funcionales y no se cuentan como adquisición propia; aun así, su presencia significa que el repositorio no puede describirse literalmente como libre de todo contenido de terceros. No se añadirán nuevos recursos de ese tipo. Su retirada requiere una limpieza coordinada de los verificadores y pruebas que dependen de esos snapshots; hasta entonces quedan excluidos de la adquisición y de cualquier uso como datos del producto.

**Bloqueo operativo real:** no se encontró en el repositorio material original de autores del proyecto listo para ingresar, ni expedientes de cesión/revisión que permitan aceptar corpus y gold. No es lícito ni técnicamente correcto rellenar esa ausencia con datos externos o ejemplos inventados. La siguiente acción de adquisición es recibir archivos originales del proyecto/encargados con su referencia de derechos y privacidad; al recibirlos, incorporarlos por idioma/variante con el CLI existente y auditar cada lote.

## Actualización UCD 18.0.0 — prueba de salto de línea

El subconjunto de referencia incluye ahora `auxiliary/LineBreakTest.txt` y queda en 29 archivos / 13.392.795 bytes. Las pruebas Unicode de grafema, palabra, oración y línea están presentes. `BidiTest.txt` no se pudo transferir completo y se mantiene pendiente. Esta ampliación de datos Unicode sigue sin sustituir recursos lingüísticos propios de las 14 familias ni cambiar el estado 0/30.

## Actualización de adquisición — 2026-11-30: LNG-011B.5

La afirmación anterior de que los 30 paquetes no contenían ningún recurso queda superada. Cada paquete base tiene ahora un recurso `lexicon` propio de 16 entradas (480 en total), con manifiesto `0.0.1`, byteLength y SHA-256. Cobertura: 30/97 variantes y 30/1.358 pares; revisión independiente pendiente en los 30 recursos; 0/30 paquetes READY_OFFLINE. El contenido fue redactado para el proyecto, no importado. G-DATA-30 permanece BLOQUEADA. Detalle: `docs/OWN_ORIGINAL_LEXICON_SEED_30.md`.

## Adquisición LNG-011B.6 — expansión léxica original

Se incorporó una segunda entrega de 32 conceptos por idioma (960 filas nuevas), separada en `own-expanded-lexicon-0.2.0.jsonl`. Sumada a la primera semilla, hay 48 entradas por idioma (1.440 registros) en los 30 paquetes. La cobertura permanece en 30/97 variantes, solo la familia lexicon y revisión independiente pendiente. No representa G-DATA-30. Detalle y límites: `docs/OWN_ORIGINAL_LEXICON_EXPANSION_32.md`.

## LNG-011B.7 — muestras propias de escritura/Unicode

Se incorporó la familia `orthography-unicode` para el tag base de cada idioma: 6 muestras × 30 = 180 registros, con texto literal y code points calculados. Sumada a lexicon, la cobertura declarada pasa a 60/1.358 pares familia × variante, no a 30/30 paquetes completos. Los recursos permanecen pending y las variantes regionales no base siguen sin este recurso. No se declara cierre G-DATA-30.


## LNG-011B.17 — colección de borradores textuales originales para revisión (2026-12-01)

Se creó `data/own-language-packs/drafts/own-original-language-samples-30-v0.1.0.jsonl` con tres textos distintos por cada código base: descripción, micro-narración y diálogo de dos turnos (90 registros). Los contenidos se redactaron expresamente para el proyecto y se etiquetaron como `assistant-authored-original-draft`; no se copiaron datasets ni corpus de terceros. El lote se encuentra fuera de `manifest.resources`, no se distribuyó entre las variantes regionales y no se declaró corpus empírico.

Se añadió un verificador JSONL y pruebas de esquema, cobertura, unicidad y rechazo de lote incompleto. Las revisiones de hablante nativo, derechos y privacidad continúan pendientes. Por tanto, este trabajo no modifica los 60 pares familia × variante declarados, los 1.298 pares faltantes, los 1.358 pares no aprobados ni los 0/30 paquetes `READY_OFFLINE`. G-DATA-30 sigue bloqueada. Detalles: `docs/OWN_ORIGINAL_LANGUAGE_SAMPLE_DRAFTS_30.md`.


## Verificación posterior — LNG-011B.17 (2026-12-01)

El workflow 46692796574 verificó typecheck/build de las tres áreas y aprobó las tres pruebas nuevas del lote (90 muestras, consistencia JSONL/estados y rechazo de lote incompleto). La suite total de Área 1 fue 991/994 por tres fallos ajenos al lote en validaciones de snapshot CLDR/UCD; integración real entre áreas, 21/21. El flujo global terminó en FAILURE por fallos adicionales de las suites de otras áreas. Evidencia y diagnósticos en `docs/OWN_ORIGINAL_LANGUAGE_SAMPLE_DRAFTS_30.md`.

Esta verificación técnica no aprueba textos, no concede derechos, no transforma los borradores en corpus empírico y no mueve ningún contador. G-DATA-30 continúa bloqueada.


## AUT-DATA-30 — creación propia por instrucción expresa del propietario (2026-12-01)

El propietario ordenó que cualquier material necesario que falte sea creado directamente por el equipo, sin esperar a que él aporte corpus. La regla permanente está en `docs/REGLA_CREACION_PROPIA_Y_TRAZABILIDAD_30_IDIOMAS.md` y en `INSTRUCCIONES_IA.md`. Desde ahora, el siguiente lote P0 se redacta/implementa dentro de Área 1: textos por tag, recursos lingüísticos, anotaciones candidatas, fixtures, verificadores, pruebas y documentación. No se integran datos ni programas de terceros.

La procedencia de cualquier texto creado por IA debe decir `assistant-authored-original-draft`; no se inventan autores o fuentes humanas, licencias, contratos, revisores, adjudicaciones ni calidad empírica. Un borrador asistido no es corpus humano ni gold. Los materiales permanecen fuera de `manifest.resources` mientras no satisfagan su contrato. Crear por iniciativa del equipo no reduce los mínimos de G-DATA-30 ni habilita LNG-012.

### LNG-011B.18 — 67 variantes regionales adicionales

Se creó un párrafo original candidato para cada una de las 67 etiquetas adicionales del catálogo, incluyendo las etiquetas bokmål/nynorsk del grupo noruego. El lote, su verificador y sus pruebas están en `data/own-language-packs/drafts/own-regional-variant-seeds-67-v0.1.0.jsonl`, `scripts/verify-own-regional-variant-seeds.mjs` y `tests/own-regional-variant-seeds.test.mjs`. La colección base previa más este lote toca las 97 etiquetas; la revisión nativa/regional, derechos, privacidad, corpus empírico y gold continúan pendientes. No cambia el conteo de recursos aprobados.


## LNG-011B.19 — ampliar a tres clases de muestras por variante (2026-12-01)

Se añadió un suplemento de 134 textos originales: micro-narrativa y diálogo para cada una de las 67 etiquetas regionales adicionales. Combinado con el párrafo regional previo y las 90 muestras de los códigos base, el lote preliminar suma 291 textos en 97 tags, tres clases por etiqueta.

Ver `docs/OWN_ORIGINAL_REGIONAL_VARIANT_SUPPLEMENT_134.md`. El verificador y test exigen dos muestras por cada variante, identidad y tags exactos, estado pendiente y SHA-256. Los textos son originales asistidos; no son fuentes humanas independientes, corpus empírico, gold ni recursos aprobados. Permanecen fuera de `manifest.resources`; no alteran pares familia × variante ni READY_OFFLINE. G-DATA-30 continúa bloqueada.


## LNG-011B.20 — ampliar orthography-unicode a 97 etiquetas (2026-12-01)

La familia tenía seis muestras propias en los 30 tags base. Se creó un lote no registrado de seis muestras por cada una de las 67 variantes regionales adicionales (402 filas), cubriendo los seis tipos del contrato JSONL 1.0.0. Índice y datos: `data/own-language-packs/drafts/orthography-regional-variants-67-v0.1.0/`; detalle en `docs/OWN_ORIGINAL_REGIONAL_ORTHOGRAPHY_67.md`.

El verificador comprueba 67 tags exactos, 402 filas, seis tipos por tag, IDs únicos, codePoints exactos, integridad SHA-256/byteLength y compatibilidad con el validador/colección existente. La colección base + regional suma 582 muestras preliminares para 97 etiquetas en esta familia. No son corpus empíricos ni gold; todas las revisiones siguen pendientes y no se modifica `manifest.resources`. G-DATA-30 permanece bloqueada.


## Resultado verificable de LNG-011B.20 — ortografía Unicode en las 67 variantes (2026-12-01)

CI 46699327222, HEAD probado `1e095324bd84cf14edca2bcc349e0331c70e3ff7`: typecheck/build correctos y los cuatro tests nuevos pasaron (819–822). Se corrigió un espacio final detectado por el contrato y se recalcularon codePoints y digests. Archivo final: 402 filas, 67 tags, 409.466 bytes, SHA-256 `b3171c72540f507dea20eec8622078f9736edde8d2433634807220d12ff0a691`.

Área 1 quedó 1001/1004 por tres fallos CLDR/UCD preexistentes; Área 2 891/891; Área 3 1215/1221 por seis fallos de su carpeta; integración 21/21. Workflow general FAILURE. Esta entrega sigue como borrador no registrado, con revisión/derechos pendientes; no modifica cobertura aprobada ni G-DATA-30.


## LNG-011B.21 — sondas de grafemas para 67 variantes (2026-12-01)

Se creó un lote de 402 propuestas (seis clases por cada una de las 67 variantes regionales adicionales) en `data/own-language-packs/drafts/grapheme-segmentation-regional-67-v0.1.0/`. Las filas almacenan `candidateClusters` y `candidateBoundariesUtf16`, cuya consistencia se comprueba sin depender de un runtime segmentador. Detalles: `docs/OWN_ORIGINAL_GRAPHEME_SEGMENTATION_67.md`.

El lote es material original asistido y no gold. La validación estructural no demuestra que los clusters sean límites normativos. Revisión independiente pendiente; no se agrega a manifiestos ni cambia G-DATA-30. Verificador `verify:grapheme-segmentation-drafts`; CI pendiente.


## Evidencia CI — LNG-011B.21, grapheme-segmentation (2026-12-01)

Workflow 46700995728, HEAD `1cd7ad59c663ab4b55ccdebe63141e6af0fe41f8`: los cuatro tests nuevos de la colección pasaron (443–446), Area 1 y Área 2 compilaron, Área 1 1005/1008 por tres fallos previos CLDR/UCD, Área 2 893/893 y auditoría IA 30/97 aprobada. Área 3 no compiló por cinco errores TS2345/TS18048 en `3/src/multilingual-corpus-readiness.ts`; su suite e integración cruzada fueron omitidas. Workflow global FAILURE.

El lote mantiene 402 sondas para 67 variantes, 258.052 bytes y SHA-256 `feb1c55337e20a2888457227e1edc7ca081334b037c1912ccfecca19f7da4871`. Es un borrador de clusters/offsets, no gold, no empírico y fuera de manifiestos. No se cambia cobertura aprobada ni G-DATA-30.


## Continuidad P0 verificada — 2026-12-01, LNG-011B.32

La lista de 30 idiomas, 97 variantes, 14 familias y 1.358 pares familia × variante permanece sin cambios. El baseline de custodia más reciente registra 60 pares declarados con integridad verificada, 0 pares con revisión aprobada, 1.298 pares sin recurso declarado y 0/30 paquetes READY_OFFLINE. G-DATA-30 continúa BLOQUEADA.

Las publicaciones LNG-011B.27 y B.28 ya proporcionan sondas candidatas de segmentación de palabras y oraciones para las 97 variantes; B.29 preparó un kit de revisión para oraciones; B.30 añadió sondas de grafemas para los 30 códigos base; B.31 sincronizó el kit de oraciones. Por tanto, la próxima tarea no es volver a generar segmentación de palabras, sino preparar su recepción de revisión humana.

LNG-011B.32 añade un kit vacío con 194 plantillas para word-segmentation y 388 slots de revisión independiente. Las revisiones deben estar vinculadas al hash del texto fuente y usar spans UTF-16; cada desacuerdo requiere adjudicación por una tercera persona distinta. La herramienta mantiene `approvedGoldCount=0` y no modifica manifiestos. Las plantillas siguen siendo vacías hasta recibir evidencia humana; no son adquisición real ni gold.

La prioridad siguiente continúa siendo la cobertura por familia y variante, especialmente morphology, syntax, names/transliteration, y la obtención de corpus literarios/de diálogo y gold humanos originales con derechos directos, privacidad y revisión competente. No incorporar contenido de terceros, no contar borradores asistidos como corpus empírico y no iniciar LNG-012 antes de cerrar G-DATA-30.


## 11. Orden operativo actual — AUT-DATA-30: contenido antes que herramientas

Cada sesión que continúe el trabajo debe añadir contenido lingüístico nuevo y sustantivo. No se considera avance de idiomas una sesión que solo añade metadatos, scripts, tests, kits vacíos, auditorías o documentación. Las herramientas se implementan para guardar, verificar o proteger un lote concreto.

El primer lote pendiente es 120 textos nuevos: cuatro por cada uno de los 30 idiomas base, escritos directamente en cada lengua y en cuatro clases. A continuación se amplía a las 67 variantes con material específico por tag, y se crean datos estructurados de morfología, sintaxis, léxico, nombres/transliteración, narrativa y diálogo.

En cada entrega textual completa, enumerar los 30 códigos y la cantidad nueva de cada uno. Para las 67 variantes, demostrar que cada muestra fue creada para el tag declarado; un texto base renombrado no cuenta como nueva muestra regional. Los lotes asistidos son contenido propio creado, pero no corpus humano, gold ni recursos aprobados sin la evidencia correspondiente.

Orden de trabajo: contenido nuevo → comprobación mecánica → registro de producción por idioma/tag/familia → documentación → revisión/aprobación cuando exista evidencia. No repetir como siguiente tarea auditorías externas, kits de word/sentence segmentation o verificadores si el contenido puede redactarse directamente.

## Hito de contenido regional — OWN-REGIONAL-LEXICAL-67 (2026-12-01)

Se publicó `data/own-language-packs/drafts/own-regional-lexical-variation-67-v0.1.0.jsonl`: una entrada contextual original para cada una de las 67 etiquetas regionales adicionales. La entrada separa lema y forma observada y contiene glosa, categoría candidata y ejemplo en la lengua objetivo. Las etiquetas se compararon exactamente con el inventario regional existente. Es borrador asistido, no norma regional certificada, corpus empírico ni gold; revisión nativa, derechos y privacidad pendientes. No se integra a paquetes. Ficha: `docs/OWN_REGIONAL_LEXICAL_VARIATION_67.md`.

## Ampliación regional — OWN-REGIONAL-DIALOGUE-NARRATIVE-134

Se añadieron 67 registros, uno por tag regional, con dos unidades originales por registro: diálogo de dos turnos y micro-narrativa. Total 134 unidades de contenido contextual. El lote cubre exactamente las 67 etiquetas regionales existentes, permanece en borradores y no es corpus humano ni gold. Revisión competente, derechos y privacidad pendientes. Ficha: `docs/OWN_REGIONAL_DIALOGUE_MICRONARRATIVE_67.md`.
