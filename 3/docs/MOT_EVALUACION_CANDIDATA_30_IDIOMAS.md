# Evaluación de Multilingual Open Text (MOT) para adquisición 30 idiomas

**Fecha de revisión:** 2026-11-30  
**Responsable consumidor:** Área 3 — criterios de aceptación  
**Estado:** fuente candidata; no descargada, no incorporada y no admitida como corpus.  
**Objetivo:** identificar idiomas objetivo con documentos periodísticos originales potencialmente útiles y registrar límites antes de solicitar el paquete de evidencia a Área 1.

## 1. Evidencia primaria consultada

Palen-Michel, Chester; Kim, June; Lignos, Constantine. *Multilingual Open Text Release 1: Public Domain News in 44 Languages*, LREC 2022, pp. 2080–2089.  
- Artículo: https://aclanthology.org/2022.lrec-1.224.pdf
- Repositorio del corpus citado por el artículo: https://github.com/bltlab/mot/
- Fuente editorial: sitios de Voice of America (VOA), 51 sitios web lingüísticos.
- El artículo informa 2.837.679 artículos y 44 idiomas. Los datos de origen VOA se describen como dominio público en EE. UU.; la colección se declara CC BY 4.0. La publicación académica tiene una licencia distinta (CC BY-NC 4.0): no confundir la licencia del artículo con la de los datos.
- Cobertura temporal informada: 2001–2022.
- El conjunto conserva párrafos y metadatos de URL, autoría, fecha y sitio. Algunos campos de oraciones/tokens solo están presentes en subconjuntos de idiomas.

## 2. Idiomas objetivo con presencia documentada

Los conteos siguientes son el número de artículos por idioma que aparecen en la Tabla 1 del artículo de MOT. Son conteos publicados en el estudio, no un inventario descargado y verificado en esta revisión.

| Código objetivo | Idioma | Artículos MOT | Lectura inicial |
|---|---|---:|---|
| en | Inglés | 355.821 | Candidato; noticias VOA |
| zh | Chino mandarín | 297.587 | Candidato; el estudio etiqueta Mandarin, variante/script objetivo pendiente |
| es | Español | 110.428 | Candidato; variante regional pendiente |
| fr | Francés africano | 41.570 | Cobertura regional específica; no asumir fr-FR ni cobertura universal |
| de | Alemán | — | No aparece en MOT Release 1 |
| ru | Ruso | 104.817 | Candidato; variante pendiente |
| ja | Japonés | — | No aparece en MOT Release 1 |
| pt | Portugués africano | 41.620 | Cobertura regional específica; no asumir pt-BR/pt-PT |
| it | Italiano | — | No aparece en MOT Release 1 |
| ar | Árabe | — | No aparece en MOT Release 1 |
| ko | Coreano | 127.867 | Candidato; variante/script y registro pendientes |
| nl | Neerlandés | — | No aparece en MOT Release 1 |
| hi | Hindi | — | No aparece en MOT Release 1 |
| bn | Bengalí (Bangla) | 34.940 | Candidato; variante/script pendientes |
| ur | Urdu | 82.642 | Candidato; escritura/registro pendientes |
| tr | Turco | 102.560 | Candidato; variante pendiente |
| pl | Polaco | — | No aparece en MOT Release 1 |
| sv | Sueco | — | No aparece en MOT Release 1 |
| fa | Persa (Farsi) | 140.724 | Candidato; no equiparar automáticamente todas las variantes persas |
| id | Indonesio | 138.121 | Candidato; registros/variantes pendientes |
| vi | Vietnamita | 153.287 | Candidato; variante regional pendiente |
| el | Griego | 30.444 | Candidato; variante pendiente |
| he | Hebreo | — | No aparece en MOT Release 1 |
| uk | Ucraniano | 48.297 | Candidato; variante pendiente |
| ro | Rumano | — | No aparece en MOT Release 1 |
| cs | Checo | — | No aparece en MOT Release 1 |
| th | Tailandés | 24.732 | Candidato; segmentación y variante pendientes |
| da | Danés | — | No aparece en MOT Release 1 |
| no | Noruego | — | No aparece en MOT Release 1 |
| ta | Tamil | — | No aparece en MOT Release 1 |

**Resultado de cobertura documental:** 16/30 idiomas tienen presencia en la tabla de MOT; 14/30 no aparecen en esta versión. Esto mide únicamente presencia en la fuente, no adquisición, cobertura de variantes ni readiness.

## 3. Límites que impiden admitir MOT directamente

1. **Un solo editor/proveedor principal:** los datos descritos proceden de VOA. El umbral de Área 3 exige dos fuentes/titulares independientes; la colección por sí sola no lo cumple.
2. **Un género predominante:** noticias. No demuestra dos géneros/registros ni corpus literario.
3. **Variantes no equivalentes:** francés y portugués se describen como orientados principalmente a audiencias africanas. Chino aparece como mandarín, sin acreditar Hans y Hant. Los demás idiomas requieren adjudicación regional/escritural según el alcance del productor.
4. **Originalidad por documento:** el artículo identifica un campo `parallel_english_article` para artículos lao traducidos desde inglés y advierte que algunos títulos/textos pueden reflejar adaptación o traducción. Por tanto, cada documento debe revisarse individualmente; no inferir originalidad desde el idioma del sitio.
5. **Procedencia y derechos por registro:** la declaración general del estudio no reemplaza la comprobación de URL, autor, fecha, licencia/derechos y posibles materiales de terceros de cada documento.
6. **No es evidencia de extracción de Área 1:** los textos publicados por MOT ya fueron procesados por sus autores. No sustituyen el original recuperable ni el snapshot generado por el lector propio del proyecto.
7. **Calidad editorial:** es prensa, no literatura revisada ni gold lingüístico. No usar sus etiquetas automáticas como anotación gold.

## 4. Decisión por uso

| Uso propuesto | Decisión |
|---|---|
| Descubrimiento de posibles documentos VOA | Candidato |
| Corpus auxiliar de noticias por idioma | Candidato, sujeto a derechos y originalidad por registro |
| Corpus monolingüe de test certificado | No admitido aún |
| Cobertura de dos géneros y dos propietarios | No demostrado |
| Gold de idioma/variante/script | No; requiere dos revisores y adjudicación |
| Interpretación literaria o narrativa | Insuficiente por sí solo |
| Sustituir el intake propio de Área 1 | Prohibido |

## 5. Próximas acciones verificables

1. Solicitar al responsable de Área 1 un inventario documental de MOT por idioma, con identificador estable, URL fuente, autor, fecha, variante propuesta y referencia al original recuperable.
2. Comprobar por documento si el texto fue originalmente escrito en el idioma o traducido/adaptado; excluir los casos no acreditados del corpus monolingüe original.
3. Revisar los términos/licencia de datos, atribución, privacidad y derechos de terceros en cada registro antes de capturar.
4. Seleccionar como máximo tres documentos piloto por idioma candidato, sin asumir que el umbral se alcanza: verificar independencia documental, propietarios, géneros y variantes.
5. Entregar originales autorizados a Área 1 para extracción propia, digest SHA-256, snapshot y reporte de omisiones.
6. Enviar el DTO al evaluador de Área 3 readiness 0.5.0, con el mapa maestro de variantes declarado por el productor.
7. Mantener los 30 idiomas en estado no adquirido hasta completar revisión humana y verificación independiente.

## 6. Estado al cierre

- Idiomas con presencia publicada en MOT: **16/30**.
- Idiomas sin presencia en MOT Release 1: **14/30**.
- Documentos MOT descargados por este cambio: **0**.
- Documentos MOT autorizados/revisados por el proyecto: **0**.
- Corpus reales admitidos por Área 3: **0/30**.
- Idiomas candidate-ready certificados: **0/30**.
- Gold adjudicado y métricas lingüísticas reales: **no disponibles**.

La fuente aporta una ruta concreta de investigación, pero no cambia el estado de adquisición. No se rebajan los umbrales para convertir disponibilidad publicada en cobertura validada.
