# DATA-165 — recuperación de candidatos HTML para DATA-154

**Fecha:** 4 de diciembre de 2026  
**Rama:** `area2/data165-recover-wikisource-html-gaps`  
**Base:** PR #322 (DATA-154), sin modificar su rama de trabajo  
**Alcance:** cuatro filas del manifiesto de adquisición de prueba; solo HTML de Wikisource  
**Estado:** preparados como candidatos; la adquisición, la licencia REST y la revisión independiente deben confirmarse en CI

## Cambios incluidos

| Idioma | Cambio | Evidencia de obra/edición | Estado |
|---|---|---|---|
| Chino (`zh`) | Corrige el título API de `阿Ｑ正傳` a `阿Q正传` | [Página Wikisource](https://zh.wikisource.org/zh-hans/阿Q正传) | La ruta se corrigió; debe confirmarse la descarga de revisión |
| Ruso (`ru`) | Sustituye la fila pendiente por capítulo de la edición anterior a 1931 | [Capítulo, edición 1837](https://ru.wikisource.org/wiki/Евгений_Онегин_(Пушкин)/1837_(ДО)/Глава_1) | Candidato: Pushkin (1799–1837), publicación inicial 1825, edición 1837 |
| Neerlandés (`nl`) | Reemplaza la obra completa por un segmento delimitado para evitar descargar el texto íntegro | [Max Havelaar, Deel 29](https://nl.wikisource.org/wiki/Max_Havelaar/Manuscriptindeling/Deel_29) | Candidato: Multatuli, impresión citada de 1881; el capítulo contiene texto |
| Tailandés (`th`) | Sustituye el pendiente por una página HTML con texto completo y fuente enlazada | [นิราศเมืองเพชร](https://th.wikisource.org/wiki/นิราศเมืองเพชร) · [edición escaneada de 2466/1923](https://th.wikisource.org/wiki/ไฟล์:ประชุมนิราศ_(๒)_-_๒๔๖๖.pdf) · [autor](https://th.wikisource.org/wiki/ผู้สร้างสรรค์:สุนทรภู่) | Candidato: Sunthon Phu (1786–1855), edición identificada de 1923 |

## Verificaciones previas a integrar

- La página tailandesa contiene el poema en HTML. La ficha del volumen escaneado identifica una compilación de 1923 que incluye *Nirat Mueang Phet* entre las obras de Sunthon Phu; el registro de autor declara que murió en 1855. La correspondencia entre la transcripción HTML y esa edición debe revisarse antes de tratarla como recibo definitivo.
- La página rusa identifica autor y fechas: Pushkin (1799–1837), primera publicación de la primera parte en 1825 y edición titulada 1837. La misma página declara el estatus de dominio público bajo la legislación rusa. El filtro BR/US del importador sigue siendo solo un filtro conservador de fechas.
- La página neerlandesa declara que el texto sigue la quinta impresión de 1881. Se usa el segmento 29, no el libro entero, para reducir fallos de tamaño/tiempo.
- La página china ahora usa el título simplificado que aparece en la ruta actual. La licencia de la transcripción se verificará desde el endpoint REST en la ejecución.

## Prueba añadida

`wikisource-test-corpus.test.mjs` ahora lee el manifiesto de producción y exige que estos cuatro idiomas tengan:
- un registro base explícito;
- una ruta de obra concreta y una fuente de edición fechada;
- fechas dentro del filtro conservador;
- evidencia HTTPS;
- estado `candidate` y resultado positivo del filtro de fechas.

La prueba solo verifica el manifiesto; no simula que haya habido descargas. La aceptación de cada fuente sigue dependiendo de una ejecución real que capture `pageId`, `revisionId`, licencia de transcripción, texto extraído y observación real.

## Límites obligatorios

1. Estas filas son candidatas, no una certificación legal ni lingüística.
2. La licencia de transcripción se valida separadamente de los derechos de la obra y de la edición.
3. La salida completa permanece en el workspace privado excluido de Git; Actions solo publica métricas agregadas.
4. No se incorporan estos textos al inventario original `DATA-30`, entrenamiento, runtime, producto ni corpus humano.
5. No se infieren variantes regionales ni se convierte este resultado en cobertura de los 97 tags.
6. Los candidatos PDF de `ur`, `tr`, `fa` y parte de `ta` requieren un flujo separado; no deben forzarse en el importador HTML.

## Criterio de resultado

La siguiente ejecución debe informar por idioma si descargó una revisión real, si superó licencia/tamaño/extracción y si el observador terminó completo o parcial. Los conteos del manifiesto y los tests unitarios no cuentan como adquisición.
