# Auditoría inicial del alcance del producto — 1 de diciembre de 2026

**Propósito:** separar capacidades observables de requisitos aún no demostrados.  
**Alcance de esta revisión:** inventarios de archivos de `1/`, `2/`, `3/` y `base de datos/Motor-Literario/`; lectura de README, arquitectura maestra, inventario compartido y especificaciones principales. No es todavía una auditoría línea por línea de todos los módulos.

## 1. Lo que sí está presente en el repositorio

| Dominio | Evidencia de estructura/código | Estado prudente |
|---|---|---|
| Ingesta, Unicode, estructura y recursos de idioma | `1/src`, `1/data/own-language-packs`, manifiestos y pruebas | Implementación parcial; recursos 30/30 presentes no equivale a revisión aprobada ni a runtime completo. |
| Extracción narrativa y conocimiento | `2/src`: menciones, candidatos, eventos/objetos, relaciones agente-acción-objeto, pronombres, evidencia, planificador y handlers | Base técnica sustancial; cobertura/precisión y conexión total deben medirse por capacidad. |
| Cronología y conocimiento de personajes | `base de datos/Motor-Literario/typescript/src/narrative-*` y pruebas correspondientes | Hay módulos de eventos, estados, relaciones, memoria/conocimiento, tiempo y ubicaciones; verificar operaciones completas desde el anfitrión. |
| Análisis literario y continuidad | `3/src`: auditorías de personajes, diálogos, causalidad, conflictos, ritmo, cronología, subtramas, coherencia global, continuidad de objetos y adaptadores | Base sustancial de diagnóstico; no equivale a corrector universal ni a cobertura profesional de los 30 idiomas. |
| Persistencia/sincronización | `base de datos/Motor-Literario/typescript/src/persistence`, `mldb-records.ts`, bridge y especificaciones MLDB | Hay persistencia local y sincronización; hay que probar el recorrido concreto de creación/reapertura del proyecto final. |
| Integración anfitrión-motor | `base de datos/Motor-Literario/docs/integration`, contratos y API TypeScript | Contratos existentes; falta verificar interfaz de producto completa y todas las operaciones requeridas por el alcance P0. |

## 2. Requisitos del producto sin implementación demostrada en esta auditoría

La revisión de nombres del árbol del runtime no encontró módulos dedicados a:

- Constructor/generador completo de idiomas ficticios (fonología, gramática, morfología, sintaxis, léxico y evolución).
- Motor cartográfico o editor/generador de mapas.
- Render cartográfico con capas, leyendas, escalas, geometría y exportación.
- Generador original de imágenes para personajes, animales, criaturas, objetos, vestuario, edificios, lugares y escenas.
- Aplicación anfitriona independiente completa con interfaz de creación y navegación para el usuario final.

**Importante:** una ausencia de archivo con un nombre obvio no prueba que no exista ninguna función parcial escondida en otro módulo. Estos puntos quedan como PENDIENTE_DE_AUDITORÍA/NO_DEMOSTRADO hasta inspeccionar exports, contratos, consumidores, pruebas y ejecución. No se deben declarar implementados.

## 3. Problema documental corregido

Antes de esta consolidación, algunos README presentaban cada carpeta principalmente como una fase de la secuencia de datos de 30 idiomas. Esa secuencia sigue existiendo, pero no describe por sí sola el producto completo. La arquitectura ahora establece:

- Área 1: ingesta + recursos lingüísticos + constructor de idiomas ficticios.
- Área 2: constructor de mundo + entidades + cartografía/modelo espacial + inteligencia narrativa.
- Área 3: interpretación + creación asistida + análisis y control de calidad.
- Anfitrión: interfaz, navegación, presentación y conexión de operaciones.

Los 30 idiomas de infraestructura y los idiomas ficticios creados por los usuarios son dos conceptos distintos.

## 4. Acciones P0

1. Inspeccionar el runtime anfitrión y su API pública para descubrir operaciones existentes de proyecto, idioma, universo, entidades, relaciones, tiempo, assets y tareas.
2. Construir un vertical slice funcional que cree y guarde un proyecto, un idioma ficticio mínimo, un mundo, lugares, personajes, relaciones, eventos y cronología; reabrirlo y auditar continuidad.
3. Añadir cartografía mínima ejecutable: coordenadas/geometrías, lugares vinculados, capas básicas y render/exportación verificable.
4. Resolver la generación visual: comprobar capacidades nativas permitidas por la política de desarrollo propio; si no existe un motor viable en dos días, dejar una capacidad de assets claramente acotada y no prometer generación de imagen terminada.
5. Integrar todas las operaciones al anfitrión, ejecutar tests y producir instrucciones de demostración.

## 5. Restricciones

- No incorporar código, bibliotecas, modelos, motores, APIs, servicios, diccionarios ni recursos funcionales de terceros.
- No enviar manuscritos a servicios remotos.
- No modificar automáticamente el manuscrito ni el canon.
- No presentar muestras sintéticas como corpus humanos.
- No declarar terminado un dominio por tener documentación o modelos de datos.
- Cada cierre debe indicar commit, prueba, resultado y alcance exacto.


## Corrección de reparto y prioridad del propietario — 1 de diciembre de 2026

La distribución de responsabilidades de este informe queda reemplazada por [ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md](ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md). El orden vinculante es:
1. Carpeta 1: runtime funcional de los 30 idiomas.
2. Carpeta 2: adquisición/preparación de datos de escritos en los 30 idiomas.
3. Carpeta 3: comprensión lingüística y narrativa de esos escritos.

El alcance de idiomas ficticios, mundos, mapas, imágenes, personajes, animales, objetos, interacciones, cronologías y tramas sigue siendo alcance general del producto, pero no debe sustituir ni adelantar estas tres prioridades.
