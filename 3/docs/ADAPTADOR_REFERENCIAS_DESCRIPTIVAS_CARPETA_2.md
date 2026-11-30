# Adaptador de referencias descriptivas revisadas de Carpeta 2

**ID:** INT-ADP-003  
**Versión:** 0.1.0  
**Estado:** implementación y 15 pruebas definidas; typecheck/build/CI pendientes.  
**Propietario:** Carpeta 3.  
**Productor:** `discoverReviewedDescriptiveReferences` de Carpeta 2 (`narrative-intelligence/reviewed-descriptive-references`).

## Propósito

Conectar las descripciones de personajes aprobadas previamente con las menciones literales encontradas en el documento actual. La salida puede alimentar los análisis de continuidad referencial, pero no confirma por sí misma la identidad del personaje.

## Entrada

- `snapshot`: documento y revisión que contienen la referencia actual.
- `sourceSnapshots`: snapshots históricos necesarios para verificar la evidencia que sustentó cada etiqueta aprobada.
- `discovery`: resultado serializado de `discoverReviewedDescriptiveReferences`, con hallazgos, estado, advertencias, omisiones y `processedProfileLabels`.

## Salida

Cada referencia conserva:
- ID original del hallazgo.
- Superficie literal y etiqueta normalizada.
- IDs de entidades candidatos.
- Candidatos de personaje, forma base o variante morfológica, revisión aprobatoria y fecha.
- Evidencia actual y evidencia histórica del perfil.
- Estado `candidate` o `ambiguous`; `reviewStatus` siempre `candidate`.

## Validaciones

1. Evidencia actual ligada exactamente al snapshot actual.
2. Evidencia de perfil vinculada a un snapshot histórico del mismo proyecto.
3. Extractos históricos y actuales idénticos a los rangos UTF-16 indicados.
4. Etiqueta aprobada idéntica a la evidencia histórica.
5. Candidatos exclusivamente de tipo character, con metadatos de aprobación válidos.
6. Variantes morfológicas conservan revisión base y dimensiones declaradas.
7. `entityIds` debe coincidir exactamente con los candidatos.
8. Estado ambiguous/candidate debe concordar con el número de identidades distintas.
9. Procedencia y versión del extractor verificadas; no se mezclan versiones.
10. Límites de 5.000 hallazgos/candidatos, 500 snapshots y 25 millones de unidades históricas de texto.

## Política semántica

- Una etiqueta aprobada en un perfil no aprueba automáticamente su asociación en menciones posteriores.
- Si una descripción pertenece a más de un personaje, se conservan todos los candidatos.
- No se deducen descripciones, rasgos, paráfrasis ni identidades que el productor no haya entregado.
- La evidencia histórica se conserva por separado de la evidencia del documento actual.
- El adaptador no vuelve a extraer entidades ni modifica el manuscrito.

## Pruebas y validación pendiente

Se definen 15 escenarios para candidato único, ambigüedad, resultados parciales, snapshots actuales e históricos, evidencia literal, procedencia de perfiles, clases de entidad, IDs candidatos, coherencia de estados, variantes morfológicas, IDs de revisión duplicados, normalización, procedencia del extractor, límites y determinismo/no mutación.

La suite completa debe ejecutarse en GitHub Actions. La existencia de los tests no equivale a una ejecución aprobada. También falta una prueba de integración cruzada que obtenga el resultado directamente del productor de Carpeta 2 con sus perfiles y snapshots reales.
