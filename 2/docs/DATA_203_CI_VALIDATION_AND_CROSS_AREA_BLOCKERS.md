# DATA-203 — validación CI de recuperación de descargas y límites de integración

**Fecha:** 8 de diciembre de 2026  
**Rama:** `fix/area2-common-voice-transient-retries-20261208`  
**PR:** #516  
**Commit evaluado:** `54c1f9d9c9536685370f7ee312a3ec14e970a118`

## Resultado Área 2 → Área 3

El workflow **Area 2-3 narrative integration** terminó con éxito:

- Área 2: 1.351 pruebas aprobadas, 0 fallidas.
- Área 3: 2.972 pruebas aprobadas, 0 fallidas.
- Contratos de integración 2→3: 19 pruebas aprobadas, 0 fallidas.
- Las dos nuevas pruebas DATA-202 (recuperación tras stream interrumpido y rechazo de checksum incorrecto sin reintento) aparecen aprobadas en CI.

Esto valida el código y las fixtures sintéticas del downloader. No demuestra que se haya descargado un corpus real ni que se haya entrenado un modelo con datos nuevos.

## Fallos aislados del workflow transversal

El workflow **Cross-area contract integration** terminó con tres fallos en pruebas de Área 1, archivo `1/tests/runtime30-language-specialist-engine.test.mjs`:

1. El test de evidencia provisional de preentrenamiento esperaba 9 perfiles y encontró 0.
2. El test de fallback de variantes regionales no encontró el perfil base esperado.
3. El test de alias Bokmål/Nynorsk esperaba dos perfiles y encontró 0 para `nb`.

Las tres fallas apuntan a disponibilidad/configuración de perfiles privados de preentrenamiento de Área 1. DATA-202 solo modifica el downloader, pruebas y documentación de Área 2. No se modificó Área 1 para ocultar o alterar esos resultados. Deben resolverse en el ámbito responsable de esos perfiles, y luego repetirse el workflow transversal.

## Estado de adquisición real

El pipeline Common Voice sigue requiriendo la API key MDC del operador, términos aceptados y tags publicados con licencia CC0 exacta. El resultado CI no equivale a adquisición: el contador de corpus reales importados no cambia por ejecutar pruebas.

## Próximos pasos

1. Mantener el resultado exitoso Área 2/3 como validación del cambio.
2. Resolver la disponibilidad de perfiles privados en Área 1 en su rama/ámbito correspondiente, sin interferir con colaboradores.
3. Configurar `MDC_API_KEY` como secreto del entorno privado autorizado.
4. Ejecutar una descarga piloto dentro de la cuota del proveedor; verificar recibos, tamaños, hashes y licencia.
5. Preparar y entrenar solo paquetes cuya importación real haya quedado acreditada.
