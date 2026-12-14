# DATA-218 — cola de adquisición para bengalí y tamil

**Fecha:** 2026-12-08  
**Área:** DATA-30 / corpus externo Wikisource  
**Estado:** once páginas (10 bengalíes + 1 tamil) promovidas al manifiesto para adquisición; aún no descargadas ni usadas para entrenamiento.

## Objetivo

Aumentar material potencial para dos idiomas de cobertura reducida sin contar candidatos como corpus adquirido. Se registraron diez capítulos de una obra bengalí y una obra tamil en la cola metadata-only de Wikisource. Tras resolver metadatos y revisar los derechos de la obra subyacente, las once páginas se promovieron individualmente al manifiesto de adquisición:

| Idioma | Obra / edición | Evidencia de autor y fecha |
|---|---|---|
| Bengali (bn) | বড়দিদি, capítulos 1–10; edición 1922 | Sarat Chandra Chattopadhyay (1876–1938) |
| Tamil (ta) | புதிய ஆத்திசூடி; edición 1946 | Subramania Bharati (1882–1921) |

## Evidencia de descubrimiento

- Bengali: [página exacta de Wikisource](https://bn.wikisource.org/wiki/বড়দিদি_(শরৎচন্দ্র_চট্টোপাধ্যায়)/প্রথম_পরিচ্ছেদ); [Banglapedia: Sarat Chandra Chattopadhyay](https://en.banglapedia.org/index.php/Chattopadhyay,_Sharat_Chandra).
- Tamil: [página de Wikisource](https://ta.wikisource.org/wiki/புதிய_ஆத்திச்சூடி); [Publications Division, Government of India — biografía de Bharati](https://www.publicationsdivision.nic.in/journals/Journalarchives/Yojana/Yojana-English/1981/January/Yojana_1981_January_pdf.pdf).
- Jurisdicción de revisión propuesta: Brasil; [Ley 9.610/1998, artículo 41](https://www.planalto.gov.br/ccivil_03/leis/l9610.htm).

La estimación preliminar del plazo patrimonial se usa únicamente para priorizar revisión: Bengalí, 1-1-2009; Tamil, 1-1-1992. No equivale a dictamen legal ni a aprobación automática.

## Controles de adquisición aplicados

1. Los pins exactos se resolvieron con metadata-only: bengalíes `pageId/revisionId` de diez capítulos y tamil `pageId 868 / revisionId 1965`.
2. Los títulos y la edición se compararon con las páginas y referencias bibliográficas registradas.
3. La licencia de transcripción se confirmó separadamente para cada pin: CC BY-SA 4.0, devuelta como licencia predeterminada de Wikisource; no se afirma una declaración Dublin Core por página cuando no existe.
4. Se completó revisión asistida por IA de los derechos de las obras subyacentes en Brasil: Sarat Chandra Chattopadhyay (1876–1938), dominio público desde 2009; Subramania Bharati (1882–1921), desde 1992. La revisión no equivale a certificación humana ni legal.
5. Las once páginas quedaron promovidas al manifiesto; la adquisición real aún debe volver a verificar pins/licencia y generar SHA-256, filtros de privacidad y particiones antes de crear ejemplos.

## Salvaguardas

- Actualización 2026-12-14: los diez capítulos bengalíes de বড়দিদি fueron resueltos por metadata-only (run 49232886533), revisados por IA y promovidos con sus pins exactos y licencia de transcripción CC BY-SA 4.0.
- Actualización 2026-12-14: la página tamil புதிய ஆத்திச்சூடி fue resuelta por metadata-only (run 49233432962), pageId 868 / revisionId 1965, licencia de transcripción CC BY-SA 4.0 como predeterminada de sitio y revisión IA de la obra subyacente; también fue promovida al manifiesto.
- Las once páginas siguen sin descarga de texto ni consumo de optimizador. La evidencia metadata-only no se contabiliza como corpus entrenado.
- No se han descargado textos ni se han creado ejemplos de entrenamiento.
- No se cuentan como cobertura externa ni como cobertura lingüística demostrada.
- No se infieren variantes regionales; ambos candidatos corresponden únicamente a `bn` y `ta`.
- La transcripción CC BY-SA u otra licencia no se presume: debe verificarse por página y respetarse separadamente de los derechos de la obra.

## Validación

Las metadata-only runs 49232886533 y 49233432962 resolvieron primero 14 y luego los cuatro candidatos restantes; hubo 0 discrepancias de licencia. Los diez capítulos bengalíes y la página tamil se promovieron individualmente al manifiesto tras revisar la obra y su licencia de transcripción. Quedan tres candidatos sin promover (árabe, español y hebreo). Las pruebas comprueban los once pins exactos, sus derechos separados y la exclusión de las páginas promovidas de la cola pendiente. Ninguna ejecución metadata-only descargó texto ni entrenó.
