# DATA-175 — fuente humana sueca: *Bannlyst* (primera edición 1918)

**Corte:** 4 de diciembre de 2026  
**Área:** 2 — corpus, adquisición, calidad y trazabilidad  
**Rama:** `data163-multiscript-bn-pl-20261204`  
**Estado:** registro privado añadido al allowlist; adquisición automatizada pendiente de CI.

## 1. Obra, autoría y edición

- **Obra:** *Bannlyst*, de Selma Lagerlöf.
- **Idioma original:** sueco (`sv`).
- **Primera edición:** Albert Bonniers förlag, Stockholm, 1918.
- **Fuente del registro técnico:** upstream Markdown fijado a `tideswellgroup/multilingual-classics-markdown@9b46e42725b2a7409d057eed93498682a3801099`, `books/sv/Selma Lagerlöf/Bannlyst.md`, con `source_url` a Project Gutenberg eBook 39147.
- **Huellas impresas preservadas por el archivo:** `Copyright. Albert Bonnier 1918.` y `ALB BONNIERS BOKTRYCKERI 1918`.

### Evidencia independiente

- [Litteraturbanken — Bannlyst, Albert Bonniers förlag, Stockholm 1918](https://litteraturbanken.se/f%C3%B6rfattare/Lagerl%C3%B6fS/titlar/Bannlyst/sida/355/etext?om-boken=): identifica la edición de 1918, explica el ejemplar base y declara que no conoce restricciones de copyright para esa edición; su propia e-text se publica bajo CC0.
- [Litteraturbanken — estudio de las ediciones e impresiones de Bannlyst](https://litteraturbanken.se/txt/lb12052399/lb12052399.pdf#page=77): su tabla editorial identifica la primera edición de 1918, separa impresiones posteriores y registra las fechas del proceso de impresión de la primera edición.
- [Bonnierförlagen — Bannlyst](https://www.albertbonniersforlag.se/bocker/198070/bannlyst/): identifica a Selma Lagerlöf (1858–1940), indica que la novela apareció por primera vez en 1918 y da el año de publicación de la obra.
- [Ley brasileña 9.610/1998, art. 41](https://www.planalto.gov.br/ccivil_03/leis/l9610.htm): plazo de vida del autor más 70 años, calculado desde el 1 de enero siguiente al fallecimiento.

## 2. Revisión de derechos y procedencia

Selma Lagerlöf falleció en 1940. Conforme al art. 41 de la Ley 9.610/1998 de Brasil, el plazo patrimonial terminó el 31 de diciembre de 2010 y la obra pasó al dominio público el 1 de enero de 2011. La primera edición de 1918 es anterior a 1929 y la evidencia bibliográfica identifica el sello editor y lugar.

La licencia CC0 de Litteraturbanken corresponde a su propia e-text, no se transfiere a terceros. En DATA-163 se usa la rendición Markdown del repositorio upstream, cuya licencia CC0 cubre los aportes que ese repositorio hace. La obra y la edición se revisan por separado. La revisión es una atestación de trabajo para pruebas privadas BR, no un dictamen jurídico ni autenticación criptográfica.

## 3. Control nuevo de evidencia impresa

La ficha upstream no aporta `source_note` ni `year_note`. Por ello, DATA-175 no acepta el registro a partir de la etiqueta genérica PD/CC0: añade `sourceTextIncludes` con dos fragmentos del pie/portada impresos en el propio archivo:
- `Copyright. Albert Bonnier 1918.`
- `ALB BONNIERS BOKTRYCKERI 1918`

DATA-163 ahora permite que la evidencia de edición provenga de una nota del manifiesto (`source_note` / `year_note`) o de varias frases exactas de la transcripción fijada. Cuando se usa la segunda modalidad, el adaptador verifica las frases contra los bytes del archivo fuente antes de extraer texto. Si falta cualquiera, bloquea la adquisición. Esta comprobación fija la presencia del imprint, no certifica por sí sola una lectura nativa ni fidelidad paleográfica completa.

## 4. Calidad y preparación

El archivo upstream empieza con la portada/título y la novela sueca. DATA-163 prepara Markdown a texto plano, preserva líneas y grafemas, valida escritura latina esperada y genera solo un informe agregado. La muestra se considera novela/prosa narrativa, no gold. No se hace revisión humana completa en esta tanda.

## 5. Aislamiento y pruebas

- Base/tag: solo `sv`; no se infiere Finland-Swedish ni variante regional.
- Fixture: oraciones sintéticas originales en sueco; las dos frases copiadas en fixture son solo datos bibliográficos del imprint, no pasajes literarios.
- Workflow: workspace efímero `data163-human-test-corpus-sv`, informe `data163-swedish-aggregate-report.json`, limpieza final.
- Validaciones: manifiesto fijado, frontmatter exacto, evidencia del imprint, CC0, SHA-256, escritura esperada, auditoría agregada y privacy guards.
- Exclusiones: DATA-30, producto, runtime, entrenamiento, gold, publicación y redistribución. Gates sin efecto.

## 6. Próximos pasos

1. Ejecutar build y suite DATA-163 (33 pruebas previstas: 31 anteriores + comprobación de evidencia impresa y adquisición sueca).
2. Revisar SHA-256, code points, warnings, cobertura, estructura y que ambas frases de imprenta estén presentes.
3. Confirmar informe agregado y limpieza del workspace sueco.
4. Revisar manualmente sueco y las señales mixtas anteriores; no etiquetar como gold por superar la adquisición.
5. Continuar con de/nl/el/he y buscar fuentes independientes para id/ro/da.

**Contabilidad:** once idiomas ya pasaron el workflow de adquisición; sueco está registrado pero pendiente de la siguiente CI y no se cuenta aún como adquirido.
