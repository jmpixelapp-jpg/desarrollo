# Objetivo multilingüe: 30 idiomas, traducción literaria y asistencia de escritura

**Estado:** objetivo estratégico aprobado para desarrollo; no implica que los 30 idiomas estén implementados ni validados.
**Alcance:** ingesta, comprensión narrativa, análisis literario, traducción de libros completos y asistencia de escritura.
**Regla de calidad:** nunca declarar un idioma completo por el mero hecho de detectarlo o aceptar su código.

## PRIORIDAD DE EJECUCIÓN OBLIGATORIA — PRIMERO OBTENER DATOS, DESPUÉS INTERPRETAR

La prioridad inmediata es completar la adquisición y verificación de los paquetes de datos lingüísticos de los **30 idiomas** de la lista. La interpretación lingüística correcta de esos datos es la fase posterior y queda bloqueada hasta superar la puerta **G-DATA-30** descrita en `PRIORIDAD_MAESTRA_DATOS_30_IDIOMAS.md`.

Orden obligatorio:
1. **Adquisición (LNG-011A–D):** localizar fuentes, revisar licencias, obtener recursos, corpus y datos gold, conservar procedencia, verificar checksums, normalizar sin destruir originales y preparar uso offline para los 30 idiomas.
2. **Puerta G-DATA-30:** demostrar 30/30 paquetes completos, legales, íntegros, versionados, con variantes relevantes, corpus/gold y CI reproducible.
3. **Interpretación (LNG-012 y capacidades asociadas):** recién después implementar y evaluar detección, segmentación, morfología, sintaxis, léxico, pragmática, nombres y comprensión en cada idioma/variante.

**Estado de partida:** 0/30 paquetes completos de datos lingüísticos reales acreditados. El catálogo BCP 47, los perfiles `metadata-only`, la aceptación de locales por ICU/`Intl.Segmenter`, los marcadores léxicos curados y los fixtures sintéticos no cuentan como adquisición de datos. No declarar soporte operativo ni adelantar la fase de interpretación. La instrucción que gobierna cada sesión es `docs/PRIORIDAD_MAESTRA_DATOS_30_IDIOMAS.md`.

## 1. Catálogo oficial de idiomas

1. en — Inglés
2. zh — Chino mandarín
3. es — Español
4. fr — Francés
5. de — Alemán
6. ru — Ruso
7. ja — Japonés
8. pt — Portugués
9. it — Italiano
10. ar — Árabe
11. ko — Coreano
12. nl — Neerlandés
13. hi — Hindi
14. bn — Bengalí
15. ur — Urdu
16. tr — Turco
17. pl — Polaco
18. sv — Sueco
19. fa — Persa (farsi)
20. id — Indonesio
21. vi — Vietnamita
22. el — Griego
23. he — Hebreo
24. uk — Ucraniano
25. ro — Rumano
26. cs — Checo
27. th — Tailandés
28. da — Danés
29. no — Noruego
30. ta — Tamil

Los códigos anteriores son identificadores base. La implementación deberá usar etiquetas BCP 47 cuando corresponda y registrar variante regional, escritura, dirección, sistema de segmentación y configuración tipográfica. No se deben colapsar variantes relevantes: por ejemplo, portugués de Brasil/Portugal, español regional, inglés británico/estadounidense, chino simplificado/tradicional y variantes de árabe. La lista de 30 es la cobertura inicial comprometida; la arquitectura debe admitir más idiomas sin rediseño.

El catálogo LNG-001 se implementa en `src/language-catalog.ts` versión 1.1.0. Incluye 30 bases y variantes curadas; `parseLanguageTag` reconoce estructura BCP 47 RFC 5646 (extlangs, script, región, variants, extensions, private-use y grandfathered) sin dependencia externa. La resolución permanece atada a una allowlist explícita y no hace fallback. El parser no valida IANA Registry, Prefix, Preferred-Value ni semántica de extensiones. No detecta idioma ni valida capacidades de lectura, segmentación, OCR, análisis o traducción. LNG-002 añade `src/language-runtime-profile.ts`: un perfil versionado por idioma que hace explícitas las políticas genéricas disponibles y las brechas de segmentación, puntuación, transliteración, tipografía y recursos/licencias. El estado de estos perfiles es `metadata-only`; no equivale a tener segmentadores, diccionarios ni soporte lingüístico operativo.

## 2. Capacidades obligatorias por idioma

Un idioma solo podrá declararse validado para una capacidad cuando existan recursos, implementación y pruebas específicas para:
- Identificación de idioma y variante, detección de mezcla de idiomas y abstención cuando la evidencia sea insuficiente.
- Decodificación, escritura, normalización reversible, caracteres combinantes, grafemas, puntuación y dirección del texto.
- Segmentación de libro, párrafos, oraciones, cláusulas, diálogo y unidades lingüísticas propias del idioma.
- Morfología, gramática, sintaxis, concordancia, ortografía, puntuación, léxico y expresiones idiomáticas.
- Nombres propios, entidades, alias, transliteraciones, coreferencia, referencias y ambigüedades.
- Convenciones culturales, registros, dialectos, tratamiento, humor, metáforas y pragmática, sin convertir inferencias culturales en hechos.
- Escritura asistida: diagnóstico, sugerencias, tono, registro, fluidez y revisión con explicación y evidencia.
- Traducción de entrada y salida, con evaluación independiente en ambos sentidos.

La cobertura debe considerar escrituras no separadas por espacios (p. ej. chino/japonés/tailandés), escrituras de derecha a izquierda (árabe/urdu/hebreo/persa), alfabetos y diacríticos, sistemas de vocalización, caracteres combinantes, variantes de transliteración y reglas de puntuación. La normalización nunca debe destruir el texto fuente ni invalidar offsets.

## 3. Traducción de libros completos

Objetivo: admitir cada idioma como origen y cada uno de los otros 29 como destino: 870 pares direccionales (30 × 29). La matriz debe registrar por separado estado de prototipo, evaluación, validación y limitaciones de cada par; no extrapolar la calidad de un idioma o dirección a los demás.

Cada trabajo de traducción debe:
1. Ser solicitado expresamente por el usuario, con libro, idioma de origen (o detección confirmada), idioma/variante de destino y preferencias de traducción.
2. Leer el libro completo y verificar cobertura de todos los bloques, capítulos, notas, tablas y elementos traducibles; preservar los elementos no traducibles según configuración.
3. Consultar el contexto narrativo disponible: personajes, relaciones, cronología, voz, hechos, objetos, términos inventados, secretos y referentes.
4. Mantener glosario terminológico, nombres, tratamientos, transliteraciones y decisiones consistentes a lo largo del libro.
5. Traducir con sentido, intención, voz, tono, registro, ritmo, humor, metáforas y referencias culturales; no hacer sustitución palabra-por-palabra.
6. Conservar estructura editorial, orden de lectura, notas, citas, imágenes, tablas, encabezados, pies, referencias y vínculo entre cada segmento fuente y su traducción.
7. Detectar omisiones, duplicaciones, alteraciones de sentido, inconsistencias terminológicas, pérdida de formato y texto que haya quedado sin traducir.
8. Evaluar la traducción por segmento y globalmente; mostrar incertidumbres y alternativas cuando haya ambigüedad real.
9. Entregar un artefacto traducido separado del original, con informe de cobertura, decisiones, advertencias y trazabilidad.
10. Permitir revisión humana y regeneración selectiva sin destruir decisiones aprobadas ni modificar el original.

La traducción no puede prometer perfección absoluta: la meta es calidad literaria alta, medible, revisable y transparente. No ocultar incertidumbres ni inventar equivalencias. No declarar traducción fiel si quedan segmentos sin procesar.

## 4. Asistencia para escribir en los 30 idiomas

Debe poder ayudar a planificar, redactar, corregir, reescribir bajo solicitud, revisar estilo y mantener coherencia en cualquiera de los 30 idiomas. Las sugerencias deben respetar variante regional, voz autoral, género literario, registro y preferencias del escritor. Separar siempre diagnóstico, propuesta y texto aceptado. No alterar el manuscrito automáticamente; la operación se inicia por solicitud explícita y la aplicación de cambios requiere autorización.

## 5. Arquitectura y responsabilidades entre áreas

- Carpeta 1 — Ingesta: identificación de idioma/variante; decodificación y preservación Unicode; segmentación multilingüe; orden de lectura, OCR y maquetación; offsets y mapas reversibles; cobertura y control de pérdidas; empaquetado de bloques fuente y estructura editorial. No traduce ni interpreta el canon.
- Carpeta 2 — Inteligencia narrativa: comprensión multilingüe de menciones, entidades, alias, correferencia, diálogo, eventos, relaciones, tiempo, conocimiento, objetos y lugares; contexto narrativo que acompaña cada segmento; equivalencias de entidades entre idiomas solo con evidencia y estado explícito. No confirma inferencias ni reescribe.
- Carpeta 3 — Análisis y calidad literaria: análisis lingüístico por idioma, asistencia de escritura, evaluación comparativa, control de calidad de traducción, glosarios/decisiones editoriales de traducción y coordinación de la producción de un artefacto traducido separado. La traducción no sustituye ni modifica el manuscrito original. Cada operación exige solicitud explícita.

Las áreas se mantienen autónomas. La colaboración se realiza mediante adaptadores y contratos versionados; no mediante importaciones de código entre carpetas.

## 6. Modelo de recursos lingüísticos y ejecución

Cada idioma debe tener un perfil versionado que declare: código BCP 47, variantes, escritura(s), dirección, segmentador, reglas, recursos léxicos/morfológicos/sintácticos, tokenización, normalización, puntuación, transliteración, pruebas, procedencia/licencia y limitaciones. El catálogo LNG-001 proporciona la identidad/base regional y escrituras de referencia; cada operación aún requiere su propio detector, recursos y evaluación. Los recursos pueden ser compartidos solo si su compatibilidad está probada; nunca asumir que una regla de un idioma se transfiere a otro.

La orquestación TypeScript/JavaScript debe ser determinista en sus contratos, auditable y con límites. La generación de traducción de calidad literaria requiere una estrategia explícita de motor generativo y recursos de inferencia. Evaluar adaptadores de ejecución local/modelos instalables y alternativas compatibles; no asumir que reglas gramaticales o TypeScript por sí solos generan traducciones literarias correctas. No introducir servicios remotos obligatorios ni romper las restricciones actuales sin una propuesta arquitectónica y de seguridad aprobada.

## 7. Matriz de validación y criterios de aceptación

- 30 perfiles lingüísticos; por cada uno, pruebas de lectura, segmentación, gramática, ortografía, escritura asistida, entidades/contexto y formatos.
- 870 pares de traducción direccionales con corpus de evaluación legalmente utilizable, pruebas humanas bilingües y casos literarios variados.
- Casos positivos, negativos, ambiguos, dialectales, Unicode, textos mixtos, nombres propios, diálogos, poesía, humor, metáforas y libros extensos.
- Métricas automáticas no sustituyen evaluación humana: medir fidelidad semántica, omisiones/adiciones, consistencia terminológica, naturalidad, voz, registro, estructura y formato.
- Pruebas de cobertura integral para asegurar que ningún capítulo/bloque se pierde o queda accidentalmente en idioma fuente.
- Evaluación de regresión por versión de recursos/modelos y por dirección de traducción.
- Declarar por separado disponibilidad, prototipo, cobertura parcial, validación y producción. Un resultado sin evidencia queda como pendiente.

## 8. Restricciones permanentes

- Nada se ejecuta autónomamente salvo la preparación indispensable al cargar el libro.
- No modificar el manuscrito original automáticamente.
- No inventar contenido, contexto, hechos, equivalencias o citas.
- Mantener aislamiento por proyecto, revisiones, procedencia, evidencia y offsets.
- Respetar derechos de autor y licencias de corpus/modelos/recursos.
- No afirmar que los 30 idiomas o los 870 pares están listos hasta que las pruebas y revisiones correspondientes lo demuestren.

## Responsabilidad específica de Carpeta 1 — Ingesta multilingüe

Carpeta 1 es responsable de que el motor reciba el libro sin perder información y de entregar una representación estructurada utilizable por las otras áreas. La meta de 30 idiomas obliga a ampliar su segmentación lingüística, no solo a aceptar códigos:
- Detectar idioma por documento, capítulo, bloque y segmento; soportar cambios de idioma, citas y diálogo multilingüe sin forzar una etiqueta única.
- Mantener texto original exacto y mapas reversibles para cualquier normalización o reconstrucción.
- Diseñar segmentadores por escritura: espacios, puntuación, morfemas o reglas de límites según idioma; no asumir que todas las palabras se separan por espacios.
- Tratar RTL, puntuación, números, diacríticos, grapheme clusters y scripts complejos sin alterar offsets UTF-16.
- Extender OCR y reconstrucción documental para reconocer escrituras de los 30 idiomas; conservar texto OCR, confianza, coordenadas y fuente.
- Preservar la estructura editorial de entrada para que la traducción pueda reconstruir una edición de salida sin perder capítulos, notas, tablas, imágenes, pies o encabezados.
- Exponer perfiles lingüísticos y metadatos de detección por adaptador, con confianza calibrada y opción de idioma indeterminado/mixto cuando no se pueda determinar.
**Entregable:** inventario por idioma/formato/escritura con cobertura, limitaciones y pruebas. La ingesta no traduce, no corrige ni altera el contenido original.


## Inventario inicial de fuentes y estado

El reconocimiento de fuentes por idioma está en `docs/INVENTARIO_FUENTES_DATOS_30_IDIOMAS.md`. Universal Dependencies 2.19 enumera treebanks candidatos para los 30 códigos, pero licencias y derechos se deben revisar por repositorio y por texto fuente. CLDR 49, OMW, OPUS-100 y Common Voice cubren familias parciales y no constituyen un paquete lingüístico completo. No se ha incorporado ningún dataset aún: paquetes completos 0/30. La prioridad permanece LNG-011 y la interpretación continúa bloqueada hasta G-DATA-30.


## Estado detallado de candidatos

La auditoría de README/LICENSE y los derechos de texto fuente pendiente se mantiene en `docs/AUDITORIA_LICENCIAS_UD_30_IDIOMAS.md`. Identificar un treebank para cada código no acredita adquisición. No se ha descargado ni verificado ningún corpus de datos: estado 0/30. La revisión de licencia/rights de cada texto original y la regla de incorporar o no datasets de terceros deben cerrarse antes de LNG-011B.
