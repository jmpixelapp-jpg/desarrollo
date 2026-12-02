# DATA-77 — Felicitación por logros y condolencia por duelo

**Lote:** OWN-BASE-CONGRATULATION-CONDOLENCE-60-2026-12-02  
**Fecha:** 2026-12-02 UTC  
**Cobertura:** 30 idiomas base × 2 actos sociales = 60 registros.  
**Estado:** borradores originales asistidos por IA; no aprobados ni integrados.

## Dos familias añadidas

- **30 felicitaciones por un logro** (`congratulation-for-achievement`): reconocen que otra persona ha completado la restauración de una sala de lectura y añaden una valoración positiva del resultado.
- **30 condolencias por duelo** (`condolence-for-bereavement`): reconocen la muerte del abuelo de la persona interlocutora y ofrecen compañía concreta, sin imponer una explicación religiosa ni prometer que el dolor desaparecerá.

Cada uno de los 30 idiomas base contiene exactamente una muestra de cada acto. Son actos distintos de la disculpa/agradecimiento, del saludo/despedida y de la aceptación/rechazo. El inventario se revisó antes de generar el lote para evitar duplicarlos.

## Datos y anotación

- JSONL: `data/own-language-packs/drafts/own-original-congratulation-condolence-60-v0.1.0.jsonl`.
- Verificador: `scripts/verify-own-congratulation-condolence-60.mjs`.
- Pruebas: `tests/own-congratulation-condolence-60.test.mjs`.
- Comando: `npm run verify:congratulation-condolence`.

Cada registro conserva el texto completo y spans UTF-16 para oración, marcador del acto, contenido que activa el acto y segmento de reconocimiento/oferta de apoyo. Los spans se validan mediante `String.prototype.slice`; no se convierten en tokenización lingüística ni prueban por sí solos la naturalidad.

## Procedencia, límites y revisión

Los textos se compusieron para Motor Literario directamente en la lengua objetivo, con asistencia de IA. No se copiaron ni importaron datasets, corpus, diccionarios o traducciones de terceros. Los 60 ejemplos permanecen en estado `candidate`, fuera de manifiestos y paquetes activos.

No son escritura humana, corpus empírico ni gold. Las fórmulas de condolencia y felicitación varían por región, relación, edad, formalidad y convención cultural. Requieren revisión competente por lengua/variante, incluidos tratamiento, género gramatical, naturalidad, registro, derechos y privacidad. El lote no demuestra adquisición real validada y no incrementa DATA-30, RUNTIME-30 ni COMPRENSIÓN-30.

## Verificación

Desde `1/`:

```sh
npm run verify:congratulation-condolence
node --test tests/own-congratulation-condolence-60.test.mjs
```

La validación mecánica comprueba 60 registros, cobertura 30/30, un acto de cada clase por idioma, unicidad global de IDs y oraciones, procedencia, estado candidate y offsets UTF-16. El test del verificador CLI importa sus utilidades de forma estática, sin top-level await dentro de callbacks síncronos. CI del commit pendiente de confirmación.
