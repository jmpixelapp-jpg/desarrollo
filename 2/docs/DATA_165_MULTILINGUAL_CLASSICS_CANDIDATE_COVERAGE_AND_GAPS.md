> **ACLARACIÓN NORMATIVA DATA-189 / DATA-159 — 2026-12-06:** el resultado `languageFit=mixed` es una señal técnica preliminar, no una certificación lingüística. La evaluación de idioma/tag debe completarse mediante DATA-189 por IA, con confianza y abstención; no se exige revisión nativa humana. Esta ficha es un inventario de candidatos, no una adquisición autorizada por sí sola: cualquier descarga/uso futuro debe pasar revisión de derechos, licencia, términos, privacidad y procedencia por fuente/release conforme a DATA-159.

# DATA-165 — inventario multilingüe candidato y brechas de adquisición

**Fecha:** 4 de diciembre de 2026  
**Ámbito:** DATA-30 — 30 idiomas base / 97 tags  
**Tipo:** descubrimiento de fuentes y brechas; no constituye admisión de textos externos  
**Regla:** DATA-163 solo permite usar textos humanos PD/CC0 en staging privado para pruebas técnicas. No se mezclan con originales del proyecto, entrenamiento, gold, producto ni runtime.

## 1. Inventario localizado

Se encontró el repositorio público `tideswellgroup/multilingual-classics-markdown`, fijado para esta revisión al commit:

`9b46e42725b2a7409d057eed93498682a3801099`

Su manifiesto declara 144 archivos de obras y 66 locales. Al agrupar sus registros por los 30 idiomas base de Área 2, el manifiesto aporta candidatos en **27/30 familias de idioma**, con 97 registros agrupados en esas familias. No significa que los 97 tags BCP 47 del proyecto estén cubiertos ni que todos los textos estén aprobados para adquisición.

| Código base | Registros en el manifiesto agrupados por idioma | Estado en esta revisión |
|---|---:|---|
| ar | 3 | candidato; revisar edición/transcripción |
| bn | 3 | candidato; revisar edición/transcripción |
| cs | 2 | candidato; revisar edición/transcripción |
| de | 6 | candidato; separar de-DE/de-AT |
| el | 1 | candidato; revisar edición/transcripción |
| en | 14 | candidato; separar locales regionales |
| es | 7 | candidato; separar es-ES/es-MX |
| fa | 3 | candidato; verificar farsi/dari |
| fr | 5 | candidato; separar fr-FR/fr-CA |
| he | 3 | candidato; revisar edición/transcripción |
| hi | 3 | candidato; revisar edición/transcripción |
| it | 3 | candidato; revisar edición/transcripción |
| ja | 5 | candidato; revisar edición/transcripción |
| ko | 4 | candidato; comprobar la retirada/revisión de obras |
| nl | 2 | candidato; revisar edición/transcripción |
| no | 1 | candidato; confirmar nb/nob frente a nn/nno |
| pl | 3 | candidato; revisar edición/transcripción |
| pt | 6 | candidato; separar pt-PT/pt-BR |
| ru | 3 | candidato; revisar edición/transcripción |
| sv | 2 | candidato; revisar edición/transcripción |
| ta | 3 | candidato; revisar edición/transcripción |
| th | 3 | candidato; revisar edición/transcripción |
| tr | 1 | candidato; revisar edición/transcripción |
| uk | 3 | candidato; verificar base y edición |
| ur | 3 | candidato; revisar edición/transcripción |
| vi | 3 | candidato; revisar edición/transcripción |
| zh | 8 | candidato; separar zh-Hans/zh-Hant |
| id | 0 | falta fuente candidata aprobable |
| ro | 0 | falta fuente candidata aprobable |
| da | 0 | falta fuente candidata aprobable |

**Lectura correcta:** hay una pista bibliográfica para 27 familias de idioma. No hay una adquisición DATA-163 de 27 idiomas. El manifiesto utiliza locales propios del corpus, algunos no coinciden con el tag exacto del registro de Área 2 y no prueban variantes regionales. Cada obra necesita revisión separada.

## 2. Licencia y límites de la colección

El repositorio declara en `LICENSE-CONTENT.md` una dedicación CC0 1.0 para la selección, disposición, frontmatter, notas y rendiciones Markdown que aporta el propio repositorio. La misma licencia advierte que no puede abarcar derechos que sus responsables no posean; sus metadatos por obra declaran, en general, dominio público en Estados Unidos.

Por tanto:
- CC0 de la colección no reemplaza la revisión de derechos de la obra original, de la edición exacta ni de la transcripción.
- La declaración de dominio público estadounidense no demuestra por sí sola dominio público en Brasil u otra jurisdicción.
- Se deben excluir obras que tengan una capa editorial moderna, traducción, transcripción o aparato crítico con derechos separados no despejados.
- Se debe excluir cualquier obra con licencia CC BY, CC BY-SA u otra licencia que DATA-163 no haya autorizado expresamente para esta excepción.
- No ejecutar ni reactivar pipelines antiguos de Tatoeba, Common Voice, Wikisource-training o corpus externo. Este inventario es solo una cola de investigación.

En Brasil, la Ley 9.610/1998 establece en el artículo 41 el plazo patrimonial de 70 años contados desde el 1 de enero del año siguiente al fallecimiento; el artículo 42 dispone el cómputo desde el último coautor sobreviviente, y el artículo 43 regula obras anónimas o seudónimas desde la primera publicación. Esta referencia sirve para filtrar candidatos, no para producir una certificación jurídica automática. Revisar también ediciones, transcripciones y cualquier capa editorial por separado.

Referencia oficial: https://planalto.gov.br/ccivil_03/leis/l9610.htm

## 3. Fuentes candidatas para las tres familias ausentes

### Indonesio (id)

- Candidato localizado: `Student Hidjo`, de Marco Kartodikromo, serializado en 1918 y publicado en libro en 1919. El autor falleció en 1932.
- Referencias: https://id.wikisource.org/wiki/Pengarang:Marco_Kartodikromo y https://id.wikisource.org/wiki/Student_Hidjo
- Bloqueos: la fuente en línea es una transcripción comunitaria; no se reutiliza directamente mientras no se despeje por separado la licencia/autoría de esa transcripción. La obra se describe como escrita en malayo, precursor del indonesio moderno; hace falta revisión lingüística competente antes de asignarle el tag `id`.
- Alternativa en investigación: poemas de Chairil Anwar (fallecido en 1949; poemas fechados desde 1942/1943). La antología digital localizada deriva de una edición posterior y no se aprueba sin separar derechos de poema, edición, editor y transcripción.

### Rumano (ro)

- Candidato localizado: `Luceafărul`, de Mihai Eminescu, primera impresión de 1883; el autor falleció en 1889.
- Referencias: https://ro.wikisource.org/wiki/Luceaf%C4%83rul_%28Eminescu%29 y https://ro.wikisource.org/wiki/Autor:Mihai_Eminescu
- La ficha del autor en Wikisource declara dominio público mundial por haber transcurrido más de 100 años desde su fallecimiento. La página de texto sigue siendo una transcripción comunitaria; para DATA-163 hay que obtener una edición/escaneo PD y preparar una transcripción propia o aportar evidencia separada de derechos de la transcripción. No copiar la transcripción actual al staging.

### Danés (da)

- Candidato localizado: `Nye Eventyr og Historier II`, de Hans Christian Andersen, edición de Copenhague de 1871; Andersen falleció en 1875.
- Referencia: https://da.wikisource.org/wiki/Nye_Eventyr_og_Historier_II
- La página indica que la obra no está protegida en Dinamarca por la fecha de fallecimiento del autor y que la edición es anterior a 1931 en Estados Unidos. La transcripción comunitaria requiere revisión separada; priorizar el escaneo del volumen de 1871 y una transcripción independiente.

Estos tres candidatos no se contabilizan como adquiridos, no han sido descargados y no cambian la cobertura auditada.

## 4. Resultado técnico real DATA-163

Workflow de GitHub Actions: [47303806665](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47303806665), resultado **success**.

- 1 obra humana CC0 obtenida desde Tamil Wikisource.
- 1 documento distinto, familia literaria, tag exacto `ta`.
- 90.253 puntos de código procesados; 90.253 unidades de texto informadas por el observador.
- 1 documento completo técnicamente y 0 parciales; 33 advertencias y 0 omisiones.
- La comprobación de idioma indicó `mixed`, no `consistent`. Por tanto, la extracción técnica pasó, pero la homogeneidad lingüística requiere evaluación IA DATA-189 con confianza/abstención y no debe afirmarse como validada.
- SHA-256 y evidencia CC0 comprobados en el proceso. El informe agregado no expone texto, autor, título, URLs, hashes ni rutas privadas.
- El workspace temporal del runner fue eliminado al terminar el workflow.

El resultado demuestra que el recorrido privado funciona con una obra Tamil CC0. No demuestra suficiencia narrativa, naturalidad nativa, cobertura de los otros 29 idiomas o calidad de las 97 variantes.

## 5. Siguientes pasos bloqueantes

1. Ampliar el catálogo de fuentes verificadas por obra, priorizando los 29 idiomas sin una muestra DATA-163 ejecutada.
2. Para cada candidato, comprobar obra, autoría, año, edición, transcripción/OCR, jurisdicción, licencia exacta, idioma original y tag BCP 47.
3. Cuando una transcripción de Wikisource u otra comunidad tenga licencia incompatible, usar el escaneo de la edición PD y hacer transcripción propia; no copiar el texto de la transcripción comunitaria.
4. Rechazar automáticamente candidatos sin evidencia suficiente o con mismatch de idioma/escritura; registrar el motivo de rechazo sin guardar su texto.
5. Repetir extracción y auditoría por idioma, registrar advertencias por escritura y someter cada caso `mixed` a revisión lingüística.
6. Mantener los textos externos en `2/.private-human-test-corpus/` y excluirlos de DATA-30, G-DATA-30, G-EXTRACT-30, entrenamiento, gold, runtime y producto.

**Estado de puertas:** G-DATA-30 = 0/30 y G-EXTRACT-30 = 0/30; COMPRENSIÓN-30 continúa bloqueada. DATA-163 es una prueba auxiliar privada y no aumenta esas cifras.
