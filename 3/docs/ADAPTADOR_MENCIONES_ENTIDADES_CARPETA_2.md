# Adaptador de menciones de entidades desde Inteligencia Narrativa

**ID:** INT-ADP-001  
**Versión:** 0.1.0  
**Estado:** implementado en código; validación integral pendiente.  
**Propietario:** Carpeta 3.  
**Fuente:** salida serializada de `discoverEntityMentions` de Carpeta 2.

## Objetivo

Conectar el primer productor narrativo disponible de Carpeta 2 con el consumidor de recurrencia de entidades de Carpeta 3. El adaptador transforma hallazgos ya extraídos; no vuelve a buscar nombres, no resuelve identidades y no crea entidades.

## Flujo

1. Carpeta 2 ejecuta explícitamente `discoverEntityMentions` con su instantánea y catálogo de entidades.
2. El anfitrión entrega a Carpeta 3 la misma instantánea y el resultado serializado.
3. `adaptNarrativeEntityMentions` valida procedencia, proyecto, documento, revisión, candidatos y evidencia.
4. El adaptador convierte la evidencia al contrato local de Carpeta 3, incorporando `projectId` desde la instantánea validada. El contrato de evidencia de Carpeta 2 no contiene ese campo.
5. Las menciones `supported` se agrupan por `entityId`; las `ambiguous` se excluyen y se contabilizan.
6. Se devuelve el informe de recurrencia junto con estado, versión del extractor, advertencias y omisiones upstream.

## Contrato público

Entrada:
- `requestId`: identificador de la solicitud explícita.
- `snapshot`: instantánea exacta del mismo proyecto/documento/revisión usada por Carpeta 2.
- `discovery`: resultado serializado de `discoverEntityMentions`.
- `minOccurrences`: umbral opcional, delegado al analizador existente.

Salida:
- `status`: `complete` o `partial`, heredado del productor.
- `source`: nombre/versión del extractor, cantidad recibida, estado, advertencias y omisiones originales.
- `recurrence`: informe de recurrencia ya existente.
- `warnings` y `omissions`: información que el anfitrión debe conservar.

## Validaciones

- Solo acepta hallazgos `entity-mention` con estado `supported` o `ambiguous`.
- Exige procedencia `narrative-intelligence/entity-mentions` y una única versión de extractor por resultado.
- Exige coincidencia de `projectId`, `documentId`, `revision` y `excerpt === snapshot.text.slice(start, end)`.
- Rechaza offsets de inicio o fin que dividan un par sustituto UTF-16; una mitad de carácter no es evidencia textual válida aunque coincida con `slice()`.
- Comprueba que `entityIds` coincide con los candidatos y que la cantidad de candidatos concuerda con el estado.
- Exige exactamente una evidencia textual por mención.
- Límite de 10.000 hallazgos; no recorta silenciosamente.
- No fusiona entidades ni promueve ambigüedades.
- El consumidor de recurrencia sigue comprobando duplicados, clases de entidad y límites.

## Límites conocidos

- La integración cubre únicamente el productor de menciones nominales explícitas disponible hoy en Carpeta 2; no representa coreferencia, eventos, relaciones, diálogo ni el grafo narrativo completo.
- La identidad de las entidades depende del catálogo/proceso de revisión de Carpeta 2.
- Recurrencia no significa redundancia, exceso de menciones ni problema literario.
- La evidencia y los offsets siguen anclados al texto original; no se normaliza ni modifica el manuscrito.
- El paquete 2 declara pendientes su typecheck/build/tests integrales; por tanto, esta integración contractual no certifica la validez integral del productor upstream.

## Pruebas

Se añadieron pruebas para adaptación positiva, homónimos ambiguos, estado parcial y propagación de advertencias/omisiones, aislamiento de proyecto/revisión/documento, evidencia alterada, offsets fuera de rango, estado/candidatos incoherentes, procedencia/versiones mezcladas, límites, mensajes diagnósticos largos y determinismo. La ejecución de la suite completa de Carpeta 3 queda pendiente de CI para el commit final.


## Integridad de límites Unicode (2026-11-30)

El adaptador valida que ambos extremos de la evidencia delimiten caracteres completos. Se incorporó una comprobación específica para pares sustitutos UTF-16 y pruebas de regresión para rechazar tanto la mitad alta como la mitad baja de un carácter suplementario. La validación ocurre antes de enviar la mención al analizador de recurrencia. No cambia el contrato de entrada/salida ni la versión 0.1.0.
