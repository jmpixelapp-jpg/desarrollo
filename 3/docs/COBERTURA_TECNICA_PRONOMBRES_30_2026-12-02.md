# Cobertura técnica de referencias pronominales — COMPRENSIÓN-30

Fecha: 2026-12-02

## Cambio

Se añadió `tests/narrative-pronoun-antecedent-adapter.multilingual.test.mjs`. La prueba genera un fixture sintético independiente por cada uno de los 30 códigos admitidos y verifica que el adaptador conserva:

- el fragmento literal del candidato;
- el fragmento literal de la referencia pronominal;
- la distancia UTF-16 entre ambos rangos;
- el estado `single-candidate` sin elevarlo a resolución confirmada.

Los marcadores son inventados y solo ejercitan integridad de offsets y contrato de entrada. No son textos lingüísticos, pronombres reales ni anotaciones gold.

## Qué no demuestra

Esta prueba no comprueba que los marcadores sean pronombres, que el candidato sea un antecedente correcto, que exista concordancia gramatical, que se interprete la función discursiva ni que se resuelva la correferencia. El adaptador conserva `resolutionStatus: not-confirmed`.

Por tanto, esta cobertura es exclusivamente estructural/técnica. No equivale a comprensión semántica, evaluación lingüística ni validación humana. El estado de validación humana de COMPRENSIÓN-30 permanece en **0/30 idiomas**.

## Ejecución

La prueba forma parte de `npm test` mediante el patrón `tests/*.test.mjs`. En esta actualización no se ha ejecutado el comando; su resultado queda pendiente de ejecución en el entorno del repositorio.
