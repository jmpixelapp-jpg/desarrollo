# DATA-155 — validación live de adquisición 30 × hasta 4.000

**Área:** Carpeta 1  
**Rama:** `main`  
**Fecha de activación:** 2026-12-03  
**Estado al activar:** ejecución solicitada por commit; resultado aún no observado.

## Objetivo

Ejecutar con el código actual una adquisición real desde la API oficial de Tatoeba para los 30 idiomas base, con un máximo de 4.000 registros aceptados por idioma y páginas de hasta 1.000 registros. Esta ejecución valida el filtro DATA-146, la reanudación y finalización DATA-144/145, los límites de consulta DATA-143 y la telemetría DATA-154.

## Flujo y puertas

1. Adquirir únicamente oraciones aprobadas/no huérfanas con licencia permitida y texto fuente sin whitespace periférico.
2. Auditar todos los archivos y la procedencia; bloquear ante errores de adquisición o incidencias.
3. Crear el manifiesto privado train-only y releer los registros en streaming verificando conteos y SHA-256.
4. Ejecutar auditoría descriptiva de calidad y el perfil estadístico Unicode de n-gramas por idioma.
5. Recalcular de forma independiente el SHA-256 del perfil.
6. Exigir 30/30 idiomas con al menos un registro, cero errores de adquisición, auditoría sin incidencias, igualdad de conteos/hashes y confirmación de que no se almacenan frases ni n-gramas literales en el perfil.

## Límites de persistencia y privacidad

- Los archivos de corpus, manifiestos, informes y perfiles de esta ejecución viven solo en el directorio temporal del runner de GitHub Actions; no se suben como artifacts ni se guardan en Git.
- La prueba no crea una copia persistente en el equipo del propietario.
- El perfil entrenado es un resumen estadístico de n-gramas de caracteres; no es un LLM, modelo neuronal ni motor de comprensión literaria.
- El resultado no certifica naturalidad, gramática, representatividad ni calidad humana de las oraciones.
- Los registros que no alcancen las puertas se contabilizan como rechazados/errores; nunca se convierten en aceptación por aparecer en el catálogo.

## Contabilidad

No incorporar al total final los 115.414 registros temporales del intento DATA-138 anterior. Publicar los nuevos contadores solo después de observar el workflow completo. Separar idiomas consultados, idiomas con datos, registros aceptados, descartes, registros auditados, registros leídos por streaming y registros realmente usados por el entrenador.

## Persistencia local del propietario

Para conservar corpus y perfiles en el equipo Windows del propietario, ejecutar después la herramienta documentada en DATA-153:

```powershell
powershell -ExecutionPolicy Bypass -File .\\1\\scripts\\prepare-private-training-data.ps1
```

La ejecución local debe finalizar como `prepared-and-trained` y verificarse en la carpeta privada excluida de Git. Esta ficha no afirma que esa ejecución local ya se haya realizado.
