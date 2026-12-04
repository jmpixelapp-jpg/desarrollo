# DATA-142 — telemetría de adquisición por página Tatoeba

> **HISTÓRICO / SUPLANTADO — NO EJECUTAR:** esta ficha describe un pipeline, adquisición, auditoría o importación anterior de material lingüístico externo. La política vigente `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03` permite solo consulta lícita como referencia para desarrollo independiente; no autoriza copiar/descargar, importar, procesar, probar con texto externo, entrenar, redistribuir ni integrar esos materiales. No reutilizar corpus, perfiles o resultados históricos. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).


**Área:** Carpeta 1  
**Rama:** `main`  
**Estado:** implementación y regresión publicadas; CI pendiente de cierre  
**Fecha:** 2026-12-02

## Problema

Los lotes grandes pueden tardar varios minutos antes de completar un idioma. La telemetría previa se emitía solo al finalizar cada idioma, por lo que una descarga larga podía parecer detenida y era difícil distinguir una espera del proveedor, paginación o procesamiento.

## Cambio

El importador emite un evento `tatoeba-page-complete` después de procesar cada página aceptada. El evento contiene únicamente:

- idioma base y código de Tatoeba;
- licencia consultada;
- número de página por idioma y por licencia;
- número de filas recibidas;
- nuevas filas aceptadas en esa página;
- total aceptado acumulado para el idioma;
- objetivo de filas y si queda otra página.

No incluye frases, fragmentos, nombres de colaboradores, URLs de consulta ni identificadores de oraciones. El callback se propaga por el importador CLI, la preparación privada y el pipeline combinado de entrenamiento.

## Uso en CI

El paso ampliado DATA-138 imprime ambos eventos: progreso por página para observar el avance de red y progreso por idioma para cerrar los totales. La telemetría no cambia el orden secuencial de consultas ni aumenta la tasa de peticiones a Tatoeba.

## Prueba

La prueba `tatoeba-corpus-regression.test.mjs` simula una página con un registro y comprueba:
- un único evento de página;
- idioma, licencia, paginación y recuentos correctos;
- ausencia total del texto de la oración en el evento.

## Evidencia CI

La prueba de la telemetría quedó integrada en la suite de Área 1. Workflows:
- [#47025931751](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47025931751): `success`, **1.759/1.759 pruebas PASS**, cero fallos.
- [#47025950655](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47025950655): `success`, **1.759/1.759 pruebas PASS**, cero fallos.

## Seguridad y límites

Los eventos son contadores, no una auditoría. No sustituyen manifiestos, hashes, atribución, revisión de privacidad ni validación lingüística. Una página procesada no se cuenta como corpus aceptado hasta que el lote completo pasa auditoría y lector verificado.
