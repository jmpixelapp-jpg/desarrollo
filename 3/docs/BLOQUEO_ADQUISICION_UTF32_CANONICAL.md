# Bloqueo externo de adquisición — UTF-32 no llega al modelo canónico

**Detectado:** 2026-12-01  
**Fase:** A — obtención y preservación  
**Áreas propietarias:** 1 (lectura/modelo canónico) y 2 (adaptador consumidor)  
**Estado:** documentado para coordinación; sin cambios fuera de Área 3.

## Evidencia del código inspeccionado

### Área 1

- `1/src/text-document-reader.ts` declara `utf-32le` y `utf-32be` en `TextDocumentEncoding`, detecta sus BOM y contiene un decodificador UTF-32 que valida escalares Unicode.
- `1/src/byte-utf16-offset-map.ts` admite `utf-32le` y `utf-32be` y calcula unidades UTF-16 (incluidos pares sustitutos).
- Sin embargo, `1/src/canonical-document-model.ts` no admite esos valores en `isEncoding` (línea aproximada 133) ni en `isBom`; además, el cálculo de `expectedBom` solo contempla 0, 3 o 2 bytes (validación del mapa alrededor de las líneas 165–166). Por ello, un archivo que el lector puede decodificar como UTF-32 no puede superar íntegramente la validación del modelo canónico.

### Área 2

- `2/src/canonical-document-adapter.ts` declara `CanonicalInputOffsetMap.encoding` solo como UTF-8, UTF-16LE/BE y Windows-1252; `CanonicalInputSource.bom` también omite UTF-32.
- Aunque Área 1 amplíe el modelo, el adaptador de Área 2 seguirá rechazando el formato hasta actualizar sus tipos y validadores coordinadamente.

## Cambio sugerido a las áreas propietarias

1. Área 1: alinear `isEncoding`, `isBom`, `expectedBom` y la validación del mapa para UTF-32LE/BE y BOM de cuatro bytes.
2. Área 2: ampliar `CanonicalInputOffsetMap.encoding` y `CanonicalInputSource.bom` y sus validadores al mismo conjunto.
3. Verificar que los checkpoints no cortan escalares UTF-32 y que los offsets UTF-16 cuentan 2 unidades para caracteres suplementarios.
4. Mantener el rechazo estricto de secuencias truncadas, escalares sustitutos y valores superiores a U+10FFFF.
5. Actualizar fixtures y contrato coordinadamente; no declarar UTF-32 soportado por el solo hecho de que el lector binario lo decodifique.

## Riesgos

- Aceptar el encoding en el tipo sin actualizar el tamaño del BOM puede validar incorrectamente offsets desde el byte inicial.
- No alinear las áreas deja un modelo productor que el consumidor no puede adaptar.
- La normalización o reconstrucción del texto puede invalidar offsets; conservar la fuente exacta y mapas reversibles.

## Pruebas de aceptación

- UTF-32LE y UTF-32BE con y sin BOM cuando el formato lo permita.
- Caracteres BMP, suplementarios, marcas combinantes, CJK, RTL y texto mixto.
- Byte→UTF-16 y UTF-16→byte en límites válidos; rechazo dentro de un scalar/par sustituto.
- Reader→modelo canónico Área 1→adaptador Área 2→snapshot Área 3.
- BOM incorrecto, bytes truncados, surrogate scalar y scalar fuera de rango rechazados.
- Suites completas de Área 1, Área 2, Área 3 e integración 1→2→3.

## Límite de Área 3

Las rutas indicadas pertenecen a Áreas 1 y 2. Esta ficha propone la corrección y sus pruebas; no se modifican. La E2E actual de 30 idiomas cubre solo UTF-8 TXT y no debe confundirse con soporte de todas las codificaciones.
