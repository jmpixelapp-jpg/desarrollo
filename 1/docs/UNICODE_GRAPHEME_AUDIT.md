# Auditoría de límites de grafemas Unicode

**Módulo:** \`src/unicode-grapheme-audit.ts\`  
**API pública:** \`auditGraphemeBoundaries\`, \`isGraphemeBoundary\`, \`isSafeGraphemeRange\`  
**Estado:** primera implementación funcional, integrada en la suite de recorrido técnico RUNTIME-30; todavía depende de `Intl.Segmenter` y no representa un motor independiente del runtime.

## 1. Objetivo y límites

El módulo calcula límites de grafemas extendidos sobre una instantánea textual sin modificarla. La tabla permite que los consumidores comprueben que los rangos UTF-16 no cortan una secuencia que el runtime considera un único grafema.

No sustituye:
- segmentación de palabras, oraciones, cláusulas o diálogo;
- detección de idioma o variante;
- normalización NFC/NFD;
- transliteración, morfología ni análisis sintáctico;
- validación de que un offset pertenece a la misma revisión (el consumidor debe comparar proyecto, documento y revisión).

Un grafema no equivale necesariamente a una letra, sílaba, palabra o unidad lingüística. En tailandés, chino y japonés, esta API no resuelve límites de palabras.

## 2. Modelo de entrada y resultado

Entrada:

\`\`\`ts
auditGraphemeBoundaries({
  projectId: "project-1",
  documentId: "document-1",
  revision: 4,
  text: "A e\u0301 😀"
});
\`\`\`

El resultado \`complete\` conserva identidad de proyecto/documento/revisión y expone:
- \`boundariesUtf16\`: índices ordenados que empiezan en 0 y terminan en \`text.length\`;
- \`graphemeCount\`: cantidad de intervalos consecutivos;
- \`codePointCount\`: puntos de código Unicode del texto bien formado;
- \`maxGraphemeLengthUtf16\`: mayor intervalo medido en unidades UTF-16;
- \`segmenter\` y locale \`und\`.

Cada grafema \`i\` ocupa \`text.slice(boundariesUtf16[i], boundariesUtf16[i + 1])\`. Los rangos son inicio inclusivo y final exclusivo, compatibles con el contrato de integración.

## 3. Seguridad y límites

- Máximo de entrada predeterminado: 4 Mi unidades UTF-16 (configurable hacia abajo).
- Máximo de grafemas: 2.000.000 (configurable hacia abajo).
- Identidad obligatoria: proyecto, documento y revisión no negativa.
- Se rechazan pares sustitutos UTF-16 aislados, límites inválidos, texto excesivo y presupuestos superados.
- Si el runtime no dispone de \`Intl.Segmenter\` o no cubre la secuencia completa, el resultado es \`unavailable\`; nunca se sustituye silenciosamente por una heurística menos precisa.
- No se devuelve una tabla parcial cuando se supera un límite.
- La tabla, el objeto resultado y la identidad de origen se congelan.

Los presupuestos impiden reservar tablas sin límite. Para libros mayores, se debe invocar por bloques o fragmentos canónicos y conservar el desplazamiento base del bloque al componer offsets absolutos. No se debe subir el límite de forma indiscriminada.

## 4. Implementación y determinismo

La segmentación usa ECMAScript \`Intl.Segmenter\` con granularidad \`grapheme\` y locale neutral \`und\`, sin dependencias npm ni servicios remotos. El texto original se mantiene idéntico.

**Límite importante:** las reglas de grafemas y los datos Unicode provienen del runtime (por ejemplo, ICU en Node.js y la implementación de internacionalización del navegador). Las versiones de runtime pueden incorporar revisiones Unicode y producir diferencias para secuencias nuevas o casos límite. No se declara que dos runtimes diferentes produzcan siempre la misma tabla. Para reproducir resultados se debe registrar runtime, versión y entorno de ejecución junto con el resultado de validación. La tabla calculada es una auditoría derivada; no debe tratarse como una transformación del texto fuente ni como dato canónico permanente sin registrar ese entorno.

## 5. Validación de rangos

- \`isGraphemeBoundary(audit, offset)\` verifica un offset exacto mediante búsqueda binaria sobre la tabla ordenada.
- \`isSafeGraphemeRange(audit, start, end)\` permite un rango solo si ambos extremos son límites de grafema, están dentro del texto y forman un intervalo válido.
- El llamador debe validar que \`audit.source.projectId\`, \`documentId\`, \`revision\` y la longitud corresponden a la instantánea exacta que está usando. El módulo no tiene acceso al repositorio de revisiones y no puede demostrar por sí mismo esa identidad externa.

Esta protección es deliberadamente adicional a la validación de pares sustitutos del mapa byte↔UTF-16: un offset puede estar entre puntos de código válidos y, aun así, separar un grafema (por ejemplo, entre una letra y su marca combinante).

## 6. Pruebas

La suite focalizada \`tests/unicode-grapheme-audit.test.mjs\` cubre:
- letras con marcas combinantes;
- emoji suplementarios, secuencias ZWJ y banderas regionales;
- texto RTL y mezcla de escrituras;
- CRLF como unidad de grafema;
- rangos seguros e intentos de cortar grafemas;
- texto vacío y pares sustitutos malformados;
- límites de texto/grafemas y ausencia de resultados parciales;
- identidad de revisión, determinismo e inmutabilidad.

Resultado focalizado de esta implementación: 11/11 pruebas aprobadas con Node.js 22.16.0 (ICU 77.1) y TypeScript global 5.8.3. Esta ejecución se hizo en un harness aislado del módulo; no representa \`npm test\` del paquete completo ni verifica TypeScript \`^5.9.3\`.

## 7. Próximos pasos

1. Mantener typecheck, build y suite completa como requisito de cada cambio; la integración de dos cohortes está validada en Node 22 CI (Área 1 1112/1112).
2. Ampliar casos negativos, combinantes, ZWJ, indicadores regionales, jamo y límites de fragmento por idioma; la suite integrada ya contiene una cohorte compleja sintética para cada idioma base.
3. Definir una política de entorno/runtime para resultados persistidos y regresiones entre versiones Unicode.
4. Conectar la validación de rangos a adaptadores de offsets sin acoplar este módulo a los paquetes de las otras áreas.
5. Diseñar procesamiento por fragmentos con desplazamiento base, cuidando grafemas que puedan extenderse más allá de una frontera de fragmento.

No se certifica cobertura lingüística completa ni soporte validado de los 30 idiomas mediante esta capacidad.


## Integración RUNTIME-30 — 2026-12-01

La auditoría de grafemas se ejecuta también desde el recorrido de documento canónico en `tests/runtime-30-integration.test.mjs`: dos muestras sintéticas por cada idioma base, 60 muestras, tres granularidades y 180 recorridos de segmentación. La cohorte compleja incluye marcas combinantes, vocalización, jamo, mezcla japonesa y otros casos de escritura. CI #4306 aprobó Área 1 1112/1112: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46773457564.

La cobertura ampliada no elimina la limitación principal: `Intl.Segmenter` sigue aportando los límites y depende del runtime/ICU. No se declara determinismo entre plataformas ni cierre RUNTIME-30.
