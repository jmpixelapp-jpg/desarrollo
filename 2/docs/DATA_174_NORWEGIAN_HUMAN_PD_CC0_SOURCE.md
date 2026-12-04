# DATA-174 — fuente humana noruega: *Markens grøde* (1917)

**Corte:** 4 de diciembre de 2026  
**Área:** 2 — corpus, adquisición, calidad y trazabilidad  
**Rama:** `data163-multiscript-bn-pl-20261204`  
**Estado:** registro revisado y añadido al allowlist; adquisición real pendiente de workflow.

## Obra y edición

- Título: *Markens grøde*.
- Autor: Knut Hamsun (1859–1952).
- Idioma original: noruego (`no`); no es una traducción danesa.
- Primera edición: Kristiania y København, Gyldendalske Boghandel, 1917; First and Second Parts, 278 + 229 páginas; ambas portadas reproducen «14. Tusinde».
- Alcance: ambas partes, 31 capítulos (19 en Første del y 12 en Anden del).

### Evidencia de edición y autoría

- [Project Gutenberg — eBook 43724, portada y texto de Første del](https://www.gutenberg.org/files/43724/43724-h/43724-h.htm): muestra la portada noruega, autor, «14. TUSINDE», Gyldendalske Boghandel, Kristiania og København, MDCCCCXVII y copyright 1917.
- [Danish Literary Catalogue](https://danskforfatterleksikon.dk/1850tit/0081/sknr81329.htm): registra la obra como novela noruega de 1917 y la edición de Gyldendalske Boghandel en dos partes.
- [Litteraturnet — primera edición de 1917](https://litteraturnet.dk/vaerk/growth-of-the-soil/): diferencia la edición original noruega de la traducción inglesa de 1921.
- [Knut Hamsun — biografía y cronología](https://www.hamsun.dk/the-history-of-hamsun/): registra fallecimiento el 19 de febrero de 1952.
- [Ley 9.610/1998, art. 41 — Brasil](https://www.planalto.gov.br/ccivil_03/leis/l9610.htm): plazo de 70 años desde el 1 de enero siguiente al fallecimiento.

## Revisión de derechos

El autor falleció en 1952. Aplicando el plazo BR de vida más 70 años, el plazo patrimonial terminó el 31-12-2022 y la obra pasó al dominio público el 01-01-2023. La obra y edición 1917 se revisan por separado; la licencia CC0 upstream cubre su selección, metadatos, notas y rendición Markdown, no sustituye esa comprobación.

La ficha es una revisión para pruebas privadas en BR, no un dictamen jurídico ni autenticación criptográfica.

## Calidad y preparación

La nota upstream declara que el archivo contiene las dos partes y los 31 capítulos. El conversor verifica los recuentos 19/12 y rechaza una entrada incompleta.

Se conservan la ortografía de la edición de 1917, los saltos de línea y 181 espacios no separables (NBSP). Estos pueden afectar tokenización; la prueba debe medirlos, no borrarlos. Se omiten como aparato los encabezados/pies Gutenberg, nota de codificación, bloques de portada y listas `Trykkfeil` de ambos volúmenes. La nota upstream afirma que no se cambió ninguna palabra.

El test de adquisición no certifica revisión nativa ni calidad gold.

## Prueba privada y aceptación

- Base/tag: solo `no`; no se infiere Nynorsk ni variante regional.
- Fixture: frases sintéticas originales en noruego, sin copiar pasajes.
- Workflow: workspace efímero, informe agregado sin texto fuente y limpieza final.
- Validaciones: manifiesto/frontmatter exactos, derechos, SHA-256, escritura esperada, auditoría de texto completo, métricas NBSP y privacidad.
- Exclusión: DATA-30, producto, entrenamiento, runtime, gold y distribución. Sin efecto en `G-DATA-30`, `G-EXTRACT-30` o `COMPRENSIÓN-30`.

## Próximos pasos

1. Ejecutar build y suite DATA-163 (31 pruebas previstas).
2. Adquirir el noruego en workspace privado y revisar hash, code points, warnings, conteos y NBSP.
3. Confirmar informe agregado y eliminación del workspace.
4. Buscar fuentes alemanas, neerlandesas, suecas, griegas y hebreas con edición identificada.
5. Localizar fuentes independientes para indonesio, rumano y danés.

**Contabilidad:** diez idiomas ya adquiridos por CI; noruego está autorizado y registrado, pero sigue pendiente de ejecución.
