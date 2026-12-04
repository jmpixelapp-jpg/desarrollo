# LNG-011B.22 — Plan operativo de captación de datos originales para 30 idiomas

> **ADENDA DE CORPUS EXTERNOS REVOCADA — 2026-12-03:** la sección 9 registra una autorización anterior para importar y entrenar con corpus externos, ahora revocada por /AGENTS.md y PROJECT_PERMISSIONS.md. No ejecutar comandos, importadores, rutas o instrucciones de la sección 9, ni usar datos de terceros en fixtures, evaluación, holdout, entrenamiento o producto. Las secciones 1–8 se conservan como procedimiento de captación de material escrito originalmente para el proyecto o encargado con derechos expresos.

**Fecha:** 2026-12-01  
**Área:** 1 — Ingesta  
**Rama:** main  
**Prioridad:** P0 — G-DATA-30  
**Política:** PROPIO-01; contenido original del proyecto, sin incorporar corpus, diccionarios, modelos, programas ni servicios de terceros.  
**Estado:** procedimiento documentado; no representa datos adquiridos ni cambia los contadores de cobertura.

## 1. Objetivo y límite

Este documento regula la recepción y aprobación de corpus empírico humano y de recursos encargados con derechos demostrables. No es el plan de producción de borradores originales asistidos y no suspende AUT-DATA-30. La creación interna de contenido original para los 30 idiomas/97 variantes se rige por docs/ORDEN_CONTENIDO_LINGUISTICO_30_IDIOMAS.md. Los recursos funcionales solo pueden proceder de textos y recursos lingüísticos escritos originalmente por el equipo, o de encargos directos a autores/lingüistas que cedan o licencien expresamente los derechos necesarios al proyecto.

No se copiarán datasets públicos, diccionarios externos, textos de internet, libros protegidos, salidas de APIs, corpus de terceros ni traducciones de material ajeno. Un texto redactado por IA se etiqueta como borrador asistido: sí es contenido original producido para el proyecto, pero no se considera corpus empírico humano, gold ni validación humana. No se elimina esa etiqueta por cambiar el formato o calcular un hash.

**Resultado de esta entrega:** procedimiento de captación. **Datos reales adicionales recibidos en esta tanda: 0.** No se modifican manifiestos ni G-DATA-30.

## 2. Unidad de captación

La unidad mínima es el par idioma base × variante BCP 47 objetivo, no solo el código base. El alcance vigente es el definido en los manifiestos de data/own-language-packs/packages/{code}/manifest.json (97 variantes actuales). No se fusionan variantes para reducir el trabajo.

Cada expediente de variante debe registrar:
1. Identificador estable no personal.
2. Idioma, tag BCP 47, escritura y dirección.
3. Autoría, titular de derechos y referencia del acuerdo.
4. Usos permitidos, fecha, fuente original y disponibilidad del original.
5. Recursos por familia, formato, tamaño y SHA-256.
6. Revisión lingüística independiente por dos personas competentes.
7. Revisión de privacidad y estado de cada requisito.

Los datos de contacto, contratos firmados y documentos de identidad se conservan en el expediente privado del proyecto, nunca en Git. En el repositorio solo se registran referencias opacas no sensibles.

## 3. Lote mínimo de corpus por variante

Aplicar el contrato docs/LANGUAGE_CORPUS_JSONL.md:
- Tres documentos originales auténticos y no duplicados como mínimo.
- Tres fuentes independientes y dos titulares de derechos distintos como mínimo.
- Dos géneros o registros.
- Una muestra en cada partición development, validation y test.
- Ningún sourceId compartido entre particiones.
- Texto monolingüe original, no traducido ni adaptado.
- Derechos y privacidad aprobados con referencias comprobables.
- Original recuperable y preservado.
- Revisión competente documentada. Gold exige dos revisores y adjudicación por documento.

Estos mínimos permiten admitir un lote inicial, no demuestran representatividad estadística ni suficiencia para producción. Se debe ampliar el volumen y la diversidad antes de declarar calidad empírica.

## 4. Ficha de captación por idioma

La pauta evita aplicar una misma muestra superficial a escrituras distintas. Los detalles deben registrarse por variante.

| Código | Idioma | Foco de captación original |
|---|---|---|
| en | Inglés | en-US/en-GB y otras variantes; diálogo, prosa, contracciones y ortografía regional |
| zh | Chino mandarín | Hans/Hant separados; prosa, diálogo, puntuación CJK y segmentación sin espacios |
| es | Español | es-ES/es-MX/es-AR/es-419; voseo, tuteo, ustedeo y diálogo |
| fr | Francés | fr-FR/fr-CA; espacios tipográficos, apóstrofos y variación regional |
| de | Alemán | mayúsculas nominales, compuestos, flexión y comillas |
| ru | Ruso | cirílico, flexión, aspecto verbal y puntuación |
| ja | Japonés | kanji, hiragana, katakana, okurigana y segmentación sin espacios |
| pt | Portugués | pt-BR/pt-PT; colocaciones, flexión y colocación de pronombres |
| it | Italiano | elisión, clíticos, flexión verbal y diálogo |
| ar | Árabe | variantes objetivo separadas; vocalización, RTL y formas contextuales |
| ko | Coreano | Hangul, jamo, partículas, terminaciones, espaciado y Hanja cuando aplique |
| nl | Neerlandés | compuestos, flexión, separación de palabras y variación regional |
| hi | Hindi | Devanagari, matras, ligaduras, combinantes y concordancia |
| bn | Bengalí | escritura bengalí, vocales, signos, ligaduras y puntuación |
| ur | Urdu | escritura Nastaliq, RTL, formas contextuales y diacríticos |
| tr | Turco | armonía vocálica, aglutinación, sufijos y apóstrofo en nombres |
| pl | Polaco | diacríticos, flexión de caso, aspecto y puntuación |
| sv | Sueco | å/ä/ö, compuestos, flexión y convenciones regionales |
| fa | Persa | RTL, escritura persa, ZWNJ, variantes y números |
| id | Indonesio | afijación, reduplicación, préstamos y registros |
| vi | Vietnamita | tonos, diacríticos y palabras gráficas frente a unidades léxicas |
| el | Griego | acentos, flexión, puntuación y variantes ortográficas pertinentes |
| he | Hebreo | RTL, niqqud/no niqqud, formas finales y prefijos |
| uk | Ucraniano | cirílico ucraniano, letras distintivas y separación frente a ruso |
| ro | Rumano | ș/ț con coma inferior, diacríticos y flexión |
| cs | Checo | ř/č/ě/ů, diacríticos y flexión de caso |
| th | Tailandés | escritura tailandesa, combinantes y segmentación sin espacios |
| da | Danés | æ/ø/å, compuestos, flexión y tipografía |
| no | Noruego | Bokmål y Nynorsk por separado; morfología y léxico |
| ta | Tamil | escritura tamil, combinantes, ligaduras y variantes regionales |

Esta tabla es una pauta de encargo, no una gramática ni una afirmación de cobertura.

## 5. Familias y flujo de captación

Consultar src/language-data-package.ts como fuente de verdad para los identificadores exactos de las 14 familias. Captar por variante:
1. Ortografía/Unicode y puntuación/tipografía: muestras originales y reglas documentadas.
2. Segmentación: ejemplos originales con límites anotados y adjudicados.
3. Léxico: lemas, formas, categoría, sentido contextual y ejemplos originales.
4. Morfología y sintaxis: paradigmas y ejemplos originales con anotación revisada.
5. Nombres/transliteración y variación regional: recursos propios con criterios explícitos.
6. Corpus literario y diálogo: documentos originales autorizados.
7. Gold de evaluación: subconjunto separado, doble anotación y adjudicación.
8. OCR de referencia: imágenes propias o encargadas y transcripciones humanas alineadas, cuando corresponda.

Flujo operativo:
1. Solicitar la lista de familias y variantes faltantes que produce audit:own-data.
2. Obtener acuerdo directo de derechos y revisión de privacidad antes de recibir contenido.
3. Recibir originales y JSONL 1.0.0 por documento para corpus.
4. Verificar autoría, titular, fuente, original recuperable y que no sea traducción/adaptación.
5. Registrar dos revisores competentes independientes; gold añade adjudicación.
6. Ingresar con stage:own-data para preservar bytes y calcular SHA-256.
7. Ejecutar audit:own-data y resolver faltantes, hashes y revisiones pendientes.
8. Ejecutar typecheck/build/tests y registrar workflow y commit reales.
9. Cerrar cada variante solo con derechos, revisión, integridad y cobertura comprobados.
10. Mantener G-DATA-30 bloqueada hasta que todos los paquetes y variantes objetivo cumplan el contrato.

No se acepta una salida de un modelo como documento humano empírico ni como gold. Una redacción asistida original sí puede contarse como contenido propio creado, pero no acredita una fuente humana y sigue pendiente de revisión. Tampoco se acepta traducción automática, web scrape, libro de terceros ni texto ajeno como producción original del equipo.

## 6. Clasificación obligatoria: producción propia vs. adquisición aprobada

| Clase | ¿Cuenta como contenido propio creado? | ¿Cuenta como adquisición empírica/aprobada? |
|---|---:|---:|
| Borrador original asistido por IA | Sí | No |
| Fixture sintético creado solo para tests | No, es soporte de prueba | No |
| Metadata de una fuente sin contenido | No | No |
| Texto original con derechos/privacidad pendientes | Sí, como candidato; no se activa | No |
| Texto original con derechos y privacidad aprobados, revisión lingüística pendiente | Sí | No |
| Texto original con derechos, privacidad, revisión, hash y contrato aprobados | Sí | Sí, solo para la cobertura concreta demostrada |
| Gold doblemente revisado y adjudicado | Sí | Sí, solo para la tarea y variante anotadas |

La automatización puede validar formato, rutas, tamaños, hashes, conteos y particiones. No puede certificar autenticidad, titularidad jurídica, competencia de hablantes, independencia de revisores, corrección gold ni representatividad. No rellenar esos campos con referencias ficticias para hacer pasar un validador.

## 7. Criterio de éxito

- 30 paquetes con procedencia propia y evidencia.
- Todas las variantes objetivo con cobertura demostrada.
- Familias requeridas presentes y verificadas, no solo declaradas.
- Corpus originales suficientes y revisados; gold separado y adjudicado.
- Derechos y privacidad aprobados.
- Originales preservados, transformaciones trazables y SHA-256 verificado.
- CI reproducible y G-DATA-30 cerrada formalmente.

**Estado al publicar:** procedimiento de captación definido; datos reales nuevos recibidos: 0; paquetes completos acreditados: 0/30; G-DATA-30: BLOQUEADA. La documentación no cambia el estado de adquisición.


## 8. Relación con la orden de producir contenido — AUT-DATA-30

La recepción de corpus humano descrita aquí se realiza cuando existan documentos auténticos con sus derechos y expedientes. No es un bloqueo para seguir creando contenido lingüístico original asistido. El trabajo inmediato de Área 1 sigue siendo añadir datos sustantivos a los idiomas: lote de 120 textos nuevos (4 × 30 idiomas base), después las variantes regionales y los datos de morfología, sintaxis, léxico y nombres/transliteración. Ese contenido se cuenta como producción propia, no como corpus empírico humano. La instrucción operativa está en docs/ORDEN_CONTENIDO_LINGUISTICO_30_IDIOMAS.md.

## 9. Adenda histórica del propietario — REVOCADA el 2026-12-03; no ejecutar

La autorización descrita en esta adenda quedó revocada el 3 de diciembre de 2026. Este apartado es un registro histórico, no una autorización ni un procedimiento ejecutable. Prevalecen /AGENTS.md y PROJECT_PERMISSIONS.md: consulta externa solo como referencia lícita para desarrollo original e independiente.

Las siguientes rutas se conservan únicamente como referencias históricas de implementación; no ejecutarlas ni rehabilitarlas:
- docs/AUTORIZACION_CORPUS_EXTERNOS_2026-12-02.md
- data/external-corpus/sources.json
- scripts/acquire-tatoeba-corpus.mjs

La selección de Tatoeba y las referencias a licencias CC0/CC BY describen decisiones de una autorización anterior. No se descarga, importa, almacena, evalúa ni entrena con esas fuentes bajo la política vigente.

Los recuentos externos se publican por separado. No alteran los contadores de contenido propio, corpus empírico revisado, gold, DATA-30, RUNTIME-30 ni COMPRENSIÓN-30. La autorización no permite copiar código ni introducir software, modelos o servicios de terceros en el producto.
