# DATA-30 — integridad y admisión granular de MOT v1.11

**Fecha:** 2026-12-11

El auditor ahora distingue registros no-artículo de artículos rechazados por JSON inválido, locale diferente, URL ausente/no HTTPS o texto demasiado corto. Esos registros se excluyen individualmente, se contabilizan por motivo y nunca llegan al entrenamiento. Los artículos restantes deben conservar idioma exacto, URL HTTPS, longitud mínima, licencia CC BY 4.0 y pertenecer a los assets fijados por SHA-256.

Cada uno de los nueve idiomas de MOT sigue requiriendo al menos 32 documentos train elegibles, y el muestreador del LM de caracteres, BPE-MLP y Transformer exige al menos una muestra real por idioma/fuente. Las particiones calibration/test no cambian.

El entrenamiento real y la evaluación siguen pendientes del nuevo CI; no se declara mejora de capacidad sin métricas comparables.
