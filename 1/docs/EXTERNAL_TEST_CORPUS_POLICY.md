# Área 1 — pruebas con material externo

<badge color="warning">Política vigente: no descargar ni importar material externo para pruebas</badge>

Esta ficha sustituye cualquier instrucción anterior que permitiera usar Tatoeba CC0 u otro corpus externo en pruebas en memoria. La fuente normativa es [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md), con las instrucciones obligatorias en [AGENTS.md](../../AGENTS.md).

## Regla

Se puede consultar lícitamente material externo —textos, corpus, diccionarios, traducciones, transcripciones, anotaciones, documentación de modelos/pesos y recursos lingüísticos publicados— únicamente como referencia para desarrollar nuestros propios componentes de forma independiente.

No descargar, copiar, importar, guardar, procesar ni usar texto externo como fixture de prueba, aunque la fuente indique CC0 o dominio público. Tampoco entrenar/ajustar modelos, generar perfiles desde material de terceros, redistribuirlo ni incorporarlo al producto.

## Material de prueba autorizado

- Fixtures originales creados por el proyecto.
- Ejemplos sintéticos generados para probar comportamiento técnico.
- Textos escritos específicamente para la prueba por autores que cedan derechos de uso claros al proyecto.

No utilizar frases, párrafos, traducciones, transcripciones, ejemplos o archivos descargados de sitios externos.

## Herramientas históricas

Los ejecutores `acquire-cc0-test-corpus.mjs`, `acquire-tatoeba-corpus.mjs`, los importadores Common Voice y sus workflows se encuentran bloqueados. Su código y fixtures históricos se conservan para inspección estática, pero no se deben ejecutar para obtener o procesar texto externo.

La existencia de un catálogo, licencia CC0, permiso de acceso o resultado de una ejecución anterior no reactiva estos ejecutores. Una excepción futura requiere autorización específica del propietario y revisión de derechos para la operación exacta.
