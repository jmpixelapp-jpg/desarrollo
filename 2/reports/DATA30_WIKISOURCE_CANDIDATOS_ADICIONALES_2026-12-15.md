# DATA-30 — ampliación y admisión de obras Wikisource

**Fecha:** 2026-12-15  
**Ámbito:** exclusivamente `2/`  
**Commit de descubrimiento:** `51d98892484c4f1e4873f9e71470bfe1fd542ac5`  
**Commit de manifiesto:** `406baa7376e019f007b8a86841ed5d34357a2976`

## Descubrimiento metadata-only completado

El workflow [DATA-148 #49533823844](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49533823844) terminó correctamente. Sus pruebas, descarga de metadatos, verificación de ausencia de texto y carga del artefacto finalizaron sin error.

- 5 candidatos resueltos en 5 idiomas.
- 5/5 con pageId y revisionId exactos.
- 0 discrepancias con la licencia de transcripción esperada.
- No se descargó texto y no se autorizó entrenamiento durante el descubrimiento.
- Artefacto metadata-only: [16877416751](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49533823844/artifacts/16877416751).

Pins descubiertos:
| Candidato | Idioma | pageId | revisionId | Licencia |
|---|---|---:|---:|---|
| bn-kopalkundala-1870 | bn | 830148 | 1971732 | CC-BY-SA-4.0 |
| fr-notre-dame-de-paris-1831 | fr | 6950 | 12888284 | CC-BY-SA-4.0 |
| it-pinocchio-1881 | it | 1907 | 3814252 | CC-BY-SA-3.0 |
| ur-bagh-o-bahar-1802 | ur | 474 | 2092 | CC-BY-SA-4.0 |
| ar-bukhala-1905 | ar | 2986 | 506357 | CC-BY-SA-4.0 |

## Revisión de derechos y cambios en el manifiesto

Se admitieron tres obras nuevas, con revisión asistida por IA de la obra subyacente, edición identificada, plazo patrimonial en Brasil y licencia independiente de la transcripción:

1. **Bengalí — কপালকুণ্ডলা (1870).** Bankim Chandra Chattopadhyay (1838–1894). La obra subyacente queda fuera del plazo patrimonial brasileño; la transcripción está fijada como CC BY-SA 4.0.
2. **Francés — Notre-Dame de Paris (edición textual de 1904).** Victor Hugo (1802–1885), con texto establecido por Paul Meurice (1818–1905). Ambos plazos patrimoniales ya expiraron en Brasil. La transcripción está fijada como CC BY-SA 4.0; cualquier paratexto de terceros no identificado debe excluirse o quedar en cuarentena.
3. **Italiano — Le avventure di Pinocchio (1881–1883).** Carlo Collodi (1826–1890). La obra subyacente es de dominio público en Brasil. La página declara CC BY-SA 3.0 y GFDL; se usa **CC BY-SA 3.0** como licencia de transcripción específica, sin sustituirla por el valor general del sitio. Las ilustraciones y demás activos no textuales quedan excluidos.

La regla aplicada es el artículo 41 de la Ley brasileña 9.610/1998: 70 años desde el 1 de enero siguiente al fallecimiento. El expediente registra explícitamente que la revisión fue asistida por IA, no una revisión humana independiente ni certificación jurídica.

La entrada italiana mantiene `declaredTranscriptionLicenseId=cc-by-sa-3.0`, `licenseEvidenceUrl` y `transcriptionLicenseOptions`; esto evita confundir la licencia específica de la página con el valor por defecto del wiki.

## Candidatos que permanecen fuera del manifiesto

- **Urdu — باغ و بہار:** la Bibliothèque nationale de France registra a Mir Amman como activo entre 1801 y 1806, pero no acredita un año de fallecimiento. Se trasladó a `heldCandidates`; no se afirma que muriera en 1806 y no se autoriza entrenamiento hasta obtener evidencia biográfica suficiente.
- **Árabe — البخلاء:** sigue pendiente de revisión final de la capa editorial y de la edición concreta. El autor clásico es de dominio público, pero eso no resuelve automáticamente los derechos de la edición/transcripción.

## Manifiesto actualizado y entrenamiento disparado

Se actualizó `2/data/source-corpus-intake/wikisource-ai-review-manifest-2026-12-08.json`:

- Versión: `2026-12-15-multilingual-wikisource-50-pages-39-works`.
- Páginas fijadas: 50 (antes 47).
- Obras independientes declaradas: 39 (antes 36).
- Se añadieron los tres registros con pageId, revisionId y licencias exactas.

La modificación activó [DATA-30 fresh Tatoeba CC0 neural training #49534162108](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49534162108). Al actualizar este informe, el run seguía **pending**, sin job asignado. Por tanto, los tres textos están autorizados y declarados en el manifiesto, pero todavía no se contabilizan como descargados, preparados ni consumidos por el optimizador.

## Próxima validación obligatoria

El entrenamiento debe completar la adquisición de las 50 páginas, validar texto y licencias, convertir el paquete neural, consumir muestras de Tatoeba/Wikisource/IndicCorpV2, y producir métricas held-out comparables. Solo los contadores del optimizador permiten contabilizar consumo efectivo.

## Ampliación adicional — candidato narrativo en urdu (15-12-2026)

Se incorporó **Fasana-e-Ajaib — آغاز داستان** como candidato de descubrimiento, corrigiendo la selección inicial que apuntaba a la página raíz, la cual contiene principalmente el índice de la obra.

- Página de obra: [فسانۂ عجائب](https://ur.wikisource.org/wiki/فسانۂ_عجائب), con árbol de capítulos.
- Página candidata exacta: [فسانۂ عجائب/آغاز داستان](https://ur.wikisource.org/wiki/فسانۂ_عجائب/آغاز_داستان).
- Descubrimiento metadata-only: [DATA-148 #49534846202](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49534846202).
- Pin exacto: **pageId 649 / revisionId 2567**.
- Licencia detectada: **CC-BY-SA-4.0**, coincidente con el valor predeterminado del wiki; no se presentó como una licencia específica verificada por página.
- El informe del workflow registró 2 candidatos en 2 idiomas (árabe y urdu), cero discrepancias de licencia, sourceTextDownloaded=false, sourceRevisionHtmlDownloaded=false y trainingAuthorized=false.
- Artefacto metadata-only actualizado: [16877912595](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49534846202/artifacts/16877912595), SHA-256 `82e221216e856bd8b3285c3627b531b7fe1a782dc15372e9717dd401d9e5fee2`. El mismo run confirmó también el candidato árabe `ar-bukhala-1905` (pageId 2986 / revisionId 506357), con CC-BY-SA-4.0 y revisión de derechos todavía pendiente.

### Exclusión editorial y decisión de derechos

La página raíz enlaza un paratexto separado فسانۂ عجائب/مقدمہ, firmado por سید محمد محمود رضوی مخمور اکبرآبادی y fechado el 7 de marzo de 1928. Ese paratexto **no se incorpora** al candidato. La página seleccionada آغاز داستان contiene el comienzo narrativo de la obra atribuido a Rajab Ali Beg Suroor.

El candidato permanece en hold-source-edition-and-author-date-review: la edición impresa exacta que originó esta transcripción no está demostrada y las fuentes bibliográficas consultadas no coinciden plenamente en la cronología biográfica. La cifra 1869 queda registrada como pista bibliográfica, no como certificación de dominio público. No se ha promovido al manifiesto ni descargado texto para entrenamiento.

### Pruebas de compatibilidad del paquete

Se actualizó 2/tests/build-wikisource-neural-training-package.test.mjs para que el caso de compatibilidad de la ruta heredada use la versión vigente 2026-12-15-multilingual-wikisource-50-pages-39-works, en lugar de la versión antigua de 47 páginas. El fallback del conversor continúa limitado a una única adquisición privada inequívoca.

### Estado del entrenamiento

La ejecución DATA-30 fresh Tatoeba CC0 neural training #49534734066 se mantiene **pending**, sin jobs asignados en la última consulta. No hay aún evidencia nueva de descarga de las 50 páginas, consumo por el optimizador ni métricas posteriores a esta ampliación.

