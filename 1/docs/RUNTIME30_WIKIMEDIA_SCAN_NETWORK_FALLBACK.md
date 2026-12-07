# RUNTIME-30 — robustez de adquisición del escaneo indonesio

**Fecha:** 7 de diciembre de 2026  
**Área:** RUNTIME-30 / adquisición de fuentes PD/CC0  
**Estado:** implementación propuesta en PR #436; CI y reentrenamiento pendientes.

## Incidente observado

El entrenamiento privado #47751067247 adquirió y verificó varias obras de 26 idiomas base, pero se detuvo al recuperar el PDF exacto `commons-id-si-djamin-dan-si-djohan-1918`. El cliente Node `fetch` lanzó TypeError durante cinco intentos. El job eliminó el workspace temporal al fallar; no se produjo checkpoint promovible ni entrenamiento completo.

## Corrección

- Se conserva la fuente, su licencia de dominio público en Indonesia, su jurisdicción y su evidencia individual.
- Solo para el host exacto `upload.wikimedia.org`, tras fallos de red del `fetch`, se permite una alternativa `curl` acotada.
- La descarga usa HTTPS, redirecciones HTTPS limitadas, máximo de bytes por fuente, timeout, host final exacto, bytes no vacíos y hash posterior en el flujo existente.
- Los bytes se escriben bajo un directorio temporal privado y se eliminan en finally.
- No se cambia el allowlist, no se relajan derechos ni se usa fallback para otros hosts.

## Pruebas

- Simula los cinco fallos de Node fetch y verifica el fallback específico de Wikimedia.
- Rechaza una redirección a un host distinto.
- La prueba real de adquisición/entrenamiento en GitHub Actions debe repetirse; los tests no cuentan como descarga ni entrenamiento real.
