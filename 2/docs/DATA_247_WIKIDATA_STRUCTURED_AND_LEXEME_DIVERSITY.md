# DATA-247 — auditoría de Wikidata estructurado y diversidad morfológica

**Fecha:** 2026-12-08  
**Estado:** artefactos reales inspeccionados; debilidad de diversidad identificada; consulta de Lexemes mejorada y nueva adquisición en ejecución.

## Wikidata estructurado CC0 — ejecución 47981190921

- Artefacto: `data30-wikidata-cc0-47981190921`.
- Derechos: CC0-1.0.
- Consultas completadas para 29 de 30 idiomas; `no` falló por timeout.
- 870 relaciones estructuradas obtenidas: 30 por idioma con datos.
- Dataset de tarea semántica: 748 train, 67 dev, 55 test.
- La separación se realiza por ID de entidad sujeto para evitar fuga entre particiones.
- Las relaciones son triples/relaciones estructuradas; no se transforman en frases artificiales.
- No equivale a comprensión contextual ni a razonamiento semántico validado por humanos.
- No cubre las 97 variantes.

## Wikidata Lexemes CC0 — ejecución auditada 47981834914

- Artefacto: `data30-wikidata-lexemes-cc0-47981834914`.
- 11.579 filas: 9.940 train, 760 dev y 879 test.
- 27/30 idiomas con filas (90 %); ausentes: `hi`, `ur`, `no`.
- Se detectó baja diversidad: 11.579 filas correspondían a solo 1.208 IDs de entrada léxica únicos en total.
- La consulta anterior usaba `LIMIT 500` sobre filas de formas/features; varias filas de la misma entrada léxica consumían el límite, reduciendo la diversidad.
- Algunos idiomas tenían muy pocas entradas léxicas únicas y particiones dev/test vacías. El split por ID evitaba fuga, pero no podía crear diversidad inexistente.

## Corrección de muestreo morfológico

Se modificó `2/scripts/acquire-wikidata-lexemes-cc0.mjs`:
- Primero selecciona hasta 300 IDs de entradas léxicas distintas por idioma.
- Después recupera formas y rasgos gramaticales para esas entradas, con un máximo de 1.500 filas por idioma.
- Conserva el split determinista por ID de entrada para evitar leakage entre formas de la misma entrada.
- Registra filas, entradas únicas y entradas únicas por split e idioma.
- La validación del workflow ahora recalcula esos conteos desde JSONL y los compara con el manifiesto, además de comprobar el contrato 30 idiomas / 97 variantes.

Nueva adquisición: [47982346485](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47982346485), en ejecución al documentar. Su éxito y mejora de diversidad todavía no se afirman.

## Próximos pasos

1. Verificar la nueva adquisición y comparar IDs léxicos únicos por idioma con el artefacto anterior.
2. Añadir fuentes morfológicas compatibles para hindi, urdu y noruego.
3. Exigir mínimos de entradas únicas por idioma antes de interpretar una métrica agregada.
4. Mantener vacíos los splits sin datos suficientes; no sintetizar etiquetas para completar cobertura.
5. Ampliar Wikidata estructurado con paginación/consultas robustas y reintentar noruego.
6. Integrar relaciones solo en el objetivo semántico y lexemas solo en morfología.

## Evidencia

- [Wikidata estructurado 47981190921](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47981190921)
- [Wikidata Lexemes 47981834914](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47981834914)
- [Nueva consulta Lexemes diversificada 47982346485](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47982346485)

No se afirma que el preentrenamiento mixto de nueve objetivos haya concluido.


## Actualización — 2026-12-08: muestreo diversificado lanzado

Se cambió la consulta de Lexemes para seleccionar hasta 300 entradas distintas antes de recuperar formas/features (hasta 1.500 filas por idioma). El manifiesto ahora registra entradas únicas por idioma y por split. La auditoría del workflow compara esos valores con los JSONL para detectar discrepancias y fuga entre splits.

- Nueva adquisición con consulta diversificada: [47982346485](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47982346485), en ejecución.
- Ejecución posterior con auditor de diversidad: [47982379504](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47982379504), en espera de la anterior.

El artefacto 47981834914 sigue siendo la línea base anterior (1.208 entradas únicas). La mejora solo se declarará confirmada después de comparar el nuevo artefacto y sus métricas por idioma.


## Actualización — corrección detectada por la suite global

La ejecución de preentrenamiento [47982868740](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47982868740) ejecutó 1.340 pruebas: 1.339 pasaron y una falló al importar el módulo de adquisición de etiquetas BCP-47. La simplificación de consulta había retirado la variable de descripción, pero quedó una referencia residual en el texto de procedencia. Se eliminó esa referencia y se alineó el nombre de fuente del manifiesto a etiquetas RDF solamente.

- Corrección: commit `4e3a4c1429d5b4c95bbd1980917b8ab6b2cd21f6`.
- Ajuste de metadatos: commit `2700b17af03a6ea9dc9ef027f916e8f23f4c70a5`.
- Nueva ejecución conjunta: [47983349104](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47983349104), activa al documentar.
- La adquisición exact-tag [47982561125](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47982561125) había superado su suite de tests; el paso de consulta externa seguía en ejecución.
- La adquisición Lexemes diversificada [47982346485](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47982346485) seguía ejecutando consultas WDQS.

No se atribuye la mejora de diversidad ni la cobertura regional hasta que los nuevos artefactos pasen su auditoría.

### Segunda regresión en el test y corrección

La ejecución posterior [47983349104](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47983349104) volvió a fallar antes de adquisición: el test BCP-47 contenía expresiones regulares mal escapadas (SyntaxError: Invalid regular expression). Se sustituyeron esas aserciones por comprobaciones literales de las cadenas SPARQL, manteniendo la validación del límite y la ausencia del join de descripciones.

- Correcciones de test: commits `33bb65b784b56b5b3d2c225a60b17552f756ef6a` y `0dd3a27ffa992415a9c66a185571a8aec29420ae`.
- Nueva ejecución automática de tests y preentrenamiento: se espera el workflow disparado por el último commit.
- No se considera validada la corrección hasta que la suite completa vuelva a pasar.
