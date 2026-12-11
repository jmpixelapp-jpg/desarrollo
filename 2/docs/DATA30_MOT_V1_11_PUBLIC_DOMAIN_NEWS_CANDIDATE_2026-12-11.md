# DATA-30 — evaluación de Multilingual Open Text v1.11 como corpus adicional (2026-12-11)

**Ámbito:** exclusivamente `2/`  
**Estado:** candidato con licencia declarada compatible; **no descargado, no importado y no entrenado** en esta iteración.  
**Decisión:** avanzar con un piloto acotado cuando se pueda obtener y verificar el paquete binario; no añadirlo a las fuentes activas ni atribuir cobertura hasta superar las compuertas de procedencia, integridad y privacidad.

## Evidencia del conjunto

- Proyecto: [Multilingual Open Text (MOT)](https://github.com/bltlab/mot), de BLT Lab / Brandeis University.
- Release fijado para el preflight: [v1.11](https://github.com/bltlab/mot/releases/tag/v1.11), publicado el 8 de mayo de 2025. La API pública de releases consultada el 11-12-2026 devolvió v1.11 como release más reciente.
- El README de MOT declara que los materiales originales son de dominio público y que la colección se distribuye bajo **CC BY 4.0**. Exige conservar la atribución/cita a los autores y al artículo LREC 2022: [Palen-Michel, Kim y Lignos, Multilingual Open Text Release 1](https://aclanthology.org/2022.lrec-1.224/).
- El README de v1.11 enumera 43 lenguas. El artículo de 2022 describe una entrega anterior de 44; para el piloto debe primar el manifiesto de archivos de la release fijada, no el número histórico del artículo.
- El esquema de documento incluye `site_language`, `predicted_language`, `url`, `url_origin`, `title`, `authors`, `time_published`, `time_modified`, `time_retrieved`, `content_type` y `paragraphs`. Es suficiente para diseñar un recibo de procedencia, pero el esquema no incluye una licencia individual por documento.

## Assets de interés y mapeo permitido

El mapeo siguiente es únicamente ISO 639-3 → idioma base DATA-30. No crea evidencia de variante regional ni autoriza copiar el texto a ningún tag regional.

| Asset de la release v1.11 | Idioma de origen | Tag base DATA-30 | Bytes comprimidos |
|---|---|---|---:|
| `ben_voabangla.tgz` | ben | bn | 106.095.407 |
| `cmn_voachinese.tgz` | cmn | zh | 757.528.067 |
| `ell_gr_voanews.tgz` | ell | el | 43.205.160 |
| `fas_ir_voanews.tgz` | fas | fa | 384.135.156 |
| `fra_voaafrique.tgz` | fra | fr | 118.514.957 |
| `ind_voaindonesia.tgz` | ind | id | 287.744.924 |
| `kor_voakorea.tgz` | kor | ko | 343.095.260 |
| `por_voaportugues.tgz` | por | pt | 90.729.276 |
| `rus_golosameriki.tgz` | rus | ru | 444.157.097 |
| `spa_voanoticias.tgz` | spa | es | 158.451.847 |
| `tha_voathai.tgz` | tha | th | 60.610.755 |
| `tur_voaturkce.tgz` | tur | tr | 264.239.626 |
| `ukr_ukrainian_voanews.tgz` | ukr | uk | 126.059.076 |
| `urd_urduvoa.tgz` | urd | ur | 267.439.194 |
| `vie_voatiengviet.tgz` | vie | vi | 356.287.673 |

**Exclusiones deliberadas:** no asignar `prs` (Dari) a `fa` (persa), no asignar el asset `cmn_voacantonese.tgz` a mandarín, no inferir tags regionales a partir del sitio ni del lugar de publicación. Antes de seleccionar assets se deben revisar sus metadatos reales y el idioma detectado.

Un piloto inicial podría descargar solo bengalí, griego, portugués y tailandés (aprox. 300,6 MB comprimidos) para validar el parser y la preparación; luego incorporar persa, coreano, urdu y vietnamita con lotes acotados si pasan el mismo gate.

## Condiciones de admisión obligatorias

1. Descargar solo assets exactos de la release v1.11 mediante HTTPS, desde enlaces fijados; guardar el tamaño esperado, tamaño real y SHA-256 calculado localmente. No se obtuvo SHA-256 de los assets durante este preflight.
2. Examinar la lista de miembros del tar antes de extraer; rechazar rutas absolutas, segmentos `..`, symlinks y hard links. Extraer a staging privado, fuera del repositorio.
3. Admitir solo JSON de `content_type=article`; ignorar audio, vídeo, fotografía y snippets no editoriales. Usar `paragraphs` como texto; no incorporar transcripciones o metadatos de hablantes.
4. Verificar `site_language` y coherencia con `predicted_language`; mantener únicamente el mapeo explícito de ISO 639-3. No etiquetar regionalmente.
5. Conservar por documento la release, asset, URL original, `url_origin`, título, autoría, fecha disponible, idioma declarado, idioma detectado, license basis, atribución MOT y hash del texto.
6. Aplicar auditoría automática de duplicados, longitud, controles Unicode, datos personales, patrones de contacto, identificadores, texto vacío y desajustes de escritura. Los registros dudosos van a cuarentena.
7. Atribuir la colección conforme a CC BY 4.0, incluir la cita LREC 2022 y conservar la declaración de dominio público de la fuente subyacente. No convertir el rótulo de colección en una licencia individual que el JSON no proporciona.
8. Preparar los datos únicamente como `split=train`; nunca usarlos como calibración/test del proyecto. En entrenamiento, exigir que `sourceId=mot-v1.11` aporte muestras reales a los gradientes y que el informe publique conteos por fuente y locale.

## Resultado de esta revisión

- Release v1.11 y lista de assets consultados en la API pública de GitHub.
- Documentación del proyecto, esquema `Document`, layout de release y CLI de extracción revisados.
- El intento de descarga binaria desde este entorno falló por falta de resolución de red hacia `github.com`; por tanto, no existe archivo local, digest, documento aceptado ni muestra de entrenamiento MOT en esta ejecución.
- MOT no se incluye aún en el registro de fuentes autorizadas activas ni en las estadísticas de cobertura. La siguiente implementación debe añadir un adaptador probado y solo después cambiar el estado de candidato.

## Próximo paso técnico

Crear un adaptador `acquire-mot-v1.11` que descargue un allowlist de assets, compruebe hashes, haga extracción segura y produzca un JSONL privado con licencia/atribución/procedencia. Integrarlo con `train-neural-character-language-model.mjs` como una tercera fuente de texto train-only y confirmar con el recibo `trainingSamplesBySource` que cada asset admitido se utilizó efectivamente. La integración no puede inferir 97 variantes: la cobertura inicial de MOT será solo la de idiomas base demostrados.
