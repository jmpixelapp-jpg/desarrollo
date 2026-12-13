# DATA-30 — separación explícita de snapshots históricos y descargas Tatoeba frescas

Fecha: 2026-12-13

## Problema operativo

El workflow que intentó adquirir Wikisource llamó a Tatoeba con la etiqueta histórica `2026-12-08`. Esa etiqueta tiene en el registro DATA-30 una reconstrucción histórica fijada por fecha de corte, tamaño y SHA-256. La exportación oficial actual ya no permite reconstruir exactamente esos bytes; la adquisición se detiene correctamente.

La política ya distinguía internamente una importación fresca de una reconstrucción histórica, pero el modo no quedaba expuesto en el recibo de política ni en el informe de preparación.

## Cambios

- La política de Tatoeba ahora expone `snapshotMode`:
  - `historical-pinned-reconstruction` cuando la etiqueta coincide con el snapshot histórico registrado.
  - `fresh-official-export` para una fecha nueva de recuperación.
- El informe privado de preparación incorpora `sourceAcquisitionMode`, además del tamaño y SHA-256 del contenido procesado y de los bytes descargados.
- La ayuda CLI deja de sugerir una fecha histórica antigua como ejemplo para nuevas descargas y aclara que se debe usar la fecha UTC de recuperación.
- Se amplían las pruebas para comprobar ambos modos y que el snapshot histórico conserva exactamente sus pines.

## Instrucción operativa

Para una nueva adquisición, usar la fecha UTC real de recuperación como `--dataset-version` (por ejemplo, `2026-12-13` si la descarga se ejecuta ese día). No reutilizar `2026-12-08` para fingir que el export actual es el histórico. El archivo continúa siendo exclusivamente el export oficial CC0; no se sustituye por el export general con otra licencia.

## Límites

- No se alteró ni eliminó el snapshot histórico del registro.
- No se relajaron los controles de licencia, HTTPS, host oficial, UTF-8, tamaño ni SHA-256.
- No se modificó ningún workflow fuera de `2/`.
- No se afirma que la adquisición nueva se haya ejecutado ni que el entrenamiento haya mejorado: este cambio instrumenta y hace explícita la selección de modo. La descarga y su evaluación requieren una ejecución posterior de CI.
