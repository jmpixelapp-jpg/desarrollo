# DATA-78 — Invitaciones y ofrecimientos prácticos de ayuda

**Lote:** OWN-BASE-INVITATION-PRACTICAL-OFFER-60-2026-12-02  
**Fecha:** 2026-12-02 UTC  
**Cobertura:** 30 idiomas base × 2 actos sociales = 60 registros.  
**Estado:** borradores originales asistidos por IA; no aprobados ni integrados.

## Dos familias nuevas

- **30 invitaciones a una actividad conjunta** (`invitation-to-joint-activity`): el hablante propone que el interlocutor se una a un taller de creación de mapas en una fecha concreta.
- **30 ofrecimientos de ayuda práctica** (`offer-of-practical-assistance`): el hablante se ofrece a ordenar fichas de archivo antes de que abra la sala de lectura.

Cada idioma tiene exactamente una muestra de cada acto. Se distinguen de las peticiones de DATA-71/72/74, de la aceptación/rechazo de peticiones, del saludo/despedida y de la oferta de compañía incluida en las condolencias de DATA-77. El inventario se inspeccionó antes de crear el lote; no existe una familia dedicada previa de invitación ni de ayuda práctica voluntaria.

## Datos y anotación

- JSONL: `data/own-language-packs/drafts/own-original-invitation-practical-offer-60-v0.1.0.jsonl`.
- Verificador: `scripts/verify-own-invitation-practical-offer-60.mjs`.
- Pruebas: `tests/own-invitation-practical-offer-60.test.mjs`.
- Comando: `npm run verify:invitation-practical-offer`.

Cada fila incluye oración completa, acto de habla, función semántica y spans UTF-16. Invitaciones: fórmula, actividad invitada y contexto temporal. Ofrecimientos: fórmula, tarea ofrecida y contexto de realización. Los spans se verifican con `String.prototype.slice`; la coincidencia de offsets no prueba naturalidad ni interpretación pragmática.

## Procedencia y límites

Los textos se redactaron para Motor Literario directamente en la lengua objetivo, con asistencia de IA; no se tradujeron desde una lengua pivote ni copiaron datos de terceros. Cada registro permanece `candidate`, fuera de manifiestos y paquetes funcionales.

No son corpus humano/empírico ni gold. La conveniencia de tratamiento, distancia social, cortesía, género gramatical, elección léxica y fórmulas de invitación/ofrecimiento varía por lengua y región, y requiere revisión competente nativa/regional, además de revisión de derechos y privacidad. No incrementa DATA-30, RUNTIME-30 ni COMPRENSIÓN-30.

## Verificación

Desde `1/`:

```sh
npm run verify:invitation-practical-offer
node --test tests/own-invitation-practical-offer-60.test.mjs
```

El verificador comprueba cobertura 30/30, dos actos por idioma, 60 IDs y oraciones únicas, esquemas, procedencia, estado candidato, escritura/dirección declaradas y spans UTF-16. CI pendiente de confirmación; no declarar PASS anticipadamente.
