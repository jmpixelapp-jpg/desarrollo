> **REGLA MAESTRA VIGENTE — 2026-12-04:** las carpetas 1/ (RUNTIME-30), 2/ (DATA-30) y 3/ (COMPRENSIÓN-30) se desarrollan simultáneamente y de forma continua. Ninguna espera el cierre o gate de otra para iniciar/continuar tareas independientes. RUNTIME-30 → DATA-30 → COMPRENSIÓN-30 ordena la integración y aceptación dependiente, no el inicio del trabajo. Los gates solo limitan la aceptación de su propia área y la integración que realmente dependa de una entrada faltante. Las órdenes históricas de espera o bloqueo quedan sustituidas como instrucciones operativas. Política completa: [DESARROLLO_PARALELO_3_AREAS.md](DESARROLLO_PARALELO_3_AREAS.md).

---

# Estado inicial verificable — fases 30 idiomas

**Corte de aceptación histórico:** 1 de diciembre de 2026. **Regla operativa actualizada:** 4 de diciembre de 2026 — las tres áreas trabajan en paralelo; los contadores conservan el corte y no deben confundirse con un estado CI actual.  
**Fuente de responsabilidades:** [arquitectura maestra](ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md).

| Fase | Contador de aceptación | Estado | Evidencia existente que NO debe confundirse con aceptación |
|---|---:|---|---|
| Carpeta 1 — RUNTIME-30 | **0/30 aceptados** | Abierta | Catálogo 30/30; recursos léxicos/ortográficos presentes 30/30, pendientes de revisión; 90 muestras sintéticas QA. No se ha acreditado el recorrido completo de runtime por idioma. |
| Carpeta 2 — DATA-30 | **0/30 aceptados** | Abierta | 90 borradores sintéticos originales, 3 por idioma; 0 documentos admitidos como corpus en la ingesta actual; recursos de vocabulario/ortografía no son documentos de escritos. |
| Carpeta 3 — COMPRENSIÓN-30 | **0/30 aceptados** | **Desarrollo activo en paralelo; aceptación pendiente** | Se han ejecutado métricas descriptivas/text-quality limitadas sobre 90 borradores sintéticos; eso no acredita comprensión lingüística/literaria completa ni aceptación por idioma. El trabajo independiente continúa mientras se integran progresivamente runtime y datos. |

## Definición de "datos reales" en este proyecto

El proyecto puede crear textos originales mediante el asistente para probar la adquisición y comprensión. Esos son documentos reales en el sentido de que contienen texto completo, identificador, hash y almacenamiento; su procedencia debe seguir marcada como **sintética/asistida por IA**. No se etiquetan como escritos humanos ni corpus empírico. Los textos humanos solo se incorporan si realmente fueron escritos por una persona y existe autorización verificable. No se permite copiar fuentes de terceros.

## Regla para actualizar el estado

Un idioma solo suma cuando cumple el criterio de aceptación de su fase y existe evidencia reproducible (archivo/registro, prueba, ejecución y commit). Los contadores no se heredan entre fases: RUNTIME-30 no implica DATA-30; DATA-30 no implica COMPRENSIÓN-30. La cobertura de un idioma en una fase no acredita las siguientes.

## Siguiente trabajo — registro histórico sustituido por desarrollo paralelo

La secuencia numerada siguiente conserva la propuesta del corte inicial del 1 de diciembre de 2026. **No es una instrucción vigente:** queda sustituida por la regla maestra de desarrollo simultáneo del 4 de diciembre y por `DESARROLLO_PARALELO_3_AREAS.md`.

Trabajo vigente: Área 1 continúa RUNTIME-30; Área 2 continúa DATA-30 (adquisición, preparación, custodia e ingesta); Área 3 continúa COMPRENSIÓN-30 sobre entradas autorizadas disponibles y fixtures identificados. Los gates de cada área condicionan su aceptación y las integraciones dependientes, no el inicio ni la continuación del trabajo independiente.
