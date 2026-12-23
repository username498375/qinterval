# QInterval · v0.1.0

Calculadora PWA de intervalos de administración de tratamientos. Una sola pantalla, sin backend ni dependencias de ejecución.

## Uso

- **Tiempo transcurrido:** toca un mes y un día del calendario, o escribe la fecha (DD/MM, DDMM; opcionalmente DD/MM/AAAA o DDMMAAAA). Se calcula el intervalo hasta la fecha local actual: `Q5+3` significa 5 semanas completas más 3 días (38 días); `Q12`, 84 días.
- **Próxima dosis:** selecciona Q4, Q6, Q8, Q10, Q12, Q14, Q16 o Q20; o introduce un intervalo de 0 a 999 semanas con 0–6 días adicionales (`8+3`, `Q8+3` o `12`). Resultado desde hoy, sin modificarlo por festivos ni fines de semana.
- Meses posteriores al actual se interpretan como el año anterior. Dentro del mes actual no se permiten días posteriores a hoy. El año explícito permite consultar fechas más antiguas. El calendario muestra siempre el año interpretado.
- El resultado cambia automáticamente, sin botón de cálculo. La aplicación no presupone una fecha ni un intervalo al abrirla.
- Idiomas: español, catalán e inglés (banderas). Solo se guarda la preferencia lingüística, no la fecha ni la pauta.
- Festivos nacionales aplicables a Cataluña y autonómicos: fechas destacadas y nombres traducidos.

## Festivos

Datos verificados para 2025, 2026 y 2027 en el calendario laboral general de Cataluña. No se incluyen los dos festivos municipales ni las sustituciones territoriales de Aran. El año 2025 incluye la salvedad de una fiesta recuperable entre las cuatro indicadas por la Generalitat. Para años no cubiertos se muestra explícitamente un aviso; no se extrapola el calendario ni se supone que no haya festivos. Los festivos son informativos, no alteran las fechas calculadas.

Fuentes oficiales:

- [Generalitat de Catalunya, 2025](https://treball.gencat.cat/ca/ambits/relacions_laborals/ci/calendari_laboral/calendari-festes-2025/)
- [Generalitat de Catalunya, 2026](https://treball.gencat.cat/ca/ambits/relacions_laborals/ci/calendari_laboral/calendari-festes-2026/)
- [Generalitat de Catalunya, 2027](https://treball.gencat.cat/ca/ambits/relacions_laborals/ci/calendari_laboral/calendari-festes-2027/)
- [BOE: calendario 2027](https://www.boe.es/buscar/doc.php?id=BOE-A-2026-21254)

Actualizar `holidays.js`, el rango de cobertura en `i18n.js` y la documentación cuando se publique el siguiente año. Incrementar también la versión de la app y del service worker.

## Arquitectura y privacidad

- `core.js`: aritmética de fechas civiles mediante ordinales UTC, sin errores por horario de verano. La fecha de referencia procede de la fecha local del dispositivo; se refresca al volver a la app y durante una sesión abierta.
- `app.js`, `styles.css`, `index.html`: interfaz responsive sin frameworks.
- `i18n.js`, `holidays.js`: diccionario y fiestas laborales locales.
- `manifest.webmanifest`, `sw.js`, `icons/`: instalación PWA y precaché de la aplicación. Service worker limitado a su ruta, cachés propias (`qinterval-shell-*`), red primero con respaldo offline. No borra cachés de otras miniapps.
- Único localStorage: `qinterval:language:v1`; no guarda datos clínicos ni identificadores. No hay analítica, permisos especiales ni llamadas a APIs.

## Desarrollo y pruebas

Desde la raíz del repositorio:

```bash
python3 -m http.server 8080
```

Abrir `http://localhost:8080/` (localhost o HTTPS para service worker). En producción se sirve directamente el contenido estático de `main` / raíz, sin compilación. `.nojekyll` permite servir todos los archivos sin Jekyll. No se necesita un workflow personalizado.

Pruebas del motor (Node.js 18+):

```bash
TZ=Europe/Madrid node --test tests/core.test.cjs tests/static.test.cjs
TZ=UTC node --test tests/core.test.cjs
```

La prueba estática incluye una simulación de CacheStorage y del fetch offline; no sustituye la prueba de navegador.

Prueba funcional automatizada de navegador (Playwright instalado en el entorno de desarrollo y Chromium disponible):

```bash
CHROMIUM_PATH=/usr/bin/chromium node tests/browser.cjs
```

Si Playwright se instala con `npm install --no-save playwright`, se puede usar un navegador instalado por `npx playwright install chromium` y omitir `CHROMIUM_PATH`. Solo son herramientas de prueba, no dependencias de la aplicación.

Para validar manualmente en móvil: abrir la web por HTTPS, esperar a que indique «Disponible offline», instalar mediante el menú del navegador (en Safari, Compartir → Añadir a pantalla de inicio), activar modo avión y comprobar ambos modos. La primera descarga requiere conexión.

## Despliegue

Repositorio privado por defecto. GitHub Pages gratuito requiere actualmente repositorio público, según la configuración de esta cuenta. No publicar ni cambiar visibilidad sin decisión del propietario. El mismo código puede servirse desde cualquier alojamiento HTTPS estático, sin backend.

La aplicación solo realiza aritmética de fechas: no decide pautas clínicas, dosis ni adelantos/retrasos.
