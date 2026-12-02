# OWN-BASE-RECIPIENT-BENEFACTIVE-60 — destinatario y participante beneficiario

**Fecha:** 2026-12-02  
**Lote:** `OWN-BASE-RECIPIENT-BENEFACTIVE-60-2026-12-02` · **Versión:** 0.1.0  
**Archivo:** `data/own-language-packs/drafts/own-original-recipient-benefactive-60-v0.1.0.jsonl`  
**Estado:** borradores originales asistidos por IA; revisión competente pendiente.

## Auditoría de novedad

El inventario de JSONL de la carpeta y las fichas consultadas no contienen un lote dedicado a estas dos funciones:
- **Destinatario de transferencia:** participante que recibe el tema en un evento de entrega.
- **Benefactivo:** participante por cuyo beneficio se ejecuta una acción, aunque no reciba necesariamente el objeto transferido.

Se distinguen de comitativo (acompañante), instrumental (medio usado), finalidad subordinada, posesión y existencia. Que una persona reciba un objeto no equivale a que sea la persona favorecida por una acción distinta.

## Contenido nuevo

Se incorporaron **60 oraciones**, dos por idioma base:
| Clase | Registros | Cobertura |
|---|---:|---:|
| Destinatario de transferencia | 30 | 30/30 |
| Participante benefactivo | 30 | 30/30 |
| **Total** | **60** | **30/30** |

Cada oración se redactó directamente en su lengua objetivo. Las estrategias candidatas reflejan construcciones observables en la frase, incluyendo casos dativos, posposiciones, preposiciones y partículas; no se asumió una única estructura sintáctica para los 30 idiomas.

## Anotación y trazabilidad

- Destinatario: predicado de transferencia, tema transferido, destinatario y frase/marcador de destinatario.
- Benefactivo: agente, predicado, tema afectado, beneficiario y marcador benefactivo.
- IDs y oraciones únicas; offsets UTF-16 verificados contra `sentence.slice()`.
- Borradores `candidate`, escritos directamente en el idioma, sin traducción pivote ni texto externo copiado.
- Revisión competente, derechos y privacidad pendientes; no gold, no corpus empírico, sin integración.

## Verificación

- Verificador: `scripts/verify-own-recipient-benefactive-60.mjs`
- Pruebas: `tests/own-recipient-benefactive-60.test.mjs`
- Comando: `npm run verify:recipient-benefactive`
- Prevalidación: 60 filas, 30/30 idiomas, 60 IDs únicos, 60 oraciones únicas y 330 spans UTF-16 exactos.
- CI: pendiente de ejecución para el commit de esta tanda; no afirmar PASS hasta confirmar type-check/build y suite.

## Límites

Los textos y clasificaciones son candidatos sintéticos originales asistidos por IA. La naturalidad, selección de caso/adposición, control del predicado y distinción entre destinatario y beneficiario exigen revisión competente por idioma y variante. El lote aumenta únicamente **CONTENIDO-30**; no suma corpus humano, gold, DATA-30, RUNTIME-30 ni COMPRENSIÓN-30.
