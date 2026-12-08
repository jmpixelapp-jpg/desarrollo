# DATA-30 — candidatos Wikisource checo y ucraniano

**Fecha:** 8 de diciembre de 2026  
**Estado:** catálogo de candidatos; descubrimiento de metadatos pendiente de ejecución en Actions. No se ha descargado texto ni autorizado entrenamiento con estos candidatos.

## Objetivo

Ampliar la adquisición externa sin claves hacia dos idiomas base que no están cubiertos por los 29 tags exactos de MASSIVE 1.1: checo (cs) y ucraniano (uk). Cada obra se representa con dos capítulos para permitir continuidad narrativa posterior. Se separa la revisión de derechos de la licencia de transcripción de Wikisource.

## Candidatos

| Idioma | Obra | Edición | Capítulos | Autor |
|---|---|---:|---:|---|
| cs | Babička | Praga, 1924 | I, II | Božena Němcová |
| uk | Микола Джеря | Kyiv, 1926 | I, II | Іван Нечуй-Левицький |

### Evidencia preliminar de derechos

- Babička: la ficha de Wikisource identifica la edición de 1924, autora y capítulos; la autoridad bibliográfica checa registra la vida de Božena Němcová como 1820–1862. La obra subyacente habría entrado en dominio público en Brasil en 1933 conforme al plazo del artículo 41 de la Ley 9.610/1998.
- Микола Джеря: la edición de Wikisource identifica la edición de Kyiv de 1926 y al autor original; la Biblioteca Nacional de Ucrania registra 1838–1918. La obra subyacente habría entrado en dominio público en Brasil en 1989 conforme al artículo 41.
- La licencia de la transcripción de Wikisource es una capa independiente, prevista como CC BY-SA 4.0 y sujeta a confirmación por cada página. La atribución y las condiciones de esa licencia deben conservarse. No se confunde la licencia de transcripción con el dominio público de la obra.

## Implementación

- `data/source-corpus-intake/wikisource-multilingual-candidate-catalog-2026-12-08.json`: cuatro capítulos, dos obras, dos idiomas base, evidencia y estado pendiente.
- `scripts/discover-wikisource-candidate-pins.mjs`: consulta exclusivamente el endpoint REST `/bare` de cada página; extrae pageId, revisionId, timestamp y licencia. No descarga HTML de revisión ni texto.
- `tests/discover-wikisource-candidate-pins.test.mjs`: valida pinning, dominio permitido, licencia, duplicados y ausencia de texto.
- `.github/workflows/area2-wikisource-candidate-discovery.yml`: ejecución pública sin secretos; publica solo metadatos agregados y pins.

## Condiciones de promoción

El descubrimiento de metadatos no aprueba derechos ni entrenamiento. Después del run deben revisarse:
1. coincidencia exacta del título, pageId y revisionId;
2. licencia efectiva de transcripción por página;
3. evidencia de autoría, edición y jurisdicción Brasil;
4. revisión asistida por IA por obra, sin presentarla como humana ni como dictamen jurídico;
5. revisión de privacidad del contenido antes de preparar el paquete neuronal.

Solo después se copiarán los pins exactos al manifiesto de adquisición. Cualquier licencia inesperada o metadato contradictorio permanece en cuarentena.

## Fuentes de evidencia

- Wikisource — Babička: https://cs.wikisource.org/wiki/Babi%C4%8Dka
- Autoridad bibliográfica checa — Božena Němcová (1820–1862): https://arl.pamatniknarodnihopisemnictvi.cz/arl-pnp/en/detail-pnp_us_auth-0000416-Nemcova-Bozena-18201862/
- Wikisource — Микола Джеря (1926): https://uk.wikisource.org/wiki/%D0%9C%D0%B8%D0%BA%D0%BE%D0%BB%D0%B0_%D0%94%D0%B6%D0%B5%D1%80%D1%8F_(1926)
- Biblioteca Nacional de Ucrania — Іван Нечуй-Левицький (1838–1918): https://www.nbuv.gov.ua/node/6214
- Ley brasileña 9.610/1998, artículo 41: https://www.planalto.gov.br/ccivil_03/leis/l9610.htm

## Próximo paso

Ejecutar el workflow al integrarse en main, comprobar los cuatro pins exactos y las licencias, y solo entonces generar manifiestos de adquisición con revisión IA por obra. Estos dos idiomas amplían la adquisición, pero todavía no completan los 30 idiomas ni las 97 variantes.


## Descubrimiento de pins ejecutado — 2026-12-08

Workflow [47996038714](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47996038714): SUCCESS. Se consultó únicamente el endpoint REST /bare; no se descargó HTML de revisión ni texto fuente. Se obtuvieron cuatro pins exactos en dos idiomas, con cero discrepancias de licencia:

| Idioma | Página | pageId | revisionId | Licencia de transcripción |
|---|---|---:|---:|---|
| cs | Babička/I | 3046 | 284292 | CC BY-SA 4.0 |
| cs | Babička/II | 3132 | 284289 | CC BY-SA 4.0 |
| uk | Микола Джеря (1926)/I | 424962 | 792696 | CC BY-SA 4.0 |
| uk | Микола Джеря (1926)/II | 425512 | 793304 | CC BY-SA 4.0 |

El informe confirma 4 candidatos, 2 idiomas y 0 discrepancias. Los cuatro permanecieron en estado metadata-discovered-awaiting-ai-rights-review hasta incorporarse al manifiesto con evidencia por obra. El nuevo manifiesto fija ahora cinco páginas en tres idiomas base: español 1, checo 2 y ucraniano 2.

Se añade un runner multi-página que valida de nuevo pageId, revisionId, timestamp, título y licencia antes de descargar cada HTML exacto. El texto se mantiene en staging privado efímero; el workflow solo publica el informe agregado. La adquisición real de las cinco páginas queda pendiente de CI y ejecución del nuevo workflow.
