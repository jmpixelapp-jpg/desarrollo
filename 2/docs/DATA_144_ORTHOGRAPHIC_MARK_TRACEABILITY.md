# DATA-143 — observación de marcas ortográficas índicas

**Fecha:** 3 de diciembre de 2026  
**Área:** 2 — adquisición de señales de texto  
**Estado:** implementación conectada; CI del paquete pendiente  
**Idiomas:** hindi (hi), bengalí (bn) y tamil (ta)

## Capacidad incorporada

Se incorpora \`source-indic-orthographic-marks.ts\` en el observador común de Área 2. Sobre los grafemas que devuelve el segmentador propio, captura rangos internos específicos para:

- Devanagari/hindi: signos vocálicos, virama, anusvara/candrabindu, visarga, nukta y ciertos signos vocálicos/accentuales.
- Bengalí: signos vocálicos, virama, nasalización, visarga, nukta y signos vocálicos adicionales.
- Tamil: signos vocálicos dependientes, virama, anusvara y visarga.

Cada señal conserva punto de código, superficie literal, offsets UTF-16, grafema contenedor y una asociación cautelosa a la letra base. Un signo inicial o sin base reconocible se mantiene independiente. La salida contiene contadores por familia, grafemas con marcas, asociaciones y omisiones.

## Integración y pruebas

La entrada es idioma declarado, texto fuente y segmentación propia de grafemas. La salida queda en \`indicOrthographicMarks\` dentro de \`SourceSurfaceObservationResult\`. No modifica, normaliza, translitera ni interpreta el manuscrito. La salida parcial solo cubre el prefijo realmente segmentado.

Pruebas en \`tests/source-indic-orthographic-marks.test.mjs\`: hindi, bengalí, tamil, nukta, marca sin base, idioma no aplicable y presupuesto parcial.

## Límites

Los rangos son una selección interna y no un inventario Unicode completo. Las familias no son lemas, análisis morfológicos ni anotaciones gold. No acreditan naturalidad nativa ni cobertura regional completa. No cambian G-DATA-30 o G-EXTRACT-30 y no habilitan COMPRENSIÓN-30.

## Ejecución reproducible del paquete

Desde la raíz del repositorio:

```bash
npm install --prefix 2 --no-audit --no-fund
npm run typecheck --prefix 2
npm run build --prefix 2
npm test --prefix 2
```

Las nuevas observaciones RTL e índicas forman parte del resultado versionado del observador de superficie `0.10.0`. No se marca la suite completa como aprobada hasta que el workflow correspondiente termine en `success`.

## Comprobación de enrutamiento 30/30

La prueba `tests/source-script-orthographic-mark-coverage-30.test.mjs` recorre un escrito base de cada uno de los 30 códigos del proyecto. Comprueba que el observador no interrumpe la adquisición, que las superficies originales se reconstruyen literalmente y que las capas especializadas se activan solo para los cuatro perfiles RTL y los tres perfiles índicos correspondientes. Esta prueba de enrutamiento no certifica cobertura integral de Unicode ni calidad nativa.

## DATA-144 — trazabilidad agregada de marcas por documento, idioma y tag

El resumen de `acquireSourceText` incorpora las dos capas nuevas —`rtlOrthographicMarks` e `indicOrthographicMarks`— con versión, estado, unidades procesadas, cantidades y conteos por familia. No publica candidatos ni superficies.

El auditor transversal `audit-owned-written-corpus.mjs --acquire` agrega por idioma base, tag y total: documentos completos/parciales/no aplicables/no disponibles, marcas, grafemas que las contienen, asociación estructural y conteos por familia. Un resultado ausente, inválido o internamente incoherente se contabiliza como `unavailable`; nunca como cero marcas ni como éxito. Las salidas siguen excluyendo texto, IDs, huellas de contenido y spans.

Pruebas ampliadas en `tests/audit-owned-written-corpus.test.mjs`: equilibrio de estados por documento, no aplicabilidad fuera de las escrituras objetivo y privacidad del informe.
