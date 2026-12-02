# Dossiers de personajes a través de documentos — COMPRENSIÓN-30

Fecha: 2026-12-02

## API

`buildNarrativeCrossDocumentCharacterDossiers({ work, continuity, dossiers, bindings })`

Construye una vista integrada por grupo de continuidad revisada. Recibe el inventario de personajes aislados por documento y revisión, el informe de continuidad, los dossiers narrativos existentes y bindings explícitos `scopedCharacterId -> dossierEntityId`.

## Controles

- Los informes deben pertenecer al mismo proyecto y tener versiones compatibles.
- Los grupos de continuidad deben cubrir exactamente una vez todos los personajes del contexto.
- Cada binding debe apuntar a un personaje y dossier existentes.
- No se permite reutilizar el mismo dossier ni asignar varios dossiers a un personaje.
- La evidencia de roles y acontecimientos se comprueba contra el documento y revisión del personaje vinculado.
- Los miembros sin dossier permanecen presentes y se cuentan como tales.
- Los grupos en conflicto conservan el estado `identity-conflict`.

## Límites semánticos

Las etiquetas de rol coincidentes se comparan literalmente tras normalización NFC y recorte de espacios; no se interpretan como equivalencias entre idiomas, sinónimos o funciones narrativas iguales.

Las relaciones se presentan únicamente como disponibilidad de un resumen. El dossier upstream no expone aquí los spans originales de cada resumen de relación, por lo que este módulo no finge validarlos ni equipararlos entre documentos.

Los bindings son explícitos: no se deduce que un `entityId` corresponda a un `scopedCharacterId` por coincidencia de nombre, alias o descripción. No se fusionan registros originales.

## Pruebas

Seis grupos de pruebas sintéticas:
1. Adjunta dossiers mediante bindings explícitos y verifica documento/revisión.
2. Conserva miembros sin dossier.
3. Rechaza evidencia de otro documento o revisión.
4. Rechaza bindings duplicados o referencias inexistentes.
5. Conserva el estado de conflicto de identidad.
6. Rechaza cobertura incompleta y miembros repetidos entre grupos.

Los fixtures son originales y sintéticos; no constituyen corpus auténtico ni validación lingüística humana.

## Validación

No se han ejecutado build, typecheck ni pruebas. La validación humana de comprensión sigue en 0/30 idiomas.
