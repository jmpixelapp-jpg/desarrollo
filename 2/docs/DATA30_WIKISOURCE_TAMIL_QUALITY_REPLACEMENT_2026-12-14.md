# DATA-30 — reemplazo de la página tamil insuficiente

**Fecha:** 2026-12-14  
**Ámbito:** exclusivamente `2/`  
**Manifiesto conservado:** `2026-12-14-multilingual-wikisource-47-pages-30-languages-36-works`

## Motivo

El run [49234708249](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49234708249) descargó y preparó Tatoeba CC0 (86.970 documentos en 20 idiomas), pero la adquisición Wikisource sufrió respuestas HTTP 429 y la página tamil `புதிய ஆத்திச்சூடி` (pageId 868 / revisionId 1965) quedó por debajo del mínimo de 120 puntos de código útiles. Se registra en `wikisource-multilingual-candidate-catalog-2026-12-08.json` como `hold-insufficient-useful-text`, sin convertir el problema de calidad en rechazo de licencia.

## Reemplazo controlado

El slot tamil se sustituye por `பட்டினி உபதேசம்`, atribuido en la página exacta a Subramania Bharati. La información pública de Wikisource identifica pageId 538361, idioma tamil y longitud 462 puntos de código; la revisión vigente es revisionId 1641350. El workflow debe volver a consultar y validar todos los pins y la licencia antes de descargar.

La Press Information Bureau del Gobierno de India documenta a Bharati como nacido el 11-12-1882 y fallecido el 11-09-1921. Conforme al art. 41 de la Ley brasileña 9.610/1998, la obra subyacente es de dominio público en Brasil desde el 01-01-1992. La transcripción Wikisource se mantiene separadamente como CC BY-SA 4.0; se preservan atribución y compartir-igual. Solo se extrae el poema atribuido a Bharati; deben excluirse introducciones, anotaciones y demás material editorial independiente de la antología. La revisión es asistida por IA, no revisión humana independiente ni certificación jurídica.

Fuentes: [poema exacto](https://ta.wikisource.org/wiki/மகாகவி_பாரதியார்/பட்டினி_உபதேசம்), [información de página](https://ta.wikisource.org/w/index.php?action=info&title=மகாகவி_பாரதியார்/பட்டினி_உபதேசம்), [historial](https://ta.wikisource.org/w/index.php?action=history&title=மகாகவி_பாரதியார்/பட்டினி_உபதேசம்), [biografía del Gobierno de India](https://www.pib.gov.in/newsite/printrelease.aspx?lang=2&reg=3&relid=148927), [Ley 9.610/1998](https://www.planalto.gov.br/ccivil_03/leis/l9610.htm).

## Límite de contabilización

El manifiesto sigue con 47 páginas, 30 idiomas y 36 obras. La sustitución no se contabiliza como texto descargado, preparado, documento de entrenamiento ni muestra del optimizador hasta superar el siguiente workflow completo, sus controles de integridad, deduplicación, separación train-only y evaluación independiente.
