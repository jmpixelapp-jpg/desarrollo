# DATA-243 — Adquisición MOT v1.11 para ocho idiomas faltantes

Fecha: 2026-12-07  
Rama: `work/data30-eltec-rom-acquisition-20261207`

## Fuente y derechos

Fuente fijada: release `v1.11` de Multilingual Open Text (MOT), publicado por BLT Lab / Brandeis University. El README del proyecto declara que los textos fuente de Voice of America son de dominio público y que la colección MOT se distribuye bajo CC BY 4.0. Se conserva atribución a Palen-Michel, Kim y Lignos (LREC 2022).

- README y licencia: https://github.com/bltlab/mot/blob/main/README.md
- Artículo del corpus: https://aclanthology.org/2022.lrec-1.224/
- Release fijado: https://github.com/bltlab/mot/releases/tag/v1.11

## Idiomas incorporados

| DATA-30 | ISO 639-3 | Archivo MOT |
|---|---|---|
| `el` | `ell` | `ell_gr_voanews.tgz` |
| `fa` | `fas` | `fas_ir_voanews.tgz` |
| `id` | `ind` | `ind_voaindonesia.tgz` |
| `ko` | `kor` | `kor_voakorea.tgz` |
| `th` | `tha` | `tha_voathai.tgz` |
| `tr` | `tur` | `tur_amerikaninsesi.tgz` |
| `ur` | `urd` | `urd_urduvoa.tgz` |
| `vi` | `vie` | `vie_voatiengviet.tgz` |

Los ocho activos suman aproximadamente 2,23 GB comprimidos. La adquisición es secuencial para limitar memoria y carga; los archivos temporales y textos extraídos permanecen en el espacio privado del runner y se eliminan al terminar cada idioma.

## Adaptador

Comando: `npm run acquire:mot-pd-multilingual -- <directorio-privado>`.

El adaptador descarga los activos fijados, valida tamaños esperados, calcula SHA-256, inspecciona rutas TAR antes de extraer, ignora symlinks, procesa solo documentos JSON de tipo `article` con el código ISO 639-3 esperado y exige párrafos suficientes. No utiliza audio, vídeo, fotos ni snippets como artículos.

Crea continuaciones débiles entre párrafos adyacentes. La partición es determinista y por documento: 80% train, 10% dev y 10% test; cada idioma tiene límites de 2.000/500/500 ejemplos. No hay separación aleatoria por párrafo dentro del mismo artículo.

Cada fila conserva tag DATA-30, URL de origen cuando está disponible, identificador de documento, hash SHA-256, activo y release, derechos, licencia, atribución y estado `machine-derived`. El texto bruto no se incluye en los informes públicos.

## Integración

El constructor de nueve objetivos admite un argumento opcional adicional `<mot-v1.11-dir-or-dash>`, e ingiere los ocho tags para la tarea `generation`. El workflow de este PR combina el corpus rumano ELTeC-rom con los ocho idiomas MOT y ejecuta un piloto de generación compartido, con dev/test separados.

El piloto no es entrenamiento completo de las nueve tareas, no prueba comprensión, no completa 30/30 y no acredita las 97 variantes regionales. MOT no contiene rumano ni tamil; rumano procede de ELTeC-rom. El candidato tamil Project Madurai se mantiene fuera del entrenamiento hasta aclarar los derechos de adaptación/uso derivado de la edición electrónica.

## Pruebas y límites

- Pruebas offline de mapeo de ocho idiomas, determinismo de splits, procedencia, derechos, rechazo de tipos de documento no admitidos y ejemplos de continuación.
- Prueba de integración del constructor compartido.
- El workflow descarga y procesa los ocho activos reales; las cifras finales de documentos, ejemplos y métricas solo se publicarán tras completar esa ejecución.
- Los tamaños esperados de los activos se fijan para detectar cambios de release; cualquier discrepancia pone el archivo en cuarentena.

## Estado

- [x] Adaptador MOT v1.11 para ocho idiomas.
- [x] Metadatos de licencia, atribución y hash.
- [x] Split por documento y límites por idioma.
- [x] Integración opcional en el constructor multitarea.
- [x] Workflow para adquisición y piloto compartido.
- [x] Pruebas offline e integración escritas.
- [ ] Ejecutar descarga real de 2,23 GB y validar ocho manifiestos.
- [ ] Confirmar ejemplos y métricas held-out por idioma.
- [ ] Completar fuentes de rumano y tamil y cubrir el resto de idiomas/tareas/variantes.
