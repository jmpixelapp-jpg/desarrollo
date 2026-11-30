# Mapa reversible de offsets byte↔UTF-16

**Módulo:** `src/byte-utf16-offset-map.ts`  
**Estado:** primera implementación funcional; validación focalizada completada, suite integrada pendiente.  
**Propósito:** relacionar posiciones de la fuente binaria con offsets UTF-16 del contrato 1.0.0 sin normalizar ni reescribir el texto.

## API

- `createByteUtf16OffsetMap({ bytes, encoding, bomLength?, checkpointIntervalBytes? })` construye un mapa serializable.
- `mapByteOffsetToUtf16(bytes, map, byteOffset)` convierte bytes a UTF-16.
- `mapUtf16OffsetToByte(bytes, map, utf16Offset)` realiza la conversión inversa.
- Las conversiones devuelven `complete` o `rejected`; nunca redondean ni inventan posiciones.

## Codificaciones y límites

Se admiten UTF-8, UTF-16LE, UTF-16BE y Windows-1252 declarado explícitamente. Se validan secuencias UTF-8 malformadas/truncadas, sustitutos UTF-16 aislados y unidades UTF-16 incompletas. El máximo duro es 64 MiB, alineado con el lector.

Los offsets de bytes son absolutos respecto al archivo e incluyen el BOM. El BOM se excluye del texto: UTF-16 offset cero corresponde al primer byte después del BOM. Los offsets dentro del BOM se rechazan.

Solo son convertibles límites entre puntos de código. Un byte offset dentro de una secuencia UTF-8/UTF-16 se rechaza. También se rechaza el offset UTF-16 que divide un par sustituto, como el interior de un emoji.

## Representación y coste

El mapa almacena checkpoints cada 4096 bytes por defecto, no una entrada por byte o carácter. La búsqueda del checkpoint es binaria y la conversión recorre el tramo desde ese punto hasta el offset. El intervalo es configurable entre 256 bytes y 1 MiB; se conserva el checkpoint final.

El mapa no incluye el buffer fuente ni su hash. El consumidor debe asociarlo al mismo buffer, documento y revisión que lo originaron. El tamaño se valida, pero no acredita igualdad del contenido: no reutilizarlo con otro buffer aunque tenga igual longitud.

## Integración

El lector TXT/Markdown construye el mapa tras decodificar correctamente y lo adjunta a `TextDocumentSnapshot.offsetMap`. Comprueba que la longitud UTF-16 coincide con el texto. La API se exporta desde `src/index.ts`.

## Pruebas y límites de validación

La suite nueva cubre ida y vuelta UTF-8, acentos, CJK, emoji, escrituras múltiples, BOM, UTF-16LE/BE, Windows-1252, límites dentro de caracteres, pares sustitutos, secuencias inválidas, checkpoints, determinismo y metadatos manipulados.

Validación focalizada ejecutada: Node.js 22.16.0, TypeScript global 5.8.3, typecheck correcto y 23 pruebas del mapa/lector aprobadas. Esto no sustituye ejecutar las 58 pruebas del paquete completo ni verifica la dependencia declarada TypeScript ^5.9.3.
