# COMPRENSIÓN-30 — Corrección del adaptador de fragmentos revisados (2026-12-08)

## Incidencia observada

La ejecución de CI `47961927363` falló en dos pruebas del adaptador de fragmentos narrativos revisados:

1. El adaptador copiaba el manifiesto de derechos de entrada, pero no proyectaba los campos obligatorios `title` y `authorOrRightsholder` exigidos por el validador del paquete externo.
2. Una prueba esperaba un mensaje de rechazo antiguo para la jurisdicción de dominio público; el validador ya emitía el mensaje más preciso `dominio público sin revisión de obra en Brasil`.

## Corrección aplicada

- El adaptador propaga `record.title` y `record.creator` como `title` y `authorOrRightsholder` en el manifiesto de derechos de salida.
- La prueba ahora comprueba el mensaje real y específico de la validación de jurisdicción.
- Se mantienen los controles de checksum, derechos por capa, privacidad, continuidad, separación de particiones y revisión de variantes.
- No se han modificado archivos del Área 2 ni datos privados de corpus.

## Evidencia y alcance

- PR: [#508](https://github.com/jmpixelapp-jpg/desarrollo/pull/508).
- Commit de adaptador: `b9db34c5e893facb121b9c344827fb5004cd5859`.
- Commit de prueba: `da6c1f67f8c8ef43095276755c7940866fafe11b`.
- La validación de CI de la corrección queda pendiente al abrir esta documentación.
- Los fixtures de la prueba son sintéticos: verifican el contrato técnico, pero no acreditan adquisición real, licencia efectiva, revisión humana auténtica ni entrenamiento con corpus externo.

## Próximos pasos

1. Esperar CI de PR #508 y corregir cualquier nuevo fallo observado.
2. Verificar que el flujo privado reciba fragmentos reales revisados y su manifiesto de procedencia/derechos.
3. Solo entonces contar los fragmentos admitidos y los ejemplos resultantes como datos externos incorporados.
4. Comprobar entrenamiento, métricas por idioma/variante y persistencia del checkpoint con evidencia de ejecución.
