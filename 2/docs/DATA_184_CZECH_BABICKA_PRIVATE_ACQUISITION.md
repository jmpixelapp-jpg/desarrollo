# DATA-184 — adquisición privada checa: Babička, edición de 1924

**Fecha de revisión e implementación:** 4 de diciembre de 2026  
**Área:** 2 — DATA-30 / DATA-163  
**Estado de código:** catálogo, fixture y workflows integrados en la rama v7 basada en el `main` más reciente. La adquisición DATA-163 inicial está confirmada en CI #47460633519; la revalidación completa de v3 queda pendiente.  
**Uso autorizado en este flujo:** pruebas técnicas privadas de adquisición y extracción, únicamente.

## 1. Fuente concreta

- Obra: *Babička*.
- Autora: Božena Němcová (1820–1862).
- Primera publicación declarada: 1855.
- Edición identificada por la fuente: séptima edición, Česká grafická unie, Praga, 1924.
- Idioma y tag probado: checo base `cs`; no se declara ninguna variante regional.
- Archivo upstream: `books/cs/Božena Němcová/Babička.md`.
- Repositorio y revisión fijada: `tideswellgroup/multilingual-classics-markdown`, commit `9b46e42725b2a7409d057eed93498682a3801099`.
- La colección declara CC0 1.0 para la curation, metadatos, rendition Markdown y notas que aporta; su licencia advierte que no pretende dedicar derechos que no posee. La obra, edición y transcripción se mantienen como capas independientes.

## 2. Revisión de derechos por capas

**Obra subyacente.** El registro de autoridad de la Biblioteca del Memorial de Literatura Nacional identifica a Božena Němcová como autora y registra su vida en 1820–1862. Para Brasil, la regla del art. 41 de la Lei 9.610/1998 calcula el plazo patrimonial como vida más 70 años desde el 1 de enero siguiente al fallecimiento: el plazo terminó el 31-12-1932 y el dominio público comenzó el 01-01-1933. El registro de la entidad cultural checa también vincula *Babička* con la autora.

**Edición.** La página checa de Wikisource identifica de forma expresa la fuente bibliográfica: *Babička*, 7. vydání, Praha, Česká grafická unie, 1924, y atribuye el texto a Božena Němcová. La ley checa de derechos de autor consultada establece como regla general vida del autor más 70 años. La fuente no identifica un autor editorial adicional para esta transcripción; si una revisión posterior detecta contribuciones protegibles separadas, se deberá suspender la muestra y revisar esa capa.

**Transcripción/rendition.** El repositorio fijado declara CC0 1.0 para la rendition Markdown que aporta. La descarga se permite en este pipeline solo si el archivo de licencia fijado contiene la evidencia CC0 esperada y el manifiesto conserva el registro exacto de la obra. La página Wikisource original no se convierte por sí misma en prueba de CC0 de la transcripción: se depende de la declaración CC0 de la colección fijada, además de la revisión de la obra y edición.

Esta es una revisión documental del proyecto, no un dictamen jurídico. El uso queda limitado por DATA-163 a staging privado de pruebas técnicas.

## 3. Calidad y tratamiento

La nota del manifiesto upstream describe una transcripción corregida/proofread de Wikisource, basada en la edición de 1924. No publica puntuación de exactitud por línea. DATA-30 todavía no ha cotejado integralmente el texto contra el facsímil ni ha realizado revisión por especialista nativo acreditado. Por tanto:

- conservar el archivo fuente sin modificar;
- normalizar solo CRLF/CR y formato Markdown mediante el adaptador ya existente;
- guardar texto y manifiesto únicamente en `2/.private-human-test-corpus/` o en el workspace efímero de CI;
- verificar bytes y SHA-256 sobre el texto preparado;
- observar idioma/escritura, unidades, grafemas, estructura y advertencias;
- no declarar gold, benchmark semántico, entrenamiento o contenido de producto.

## 4. Implementación

1. Se añade `cs-babicka-1924-pd-cc0` al allowlist `verified-github-source-catalog.json`, con commit, rutas, locale, idioma original, años, evidencia de derechos y expectativas exactas de frontmatter.
2. Se reutiliza el adaptador ya fijado a ese repositorio/commit. No se introduce descarga arbitraria ni se relaja la validación CC0.
3. Se amplía la prueba de integración del adaptador con fixture aislado para checo, preservación Unicode, frontmatter y salida solo agregada.
4. Se incorpora un job condicional al workflow DATA-163; el texto se descarga en runner temporal y la limpieza se ejecuta incluso si el job falla.
5. La aceptación de adquisición se actualizará únicamente después de observar un run de GitHub Actions en estado `success`.

## 5. Evidencia externa consultada

- Wikisource checo, ficha de *Babička* y edición 1924: https://cs.wikisource.org/wiki/Babi%C4%8Dka
- Biblioteca del Memorial de Literatura Nacional, autoridad de Božena Němcová (1820–1862): https://arl.pamatniknarodnihopisemnictvi.cz/arl-pnp/en/detail-pnp_us_auth-0000416-Nemcova-Bozena-18201862/
- Česká národní banka, ficha biográfica y referencia a *Babička*: https://www.cnb.cz/cs/bankovky-a-mince/bankovky/bozena-nemcova/
- Ley checa No. 121/2000 Coll., sección 27, traducción del Ministerio de Cultura: https://mk.gov.cz/doc/cms_library/czech-republics-copyright-act-no-121_2000-as-amended_last-no-218_2025unofficial-010725_corr160226-21322.pdf
- Ley brasileña No. 9.610/1998: https://www.planalto.gov.br/ccivil_03/leis/l9610.htm
- Dedicación CC0 de la colección fijada: https://github.com/tideswellgroup/multilingual-classics-markdown/blob/9b46e42725b2a7409d057eed93498682a3801099/LICENSE-CONTENT.md

## 6. Validación pendiente y siguientes pasos

- [ ] Abrir PR #346 desde la rama v7 y comprobar las suites completas de integración.
- [x] Confirmar descarga HTTP, revisión fijada, manifiesto, licencia CC0, extracción, SHA-256, auditoría y limpieza del staging.
- [x] Registrar métricas reales y advertencias agregadas del observador, sin reinterpretarlas como aprobación nativa.
- [ ] Triage humano nativo de las 52 advertencias, priorizando perfil, dirección, grafemas, superficie y estructura.
- [ ] Continuar con otras fuentes de los idiomas base que siguen sin muestras técnicas aprobadas.
- [ ] Mantener separados los smoke tests privados de cualquier gate de originales humanos DATA-30: no hay admisión ni cobertura gold por el hecho de ejecutar estas pruebas.


## 7. Resultado real de DATA-163 — workflow #47460633519 (4 de diciembre de 2026, hora de Brasil)

**Resultado del workflow: SUCCESS.** Ejecución asociada al commit `ab84280a8a8197702e7145e791afbbc76162aeb2`.

| Control | Resultado |
|---|---:|
| Descarga desde commit/fuente fijada | correcta |
| Coincidencia de manifiesto y frontmatter | correcta |
| Evidencia CC0 declarada por la colección fijada | coincidente |
| SHA-256 de fuente/preparado | verificado |
| Auditoría DATA-163 | `passed` |
| Bytes del texto UTF-8 preparado | 477.114 |
| Puntos de código observados | 424.530 |
| Unidades de texto procesadas | 424.530 |
| Documentos completos | 1 |
| Documentos parciales | 0 |
| Omisiones | 0 |
| Fragmentos de observación | 2 |
| Fronteras entre fragmentos | 1 |
| Advertencias | 52 |
| Limpieza del staging privado | SUCCESS |

**Advertencias conservadas:** 2 límites heurísticos de dirección; 2 límites de perfil lingüístico; 2 límites de punto/unidad frente a palabra; 2 límites de observación de escritura; 44 advertencias de otras capas. Por capa: grafemas 6, secuencias numéricas 8, puntuación 6, límites de cita 8, estructura 8, superficie 8 y unidades de texto 8; marcas ortográficas índicas y RTL, 0.

### Interpretación restringida

- Esta ejecución representa **un documento y un tag base checo `cs`**. El tag regional `cs-CZ` quedó en cero; no se infirió.
- `coverageStatus=incomplete`; en esta ejecución se representó 1/30 idiomas base y 1/97 tags del catálogo.
- La auditoría técnica no es revisión de especialista nativo, cotejo integral con facsímil, gold ni evaluación semántica.
- La garantía de derechos queda como revisión documental por recurso, declarada y no autenticada criptográficamente; no es dictamen jurídico.
- El reporte CI no contiene el texto, título, autor, URLs de fuente, IDs, hashes ni rutas privadas.
- Los textos quedaron en staging efímero y se eliminaron: no se incorporan al corpus author-owned, entrenamiento, gold, runtime, producto o redistribución. DATA-30/G-DATA-30/G-EXTRACT-30 no cambian; COMPRENSIÓN-30 sigue bloqueada.

**Evidencia:** [workflow DATA-163 #47460633519](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47460633519).


## 8. Revalidación pendiente de la rama v7

La ejecución #47460633519 validó la descarga y auditoría del texto checo en la primera rama de implementación. La rama v7 traslada el cambio a la base actual de `main`, incorpora la corrección del guard transversal y preserva los últimos cambios de bitácora/catálogos. Debe repetirse DATA-163 y la integración 2→3 en v3; la evidencia de #47460633519 no se presenta como validación de este nuevo commit.


## 10. Revalidación en rama v7

La rama v7 se creó desde el `main` más reciente y conserva los commits paralelos de RUNTIME-30. La ejecución #47463435512 confirma la muestra en v5, no el SHA v6. Repetir DATA-163 y Área 2→3 en v6 antes de declarar la transferencia validada.
