# Integridad de identificadores de fuentes de adjudicación gold

Versión: 0.1.1 — Área: COMPRENSIÓN-30.

La validación rechaza colecciones de anotaciones fuente con identificadores repetidos antes de construir el índice por ID. También exige que cada anotación fuente coincida exactamente con el span UTF-16 de la adjudicación. Una fuente ambigua o un span diferente invalida la adjudicación y evita producir evaluationGold.

Las pruebas sintéticas cubren IDs repetidos y spans de fuente distintos. La comprobación estructural no acredita independencia real de las personas ni corrección lingüística.
