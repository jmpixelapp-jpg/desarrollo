# OWN-BASE-SPATIAL-PATH-60 — relaciones locativas y trayectorias

**Fecha:** 2026-12-01  
**Estado:** borrador original asistido por IA; revisión lingüística, derechos y privacidad pendientes.  
**Lote:** `OWN-BASE-SPATIAL-PATH-60-2026-12-01`  
**Datos:** `data/own-language-packs/drafts/own-original-spatial-path-60-v0.1.0.jsonl`

## Contenido

Se incorporaron 60 registros originales, dos por cada uno de los 30 idiomas base:
- **30 relaciones espaciales estáticas:** una llave ubicada debajo de un mapa, con entidad localizada, marcador relacional y punto de referencia.
- **30 trayectorias de movimiento:** un zorro se desplaza desde un origen, cruza un recorrido y se dirige a una meta; se anotan actor, origen, ruta y destino.

Las expresiones se redactaron en cada lengua como borradores IA, sin traducir desde una lengua pivote ni copiar corpus de terceros.

## Cobertura

| Código | Idioma | Relación espacial | Trayectoria |
|---|---|---:|---:|
| en | Inglés | 1 | 1 |
| zh | Chino mandarín | 1 | 1 |
| es | Español | 1 | 1 |
| fr | Francés | 1 | 1 |
| de | Alemán | 1 | 1 |
| ru | Ruso | 1 | 1 |
| ja | Japonés | 1 | 1 |
| pt | Portugués | 1 | 1 |
| it | Italiano | 1 | 1 |
| ar | Árabe | 1 | 1 |
| ko | Coreano | 1 | 1 |
| nl | Neerlandés | 1 | 1 |
| hi | Hindi | 1 | 1 |
| bn | Bengalí | 1 | 1 |
| ur | Urdu | 1 | 1 |
| tr | Turco | 1 | 1 |
| pl | Polaco | 1 | 1 |
| sv | Sueco | 1 | 1 |
| fa | Persa (farsi) | 1 | 1 |
| id | Indonesio | 1 | 1 |
| vi | Vietnamita | 1 | 1 |
| el | Griego | 1 | 1 |
| he | Hebreo | 1 | 1 |
| uk | Ucraniano | 1 | 1 |
| ro | Rumano | 1 | 1 |
| cs | Checo | 1 | 1 |
| th | Tailandés | 1 | 1 |
| da | Danés | 1 | 1 |
| no | Noruego | 1 | 1 |
| ta | Tamil | 1 | 1 |
| **Total** | **30 idiomas** | **30** | **30** |

## Anotación y procedencia

Los IDs usan `own-base-ext12-{code}-...`. Se incluyen tags base, escritura, dirección, familia/clase, oración, spans UTF-16 y nota de análisis en español. La trayectoria anota origen, recorrido y meta en el orden expresado en la frase.

Los estados se mantienen en candidato: revisión nativa, derechos y privacidad pendientes; no corpus empírico humano, no gold, no aprobado y sin integración a manifiestos ni paquetes.

## Verificación

- Script: `scripts/verify-own-spatial-path-60.mjs`.
- Pruebas: `tests/own-spatial-path-60.test.mjs`.
- Comando: `npm run verify:spatial-path`.
- Controles: 60 registros, IDs/oraciones únicos, 30/30 idiomas, escritura por registro, spans UTF-16, campos de relación y secuencia actor→origen→ruta→meta.
- Incluye pruebas negativas de span alterado, registro ausente y ruta/meta invertidas.

La prevalidación de generación comprobó cobertura e integridad de spans. La ejecución de Node/npm y CI para este lote todavía debe confirmarse por workflow; la naturalidad requiere revisión competente.

## Próxima tanda

60 ejemplos originales de cláusulas relativas y completivas, dos por idioma base, con antecedente, relativizador/complementizador y cláusula subordinada anotados.
