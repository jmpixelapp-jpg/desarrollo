# DATA-171 — registro de muestra portuguesa humana PD/CC0 para pruebas privadas

**Fecha de revisión:** 4 de diciembre de 2026  
**Área:** 2 — DATA-30 / DATA-163  
**Estado:** adquisición privada confirmada por CI; auditoría técnica aprobada, sin admisión a DATA-30  
**Uso:** pruebas técnicas privadas exclusivamente

## 1. Identificación de la obra

- **Obra:** *Memorias Posthumas de Braz Cubas*.
- **Autor:** Machado de Assis.
- **Idioma original registrado por la colección:** portugués, locale de origen `pt-BR`.
- **Clasificación que puede contar el proyecto:** idioma base `pt` solamente.
- **Edición:** Rio de Janeiro, Typographia Nacional, 1881.
- **Fuente de prueba:** transcripción Markdown fijada al commit `9b46e42725b2a7409d057eed93498682a3801099` de `tideswellgroup/multilingual-classics-markdown`.
- **Identificador del test:** `pt-memorias-posthumas-1881-pd-cc0`.

## 2. Revisión de derechos por capa

**Obra original.** La ficha de la Biblioteca Brasiliana Guita e José Mindlin (Universidade de São Paulo) identifica la obra, el autor, la publicación en Rio de Janeiro en 1881, el idioma portugués y el estado “Domínio público”. La Academia Brasileira de Letras registra que Machado de Assis falleció el 29 de septiembre de 1908.

**Plazo en Brasil.** El artículo 41 de la Lei 9.610/1998 dispone que los derechos patrimoniales duran setenta años contados desde el 1 de enero del año siguiente al fallecimiento. Para 1908, el cómputo comienza el 1 de enero de 1909 y termina el 31 de diciembre de 1978; la obra queda en dominio público desde el 1 de enero de 1979. Este cálculo es el cribado técnico documentado del proyecto, no un dictamen jurídico.

**Edición.** La ficha de la Biblioteca Brasiliana identifica expresamente la edición de 1881 de Typographia Nacional y la clasifica como dominio público. Se registra como edición histórica, no como una edición crítica moderna.

**Transcripción.** El repositorio upstream dedica bajo CC0 1.0 la contribución que controla, incluida su propia versión Markdown. Su licencia declara que no pretende alcanzar derechos que no posee. La obra y la edición se justifican de forma independiente como dominio público; la transcripción Markdown queda registrada como CC0 1.0 para esta prueba privada.

## 3. Calidad y preparación conocidas

La ficha del manifiesto upstream indica que durante la conversión se promovieron a encabezados 158 líneas de capítulos y se eliminaron dos líneas sueltas de números de página; la nota dice que el texto restante no fue modificado. El preparador debe contrastar el frontmatter completo con el manifiesto fijado, comprobar el texto UTF-8, verificar la evidencia CC0, calcular SHA-256, almacenar la fuente únicamente en el workspace privado ignorado por Git y ejecutar el observador DATA-30.

No se declara:
- corrección de OCR independiente;
- revisión por hablante nativo;
- gold o texto de referencia lingüística;
- cobertura dialectal regional;
- calidad semántica certificada.

## 4. Reglas de contabilización

| Dimensión | Resultado admisible |
|---|---|
| Idioma base | `pt` |
| Locale de origen | `pt-BR` |
| Tag regional del proyecto | No acreditado |
| Familia | `literary-corpus` |
| Procedencia | Obra humana histórica; transcripción Markdown con CC0 documentada |
| Uso | Prueba técnica privada |
| Corpus propio DATA-30 | Excluido |
| Entrenamiento / producto / runtime | Prohibido |
| Gold / evaluación lingüística nativa | No acreditado |

No inferir que un único texto de Brasil representa todas las variantes del portugués. Para aceptar `pt-BR` como tag regional se necesitará un expediente de variante separado y revisión competente específica.

## 5. Trazabilidad técnica

- Catálogo: `data/human-test-corpus/verified-github-source-catalog.json`.
- Adaptador: `scripts/acquire-human-pd-cc0-github-test-corpus.mjs`.
- Prueba: `tests/acquire-human-pd-cc0-github-test-corpus.test.mjs`.
- Workflow: `.github/workflows/area2-data163-human-pd-cc0.yml`.
- ID del documento y obra, URLs de procedencia, jurisdicción, fecha/referencia de revisión, revisión de derechos, versión upstream y metadatos frontmatter se guardan en el catálogo. El texto real y el hash de contenido permanecen en staging privado; los informes publicados son agregados y no revelan texto ni identificadores privados.

## 6. Referencias

- Biblioteca Brasiliana USP, *Memorias posthumas de Braz Cubas*: https://digital.bbm.usp.br/handle/bbm/4826
- Academia Brasileira de Letras, Machado de Assis: https://www.academia.org.br/academicos/machado-de-assis/biografia
- Presidência da República, Lei 9.610/1998, art. 41: https://www.planalto.gov.br/ccivil_03/leis/l9610.htm
- Project Gutenberg, eBook 54829: https://www.gutenberg.org/ebooks/54829
- Repositorio upstream, licencia de la contribución Markdown fijada: https://github.com/tideswellgroup/multilingual-classics-markdown/blob/9b46e42725b2a7409d057eed93498682a3801099/LICENSE-CONTENT.md

## 7. Resultado de adquisición y calidad (DATA-172, 4 de diciembre de 2026)

La ejecución del workflow DATA-163 terminó **success**: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47443343299. El build de Área 2, las pruebas del auditor y sus guardas, la descarga de la fuente portuguesa fijada al commit upstream, la validación SHA-256, el emparejamiento de evidencia CC0, el informe privado de observación y la limpieza del workspace terminaron correctamente.

| Métrica de esta muestra | Resultado CI |
|---|---:|
| Bytes de fuente | 371.322 |
| Puntos de código observados | 364.716 |
| Documento completo / parcial | 1 / 0 |
| Auditoría | `passed` |
| SHA-256 | verificado |
| Evidencia CC0 de la contribución | coincidencia confirmada |
| Advertencias de observación | 52 |
| Estado de cobertura del informe | `incomplete` (muestra aislada) |

Las 52 advertencias no hicieron fallar la adquisición: son señales de las capas de observación de escritura, superficie, estructura, unidades, citas, puntuación y secuencias numéricas que quedan para examen de calidad. La transcripción conserva correcciones estructurales conocidas del repositorio upstream. **No** se ha certificado corrección independiente, revisión por hablante nativo, calidad semántica ni gold.

El trabajo se ejecutó en un workspace privado y separado, dentro de la autorización de pruebas técnicas DATA-163. La limpieza automatizada terminó correctamente; la ejecución no incorporó el texto a DATA-30, entrenamiento, runtime, producto, gold o distribución. El tag contabilizable es `pt`; `pt-BR` sigue pendiente de una revisión regional propia.
