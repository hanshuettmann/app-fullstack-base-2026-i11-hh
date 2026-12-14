<a href="https://www.gotoiot.com/">
    <img src="doc/gotoiot-logo.png" alt="Goto IoT" align="right" width="60" height="60" />
</a>

# Panel de dispositivos para un hogar inteligente

Este proyecto es el trabajo final de Desarrollo de Aplicaciones Web de la 12.ª cohorte del CEIoT (FIUBA). Desde el navegador podés consultar, agregar y eliminar dispositivos, editar su nombre y descripción y cambiar su estado. Los cambios se guardan en MySQL de manera persistente. [Consigna del trabajo final](DAW%20TP%20Final%20-%2012Co2026%20-%20Documentos%20de%20Google.md)

## Requisitos e instalación

- **Git** para clonar el repositorio. Descargá el instalador o seguí las instrucciones para tu sistema operativo. [Instalación de Git](https://git-scm.com/install/)
- **Docker y Docker Compose** para ejecutar los servicios. En Windows y macOS, instalá y abrí Docker Desktop, que ya incluye Compose. En Linux podés usar Docker Desktop o instalar Docker Engine y el complemento de Compose. [Instalación de Docker Compose](https://docs.docker.com/compose/install/)
- Un navegador web, conexión a Internet para descargar las imágenes en el primer arranque y los puertos locales `8000` y `8001` libres.

Cloná el repositorio y entrá a la carpeta del proyecto.

```sh
git clone https://github.com/hanshuettmann/app-fullstack-base-2026-i11-hh.git
cd app-fullstack-base-2026-i11-hh
```

## Ejecutar la aplicación

Con Docker en funcionamiento, ejecutá este comando desde la raíz del repositorio, donde está `docker-compose.yml`.

```sh
docker-compose up
```

Si tu instalación usa Compose como complemento de Docker, el comando equivalente es `docker compose up`. Compose inicia MySQL, phpMyAdmin, el servidor Express y el compilador de TypeScript en modo de vigilancia. Con el directorio de datos vacío, MySQL carga [`smart_home.sql`](db/dumps/smart_home.sql) para crear la base `smart_home` y cargar seis dispositivos de ejemplo. Los datos quedan guardados en `db/data/` entre ejecuciones.

- **Aplicación y API** en [http://localhost:8000/](http://localhost:8000/).
- **phpMyAdmin** en [http://localhost:8001/](http://localhost:8001/). Ingresá con el usuario `root` y la contraseña definida en `MYSQL_ROOT_PASSWORD` en [`docker-compose.yml`](docker-compose.yml).

En el primer arranque, esperá a que MySQL termine de inicializarse y se genere el JavaScript antes de abrir el panel. Si abriste el panel durante el arranque y la lista no se cargó, recargá la página una vez que los servicios estén listos. Para revisar los mensajes del compilador y del servidor, usá `docker compose logs ts-compiler node-backend`. Para detener los servicios, usá `Ctrl+C` en la terminal donde ejecutaste Compose o `docker compose down` desde otra terminal.

## Usar el panel

1. Abrí la aplicación. La lista se carga al entrar y el botón **Consultar** permite actualizarla.
2. Elegí **Agregar dispositivo**, completá el nombre, seleccioná el tipo y, si querés, escribí una descripción. Confirmá con **Agregar**. El dispositivo se crea con estado inicial `0`.
3. Cambiá el estado desde la lista. Un **Switch** alterna entre apagado (`0`) y encendido (`1`). Un dispositivo **Multinivel** permite elegir uno de cinco niveles enteros, de `0` a `4`.
4. Para cambiar el nombre o la descripción, elegí **Editar** y luego **Guardar cambios**. El tipo se elige al crear el dispositivo.
5. Para borrar un dispositivo, elegí **Eliminar** en la lista y confirmá en el cuadro de diálogo.

La interfaz usa componentes de Materialize y actualiza la lista y los controles en la misma página mediante solicitudes HTTP.

## API JSON

La API está disponible en el mismo origen que el panel. Enviá el encabezado `Content-Type: application/json` en las solicitudes `POST` y `PATCH`. El parámetro `:id` es un entero positivo.

| Método y ruta | Operación | Cuerpo de la solicitud | Respuesta exitosa |
| --- | --- | --- | --- |
| `GET /devices` | Lista los dispositivos ordenados por ID. | Sin cuerpo. | `200 OK` con un arreglo JSON. |
| `GET /devices/:id` | Consulta un dispositivo por ID. | Sin cuerpo. | `200 OK` con el objeto del dispositivo. |
| `POST /devices` | Crea un dispositivo. | Objeto JSON con `name`, `description` y `type` obligatorios. `state` es opcional y vale `0` por defecto. | `201 Created` con el objeto creado. |
| `PATCH /devices/:id` | Actualiza un dispositivo. | Objeto JSON con uno o más campos entre `name`, `description` y `state`. | `204 No Content`. |
| `DELETE /devices/:id` | Elimina un dispositivo. | Sin cuerpo. | `204 No Content`. |

Por ejemplo, en una base recién inicializada, `GET /devices/4` devuelve este objeto.

```json
{
  "id": 4,
  "name": "Persiana 1",
  "description": "Persiana living",
  "state": 1,
  "type": 1
}
```

Para mover esa persiana al nivel `3`, enviá `{"state":3}` a `PATCH /devices/4`.

Para crear un Switch, enviá este JSON a `POST /devices`. Como el ejemplo omite `state`, el dispositivo se crea apagado.

```json
{
  "name": "Luz del pasillo",
  "description": "Luz del pasillo de entrada",
  "type": 0
}
```

El nombre (`name`) debe tener entre 1 y 32 caracteres después de quitar los espacios al principio y al final. La descripción (`description`) admite hasta 64 caracteres y se puede enviar como cadena vacía (`""`). El tipo (`type`) es el número `0` para Switch o `1` para Multinivel. El estado (`state`) acepta los enteros `0` y `1` para Switch, y los enteros de `0` a `4` para Multinivel.

Los errores de la API de dispositivos incluyen un campo JSON `mensaje`. Las solicitudes inválidas devuelven `400`. Un ID inexistente normalmente devuelve `404`. Un `PATCH` con un estado superior a `1` devuelve `400` si el ID no corresponde a un dispositivo Multinivel. Los errores al operar con la base devuelven `500`.

### Ejemplo de interacción entre el frontend y el backend

1. En el panel, elegí **Editar** junto al dispositivo. Ejemplo: **Persiana 1**. Cambiá el nombre a **Persiana del living** y la descripción a **Persiana de la ventana principal**. Después, pulsá **Guardar cambios**.
2. El navegador envía `PATCH /devices/4` con `Content-Type: application/json` y este cuerpo.

   ```json
   {
     "name": "Persiana del living",
     "description": "Persiana de la ventana principal"
   }
   ```

3. El backend valida los campos, guarda los cambios en MySQL y responde `204 No Content`.
4. El frontend cierra el cuadro de edición, muestra **Dispositivo actualizado** y vuelve a consultar `GET /devices`. Con la respuesta `200 OK`, actualiza la lista sin recargar la página.

Si la API devuelve un error de validación (`400`), el formulario queda abierto y muestra el texto del campo `mensaje` para que puedas corregir los datos.

## Organización del proyecto

- [`src/frontend/`](src/frontend/) contiene la página HTML, el código TypeScript y los archivos estáticos de Materialize. El compilador genera el JavaScript en `src/frontend/js/`.
- [`src/backend/`](src/backend/) contiene el servidor Express, que sirve la interfaz y la API, y los controladores que consultan y modifican MySQL.
- [`db/dumps/`](db/dumps/) contiene el script de inicialización de MySQL.
- [`docker-compose.yml`](docker-compose.yml) configura los cuatro servicios y sus volúmenes.
- [`doc/`](doc/) contiene el diagrama de arquitectura y los materiales de clase.

## Créditos y licencia

El proyecto parte de la aplicación base de [Goto IoT](https://www.gotoiot.com/). Las contribuciones al proyecto original figuran en [Contribuitors.md](Contribuitors.md) y el código se distribuye bajo la [licencia MIT](LICENSE).
