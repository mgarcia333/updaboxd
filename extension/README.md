# Updaboxd

Updaboxd es una extensión de Chrome que añade a letterboxd.com dos cosas que la web no tiene: seguir a la gente que hace las películas y mirar tu diario de otra manera. He intentado que parezca una parte más de Letterboxd, con sus colores, sus tipos de letra y sus pósters.

![La sección Following, con las novedades, los próximos estrenos y la gente que sigues](../web/public/shots/following.webp)

La captura usa datos de ejemplo y carteles en dominio público.

## Seguir a gente

En la página de un director, un actor o casi cualquier otro puesto del equipo aparece un botón para seguirle. Todo lo que sigues se junta en la sección Following, que tiene su enlace en el menú. Ahí ves:

- Las películas nuevas que han aparecido.
- Los próximos estrenos en tu país, que puedes pasar a tu calendario en un archivo .ics.
- Cuántas películas has visto de cada persona.

Mientras Chrome está abierto, la extensión mira cada seis horas si hay algo nuevo. Si lo hay, te llega una notificación y el icono indica cuántas novedades tienes sin ver. La primera vez que sigues a alguien no avisa de nada, solo apunta lo que ya tiene publicado. Tampoco avisa de películas antiguas que Letterboxd añada tarde: solo cuentan las del año pasado en adelante y las que todavía no tienen año.

## Tu diario

- Tal día como hoy: lo que viste en esta misma fecha otros años. También aparece en la portada.
- Las cuatro películas más conocidas que se estrenaron un día como hoy.
- Un calendario mensual con los pósters. En tu diario de siempre puedes cambiar entre la lista y el calendario.
- Un mapa del año con los días en los que viste algo y tus rachas.

## Instalación

No está en la Chrome Web Store, así que se instala a mano.

1. Descarga el .zip de la [última versión](https://github.com/mgarcia333/updaboxd/releases/latest) y descomprímelo en una carpeta que no vayas a mover ni borrar.
2. Abre `chrome://extensions` y activa el modo de desarrollador.
3. Pulsa "Cargar descomprimida" y elige la carpeta `updaboxd`.
4. Entra en letterboxd.com con tu sesión iniciada.

Para actualizarla, sustituye los archivos de esa carpeta por los de la versión nueva y recarga la extensión desde `chrome://extensions`.

No hay página de ajustes. Tu usuario se detecta solo y lo único que se elige es el país de los estrenos, pulsando en el propio título "Próximos estrenos en España".

## Privacidad

No hay que crear ninguna cuenta, no tengo ningún servidor detrás y no hay analítica. A quién sigues y tus novedades se guardan en tu navegador. La extensión solo se conecta a Letterboxd, usando tu sesión, y a Wikidata para saber qué se estrenó cada día.

## Cosas a tener en cuenta

Letterboxd no ofrece una API abierta, así que la extensión lee las propias páginas de la web. Si cambian, puede que algo deje de funcionar hasta que lo actualice. Lo más delicado son las fechas de estreno por país: cuando no consigue leer una, la película aparece sin fecha.

Está pensada para Chrome en ordenador y la interfaz está en español.

## Para tocar el código

Es JavaScript sin dependencias ni compilación. Carga esta carpeta como extensión descomprimida y recárgala después de cada cambio. En `dev/maqueta` hay una imitación de Letterboxd para probar sin conexión:

```bash
cd dev/maqueta
python3 server.py    # http://127.0.0.1:8765
```

Los cambios de cada versión están en el [registro de cambios](../CHANGELOG.md).

## Aviso

Es un proyecto personal. No es oficial ni tiene relación con Letterboxd Limited. El código está publicado con licencia [MIT](../LICENSE).
