# DATA-30 — candidatos de baja cobertura: indonesio, rumano y danés

**Fecha:** 15 de diciembre de 2026  
**Ámbito:** exclusivamente `2/`  
**Estado:** tres candidatos añadidos al catálogo de descubrimiento de metadatos. No descargados por esta tanda, no aprobados para entrenamiento y no contabilizados como cobertura adquirida.

## Candidatos añadidos

| Idioma | Obra / página candidata | Evidencia inicial | Reserva obligatoria |
|---|---|---|---|
| id | `Allah jang Palsoe`, página transcrita 7 de la edición de 1919 | Wikisource identifica autor Kwee Tek Hoay (1886–1951), edición y texto de la página | El texto es malayo vernáculo histórico con ortografía antigua; no equivale automáticamente a indonesio moderno. Confirmar revisión y licencia de transcripción. |
| ro | `O făclie de Paște`, Ion Luca Caragiale | Wikisource confirma obra original rumana y autor (1852–1912) | Las páginas consultadas muestran referencias bibliográficas con años distintos (1890, 1892 y 1899). Resolver edición/año y fijar revisión/licencia. |
| da | `Billedbog uden Billeder/1`, Hans Christian Andersen, edición de 1840 | Wikisource identifica texto danés, edición de Copenhague y estado PD; autor 1805–1875 | Confirmar revisión exacta y licencia de transcripción de esa página. |

## Evidencia consultada

- Indonesio: [página de índice y edición](https://id.wikisource.org/wiki/Indeks:Allah_jang_Palsoe_(1919).pdf), [página transcrita 7](https://id.wikisource.org/wiki/Halaman:Allah_jang_Palsoe_(1919).pdf/7), [autor y fechas](https://id.wikisource.org/wiki/Pengarang:Kwee_Tek_Hoay).
- Rumano: [obra candidata](https://ro.wikisource.org/wiki/O_f%C4%83clie_de_Pa%C8%99te), [autor y bibliografía](https://ro.wikisource.org/wiki/Ion_Luca_Caragiale), [página de categoría](https://ro.wikisource.org/wiki/Categorie:Lucr%C4%83ri_din_1890).
- Danés: [página transcrita](https://da.wikisource.org/wiki/Billedbog_uden_Billeder/1), edición de 1840 y aviso de dominio público en Wikisource.
- Derechos de la obra subyacente: [Ley brasileña 9.610/1998, artículo 41](https://www.planalto.gov.br/ccivil_03/leis/l9610.htm). El análisis de plazo de autor no sustituye la revisión de la edición ni de la licencia de transcripción.

## Controles de promoción

Los tres registros permanecen en `candidate-awaiting-pinned-page-metadata-and-final-ai-rights-review`. La promoción exige:
1. Resolver el pageId, revisionId y timestamp exactos mediante el endpoint de metadatos `/bare`.
2. Confirmar la licencia real de transcripción por página y mantenerla separada del derecho de la obra.
3. Resolver las reservas específicas descritas arriba; los casos dudosos permanecen en cuarentena.
4. Descargar texto solo después de revisión IA documentada y autorización explícita del manifiesto.
5. Preparar en staging privado, validar UTF-8/Unicode, contenido útil, integridad, duplicados y procedencia.
6. Verificar después el consumo real por optimizador; adquisición, preparación y consumo son métricas distintas.

## Resultado de esta tanda

- Catálogo: 1 → 4 candidatos pendientes.
- Idiomas ausentes con candidato de descubrimiento: id, ro, da.
- Obras descargadas por esta modificación: 0.
- Nuevos documentos consumidos por entrenamiento: 0.
- Nuevos tags validados: 0.
- Cobertura 30/97: sin cambios.

El próximo paso automatizable es ejecutar el descubrimiento de metadatos de los tres pins y mantener en cuarentena cualquier licencia inesperada, título distinto o evidencia bibliográfica contradictoria.
