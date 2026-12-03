# DATA-145 — recuperación segura de la transición a archivo final

**Área:** Carpeta 1  
**Rama:** `main`  
**Estado:** implementación y regresión publicadas; CI pendiente  
**Fecha:** 2026-12-02

## Ventana de interrupción

DATA-144 ya escribía un checkpoint parcial por página y un archivo final cuando un idioma concluía. Había una ventana corta: el proceso podía detenerse después de renombrar el checkpoint a archivo final y antes de borrar el parcial o actualizar el estado de reanudación. Encontrar dos archivos iguales era coherente con esa caída, pero igualdad de contenido por sí sola no prueba que el archivo final se hubiera producido por la ruta autorizada de finalización.

## Marcador explícito

El estado privado `tatoeba-resume-state.json` ahora conserva `finalizingLanguages`.

1. Cuando un idioma tiene una adquisición completa, el importador añade ese idioma a `finalizingLanguages` y guarda el estado atómicamente **antes** de escribir el archivo final.
2. Escribe el archivo final JSONL.
3. Elimina el checkpoint parcial.
4. Añade el idioma a `completedLanguages`, retira el marcador `finalizingLanguages` y vuelve a guardar el estado.

Al reanudar, un archivo final se acepta solo si el estado demuestra que el idioma ya se había completado o estaba en la transición `finalizing`. Si existe también un checkpoint parcial, los snapshots deben ser idénticos campo por campo y el estado debe contener ese marcador. De lo contrario, la reanudación se bloquea antes de hacer nuevas consultas.

## Prueba

La nueva regresión simula la ventana de interrupción creando un archivo final igual al checkpoint después de un lote parcial. Sin `finalizingLanguages`, `--resume` debe rechazarlo. Con el marcador del idioma, `--resume` reutiliza el snapshot, limpia el parcial, termina el manifiesto de adquisición y pasa la auditoría, sin volver a descargar la primera página.

## Compatibilidad

Los estados preexistentes que no contienen `completedEmptyLanguages` o `finalizingLanguages` se elevan a listas vacías solo si el resto de la estructura del estado y el contrato coinciden. Un archivo final antiguo sin marca en `completedLanguages` o `finalizingLanguages` se rechaza para evitar aceptar datos de procedencia ambigua.

## Seguridad y límites

Los checkpoints permanecen privados, fuera de Git. Los archivos parciales y los estados de reanudación bloquean la auditoría aunque se retiren los campos `partialFiles` y `partialRecords` del resumen. Ningún perfil estadístico se entrena hasta completar la adquisición, validar el corpus y verificar el lector.