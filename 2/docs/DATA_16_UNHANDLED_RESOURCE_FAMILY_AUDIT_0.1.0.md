# DATA-16 — Inventario explícito de familias de recursos no implementadas

**Versión:** 0.1.0  
**Fecha:** 2026-12-01  
**Área:** 2 — Inteligencia narrativa y adquisición de señales  
**Estado:** IMPLEMENTADO; suite de Área 2 **885/885** y build aprobados; integración 2→3 **15/15** aprobada; workflows globales con fallos externos de Áreas 1 y 3.  
**Política:** contenido y algoritmos 100 % originales del proyecto; prohibido incorporar contenido de terceros.

## 1. Motivo

El escáner local de Área 1 ya procesa por rutas separadas las familias `lexicon`, `orthography-unicode` y los recursos JSONL `literary-corpus`, `dialogue-corpus` y `gold-evaluation`. Las familias restantes se contaban en `ignoredNonCorpusResourceCount`, pero no se conservaba su identidad por recurso ni su relación con variantes. Si un paquete contenía únicamente una familia aún no implementada, el resultado podía aparecer como `empty`.

Esto confundía dos situaciones diferentes: que no existiese ningún recurso declarado y que sí existiesen recursos pero el Área 2 aún no contase con parser para su familia.

## 2. Auditoría real de manifiestos

En el HEAD inspeccionado antes de este cambio se verificaron directamente los 30 manifiestos publicados:

| Comprobación | Resultado |
|---|---:|
| Paquetes / idiomas base | 30/30 |
| Etiquetas de variante declaradas | 97 |
| Recursos declarados | 90 |
| Recursos `lexicon` | 60 |
| Recursos `orthography-unicode` | 30 |
| Recursos `literary-corpus` | 0 |
| Recursos `dialogue-corpus` | 0 |
| Recursos `gold-evaluation` | 0 |
| Familias adicionales no implementadas | 0 |

Por tanto, en esta auditoría no se detectó una nueva familia publicada para importar. No se creó un parser especulativo ni se afirmó que hubiera corpus real disponible.

Los recursos léxicos y ortográficos existentes son material propio asistido por IA en revisión pendiente; no se clasifican como corpus escrito por humanos, anotación gold ni cobertura empírica.

## 3. Contrato añadido al reporte

El escáner agrega:

- `unhandledResourceCount`: número de recursos referenciados cuya familia aún no tiene parser en Área 2.
- `unhandledResourceFamilies`: recuento global por identificador de familia.
- `unhandledResources`: entradas limitadas a idioma base, ID de recurso, familia, estado `unsupported-family`, formato, estado de revisión y tags de variante que pertenecen al manifiesto.
- `unhandledResourceCount` y `unhandledResourceFamilies` en cada fila de idioma y variante.
- Los mismos contadores de alto nivel en el resumen CLI cuando se escribe un informe en disco.

No se exponen rutas internas, texto, excerpts, anotaciones, firmas, claves ni datos personales. Los recursos no admitidos no se abren, parsean ni pasan al extractor de corpus.

## 4. Regla de estado

La presencia de cualquier recurso de una familia no implementada fuerza el resultado global a `partial`, incluso si no existen recursos de familias ya soportadas. Así, un inventario formado únicamente por recursos desconocidos nunca se presenta como `empty` ni como `observed`.

El conteo heredado `ignoredNonCorpusResourceCount` se conserva por compatibilidad. `gateEffect` continúa siendo `none`; conocer que existe un recurso no equivale a obtener sus datos.

## 5. Prueba

Se añade un fixture sintético de manifiesto con una familia `narrative-morphology` todavía no implementada. La prueba exige:

1. Estado global `partial`, no `empty`.
2. Identidad de familia visible en el recuento global, idioma y variante.
3. Identificador del recurso preservado en el inventario separado.
4. Ruta y marcador privado ausentes del reporte.
5. Cero corpus ingestados y `gateEffect: none`.

El fixture valida el control de software y no suma documentos, muestras, idiomas, variantes ni anotaciones gold.

## 6. Resultado de adquisición y puerta

No cambia la cobertura empírica:

- G-DATA-30: **0/30** paquetes completos acreditados.
- G-EXTRACT-30: **0/30** idiomas con extracción integral validada.
- Corpus literario/dialogal humano recibido: **0 documentos**.
- Interpretación: **BLOQUEADA**.

## 7. Próximo paso operativo

Recibir corpus originales creados dentro del proyecto por autores humanos para las variantes objetivo, mantener los archivos y claves privadas fuera de Git, autenticar las firmas reales de creador y revisores competentes, revisar derechos/privacidad/originalidad y ejecutar el intake local. Cuando aparezca una familia nueva, inspeccionar su esquema y procedencia antes de desarrollar un parser propio específico. No usar corpus, textos, traducciones, fixtures o datos de terceros bajo ninguna finalidad.


## 8. Corrección y verificación CI — DATA-16.1

La primera ejecución detectó que el mapa de familias por variante tenía prototipo nulo. El productor convierte ahora ese mapa en un objeto ordinario al preparar la vista pública, preservando la estructura interna segura. Esto resuelve la comparación estricta del contrato y mantiene la serialización estable.

Commit correctivo: `97056365811b395e11904208a8f1d48f5c7ef54b`.

- Typecheck/build: aprobado.
- Pruebas de Área 2: **885/885 aprobadas**.
- Integración real Área 2→3: **15/15 aprobadas**.
- Suite de Área 3: tres pruebas fallidas (601, 630, 631), no modificadas por este cambio.
- Workflow 1→2→3: Área 2 aprobada; fallos en suites ajenas de Área 1 y Área 3; integración cruzada 21/21 aprobada.

Referencias: [CI Área 2→3](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46692971711), [CI cruzada](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46692971698).

La evidencia CI acredita la regresión técnica en el estado publicado; no abre las puertas lingüísticas. G-DATA-30 = 0/30, G-EXTRACT-30 = 0/30 integral y corpus humano recibido = 0.
