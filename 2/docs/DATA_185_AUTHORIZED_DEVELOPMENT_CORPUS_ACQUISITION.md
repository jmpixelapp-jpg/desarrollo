# DATA-185 — adquisición licenciada para desarrollo lingüístico real

**Fecha:** 4 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Estado:** catálogo, adaptador, auditoría y pruebas implementados en rama; CI pendiente. La adquisición real se ejecuta en CI solo después de integrar en `main`, y de forma local con el comando documentado.  
**Autorización:** DATA-159, autorización expresa del propietario para usar materiales lingüísticos externos en el desarrollo, sujeta a los derechos de cada recurso.

## 1. Propósito y separación

DATA-185 crea una ruta distinta de DATA-163. DATA-163 sigue siendo exclusivamente test-only. DATA-185 obtiene material humano real externo con PD/CC0 comprobados para el desarrollo de componentes de Área 2: adquisición, Unicode, escritura, segmentación, extracción y diagnóstico de calidad.

El uso aprobado por este primer catálogo es `internal-component-development`. No habilita entrenamiento, fine-tuning, gold, runtime, producto ni redistribución. Los textos se almacenan localmente en `2/.private-development-corpus/`, ignorado por Git. No se suben textos, OCR, transcripciones ni hashes individuales al repositorio.

## 2. Fuentes habilitadas inicialmente

El allowlist contiene cinco registros de la colección `tideswellgroup/multilingual-classics-markdown`, todos fijados al commit `9b46e42725b2a7409d057eed93498682a3801099`. La ficha DATA-163/171/173 aporta la revisión de obra, edición, contribuciones y transcripción; DATA-185 autoriza expresamente el ámbito de desarrollo conforme a DATA-159.

| Idioma base | Obra / edición identificada | Riesgo de calidad conocido |
|---|---|---|
| es | *Tomóchic*, obra de 1893, edición de 1911 | OCR ruidoso; revisión de idioma dio `mixed` en pruebas previas |
| en | *Leaves of Grass*, primera edición de 1855 | Transcripción escaneada; no adjudicada como gold |
| fr | *Candide*, edición Beuchot de 1829 | Incluye prólogo/notas editoriales; contribución de Beuchot revisada por separado |
| pt | *Memorias Póstumas de Brás Cubas*, 1881 | Cambios estructurales de encabezados documentados |
| it | *I Canti*, edición Hoepli de 1920 | OCR con corrección conocida y notas de edición; Scherillo revisado como contribuyente |

La revisión de derechos se hace sobre Brasil, con la regla de vida + 70 años de la Lei 9.610/1998 art. 41, y comprueba obra, edición y transcripción CC0 por separado. El permiso del propietario no sustituye esas comprobaciones. La dedicación CC0 de la colección se aplica a su propia rendición Markdown; no se extiende por inferencia a la obra subyacente.

**Cobertura inicial real:** 5/30 idiomas base y 5/97 tags base. Los locales upstream `es-MX`, `en-US`, `fr-FR` y `pt-BR` no prueban ni acreditan los tags regionales del proyecto. Ninguna variante regional se infiere.

## 3. Implementación

- Catálogo cerrado: `data/development-corpus/verified-development-source-catalog.json`.
- Adquisidor/auditor: `scripts/acquire-authorized-development-corpus.mjs`.
- Pruebas: `tests/authorized-development-corpus.test.mjs`.
- Workspace ignorado: `.private-development-corpus/`.
- Comandos npm: `acquire:authorized-development-corpus` y `audit:authorized-development-corpus`.

El adaptador valida el ID del catálogo, repositorio y commit, ruta segura, idioma original/tag base, identidad bibliográfica, manifiesto upstream, frontmatter, evidencia CC0, revisión de derechos BR y contribuyentes adicionales. Fija las descargas a `raw.githubusercontent.com` y verifica que no se redirijan fuera de la ruta/commit aprobados. Calcula SHA-256 y bytes sobre el texto UTF-8 preparado.

La preparación del Markdown elimina frontmatter y markup limitado; no moderniza la ortografía ni traduce el cuerpo. Antes de guardar se exige un mínimo de 10.000 puntos de código y evidencia de la escritura esperada para el idioma. El archivo y el manifiesto privado se crean con permisos restrictivos y sin sobrescribir datos existentes.

Después de guardar, el mismo flujo reabre el archivo, verifica byteLength y SHA-256, segmenta por límites de grafema cuando supera 250.000 puntos y ejecuta `observeNarrativeSourceSurface` sobre todos los segmentos. El resumen registra puntos, unidades, chunks, estado `complete`, `languageFit`, advertencias, omisiones y conteos de escritura; no imprime el texto ni notas editoriales con fragmentos.

## 4. Uso local

Adquisición de las cinco fuentes fijadas en un workspace nuevo:

```bash
npm --prefix 2 run acquire:authorized-development-corpus -- --sources all
```

Para elegir fuentes concretas:

```bash
npm --prefix 2 run acquire:authorized-development-corpus -- --sources en-leaves-grass-1855-pd-cc0,fr-candide-beuchot-1829-pd-cc0
```

Auditar un workspace que ya existe, sin volver a descargar:

```bash
npm --prefix 2 run audit:authorized-development-corpus
```

El workspace predeterminado es `2/.private-development-corpus/`. Una adquisición no sobrescribe un workspace ocupado; para una nueva tanda se debe usar una ruta nueva o mover/eliminar conscientemente el workspace privado anterior. No subirlo a Git.

## 5. Resultados esperados y límites

Una adquisición correcta demuestra que una obra de la lista se descargó de un commit fijado, se guardó con trazabilidad, pasó la verificación de bytes y fue procesada por el observador. No demuestra calidad semántica, corrección narrativa, naturalidad nativa o cobertura de variante. Los textos mantienen su identidad de origen externo y no se convierten en escritos originales propios ni en gold.

Los cinco idiomas son un primer lote de desarrollo, no la finalización de DATA-30. El inventario candidato externo de 27 familias sigue siendo solo una cola de descubrimiento: cada candidato necesita revisión propia de obra, edición, traducción/transcripción, licencia, idioma original y finalidad. Los idiomas id, ro y da aún no tienen un registro aprobado en este lote.

## 6. Próximos pasos obligatorios

1. Ejecutar la suite y la CI de DATA-185; corregir cualquier regresión.
2. Ejecutar las cinco adquisiciones reales de CI tras integrar, inspeccionar los agregados `languageFit`, advertencias y omisiones por fuente.
3. Conservar los cinco documentos en el workspace local privado para trabajo continuado; no confundir el staging efímero de CI con persistencia local.
4. Investigar primero los informes `mixed` y OCR ruidoso; no declarar calidad nativa por un `complete` técnico.
5. Aprobar obras nuevas de otros idiomas, una a una, y ampliar el catálogo solo con evidencias por capa. Priorizar id, ro y da como idiomas actualmente sin candidato aprobado.
6. Diseñar una futura capa de atribución/ShareAlike para recursos CC BY y CC BY-SA; este adaptador actual solo admite el subconjunto PD/PD/CC0.
7. Mantener G-DATA-30 y G-EXTRACT-30 sin cambios hasta cumplir sus contratos de originalidad, revisión y tags exactos; no desbloquear COMPRENSIÓN-30 por corpus externo.

## 7. Workflow de validación

El workflow DATA-185 ejecuta pruebas sintéticas en PR. Solo al integrarse en `main` ejecuta la adquisición real de las cinco fuentes en un runner efímero, publica únicamente agregados y elimina el staging al finalizar. La persistencia para desarrollo continuo se realiza en el workspace local privado del usuario.
