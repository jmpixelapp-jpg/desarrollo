# Mapa reversible de offsets byte↔UTF-16

**Módulo:** `src/byte-utf16-offset-map.ts`  
**Ampliación:** UTF-32LE/BE integrada en la lectura completa e incremental.  
**Propósito:** relacionar posiciones de la fuente binaria con offsets UTF-16 del contrato 1.0.0 sin normalizar ni reescribir el texto.

## API

- `createByteUtf16OffsetMap({ bytes, encoding, bomLength?, checkpointIntervalBytes? })` construye un mapa serializable.
- `mapByteOffsetToUtf16(bytes, map, byteOffset)` convierte bytes a UTF-16.
- `mapUtf16OffsetToByte(bytes, map, utf16Offset)` realiza la conversión inversa.
- Las conversiones devuelven `complete` o `rejected`; nunca redondean ni inventan posiciones.

## Codificaciones y límites

Se admiten UTF-8, UTF-16LE, UTF-16BE, UTF-32LE, UTF-32BE y Windows-1252 declarado explícitamente. Se validan secuencias UTF-8 malformadas/truncadas, sustitutos UTF-16 aislados, unidades UTF-16 incompletas y scalars UTF-32 fuera de Unicode o truncados. El máximo duro es 64 MiB, alineado con el lector.

Los BOM UTF-8/16/32 se incluyen en los offsets absolutos de bytes y se excluyen del texto. UTF-32 utiliza un BOM de cuatro bytes. UTF-16 offset cero corresponde al primer byte posterior al BOM; offsets dentro del BOM se rechazan. La detección UTF-32 se realiza antes de UTF-16 para no interpretar `FF FE 00 00` como BOM UTF-16LE.

Solo son convertibles límites entre puntos de código. Un byte offset dentro de una secuencia UTF-8, unidad UTF-16 o scalar UTF-32 se rechaza. También se rechaza el offset UTF-16 que divide un par sustituto, como el interior de un emoji.

## Representación y coste

El mapa almacena checkpoints cada 4096 bytes por defecto, no una entrada por byte o carácter. La búsqueda del checkpoint es binaria y la conversión recorre el tramo desde ese punto hasta el offset. El intervalo es configurable entre 256 bytes y 1 MiB; se conserva el checkpoint final. El margen de checkpoint admite hasta cuatro bytes de avance para codificaciones UTF-8/16/32.

El mapa no incluye el buffer fuente ni su hash. El consumidor debe asociarlo al mismo buffer, documento y revisión que lo originaron. El tamaño se valida, pero no acredita igualdad del contenido: no reutilizarlo con otro buffer aunque tenga igual longitud.

## Integración

El lector TXT/Markdown construye el mapa tras decodificar correctamente y lo adjunta a `TextDocumentSnapshot.offsetMap`. Comprueba que la longitud UTF-16 coincide con el texto. La API se exporta desde `src/index.ts`.

## Pruebas y validación

La suite cubre ida y vuelta UTF-8, acentos, CJK, emoji, escrituras múltiples, BOM UTF-8/16/32, Windows-1252, límites dentro de caracteres, pares sustitutos, scalars UTF-32 inválidos, secuencias truncadas, checkpoints, determinismo y metadatos manipulados. La validación técnica procede del typecheck/build y CI integrados del mismo snapshot; no se infiere únicamente del número de pruebas focalizadas.


### Validación CI del snapshot UTF-32 — 2026-11-30

- Commit de código y pruebas validado: b18b9255d32296958e56ace582e86d05c5bf2cda.
- Workflow: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46518962044 — SUCCESS.
- Typecheck y build: áreas 1, 2 y 3 aprobadas.
- Pruebas: Área 1 710/710; Área 2 587/587; Área 3 1033/1033; integración cruzada 21/21. Fallos: 0.
- Cierre: la ampliación UTF-32LE/BE queda VALIDADA TÉCNICAMENTE en el lector TXT/Markdown completo, mapa byte↔UTF-16, streaming y cursor de reanudación 1.1.0.
- Alcance que sigue parcial: no se valida aquí extracción UTF-32 dentro de EPUB/DOCX/PDF, todas las codificaciones heredadas ni autodetección sin BOM. La ruta sin BOM requiere encoding explícito; sin ello se mantiene UTF-8 estricto.
- Cobertura lingüística: esta validación técnica no acredita idiomas adicionales de los 30 ni pares adicionales de las 870 direcciones de traducción.
