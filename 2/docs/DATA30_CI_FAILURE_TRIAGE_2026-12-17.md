# DATA-30 — estado de validación CI y bloqueo actual

**Fecha de observación:** 2026-12-17  
**Ámbito de esta nota:** exclusivamente `2/`  
**Rama observada:** `main`  
**Commit observado:** `7a742436c9f43d89623365de8b9356476a62e70c` — `docs(data30): clarify missing-profile runs cannot be paired`

## Evidencia comprobada

En el commit indicado se ejecutaron dos workflows de integración:

| Workflow | Run | Resultado relevante |
|---|---:|---|
| Cross-area contract integration | [50086376920](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50086376920) | Build/type-check de Área 2: **success**. Suite unitaria de Área 2: **failure**. |
| Area 2-3 narrative integration | [50086376971](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50086376971) | Build/type-check de Área 2: **success**. Auditoría de corpus original: **success**. Suite unitaria de Área 2: **failure**. Integración real 2→3: **success**. |

En el primer workflow también terminaron correctamente la compilación y las suites de Áreas 1 y 3, la auditoría de las muestras base y las pruebas de integración transversal. En el segundo, la compilación y la suite de Área 3 y las pruebas de integración 2→3 terminaron correctamente.

## Interpretación estricta

- La compilación/type-check de `2/` pasa en ambos workflows observados.
- La suite unitaria completa de `2/` **no está verde** en el commit observado. Por tanto, DATA-30 no debe declararse validado ni cerrado.
- Las pruebas de integración 2→3 que aparecen como success no sustituyen la suite unitaria fallida de Área 2.
- La auditoría de corpus asistido por IA que aparece como success no demuestra autoría humana, evaluación gold, comprensión semántica ni aptitud de producción.
- Esta evidencia no permite identificar por sí sola qué test individual falló: los resúmenes de pasos solo exponen el resultado agregado. No se inventa una causa ni se atribuye el fallo al modelo neuronal.

## Siguiente acción técnica obligatoria

1. Obtener el log detallado del paso **Run Folder 2 unit suite** de los dos runs anteriores.
2. Aislar la primera excepción reproducible y su test exacto; distinguir regresión de producción, fixture obsoleto y fallo ambiental.
3. Corregir únicamente el componente responsable dentro de `2/`, añadiendo una regresión específica.
4. Ejecutar de nuevo build/type-check y la suite completa de `2/`; después repetir los dos workflows de integración.
5. Mantener separados los resultados de adquisición, preparación, admisión al feed, muestras realmente consumidas por MLP/Transformer y métricas held-out. No declarar mejora neuronal sin comparación pareada con el mismo split y perfil efectivo.

## Restricción de evidencia

Esta nota registra resultados publicados por GitHub Actions. No afirma que se haya ejecutado localmente el entrenamiento ni la suite desde esta sesión. Los informes privados de entrenamiento y checkpoints deben permanecer fuera del repositorio; no publicar texto de corpus, identificadores privados ni secretos.
