# DATA-218 — cola de adquisición para bengalí y tamil

**Fecha:** 2026-12-08  
**Área:** DATA-30 / corpus externo Wikisource  
**Estado:** candidatos registrados; todavía no autorizados para adquisición ni entrenamiento.

## Objetivo

Aumentar material potencial para dos idiomas de cobertura reducida sin contar candidatos como corpus adquirido. Se añadieron diez capítulos de una obra bengalí y una obra tamil a la cola metadata-only de Wikisource:

| Idioma | Obra / edición | Evidencia de autor y fecha |
|---|---|---|
| Bengali (bn) | বড়দিদি, capítulos 1–10; edición 1922 | Sarat Chandra Chattopadhyay (1876–1938) |
| Tamil (ta) | புதிய ஆத்திசூடி; edición 1946 | Subramania Bharati (1882–1921) |

## Evidencia de descubrimiento

- Bengali: [página exacta de Wikisource](https://bn.wikisource.org/wiki/বড়দিদি_(শরৎচন্দ্র_চট্টোপাধ্যায়)/প্রথম_পরিচ্ছেদ); [Banglapedia: Sarat Chandra Chattopadhyay](https://en.banglapedia.org/index.php/Chattopadhyay,_Sharat_Chandra).
- Tamil: [página de Wikisource](https://ta.wikisource.org/wiki/புதிய_ஆத்திச்சூடி); [Publications Division, Government of India — biografía de Bharati](https://www.publicationsdivision.nic.in/journals/Journalarchives/Yojana/Yojana-English/1981/January/Yojana_1981_January_pdf.pdf).
- Jurisdicción de revisión propuesta: Brasil; [Ley 9.610/1998, artículo 41](https://www.planalto.gov.br/ccivil_03/leis/l9610.htm).

La estimación preliminar del plazo patrimonial se usa únicamente para priorizar revisión: Bengalí, 1-1-2009; Tamil, 1-1-1992. No equivale a dictamen legal ni a aprobación automática.

## Controles pendientes antes de cualquier adquisición

1. Resolver mediante MediaWiki REST el page ID y revision ID exactos de cada título.
2. Confirmar que el título y la edición servidos coinciden con la evidencia bibliográfica.
3. Confirmar por página la licencia exacta de la transcripción, sin asumir que la licencia de sitio o la de otra página se aplica.
4. Completar revisión de derechos por obra y jurisdicción con método, fecha, evidencia, fundamento y nivel de confianza.
5. Solo después, promover individualmente la página al manifiesto aprobado y ejecutar adquisición privada con SHA-256, filtros de privacidad y separación de particiones.

## Salvaguardas

- Los diez capítulos bengalíes y la página tamil permanecen en `candidate-awaiting-pinned-page-metadata-and-final-ai-rights-review`.
- No se han descargado textos ni se han creado ejemplos de entrenamiento.
- No se cuentan como cobertura externa ni como cobertura lingüística demostrada.
- No se infieren variantes regionales; ambos candidatos corresponden únicamente a `bn` y `ta`.
- La transcripción CC BY-SA u otra licencia no se presume: debe verificarse por página y respetarse separadamente de los derechos de la obra.

## Validación

Se añadió una regresión que comprueba los diez títulos de capítulo bengalíes exactos, el orden, el workId compartido y el estado pendiente; también verifica el título tamil exacto. Ningún candidato adquiere autorización de descarga/entrenamiento por estar en el catálogo.
