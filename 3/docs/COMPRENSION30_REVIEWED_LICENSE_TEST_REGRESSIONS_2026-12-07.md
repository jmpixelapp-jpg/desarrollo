# COMPRENSIÓN-30 — Regresiones de pruebas por licencias revisadas

Fecha: 2026-12-07  
Rama: `fix/comprension30-reviewed-license-regressions-20261207`  
PR: #452, dependiente de PR #450

## Hallazgos corregidos

La política de #450 admite licencias que hayan sido revisadas individualmente y cuya evidencia por capa conceda explícitamente descarga, almacenamiento, procesamiento, entrenamiento, evaluación y uso comercial. La antigua batería de pruebas todavía codificaba una allowlist CC0/dominio público y por ello contradecía la nueva política.

También había dos problemas de pruebas:
- El paquete de weak supervision mezclaba fragmentos CC0 y CC-BY, pero una aserción exigía erróneamente que todos los ejemplos fueran CC-BY aunque solo un fragmento tenía esa licencia.
- La prueba del motor rechazaba por nombre licencias que #450 pretende evaluar por permisos reales, en lugar de comprobar la ausencia de permisos exigidos.

## Cambios de pruebas

- Verifica que la política no conserva una allowlist CC0/PD fija y que sigue exigiendo permisos comerciales.
- Comprueba CC-BY solo en los ocho ejemplos derivados del fragmento CC-BY y conserva CC0 en los fragmentos restantes.
- Acepta CC-BY 4.0 y CC-BY 3.0 US con revisión y permisos completos.
- Acepta anotaciones MIT cuando la capa de anotación tiene revisión y permisos propios.
- Rechaza NC cuando falta permiso comercial y ND cuando falta permiso de entrenamiento.
- Ajusta la aserción al mensaje real del validador estricto.

## Estado

Los cambios son únicamente de pruebas; no descargan corpus, no alteran modelos ni checkpoints y no acreditan entrenamiento nuevo. La verificación final depende de CI sobre el HEAD actualizado del PR.
