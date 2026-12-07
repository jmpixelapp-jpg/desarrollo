## 2026-12-07 — DATA-183: restringir Wikisource a transcripciones CC0

- Se detectó una discrepancia entre la política autorizada por el usuario (solo dominio público o CC0 verificable) y el preparador Wikisource, que admitía licencias de transcripción CC BY/CC BY-SA aunque la obra subyacente fuera de dominio público.
- Se endureció el gate de adquisición: la licencia declarada por la API MediaWiki debe ser CC0 1.0; las licencias CC BY y CC BY-SA se rechazan antes de solicitar el HTML. La licencia de la obra subyacente continúa exigiendo revisión por obra y jurisdicción.
- Se ajustaron las pruebas para que el caso permitido use CC0 y el caso CC BY-SA 3.0 quede explícitamente bloqueado. Se conserva el aislamiento privado, la procedencia y el hash del texto.
- Este cambio no afirma que se haya descargado corpus real ni añade documentos al inventario DATA-30.
- Próximo paso: ejecutar la suite específica y las integraciones; después buscar fuentes adicionales cuya licencia por documento sea verificable como dominio público o CC0.
