# SOURCE-TEXT-UNITS 0.6.9 — comparación canónica NFC

**Fecha:** 3 de diciembre de 2026  
**Área:** 2 — adquisición de datos  
**Estado:** implementado en rama aislada; pendiente de CI de integración.

## Cambio funcional

La coincidencia del léxico provisional propio para chino, japonés y tailandés compara cada entrada y cada grafema fuente en forma Unicode NFC. Antes, una grafía japonesa con dakuten descompuesto (por ejemplo, `か\u3099`) podía no coincidir con la entrada canónicamente equivalente precompuesta (`が`) y acabar como tramo no resuelto.

La normalización se utiliza **solo para comparar claves**. No modifica el snapshot, sus bytes, texto, offsets UTF-16, spans, superficies emitidas ni reconstrucción literal. Una unidad reconocida sigue devolviendo el fragmento exacto del manuscrito recibido.

## Regresiones añadidas

- Entrada japonesa con dakuten descompuesto: debe coincidir con la entrada provisional canónicamente equivalente.
- La superficie emitida debe conservar la forma descompuesta original.
- Tras un emoji (dos unidades UTF-16), la unidad japonesa debe conservar el span `[2, 4)`.
- El flujo integrado `observeNarrativeSourceSurface` debe reconstruir exactamente el texto original y terminar completo.
- El separador tailandés U+200B debe permanecer como unidad de espacio entre dos candidatos léxicos, sin perderse en la reconstrucción.

## Alcance y límites

- No añade vocabulario, no promociona candidatos ni altera el léxico.
- No usa NFKC, diccionarios externos, dependencias ni servicios.
- No convierte una coincidencia provisional en análisis morfológico, validación nativa o gold.
- Los tramos que no coinciden siguen siendo `unresolved-script-run`; no se inventan límites de palabra.
- No cambia DATA-30 ni los contadores G-DATA-30 / G-EXTRACT-30.

## Validación

Comando local, desde la raíz del repositorio:

```bash
npm --prefix 2 run build
node --test 2/tests/source-text-units.test.mjs
```

La ejecución de CI sobre el commit de esta rama es la evidencia requerida antes de considerar integrada la mejora.
