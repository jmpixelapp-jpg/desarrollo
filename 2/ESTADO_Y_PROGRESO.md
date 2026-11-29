# Estado y progreso — CARPETA 2 — INTELIGENCIA NARRATIVA Y BASE DE CONOCIMIENTO

**Estado inicial:** área preparada para desarrollo independiente.  
**Identificador:** `narrative-intelligence`  
**Versión del contrato de integración:** `1.0.0`

## Alcance
## Misión exclusiva
Construir el subsistema que **comprende y organiza lo que ocurre en la obra** a partir de texto estructurado y evidencias. Debe recuperar información con precisión, mantener ambigüedades visibles y formar un conocimiento narrativo verificable.

### Incluye
- Detección de menciones y candidatos de entidades: personajes, animales, lugares, objetos, grupos, instituciones y conceptos.
- Resolución de identidad, nombres, alias, homónimos, cambios de nombre, identidades ocultas y fusiones solo con autorización explícita.
- Correferencia nominal, pronominal, descriptiva y elíptica; sujetos omitidos, hablantes y participantes del diálogo.
- Acciones, predicados, participantes, roles semánticos, estados, intenciones explícitas y cambios de estado.
- Acontecimientos, escenas como unidades referidas por la ingesta, secuencias, cadenas de eventos y vínculos explícitos.
- Relaciones entre personajes y sus transiciones, alianzas, conflictos y cambios, siempre con evidencia.
- Conocimiento de personajes: qué sabe, cree, ignora, descubre, oculta, comunica o recibe cada personaje y cuándo.
- Ideas, temas, observaciones, preguntas y respuestas, compromisos, promesas, secretos, revelaciones y asimetrías de información.
- Objetos, atributos, posesión, localización, estados y trayectorias.
- Lugares, presencia, desplazamientos y transiciones.
- Referencias temporales, anclas, intervalos, simultaneidad y orden parcial de acontecimientos.
- Grafo de conocimiento narrativo, afirmaciones, procedencia, historial y actualizaciones incrementales.
- Resolución de contradicciones entre afirmaciones narrativas, sin decidir silenciosamente cuál es verdadera.

### No incluye
- Leer binarios ni reconstruir maquetación/OCR: consume el resultado de Carpeta 1.
- Diagnóstico de ortografía, gramática editorial, estilo, ritmo o calidad del texto.
- Dictaminar si una novela funciona, si una trama está bien cerrada o recomendar reescrituras.
- Modificar el manuscrito o confirmar automáticamente el canon del escritor.
- Crear interfaz gráfica o ejecutar procesos por cuenta propia.


## Estado de capacidades
| Capacidad | Estado | Evidencia / ubicación | Pendiente |
|---|---|---|---|
| Instrucciones y límites de trabajo | Implementado | `INSTRUCCIONES_IA.md` | Revisar en cada sesión |
| Contrato común | Definido | `CONTRATO_INTEGRACION.md` | Mantener compatibilidad |
| Arquitectura interna del paquete | Pendiente de auditoría | — | Inspeccionar antes de duplicar |
| Implementación funcional | Pendiente de auditoría | — | Inventariar código existente |
| Pruebas automatizadas propias | Pendiente de auditoría | — | Crear/ejecutar |
| Adaptador público integrable | Pendiente | `src/index.ts` por crear | Implementar y probar |
| Documentación técnica de algoritmos | Pendiente | `docs/` | Documentar cada capacidad |

**Importante:** «Pendiente de auditoría» no significa que no exista trabajo previo en el repositorio principal. Significa que esta carpeta todavía no ha demostrado que lo contenga o lo integre.

## Límites y riesgos conocidos
- Una mención no prueba identidad; una acción no prueba intención; sucesión no prueba causalidad.
- No convertir hipótesis en hechos confirmados.
- Diferenciar explícito, inferido, ambiguo, insuficiente y contradicho.
- La confianza numérica solo se usa si tiene calibración y significado documentado.
- No fusionar fichas ni eliminar candidatos automáticamente.
- Toda afirmación debe enlazar una o varias evidencias exactas y preservar revisión, offsets y procedencia.
- El grafo debe distinguir relaciones declaradas por el escritor de relaciones candidatas extraídas.

## Última validación
- Typecheck: no ejecutado.
- Build: no ejecutado.
- Tests: no ejecutados.
- Integración cruzada: no ejecutada.

## Próxima acción
Auditar el dominio correspondiente en el motor existente, registrar inventario con rutas y estado real, y comenzar la primera implementación autónoma dentro de esta carpeta.
