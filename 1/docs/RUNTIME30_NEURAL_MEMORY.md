# RUNTIME-30 — memoria neuronal vectorial efímera

**Estado:** primera implementación en rama; validación CI pendiente.  
**Módulo:** `src/runtime30-neural-memory.ts`.

## Funcionalidad implementada

- Construye vectores por mean-pooling de embeddings de caracteres aprendidos por el checkpoint neuronal propio, sumando la representación del idioma exacto.
- Conserva elementos en memoria de proceso mediante un almacén FIFO acotado; límite predeterminado 512 entradas.
- Recupera los elementos más próximos mediante similitud coseno.
- Filtra por etiqueta exacta de idioma de forma predeterminada; la recuperación entre idiomas requiere activación explícita.
- Permite reemplazar IDs, eliminar entradas y limpiar toda la memoria.
- Limita tamaño de texto y número de resultados.
- No serializa, no escribe archivos y no genera logs de contenido; las entradas viven solo en memoria del proceso.

## Contratos y privacidad

- El checkpoint debe tener el esquema RUNTIME-30 y embeddings/tags compatibles.
- Cada entrada exige ID no vacío, texto no vacío y tag canónico exacto del catálogo del proyecto.
- El módulo no almacena audio, identidad de hablantes ni metadatos demográficos.
- La API devuelve el texto almacenado al recuperar una entrada; el consumidor debe aplicar sus propias reglas de autorización y retención.
- La limpieza ocurre explícitamente con `forget` o `clear`; el FIFO elimina la entrada más antigua cuando se supera el límite.

## Límites conocidos

Este primer almacén es una memoria vectorial de recuperación basada en embeddings de caracteres. No es memoria episódica persistente, no mantiene un grafo de entidades, no resuelve contradicciones, no deduce hechos y no demuestra comprensión semántica. La similitud coseno de representaciones de caracteres puede recuperar coincidencias superficiales y debe evaluarse con consultas multilingües por tag antes de usarla en respuestas o razonamiento.

## Próximos pasos

1. Ejecutar tests de límite, determinismo, separación por idioma y recuperación cruzada.
2. Crear corpus de consultas/pares relevantes por idioma y medir Precision@k, Recall@k y MRR por tag.
3. Comparar mean pooling de caracteres con una futura tokenización por subpalabras/segmentación de escritura.
4. Añadir memoria estructurada de entidades/eventos solo con contratos de procedencia y evidencias; no convertir inferencias en hechos.
5. Evaluar políticas de retención y borrado antes de habilitar persistencia opcional.

