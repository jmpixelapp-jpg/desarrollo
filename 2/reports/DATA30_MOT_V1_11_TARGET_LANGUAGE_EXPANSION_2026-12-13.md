# DATA-30 — inventario de expansión MOT v1.11 (13-12-2026)

## Resultado de descubrimiento

La release inmutable `bltlab/mot@v1.11` publica archivos separados por sitio. El importador local actual solo fija y procesa nueve archivos (bn, zh, el, fa, ko, pt, th, ur, vi). La metadata pública de la misma release contiene otros siete archivos para idiomas objetivo DATA-30 que no están en ese manifiesto local.

Fuente de release: https://github.com/bltlab/mot/releases/tag/v1.11  
Repositorio y descripción de derechos: https://github.com/bltlab/mot  
Artículo de descripción: https://aclanthology.org/2022.lrec-1.224/

## Archivos adicionales detectados

| Archivo | ISO-639-3 | Idioma DATA-30 | Tamaño publicado |
|---|---:|---:|---:|
| `eng_voanews.tgz` | eng | en | 916,062,539 bytes |
| `fra_voaafrique.tgz` | fra | fr | 118,514,957 bytes |
| `ind_voaindonesia.tgz` | ind | id | 287,744,924 bytes |
| `rus_golosameriki.tgz` | rus | ru | 444,157,097 bytes |
| `spa_voanoticias.tgz` | spa | es | 158,451,847 bytes |
| `tur_voaturkce.tgz` | tur | tr | 264,239,626 bytes |
| `ukr_ukrainian_voanews.tgz` | ukr | uk | 126,059,076 bytes |

Estos son siete **candidatos de ampliación**, no siete importaciones ni siete idiomas ya entrenados.

## Política y límites

- MOT declara el material de origen como contenido de Voice of America de dominio público y distribuye la colección bajo CC BY 4.0. DATA-30 debe conservar atribución en cada registro derivado.
- La metadata de GitHub Release entrega nombre y tamaño, pero no un SHA-256 publicado para estos siete assets.
- El manifiesto local exige hashes SHA-256 fijados y verificación de integridad antes de extraer o admitir contenido.
- No se han descargado, extraído ni incorporado estos siete archivos en esta etapa.
- No se cuenta cobertura de entrenamiento, muestras ni documentos para ellos.
- No se infieren variantes regionales: los siete candidatos solo podrían mapearse a los tags base `en`, `fr`, `id`, `ru`, `es`, `tr` y `uk`.
- La admisión posterior debe repetir los controles existentes: hash de archivo, estructura TAR segura, solo registros `article`, código `site_language` exacto, URL HTTPS, texto UTF-8, deduplicación y split train-only.

## Próximo paso técnico

Crear un lote de verificación de integridad para estos siete archivos, obtener sus SHA-256 reales y comprobar sus artículos y códigos de idioma. Solo después se amplían el manifiesto de assets y el recibo de entrenamiento. Mantener la extracción privada y publicar únicamente agregados.

**Estado:** `release-metadata-discovered; sha256-and-article-audit-pending; not-admitted-to-training`.
