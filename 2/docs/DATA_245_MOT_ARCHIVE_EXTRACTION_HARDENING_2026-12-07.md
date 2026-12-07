# DATA-245 — Endurecimiento de extracción de archivos MOT

Fecha: 2026-12-07  
Rama: `work/data30-mot-archive-hardening-20261207`  
Base: `work/data30-eltec-rom-acquisition-20261207`

## Riesgo corregido

La validación anterior comprobaba rutas absolutas y segmentos `..` en los nombres del TAR, pero no rechazaba explícitamente entradas de tipo enlace simbólico, enlace duro o archivo especial. Un archivo TAR podría usar un enlace para redirigir la extracción fuera del directorio privado aunque el nombre de la entrada pareciera seguro.

## Cambio

- Añade `validateTarListing`, que permite exclusivamente entradas de archivos regulares y directorios.
- Inspecciona el listado detallado del archivo antes de extraerlo.
- Rechaza enlaces simbólicos, enlaces duros, dispositivos, FIFO y cualquier tipo especial.
- Mantiene la validación previa de rutas y límites de cantidad de entradas.
- La extracción solo comienza después de superar ambas validaciones.

## Pruebas añadidas

- Aceptación de archivos regulares y directorios.
- Rechazo de enlaces simbólicos.
- Rechazo de enlaces duros.
- Rechazo de archivos especiales.
- Rechazo de discrepancias entre el número de entradas y el listado detallado.

## Alcance y estado

Este cambio endurece la seguridad de la ingesta; no añade corpus ni altera los textos adquiridos. La primera ejecución real completó griego y persa, pero se detuvo al encontrar 273.968 entradas en el archivo indonesio, por encima del límite inicial de 250.000. Se amplió el límite a 500.000, manteniendo el tamaño máximo del archivo, la comprobación de rutas y el rechazo de enlaces/archivos especiales. La validación automatizada debe ejecutarse en CI antes de considerar el cambio verificado. No se afirma que la adquisición MOT haya finalizado por este cambio.
