# DATA-217 — cobertura externa por idioma y variante exactos

**Fecha:** 2026-12-08  
**Área:** adquisición DATA-30 e integración COMPRENSIÓN-30  
**Estado:** instrumentación integrada y validada con entrenamiento externo real en GitHub Actions (run `48105300459`, commit `314d13fcaa399168300142a1740e71087d974e88`).

## Cambio

El informe de entrenamiento ya diferenciaba la cobertura de DATA-77 (escritura original del proyecto) y la cantidad de ejemplos externos, pero no publicaba una matriz de cobertura externa por par exacto idioma/variante. Eso podía hacer que el 100% de cobertura del modelo combinado se interpretara erróneamente como 100% de cobertura de corpus externo.

Ahora el informe agrega:

- ejemplos externos por par `baseLanguage/languageTag`;
- ejemplos externos por tarea y par idioma-variante;
- idiomas base representados y ausentes en el corpus externo;
- tags exactos representados y ausentes de los 97 objetivos;
- porcentaje de cobertura externa calculado sobre tags exactos;
- validación que rechaza cualquier par externo no incluido en el catálogo oficial.

La cobertura del corpus original DATA-77 continúa informándose por separado.

## Salvaguardas

- No se relajan derechos ni reglas de admisión.
- No se amplía artificialmente la cobertura de variantes.
- Los ejemplos externos conservan sus splits y procedencia.
- No se publica texto fuente.
- La métrica es presencia de ejemplos admitidos, no competencia lingüística.

## Resultado real — ejecución 2026-12-08

La ejecución de entrenamiento externo terminó correctamente y produjo esta evidencia agregada:

| Fuente / métrica | Resultado |
|---|---:|
| Tatoeba CC0-1.0, documentos de entrenamiento | 86.954 |
| Idiomas base de Tatoeba | 20 |
| Wikisource, páginas admitidas | 32 |
| Obras Wikisource | 30 |
| Ejemplos narrativos externos después del límite estratificado | 4.240 |
| Ejemplos por tarea narrativa | 530 × 8 tareas |
| Idiomas base con ejemplos narrativos externos exactos | 30/30 |
| Tags exactos con ejemplos narrativos externos | 30/97 |
| Tags exactos ausentes del paquete narrativo externo | 67/97 |
| Cobertura por tag exacto del paquete narrativo externo | 30,93 % |

Los 30 tags representados son los tags base exactos de los 30 idiomas; la matriz **no** demuestra cobertura de 67 variantes regionales que permanecen ausentes. Tatoeba no infiere tags regionales: sus 86.954 registros fueron admitidos con languageTag igual a baseLanguage.

Wikisource aportó 32 páginas de 30 obras. El adaptador generó 46.840 ejemplos antes del límite y retuvo 4.240 mediante muestreo determinista estratificado por obra y tarea. El paquete narrativo se mantuvo en train-only. Los 4.240 ejemplos se distribuyeron en ocho tareas: character, memory, event, dialogue, reference, temporal, causal y coherence.

El generador autoregresivo también se entrenó con 89.040 documentos, 6.538.766 caracteres y 16.000 muestras de entrenamiento. En el test reservado obtuvo cross-entropy 3,9453, perplejidad 51,69 y exactitud del siguiente carácter 20,04 % sobre 5.000 muestras. Es un resultado experimental modesto; no acredita comprensión ni preparación para producción. El informe marcó goldEvaluation=false y productionEligible=false.

## Próximas prioridades

1. Ampliar variantes regionales con datasets CC0 exactos; no propagar automáticamente un tag base a sus regiones.
2. Priorizar idiomas con baja cobertura de caracteres y alta tasa de objetivos desconocidos.
3. Aumentar obras narrativas por idioma y mejorar el balance de señales positivas en memoria, causalidad y coherencia.
4. Ejecutar validación humana independiente antes de afirmar comprensión o calidad narrativa.
5. Mantener particiones externas train-only y test original reservado.
