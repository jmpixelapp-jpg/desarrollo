> **DIRECTIVA DEL PROPIETARIO — 2026-12-03:** el trabajo de esta carpeta debe producir cambios reales de código/datos/pruebas directamente en `main`; no basta con planificar ni documentar. Consultar [Directiva de trabajo real y cierre](DIRECTIVA_TRABAJO_REAL_Y_CIERRE_2026-12-03.md). Respetar el reparto de áreas y no declarar terminado lo que no esté validado.

# Carpeta 1 — Inclusión efectiva de los 30 idiomas

Esta carpeta es responsable de **RUNTIME-30 (Área 1)**. Desarrolla en paralelo con DATA-30 (Área 2) y COMPRENSIÓN-30 (Área 3). Su objetivo es que los 30 idiomas oficiales estén configurados, soportados técnicamente y cubiertos por pruebas ejecutables. Ningún gate de esta carpeta autoriza ni condiciona el inicio del trabajo independiente de las otras dos.

La lista canónica, el orden de trabajo, las puertas de salida y las métricas están en [la prioridad maestra](../PRIORIDAD_MAESTRA_30_IDIOMAS.md).

## Entregables obligatorios
1. Catálogo canónico de exactamente 30 idiomas.
2. Configuración correcta de escritura y dirección, preservando Unicode.
3. Soporte y pruebas de lectura/normalización/segmentación aplicables a cada idioma.
4. Matriz de estado que muestre cada idioma individualmente.
5. Informe de pruebas observado, sin declarar cobertura por mera presencia en el catálogo.

## Criterio de cierre
30/30 idiomas configurados y probados para declarar RUNTIME-30 aceptado. Mientras se trabaja para alcanzar ese criterio, las áreas 2 y 3 continúan desarrollándose en paralelo; solo las integraciones que necesiten una capacidad runtime aún ausente esperan a esa capacidad concreta.

No ampliar el alcance a variantes regionales antes de completar los 30 idiomas base.