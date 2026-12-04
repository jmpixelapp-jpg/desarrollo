# DATA-164 — estado real de recepción de escritos humanos originales

**Fecha de ejecución:** 4 de diciembre de 2026  
**Evidencia:** [workflow #47274250611](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47274250611), job `144844276167`; artefacto agregado [#15812995456](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47274250611/artifacts/15812995456).  
**Fuente del resultado:** CSV de privacidad segura emitido por `report:human-acquisition-queue`; se examinó el contenido del artefacto y se agregaron sus 194 filas.

## 1. Resultado real

| Métrica | Resultado |
|---|---:|
| Idiomas base | 30 |
| Tags exactos | 97 |
| Familias por tag | 2 (literatura y diálogo) |
| Espacios de recepción | 194 |
| Espacios `not-received` | 194 |
| Documentos humanos originales recibidos | 0 |
| Espacios que cumplen mínimo estructural | 0 |

Las 194 filas del CSV tienen `documentsReceived=0`, `status=not-received` y `meetsStructuralMinimum=false`. El total agregado de documentos recibidos es cero. Este resultado no es una estimación ni una proyección: procede de una ejecución del generador real de la cola.

## 2. Requisitos de cada espacio

Cada combinación de tag exacto y familia requiere como mínimo:

- 3 documentos originales e independientes;
- 3 `sourceId` distintos y al menos 2 titulares internos distintos;
- al menos 2 géneros;
- particiones `development`, `validation` y `test`;
- declaración de bytes, SHA-256, procedencia, derechos y privacidad;
- revisión humana independiente del idioma, naturalidad, derechos y privacidad;
- verificación de firmas Ed25519 del creador y revisores tras la aprobación, con claves inscritas en el trust store.

Los 194 espacios representan 582 contribuciones documento-slot como mínimo si se completa cada espacio con tres documentos. Esa cifra no afirma 582 documentos únicos ni recibidos.

## 3. Separación de corpus y puertas

- Los 1.940 textos del snapshot técnico DATA-128 son corpus asistido por IA del proyecto; no son originales humanos certificados ni corpus gold.
- Los escritos externos del lote DATA-154 se admiten, si superan derechos, únicamente como entradas privadas para pruebas técnicas DATA-30 y validación posterior COMPRENSIÓN-30 bajo DATA-162. No pueden rellenar estos espacios de corpus propio/humano.
- Las plantillas y directorios creados por `prepare:original-intake` están vacíos y no constituyen adquisición.
- La cola es una herramienta de coordinación; no crea autores, documentos, derechos, firmas, identidades ni revisores.
- DATA-30, G-DATA-30 y G-EXTRACT-30 no cambian de estado por la ejecución de esta cola. COMPRENSIÓN-30 permanece bloqueada mientras no se satisfagan sus requisitos previos.

## 4. Acción requerida para cerrar esta brecha

La recepción debe realizarse por autores humanos reales para los tags/variantes y familias correspondientes. No completar los slots con texto generado por IA, traducciones de terceros, escritos externos de prueba, contenido de otro idioma ni autores/firmas inventados. Tras recibir contribuciones, ejecutar el preflight de intake, revisión independiente, atestación y verificación; luego regenerar el CSV y comprobar que los estados cambien con evidencia.

La salida agregada puede compartirse con coordinadores porque no publica manuscritos, IDs documentales, hashes individuales, rutas privadas ni identidades.
