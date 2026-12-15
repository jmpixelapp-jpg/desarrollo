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
