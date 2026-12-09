# DATA-206 — ampliar adquisición narrativa con capítulos árabe, turco e indonesio de dominio público

**Fecha:** 8 de diciembre de 2026  
**Área:** 2 — DATA-30 / pipeline COMPRENSIÓN-30  
**Rama:** `data30/wikisource-turkish-intake-20261208`  
**Estado:** manifiestos, workflow y prueba añadidos; ejecución de adquisición/entrenamiento y CI pendientes.
**Snapshot:** `2026-12-08-multilingual-wikisource-36-pages-30-languages-34-works`.

## Objetivo y brecha

El snapshot anterior de Wikisource incluía 29 páginas/27 idiomas base. El registro de cobertura mostraba ausentes `ar`, `tr` e `id`. DATA-206 añade una obra turca histórica y un capítulo indonesio, ambos con pin de revisión y capas de derechos separadas, sin inventar variantes regionales.

## Fuente y pin exacto

- Obra: *Aşk-ı Memnu*, Halid Ziya Uşaklıgil.
- Unidad de adquisición: `Aşk-ı Memnu/Bölüm 1` (capítulo 1).
- Wikisource: https://tr.wikisource.org/wiki/A%C5%9Fk-%C4%B1_Memnu/B%C3%B6l%C3%BCm_1
- Page ID: `18592`.
- Revision ID: `152077`.
- Idioma/edición declarados por la fuente: `tr`.
- La página de información identifica 62.195 bytes, y su revisión vigente visible es del 17-08-2022.
- La página del capítulo declara la capa de transcripción CC BY-SA; se conserva como licencia separada de la obra subyacente.

## Revisión de derechos y alcance lingüístico

La página principal identifica la edición de 1900 y la autoría; la ficha biográfica de Wikisource identifica al autor como 1866–1945. Conforme al artículo 41 de la Ley brasileña 9.610/1998, el plazo patrimonial de 70 años terminó el 31-12-2015; la obra subyacente se considera de dominio público en Brasil desde el 01-01-2016.

La revisión queda registrada como `assistant-ai-evidence-review`, con confianza alta y jurisdicción Brasil. No es revisión humana independiente ni certificación jurídica. La capa de transcripción CC BY-SA 4.0 se mantiene, con atribución y compartir-igual; no se reduce a dominio público por la situación de la obra.

**Limitación lingüística explícita:** el capítulo es turco histórico/otomano en transcripción latina. Se registra bajo el tag de fuente `tr` porque así lo declara la edición, pero no debe contarse como validación del turco moderno, de un dialecto regional ni de competencia nativa.

## Segunda incorporación: Indonesia — *Azab dan Sengsara*, capítulo 1\n\n- Fuente: https://id.wikisource.org/wiki/Azab_dan_Sengsara/Bab_1\n- Obra: *Azab dan Sengsara*, Merari Siregar; primera edición 1920.\n- Autor: 1896–1941; bajo el art. 41 de la Ley brasileña 9.610/1998, el plazo de 70 años terminó el 31-12-2011 y la obra subyacente está en dominio público en Brasil desde el 01-01-2012.\n- Page ID: `6930`; revision ID: `26589`; tag exacto `id`.\n- Página de información: 25.467 bytes; idioma de página `id`.\n- Transcripción CC BY-SA 4.0, conservada por separado y con atribución/compartir-igual.\n- No se infieren tags regionales ni se atribuye competencia sobre variantes no observadas.\n\n## Tercera incorporación: árabe — *Ḥayy ibn Yaqẓān*

- Fuente: https://ar.wikisource.org/wiki/%D8%AD%D9%8A_%D8%A8%D9%86_%D9%8A%D9%82%D8%B8%D8%A7%D9%86
- Obra medieval en árabe atribuida a Ibn Ṭufayl (1105–1185).
- Evidencia bibliográfica: Library of Congress identifica la obra, al autor y el contenido árabe; Qatar Digital Library describe un manuscrito árabe creado en 1182 y atribuido al mismo autor.
- Page ID: `1987`; revision ID: `374590`; tamaño de página reportado: 175.825 bytes.
- Tag base exacto: `ar`.
- La obra subyacente está en dominio público en Brasil; la transcripción de Wikisource declara CC BY-SA 4.0, que se conserva por separado.
- No se afirma una edición impresa moderna concreta ni se importan traducciones. El pin se refiere a la revisión exacta de la transcripción árabe de Wikisource.

## Cambios implementados

1. Añadida la página revisada al manifiesto de adquisición con pin exacto y revisión de derechos.
2. Añadida la entrada correspondiente al catálogo de candidatos, con procedencia, fechas y alcance lingüístico.
3. Workflow COMPRENSIÓN-30 ampliado de 29 a 30 páginas y de 27 a 28 idiomas base.
4. Controles de conciliación actualizados: 35 transcripciones CC BY-SA 4.0 y una CC BY-SA 3.0; 31 registros de secuencia y 29 obras.
5. Pruebas unitarias nuevas para verificar los tres pins, sus licencias y las advertencias de alcance lingüístico.

## DATA-216: cuatro obras independientes adicionales

La revisión de la cola de descubrimiento confirmó cuatro páginas nuevas que no estaban en el manifiesto:
- Chino: `西遊記`, Wu Cheng'en, pageId 305 / revisionId 7905272.
- Japonés: `羅生門`, Ryūnosuke Akutagawa, pageId 10055 / revisionId 146965.
- Hebreo: `אל הציפור`, Hayim Nahman Bialik, pageId 1700460 / revisionId 2708765.
- Tailandés: `นิราศเมืองแกลง`, Sunthorn Phu, pageId 15280 / revisionId 227074.

Cada obra tiene revisión asistida por IA para dominio público en Brasil y conserva por separado la licencia CC BY-SA 4.0 de la transcripción. La fecha de muerte de Wu Cheng'en es aproximada y se documenta como tal; la revisión no es certificación jurídica ni revisión humana independiente. El lote pasa de 32 a 36 páginas y de 30 a 34 obras, manteniendo los 30 idiomas base. El workflow fija el snapshot `2026-12-08-multilingual-wikisource-36-pages-30-languages-34-works`.

## Línea base neuronal anterior a la nueva adquisición

La ejecución CI [48095307398](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48095307398) entrenó el RNN multitarea v0.5.0 exclusivamente con el corpus original DATA-77. El artefacto confirma `externalExamples=0`; por tanto, no se atribuye ningún resultado a los nuevos textos de Wikisource ni a Tatoeba.

- 457 documentos de entrenamiento y 1.296 de evaluación.
- 3.694 ejemplos de entrenamiento y 10.368 ejemplos de evaluación.
- Cobertura de presencia: 30/30 idiomas y 97/97 tags en train, calibration y evaluación.
- Accuracy de evaluación contra weak labels: 70,58%.
- Macro-F1 medio de las ocho tareas: 45,80%.
- Balanced accuracy media de las ocho tareas: 52,27%.
- Recall de positivos por tarea: character 10,5%; memory 0%; event 20,9%; dialogue 98,8%; reference 83,6%; temporal 15,5%; causal 33,0%; coherence 0%.

El patrón confirma que el accuracy global es engañoso por desbalance de etiquetas: memory y coherence no detectan positivos en el test; dialogue sobredetecta positivos. La próxima ejecución debe mostrar `externalExamples > 0` y comparar macro-F1, balanced accuracy y recall positivo por tarea, no solo accuracy. Estas métricas son concordancia con weak labels DATA-77, no evaluación gold humana; el reporte marca `goldEvaluation=false` y `productionEligible=false`.

## Resultado esperado tras ejecutar el workflow

- 36 páginas Wikisource, 30 idiomas base y 34 obras independientes.
- Los 30 registros permanecen en `train`; ninguna fuente externa entra en calibration/test.
- El motor neuronal se entrena nuevamente con DATA-77, Tatoeba CC0 y el paquete externo rights-reviewed.
- Se comparan loss, métricas por tarea/idioma/variante y cobertura efectiva. No se atribuye mejora hasta observar el nuevo reporte.

## Fuentes de verificación

- Página del capítulo turco y licencia: https://tr.wikisource.org/wiki/A%C5%9Fk-%C4%B1_Memnu/B%C3%B6l%C3%BCm_1\n- Página del capítulo indonesio y licencia: https://id.wikisource.org/wiki/Azab_dan_Sengsara/Bab_1\n- Autor indonesio y fecha de muerte: https://id.wikisource.org/wiki/Pengarang:Merari_Siregar\n- Autoría y manuscrito árabe: https://www.qdl.qa/archive/81055/vdc_100148048612.0x00000c\n- Registro bibliográfico árabe: https://www.loc.gov/item/2021666166/
- Información de página: https://tr.wikisource.org/w/index.php?action=info&title=A%C5%9Fk-%C4%B1_Memnu%2FB%C3%B6l%C3%BCm_1
- Página principal de la obra: https://tr.wikisource.org/wiki/A%C5%9Fk-%C4%B1_Memnu
- Autor: https://tr.wikisource.org/wiki/Ki%C5%9Fi:Halid_Ziya_U%C5%9Fakl%C4%B1gil
- Ley brasileña 9.610/1998: https://www.planalto.gov.br/ccivil_03/leis/l9610.htm

## Seguridad y privacidad

El texto completo solo se descarga durante el workflow a staging privado temporal. Los artefactos públicos contienen métricas agregadas y no el texto fuente, IDs individuales ni hashes por documento. La licencia CC BY-SA y su atribución se conservan en el paquete de entrenamiento. No se modifica la rama de otros colaboradores.
