# DATA-206 — ampliar adquisición narrativa con un capítulo turco de dominio público

**Fecha:** 8 de diciembre de 2026  
**Área:** 2 — DATA-30 / pipeline COMPRENSIÓN-30  
**Rama:** `data30/wikisource-turkish-intake-20261208`  
**Estado:** manifiestos, workflow y prueba añadidos; ejecución de adquisición/entrenamiento y CI pendientes.

## Objetivo y brecha

El snapshot anterior de Wikisource incluía 29 páginas/27 idiomas base. El registro de cobertura mostraba ausentes `ar`, `tr` e `id`. DATA-206 añade una obra turca con una edición histórica y una transcripción extensa, sin inventar variantes regionales ni declarar que sea turco contemporáneo.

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

## Cambios implementados

1. Añadida la página revisada al manifiesto de adquisición con pin exacto y revisión de derechos.
2. Añadida la entrada correspondiente al catálogo de candidatos, con procedencia, fechas y alcance lingüístico.
3. Workflow COMPRENSIÓN-30 ampliado de 29 a 30 páginas y de 27 a 28 idiomas base.
4. Controles de conciliación actualizados: 29 transcripciones CC BY-SA 4.0 y una CC BY-SA 3.0; 30 registros de secuencia y 28 obras.
5. Prueba unitaria nueva para verificar página, revisión, licencia y advertencia de alcance histórico.

## Resultado esperado tras ejecutar el workflow

- 30 páginas Wikisource, 28 idiomas base y 28 obras independientes.
- Los 30 registros permanecen en `train`; ninguna fuente externa entra en calibration/test.
- El motor neuronal se entrena nuevamente con DATA-77, Tatoeba CC0 y el paquete externo rights-reviewed.
- Se comparan loss, métricas por tarea/idioma/variante y cobertura efectiva. No se atribuye mejora hasta observar el nuevo reporte.

## Fuentes de verificación

- Página del capítulo y licencia: https://tr.wikisource.org/wiki/A%C5%9Fk-%C4%B1_Memnu/B%C3%B6l%C3%BCm_1
- Información de página: https://tr.wikisource.org/w/index.php?action=info&title=A%C5%9Fk-%C4%B1_Memnu%2FB%C3%B6l%C3%BCm_1
- Página principal de la obra: https://tr.wikisource.org/wiki/A%C5%9Fk-%C4%B1_Memnu
- Autor: https://tr.wikisource.org/wiki/Ki%C5%9Fi:Halid_Ziya_U%C5%9Fakl%C4%B1gil
- Ley brasileña 9.610/1998: https://www.planalto.gov.br/ccivil_03/leis/l9610.htm

## Seguridad y privacidad

El texto completo solo se descarga durante el workflow a staging privado temporal. Los artefactos públicos contienen métricas agregadas y no el texto fuente, IDs individuales ni hashes por documento. La licencia CC BY-SA y su atribución se conservan en el paquete de entrenamiento. No se modifica la rama de otros colaboradores.
