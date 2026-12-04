# Registro de corpus humano multilingüe de dominio público

**Área:** 3 / COMPRENSIÓN-30  
**Uso autorizado:** evaluación y desarrollo interno. No incorporar a productos ni redistribuir los textos sin una revisión separada de derechos.  
**Estado:** inventario inicial de fuentes localizado; todavía no es un corpus gold ni una validación lingüística aprobada.

## Fuente principal localizada

- **Repositorio:** [tideswellgroup/multilingual-classics-markdown](https://github.com/tideswellgroup/multilingual-classics-markdown)
- **Manifiesto:** [manifest.json](https://github.com/tideswellgroup/multilingual-classics-markdown/blob/main/manifest.json)
- **Calidad y defectos conocidos:** [QUALITY.md](https://github.com/tideswellgroup/multilingual-classics-markdown/blob/main/QUALITY.md)
- **Normas de contribución y procedencia:** [CONTRIBUTING.md](https://github.com/tideswellgroup/multilingual-classics-markdown/blob/main/CONTRIBUTING.md)
- **Licencia de la colección:** [CC0 1.0](https://github.com/tideswellgroup/multilingual-classics-markdown/blob/main/LICENSE)
- **Declaración del proyecto:** 144 obras, 53 lenguas, 66 locales, con procedencia por obra y licencia indicada en el manifiesto.
- **Fuentes originales usadas por la colección:** Project Gutenberg, Wikisource por idioma, Aozora Bunko, Project Ben-Yehuda, Ganjoor, Saga Database, Internet Archive y otras colecciones históricas.

El repositorio declara que el contenido de la colección se dedica a CC0 cuando corresponde, y que las obras incluidas son de dominio público en Estados Unidos. Eso no elimina la obligación de revisar la situación de cada obra y de su edición/transcripción en los territorios pertinentes. No asumir que el rótulo CC0 de la colección convierte automáticamente en CC0 una capa editorial de terceros.

## Cobertura frente a los 30 perfiles lingüísticos de COMPRENSIÓN-30

El cruce se calculó a partir de los 30 códigos de idioma declarados por el motor de señales narrativas y los locales del manifiesto externo. Los números son **obras candidatas inventariadas**, no obras ya importadas, leídas por hablantes ni aprobadas como gold.

| Código del motor | Locales coincidentes en el manifiesto | Obras candidatas |
|---|---|---:|
| en | en-AU, en-CA, en-GB, en-IE, en-IN, en-JM, en-NZ, en-US, en-ZA | 14 |
| zh | zh-Hans, zh-Hant | 8 |
| es | es-ES, es-MX | 7 |
| fr | fr-CA, fr-FR | 5 |
| de | de-AT, de-DE | 6 |
| ru | ru | 3 |
| ja | ja | 5 |
| pt | pt-BR, pt-PT | 6 |
| it | it | 3 |
| ar | ar | 3 |
| ko | ko | 4 |
| nl | nl | 2 |
| hi | hi | 3 |
| bn | bn | 3 |
| ur | ur | 3 |
| tr | tr | 1 |
| pl | pl | 3 |
| sv | sv | 2 |
| fa | fa | 3 |
| id | — | 0 |
| vi | vi | 3 |
| el | el | 1 |
| he | he | 3 |
| uk | uk | 3 |
| ro | — | 0 |
| cs | cs | 2 |
| th | th | 3 |
| da | — | 0 |
| no | no | 1 |
| ta | ta | 3 |

**Resultado de cobertura inicial:** 27/30 perfiles con al menos una obra candidata (90 %); 103 obras candidatas en esos perfiles. Faltan fuentes específicas para indonesio (id), rumano (ro) y danés (da). La cobertura se refiere a disponibilidad en el índice, no a suficiencia de muestras ni a validación.

## Política de admisión al corpus de evaluación

Cada obra debe tener un registro propio con: código de idioma, título, autor, fecha de publicación, URL directa, fuente de transcripción, edición utilizada, etiqueta de derechos, evidencia de dominio público/CC0 y huella SHA-256 del archivo descargado.

Admitir solo obras cuya obra original y cuya edición/transcripción estén suficientemente despejadas para el uso interno autorizado. Preferir texto nativo verificable y ediciones históricas; no aceptar traducciones modernas protegidas ni páginas que solo indiquen «gratis» o «acceso abierto».

Antes de convertir una obra en caso de evaluación:
1. Consultar su entrada exacta en `manifest.json` y la sección aplicable de `QUALITY.md`.
2. Excluir provisionalmente las entradas con `text_quality: noisy` o `alpha`, defectos abiertos relevantes, OCR no revisado o capas editoriales con licencia distinta no aprobada.
3. Excluir del subconjunto CC0 las capas identificadas como CC-BY u otras licencias. En particular, el manifiesto documenta una capa CC-BY 4.0 en Old Tibetan Chronicle; no tratarla como CC0.
4. Descargar desde la fuente primaria y conservar metadatos, versión/edición, URL y hash. No confiar únicamente en el repositorio agregador.
5. Comprobar idioma real, integridad Unicode, longitud, duplicados, estructura de párrafos y ausencia de residuos de OCR.
6. Etiquetar los fragmentos `human_authored_public_domain`; mantenerlos separados de `synthetic_test`.
7. Crear anotaciones gold solo con revisión humana competente. La procedencia humana del texto no significa que sus etiquetas semánticas ya estén validadas.

## Fuentes para cerrar los tres idiomas ausentes

- **Indonesio (id):** candidato localizado: [Hikayat Abdullah](https://id.wikisource.org/wiki/Hikayat_Abdullah), atribuido a Abdullah bin Abdul Kadir Munsyi y concluido a mediados de la década de 1840. La página visible requiere comprobar que el cuerpo descargable sea el texto primario íntegro y no una presentación editorial moderna; verificar además la etiqueta de derechos de la edición exacta. La [política de Wikisource Indonesia](https://id.wikisource.org/wiki/Bantuan:Domain_publik) distingue dominio público de licencia libre.
- **Rumano (ro):** candidato localizado: [Amintiri din copilărie](https://ro.wikisource.org/wiki/Amintiri_din_copil%C4%83rie), de Ion Creangă (fallecido en 1889), en [Wikisource rumano](https://ro.wikisource.org/). La política local indica como regla general vida del autor + 70 años; revisar la edición/transcripción y los países de publicación antes de admitirla.
- **Danés (da):** candidato localizado: [Et Juledigt](https://www.gutenberg.org/ebooks/60982), de H. C. Frederiksen (1840–1921). Project Gutenberg identifica el idioma como danés y declara dominio público en EE. UU.; la fecha de fallecimiento supera también el plazo ordinario de vida + 70 años. Aun así, revisar el aviso incluido en el archivo y la edición exacta.

## Limitaciones conocidas

- Los textos del catálogo son principalmente literatura histórica. No representan por sí solos conversación contemporánea, registros orales ni todos los dialectos.
- La fuente agregadora declara dominio público en Estados Unidos; eso no equivale a una opinión legal mundial ni a una garantía automática sobre cada transcripción.
- OCR, ortografía histórica y decisiones de edición pueden afectar la calidad. El ledger externo registra defectos específicos y debe consultarse obra por obra.
- No se debe declarar comprensión multilingüe validada por el mero hecho de haber descargado textos humanos. La validación exige anotaciones, revisión por idioma, métricas y resultados reproducibles.

## Trazabilidad de esta búsqueda

- Manifiesto externo consultado y analizado: 144 entradas / 66 locales.
- Licencia externa consultada: CC0 1.0 para la colección, con excepciones de capas editoriales descritas en su documentación.
- Fuentes de derechos consultadas: Project Gutenberg License/Terms, Standard Ebooks collections policy, Wikisource copyright policy y políticas locales de Wikisource para Indonesia y Rumania.
- Se localizaron candidatos concretos para los tres idiomas ausentes (id/ro/da); siguen pendientes de comprobación de texto primario, edición y etiqueta legal.
- Este documento registra fuentes y plan de admisión; no afirma que las 103 obras candidatas ya estén descargadas o aprobadas.
