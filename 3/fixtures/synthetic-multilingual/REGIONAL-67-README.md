# Muestras sintéticas regionales — 67 variantes adicionales

**Estado:** fixtures sintéticos redactados para pruebas; no son documentos humanos ni corpus real.  
**Esquema:** `synthetic-test-1.0.0`  
**Cobertura de este archivo:** 67 etiquetas regionales/no base, una muestra por etiqueta. Se complementa con `synthetic-smoke-30-languages.jsonl` (30 etiquetas base), para un total nominal de 97/97 etiquetas cubiertas por fixtures sintéticos.

## Criterios

- Todos los textos fueron redactados para esta suite y llevan `humanAuthored: false`, `thirdPartySource: false`.
- Se han introducido diferencias léxicas, ortográficas o de registro donde resultan apropiadas para pruebas de enrutamiento regional.
- Las adaptaciones no han sido validadas por hablantes nativos ni por revisores independientes. No deben considerarse representaciones definitivas de cada comunidad.
- Las etiquetas son identificadores de prueba. En especial, etiquetas amplias como `zh`, `no` o `es-419` no describen por sí solas una única norma uniforme.
- Las etiquetas `nb`, `nb-NO`, `nn` y `nn-NO` se asignan al idioma base `no` en el campo `language`, conservando la etiqueta completa en `variantTag`, conforme al contrato del catálogo de Área 3.
- Los ejemplos árabes dialectales, las variantes de escritura china y las variantes noruegas requieren revisión experta antes de cualquier evaluación lingüística.
- La cobertura 97/97 es cobertura de etiquetas en fixtures, no cobertura estadística, humana, dialectal exhaustiva ni evidencia de calidad.

## Reparto

| Métrica | Valor |
|---|---:|
| Variantes adicionales | 67 |
| Muestras por variante | 1 |
| Particiones de prueba | development / validation / test |
| Procedencia humana | 0 |
| Fuentes de terceros | 0 |

## Restricciones de uso

No importar estos registros en el adaptador de readiness de corpus humano. No crear hashes/evidencias ficticias, derechos aprobados, revisiones gold ni estados `READY_OFFLINE`. Su uso se limita a tests de etiquetas, serialización, Unicode y comportamiento preliminar de tokenización.
