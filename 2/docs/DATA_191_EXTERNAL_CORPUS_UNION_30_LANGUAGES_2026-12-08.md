# DATA-191 — cobertura externa combinada de 30 idiomas base

**Fecha:** 2026-12-08  
**Área:** 2 — DATA-30  
**Informe estructurado:** `reports/data30-external-corpus-union-coverage-2026-12-08.json`

## Resultado medible

Los dos corpus externos actualmente admitidos, MASSIVE 1.1 y Tatoeba CC0, tienen presencia agregada en **30 de los 30 idiomas base** del catálogo de objetivos. Esto significa que cada idioma tiene al menos una fuente externa registrada; no significa que los 30 idiomas tengan el mismo volumen, las mismas tareas supervisadas ni competencia demostrada.

| Fuente | Datos reales | Idiomas base | Tarea supervisada / perfil |
|---|---:|---:|---|
| Amazon MASSIVE 1.1 | 479,109 ejemplos | 28 | Clasificación de intención, 60 clases |
| Tatoeba CC0 | 86,954 oraciones aceptadas | 20 | Perfil provisional de identificación de idioma en 5 idiomas |
| Unión de ambas | 30/30 con presencia | 30 | Cobertura de fuentes, no competencia general |

## Qué cubre cada fuente

- MASSIVE aporta 29 tags exactos, incluidos `id-ID` y `tr-TR`, y 28 idiomas base. Excluye `cs` y `uk`. El modelo auxiliar alcanzó 43.44% de accuracy y 39.30% de macro-F1 en un test independiente de 86,246 ejemplos. No entrenó generación narrativa ni una cabeza de slots.
- Tatoeba aporta 20 idiomas base: cinco con perfil de volumen suficiente para la evaluación provisional (`bn`, `en`, `fr`, `ru`, `uk`) y quince de bajo volumen. Sus diez ausentes coinciden con diez idiomas cubiertos por MASSIVE.
- `cs` y `uk` son los dos idiomas que Tatoeba aporta por encima del conjunto MASSIVE. `cs` permanece en volumen bajo; no se declara suficiente para entrenamiento narrativo.
- La evaluación Tatoeba es de identificación de idioma, no de comprensión semántica: 8,651 ejemplos evaluados y 98.36% top-1 sobre cinco idiomas, con confusiones ruso-ucraniano registradas.

## Interpretación correcta

1. La unión de fuentes sí elimina el hueco de presencia por idioma base: 30/30.
2. La cobertura de 97 variantes no está demostrada. MASSIVE contiene 29 tags exactos y Tatoeba registra 20 tags; no se deben convertir en 97/97.
3. La comprensión narrativa, memoria, causalidad, coherencia y generación no se demuestran con MASSIVE ni con la evaluación Tatoeba.
4. Los resultados bajos del baseline MASSIVE obligan a mejorar el modelo y analizar errores por idioma/clase antes de integrar esa cabeza en el motor principal.
5. Las prioridades inmediatas son aumentar el volumen checo, añadir supervisión narrativa/intent en ucraniano, ampliar variantes regionales exactas y entrenar la cabeza de slots.

## Auditoría automatizada

Se añadió `npm run audit:external-corpus-union --prefix 2` y su prueba unitaria. La auditoría compara los recibos MASSIVE/Tatoeba del registro con el informe agregado, verifica las sumas por split/locale/idioma base y falla si falta un locale real. También rechaza expresamente cualquier intento de convertir presencia por idioma base en cobertura demostrada de 97 variantes. El workflow Área 2–3 ejecuta esta auditoría después de compilar el área 2.

## Evidencia y procedencia

- MASSIVE 1.1: CC BY 4.0; checksum del archivo y modelo, split original y artefacto se registran en el JSON adjunto.
- Tatoeba: CC0-1.0; exportación `sentences_CC0.csv`, checksum, exclusiones, partición holdout y artefacto registrados en el JSON adjunto.
- Los informes públicos contienen métricas y recuentos agregados, nunca texto fuente, IDs de oraciones, IDs de trabajadores ni metadatos demográficos.
- Ninguna de estas importaciones modifica el inventario de escritos originales ni activa el runtime del producto.
