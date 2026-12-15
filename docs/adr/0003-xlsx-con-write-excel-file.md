# 0003. Los .xlsx se escriben con write-excel-file

- **Estado**: Aceptada (2026-12-14). Ticket: ouracademy/srtomy-ui#244. Investigación: los comentarios de `choose-dependency` en ese issue.

## Contexto

«Exportar a Excel» (#244) necesita escribir en el navegador un `.xlsx` de una hoja con texto: un encabezado y filas. No lee archivos, ni da formato, fórmulas o varias hojas.

Una primera versión de este PR escribía el `.xlsx` a mano, sin librería. La QA encontró que un nombre con un carácter de control (por ejemplo U+0001) dejaba el archivo entero sin abrir. Las tres librerías de abajo ya resolvían ese caso.

## Opciones

Tamaños: un ejemplo mínimo de escritura para el navegador, minificado y con gzip.

- **write-excel-file** 4.1.17 (MIT, 20 KB): hecha para escribir `.xlsx` en el navegador. `pnpm audit` marca dos avisos moderados de `minimatch` (GHSA-g3hv-75wg-m249 y GHSA-c859-jr93-m5j4) que llegan por `archiver-node`, que solo usa su entrada de Node.
- **write-excel-file** 4.1.1 (junio de 2026): sin avisos, pero sin los arreglos de las versiones 4.1.2 a 4.1.17, entre ellos texto igual a `"constructor"` o `"toString"` (4.1.2), el filtro de caracteres que XML no admite (4.1.4) y el texto con la forma `_xHHHH_` (4.1.10).
- **exceljs** 4.4.0 (MIT, 263 KB): más funciones, la última versión estable es de 2023, y tiene avisos en `unzipper`, `uuid` y `glob`, de lectura o de Node.
- **xlsx** (SheetJS): la versión de npm (0.18.5, 92 KB) tiene dos avisos altos al leer archivos; las versiones corregidas solo se publican en el CDN de SheetJS, fuera de npm, de `pnpm audit` y de Dependabot.
- **Escribirlo a mano** (1,3 KB): descartado, ver Motivo.

## Decisión

Usamos write-excel-file, fijada en `4.1.17` sin `^`. `app/(components)/xlsx.ts` la importa con `import()` al exportar, así que no pesa en la carga de ninguna página, y la llama con `worker: false`.

Los dos avisos de `minimatch` se ignoran en `pnpm.auditConfig.ignoreGhsas` de `package.json`. `pnpm audit --prod` sigue fallando con cualquier otro aviso.

## Motivo

El dueño del producto prefiere reutilizar una librería para un formato como `.xlsx` antes que mantener uno propio: el formato tiene casos raros, y el fallo de la QA fue uno que las librerías ya resolvían.

La primera versión descartó las librerías porque `pnpm audit` las marcaba, sin mirar si los avisos tocaban el uso real. Ninguno lo hace: lo que hay que ajustar en ese caso es la barrera del CI, aviso por aviso y con su motivo, no reescribir la librería.

Entre las librerías, write-excel-file hace justo lo que pedimos y es la más liviana. Se fija la última versión y no la 4.1.1 porque los arreglos de 4.1.2 a 4.1.17 tocan textos que pueden venir en un nombre. Se fija sin `^` porque el mantenedor publica seguido (16 versiones en diciembre de 2026, y 4.1.2 a 4.1.7 generaban archivos dañados con una opción), así que cada subida debe pasar por un PR con sus pruebas.

Sin workers, porque una exportación son unos miles de filas como mucho y un worker necesitaría que la página permita workers `blob:`.

## Por qué no aplica cada aviso ignorado

- **GHSA-g3hv-75wg-m249** (moderado, `minimatch` < 11.0.1, negación de servicio con patrones glob) y **GHSA-c859-jr93-m5j4** (moderado, `minimatch.escape()`): `minimatch` llega por `archiver-node`, que write-excel-file usa solo en su entrada `write-excel-file/node`. Nosotros importamos `write-excel-file/browser`, y su paquete para el navegador no incluye `archiver-node` ni `minimatch` (se revisó el bundle).

## Consecuencias

- `package.json` suma `write-excel-file` y la lista `ignoreGhsas`; `pnpm-lock.yaml` suma sus dependencias.
- Al subir write-excel-file: correr las pruebas de `xlsx.test.ts` y quitar de `ignoreGhsas` los avisos que ya no aparezcan. Un aviso nuevo se evalúa igual que estos: si afecta escribir en el navegador, no se ignora.
- Si un día hace falta formato, fechas, fórmulas o varias hojas, write-excel-file ya lo tiene; para leer `.xlsx` se vuelve a pasar por `choose-dependency`.
