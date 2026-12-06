# DATA-30 — estado de adquisición y bloqueos verificados (2026-12-06)

## Automatizaciones añadidas

- Mozilla Common Voice Text Language Identification: `2/scripts/acquire-mozilla-common-voice-lid.py` + `.github/workflows/data30-acquire-mcv-lid.yml`. La ficha oficial describe 19 millones de frases en más de 300 idiomas, columnas `sentence`, `lang`, `style`, `split`, licencia CC0-1.0. El importador verifica la licencia vía API pública MDC, conserva solo etiquetas `lang` que coincidan exactamente con los 97 tags DATA-30, muestrea de forma reproducible y balanceada por tag/split y preserva train/dev/test. Supervisa exclusivamente `language-recognition`; no extrapola etiquetas regionales. **Bloqueo de acceso:** el workflow requiere que el titular acepte los términos de ese dataset en Mozilla Data Collective y guarde una clave `MDC_API_KEY` como GitHub Actions secret. No pegar la clave en el repo ni en el chat. No se ha ejecutado todavía.

- ONU: `2/scripts/acquire-un-parallel-corpus.mjs` + `.github/workflows/data30-acquire-un-corpus.yml`. Descarga el subcorpus plenamente alineado de seis idiomas y conserva el set oficial test/dev por separado, hashes y atribución.
- Universal Dependencies 2.19: `2/scripts/acquire-ud-2.19.mjs` + `.github/workflows/data30-acquire-ud.yml`. Descarga el release desde el handle LINDAT, recorre directorios UD, lee README/LICENSE por treebank, cuenta anotaciones CoNLL-U por split y clasifica licencias. Solo PD/CC0 es auto-admisible; CC BY/SA queda pendiente de revisión; NC/ND se excluye.
- Wikidata: `2/scripts/acquire-wikidata-cc0.mjs` + `.github/workflows/data30-acquire-wikidata.yml`. Recupera relaciones estructuradas y lemas CC0 en 30 códigos base, conservando URIs, idioma, conteos y hashes.

## Commits de implementación
- ONU: `f6bb6330eddcb79a56821bfd6feb8abcf4fb4b60`, `38088e75b22a11530d2d8984dc61f8cb09f98fd7`, `066fca10bb7a8a950fa635ca090d8d77c5010d14`.
- UD 2.19: `9b6d9c829ba2e862a2b8e928a3c01f8a3a6e5dfb`, `04a27500163bf0fe8511f6ea0a0e72f444ed7dcd`, `7f6c849805a9225d60ef6439761bede2ad0fa841`, corrección de descubrimiento/metadata `922410b8d83d266bfa1ba2d8f5063f8186f49dc2`.
- Wikidata CC0: `7e0b705eb651a32d7d7112cc06ebfead2fbd308b`, `7eed6f93516984244ecbec5e615169aa396fd790`, `31f862e1e79eecb13d2c51f71ecb91ea62d1f11e`.

## Verificación de ejecución y cambios posteriores (2026-12-06)

Se corrigieron tres puntos y se provocaron ejecuciones reales mediante commits a la rama:

- Wikidata: `aeb38f20b4669456b6f98849aba0e256900fd2de`. El recolector ahora escribe shards por idioma y actualiza un manifiesto incremental; puede reanudar idiomas completos y evita perder todos los resultados si una consulta posterior falla. Run `47640426830` quedó `pending` en la última consulta. Un run anterior `47640304998` seguía ejecutando la versión anterior; todavía no había artefacto visible.
- UD 2.19: `314ef28d113efe365c1ad21e49fb4faad2e61e82` corrigió el nombre del contador de idiomas. Run `47640433625` falló porque la página de redirección LINDAT no exponía el archivo como enlace HTML. El log confirmó el fallo. Se reemplazó el descubrimiento por la API oficial DSpace de metadatabitstreams/bitstreams, tomando el nombre y el ID del archivo desde el registro, en commit `6ed3cfbac11defb45decc2a2cddd641089d5699c`. Run `47640471162` estaba `queued`/iniciando al último chequeo. No se declara todavía una descarga UD completada.
- ONU: `7323a600d9551b15ec51641f4f6ea24fc573901b` añade reutilización de archivos ya descargados en reintentos. Run `47640066044`: el paso `Acquire, hash, and safely extract official UN corpus` terminó con `success`; el paso de publicación del artefacto seguía `in_progress` y aún no se veía el artefacto en la API al último chequeo. Esto confirma adquisición y extracción completadas en el runner, pero todavía falta verificar el artefacto descargable y su manifiesto.

El run de siete proxies (`47638027343`) seguía `in_progress` en el paso de preparación/entrenamiento; no había checkpoint ni artefactos publicados. El run estricto de nueve tareas (`47638939755`) seguía `pending` sin jobs. No se ha generado un checkpoint verificado de nueve tareas. Los runs y sus artefactos deben consultarse de nuevo antes de importar datos o declarar entrenamiento.

## Common Voice — requisitos de ejecución

El conjunto es CC0-1.0 según la ficha del proveedor y el SDK oficial requiere una clave `MDC_API_KEY` y aceptación previa de las condiciones específicas del dataset. El workflow está preparado, pero permanece manual y no se activa sin el secreto. La clave se debe crear en el perfil del titular en Mozilla Data Collective y añadirse en GitHub → Settings → Secrets and variables → Actions → New repository secret. No se debe compartir la clave en mensajes ni incorporarla a archivos versionados. Tras aceptar las condiciones y crear el secreto, ejecutar `.github/workflows/data30-acquire-mcv-lid.yml` desde Actions.

## Próximas acciones bloqueantes

1. Recuperar el artefacto ONU cuando termine la publicación; verificar manifiesto, hashes, tamaños, seis idiomas y separación de test/dev.
2. Confirmar que la API DSpace resuelve y descarga UD 2.19; corregir el parser si el registro devuelve una estructura distinta y revisar inventario/licencias.
3. Esperar la adquisición incremental de Wikidata y verificar cobertura/filas por código e integridad de hashes.
4. Importar solo ejemplos fuente-admitidos de UD y ONU en datasets de tareas específicas, sin inventar etiquetas ni convertir triples Wikidata en frases.
5. Obtener corpus anotados adicionales para las tareas no cubiertas y variantes regionales exactas.
6. Ampliar el auditor y el motor para que cada una de las nueve habilidades tenga objetivo especializado y evaluación independiente.



## Uso real permitido de cada fuente

- ONU: traducción manual y alineación de oraciones en ar, zh, en, fr, ru, es. Su test/dev oficial contiene 4.000 oraciones por conjunto y debe permanecer evaluación. No supervisa las otras ocho tareas ni los 97 tags.
- UD 2.19: 402 treebanks y 226 códigos lingüísticos. CoNLL-U proporciona anotaciones UPOS, FEATS, lemma y dependencias cuando están presentes. La licencia debe decidirse por treebank; el archivo global no es una licencia uniforme. Un código UD no demuestra variante regional exacta.
- Wikidata: CC0 para datos estructurados y Lexeme. Las relaciones son triples tipados; no deben convertirse en texto contextual sintético ni contarse como QA/contexto.

## Próximas acciones bloqueantes

1. Ejecutar los tres workflows desde GitHub Actions o un runner autorizado y guardar los artefactos privados.
2. Validar los manifests, hashes, tamaños y estructura extraída. Resolver fallos de descarga antes de importar.
3. Importar CoNLL-U PD/CC0 como `source-annotated` para morfología y sintaxis, conservando splits y IDs; no marcar `human-reviewed` sin revisión independiente.
4. Construir pares ONU solo desde alineaciones oficiales y mantener el test/dev intacto.
5. Usar Wikidata como supervisión estructurada de relaciones/lexemas, no como sustituto de semántica contextual.
6. Conseguir corpus anotados adicionales para reconocimiento, comprensión, contexto, generación y variante regional, por cada uno de los 97 tags donde corresponda.
7. Ampliar el auditor para separar `source-annotated`, `human-reviewed` y `machine-derived`; actualmente exige `reviewStatus: verified`, lo cual no representa adecuadamente la procedencia original.
8. Ampliar el motor experimental: su objetivo actual sigue siendo predicción genérica de tokens y no implementa nueve heads/objetivos especializados.

## Criterio de finalización
No lanzar el entrenamiento conjunto estricto hasta que existan datos específicos y trazables para las nueve tareas, revisión/estado de supervisión honesto, cobertura exacta exigida por tarea y splits train/validation/test sin fuga. La descarga de estas tres fuentes es un avance real de adquisición, pero no satisface por sí sola esa puerta.
