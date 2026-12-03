# Candidatos de formas verbales multilingües 0.1.0

Fecha: 2026-12-02  
Ámbito: `3/` — COMPRENSIÓN-30

## Objetivo
Añadir una primera capa de búsqueda de formas superficiales asociadas a cópulas, auxiliares y verbos léxicos en los 30 códigos objetivo. Es una capa de recuperación de candidatos para inspección, no un parser.

## API
`scanMultilingualVerbalFormCandidates(snapshot)` devuelve coincidencias literales, clase de inventario, evidencia exacta y contexto local. Los offsets se expresan en unidades UTF-16.

## Restricción interpretativa
La clase describe cómo se catalogó la forma en el inventario, no su función gramatical en la ocurrencia. No se afirma que una coincidencia sea un predicado, ni se infieren lema, flexión, tiempo, aspecto, voz, sujeto o argumentos.

## Cobertura y calidad
Los inventarios son pequeños, originales y explícitos. No son exhaustivos, no han sido validados por hablantes ni corpus humanos y su cobertura es desigual. Para chino, japonés y tailandés se buscan subcadenas, con riesgo adicional de coincidencias internas.

## Pruebas
Suite de regresiones sintéticas originales en `tests/multilingual-verbal-form-candidates.test.mjs`; no ejecutadas.


## Regresión de homografía y abstención contextual

La prueba contrasta `saw` en «The saw is sharp» (uso nominal) y «I saw it yesterday» (uso verbal). Ambas ocurrencias se conservan como coincidencias del inventario `lexical-verb` y ambas mantienen el estado `surface-form-candidate-not-predicate`. Esto demuestra deliberadamente que la etiqueta de inventario no desambigua la función de la ocurrencia: el consumidor debe revisar contexto o aportar anotación independiente. No se añade una regla heurística que convierta el sustantivo en verbo ni que confirme el predicado.

La regresión es sintética y solo cubre este contraste inglés; no acredita resolución de homógrafos ni comprensión contextual en los 30 idiomas.


### Segundo contraste de homografía

Se añade `can` en «The can is empty» (nombre) y «I can swim» (auxiliar modal). El detector conserva ambas apariciones bajo la clase de inventario `auxiliary`, con el estado `surface-form-candidate-not-predicate`. La etiqueta `auxiliary` describe el inventario, no una decisión contextual sobre el nombre. No se infiere categoría ni se eleva ninguna aparición a predicado.

Este contraste, junto con `saw`, solo prueba que la salida mantiene su carácter de candidato ante dos homografías inglesas. No es una solución general de desambiguación ni una prueba de cobertura lingüística.


## Progreso seguro del escáner de coincidencias superpuestas

La búsqueda usa lookahead de longitud cero para conservar coincidencias que empiezan en posiciones adyacentes. Como RegExp.exec con bandera global no avanza automáticamente lastIndex después de una coincidencia vacía, el bucle debe avanzar explícitamente un punto de código Unicode. El escáner ahora avanza uno o dos code units UTF-16 según el punto de código actual. Así evita el bucle infinito sin perder inicios superpuestos ni partir pares sustitutos. La regresión cubre dos formas chinas contiguas y un carácter suplementario previo.
