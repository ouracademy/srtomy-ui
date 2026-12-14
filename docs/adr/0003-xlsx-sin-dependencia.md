# 0003. Los .xlsx se escriben sin una librería

- **Estado**: Aceptada (2026-12-14). Ticket: ouracademy/srtomy-ui#244. Investigación: el comentario de `choose-dependency` en ese issue.

## Contexto

«Exportar a Excel» (#244) necesita escribir en el navegador un archivo `.xlsx` de una hoja con texto: un encabezado y filas. No lee archivos, ni da formato, fórmulas o varias hojas.

## Opciones

- **Sin dependencia nueva**: un `.xlsx` es un zip con cinco archivos XML. Guardados sin comprimir, el zip solo pide sus cabeceras y un CRC-32. Son unas 150 líneas en `app/(components)/xlsx.ts`, con su prueba.
- **write-excel-file** 4.1.17 (MIT): un solo mantenedor, seis versiones entre el 10 y el 14 de diciembre de 2026, y `npm audit` reporta dos avisos moderados de `minimatch` a través de `archiver-node`.
- **exceljs** 4.4.0 (MIT): la última versión estable es de octubre de 2023 y `npm audit` la marca alta (`unzipper`, GHSA-2756-j7rr-9464, y `uuid`).
- **xlsx** (SheetJS, Apache-2.0): la última versión del registro de npm es la 0.18.5, con dos avisos altos (GHSA-4r6h-8v6p-xvw6 y GHSA-5pgg-2g8v-p4x9); las correcciones solo se publican en el CDN de SheetJS, fuera del registro.

## Decisión

Escribimos el `.xlsx` nosotros (`xlsxFile`), sin agregar un paquete.

## Motivo

La skill `choose-dependency` hace ganar el empate a la opción sin dependencia, y aquí ninguna librería pasa sus criterios: las tres tienen avisos de seguridad abiertos para la versión que se instalaría, y las dos sin avisos propios fallan en mantenimiento. Lo que necesitamos (texto en una hoja) es lo más simple del formato. El archivo se abrió con LibreOffice y con openpyxl, y un valor que empieza con `=` queda como texto.

## Consecuencias

- `package.json` no cambia.
- Si un día hace falta formato, fechas como fecha, fórmulas o leer un `.xlsx`, se vuelve a pasar por `choose-dependency` en vez de crecer `xlsx.ts`.
