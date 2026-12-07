# DATA-186 — vincular el guard de entrenamiento al registro canónico 30/97

**Fecha:** 7 de diciembre de 2026  
**Estado:** implementado en rama de trabajo; validación CI de este head pendiente.

## Hallazgo

La primera versión de DATA-184 exigía 97 tags únicos, pero el llamador podía proporcionar cualquier lista artificial de 97 cadenas. Aunque el pipeline productivo pasaba el catálogo real, la función de frontera no demostraba por sí misma que la allowlist fuera la configuración canónica del proyecto.

## Corrección

- El guard vuelve a leer `data/source-corpus-intake/target-registry.json` desde el repositorio.
- Comprueba identidad y dimensiones declaradas del registro (30 idiomas y 97 variantes).
- Construye la lista canónica a partir de los 30 paquetes del registro.
- Exige igualdad exacta, en orden, entre la allowlist recibida y los 97 tags del registro canónico.
- Usa el conjunto canónico —no el argumento del llamador— para validar cada registro.
- Añade regresión con una lista artificial de 97 tags cuyo primer elemento se manipula.

## Efecto

Se cierra la posibilidad de satisfacer el límite con una allowlist fabricada por el llamador. No cambia la licencia, el conjunto de campos permitidos, el inventario de corpus ni la política de privacidad.

## Validación

La compilación de Área 2 pasó en la ejecución previa, pero esta corrección se agregó después de ese punto. Los workflows de integración para el nuevo head están pendientes de inicio/resultado. No se declara prueba aprobada hasta que el runner ejecute la suite correspondiente.

## Próximo paso

Confirmar CI del nuevo head; luego ejecutar el preflight privado de Common Voice v27.0 y la preparación/entrenamiento solo con archivos locales adquiridos y manifiestos oficiales por tag.
