# DATA-214 — renovar la cola de descubrimiento Wikisource

**Fecha:** 8 de diciembre de 2026  
**Área:** 2 — descubrimiento de corpus externo  
**Estado:** catálogo renovado y prueba anti-duplicados añadida; CI pendiente.

## Hallazgo

El artefacto de descubrimiento `48098457725` contenía 30 páginas candidatas. La comparación con el manifiesto aprobado mostró que 28 ya estaban admitidas con el mismo `sourceEdition + pageTitle`. Por tanto, el workflow estaba redescubriendo páginas ya incorporadas y no generaba nuevas oportunidades de adquisición.

## Corrección

- Se eliminan de la cola las 28 entradas duplicadas del manifiesto aprobado.
- Se conservan dos candidatos genuinamente nuevos ya presentes: árabe `البخلاء` y español `Don Quijote`.
- Se añaden cuatro obras independientes para descubrimiento metadata-only:
  - Chino: `西遊記`, atribuida a Wu Cheng'en.
  - Japonés: `羅生門`, Ryūnosuke Akutagawa.
  - Hebreo: `אל הציפור`, Hayim Nahman Bialik.
  - Tailandés: `นิราศเมืองแกลง`, Sunthorn Phu.
- Cada candidato mantiene evidencia de obra, autor y ley brasileña; las fechas aproximadas se marcan explícitamente.
- El catálogo queda con seis candidaturas pendientes, sin autorizar descarga ni entrenamiento.

## Regresión

Se añade una prueba que compara la cola pendiente con el manifiesto aprobado y falla si reaparece cualquier combinación `sourceEdition + pageTitle` ya admitida.

## Siguiente paso

Ejecutar descubrimiento de pins exactos para las seis candidaturas. Solo después de comprobar page ID, revision ID y licencia de transcripción se hará revisión de derechos por obra. No se descargará ni entrenará texto durante esta fase.
