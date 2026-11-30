# Funcionalidades del Calendario de Adviento

Resumen de lo que está programado en la aplicación. No se pudo abrir la página para probarla, así que esta lista describe lo que está implementado en el código.

## 1. Registro y usuarios

- Pantalla de bienvenida con nombre, apodo o correo (opcional) y color de avatar.
- Varios participantes en el mismo dispositivo. Se puede cerrar sesión o cambiar de usuario.
- Todo se guarda en el navegador (`localStorage`): días completados, versículos leídos, evidencias, luces, racha y vidas.

## 2. Encabezado de progreso

- «Hola, nombre» con avatar.
- Racha 🔥, vidas ❤️❤️❤️ (X/3) y luces encendidas (X/24).
- Barra de progreso y marcadores de las semanas 1, 2, 3 y Final.

## 3. Escena interactiva

- Árbol de Navidad verde sobre una montaña, con amanecer, cordilleras, nubes y pinos.
- 24 adornos numerados en el árbol, con los retos de abajo hacia arriba (el 1 abajo y el 24 arriba).
- Cada adorno tiene un estado: bloqueado (gris), disponible (late), día perdido (naranja) o completado (dorado ✓).
- Fogata con llamas y chispas, 32 regalos, vacas y ovejas, y un pesebre con el letrero **Calendario de Adviento Exodista**.

## 4. Calendario morado

- El pesebre abre una cuadrícula de 24 días, cada uno con su ícono.
- Muestra el estado de cada día: bloqueado 🔒, disponible, perdido o completado ✅.
- Al tocar un día se abre su tarjeta.

## 5. Flujo de cada día

1. **Tarjeta del día:** ícono, fecha, cita y versículo, con el estilo morado del calendario.
2. **Botón «Ir al reto diario»:** marca el versículo como leído y abre el reto.
3. **Reto y evidencia:** el tipo de evidencia depende del día.
   - **Foto:** subir o tomar una imagen, con vista previa. Se comprime antes de guardar.
   - **Audio:** grabar hasta 20 segundos con el micrófono, o subir un archivo de hasta unos 350 KB.
   - **Texto:** respuesta escrita de al menos 15 caracteres.
4. **Enviar evidencia:** se enciende la luz, la racha sube 1 y la evidencia queda guardada. Se puede volver a ver al reabrir el día.

## 6. Reglas de horario

- Los retos van del 1 al 24 de diciembre.
- Cada día se habilita desde las **00:01** de su fecha. Antes de esa hora indica cuándo se abre y no muestra el versículo.
- Para pasar al día D+1 hay que cumplir la hora y haber enviado la evidencia del día D. El día 1 solo necesita la fecha.

## 7. Sistema de 3 vidas

- Cada participante empieza con 3 vidas.
- Cada día que pasa sin reto consume 1 vida y la racha se mantiene, con un aviso de la mascota.
- Con 0 vidas, la racha vuelve a 0.
- El botón **«Nueva racha»** devuelve las 3 vidas.
- Un día perdido se puede completar después, aunque la vida ya se gastó.

## 8. Luces y celebración

- Cada semana completa enciende una altura del árbol: días 1–7, 8–14 y 15–21.
- Al completar los 24 retos se enciende la estrella y cruzan estrellas fugaces.
- Al enviar un reto hay destello en el adorno, confeti y un contador de racha animado.

## 9. Mascota

- Contenedor preparado para reemplazar por una imagen, GIF, SVG o Lottie propios.
- Tres estados: `idle` (espera), `celebrating` (racha sube) y `warning` (vida usada o racha reiniciada).
- Aparece en el encabezado y en las ventanas de celebración y alerta.

## 10. Simulador de fecha y hora

- Desplegable discreto al final de la página.
- Atajos para 30 nov 23:59, 1 dic 00:01, «+1 día» y fecha real, además de elegir cualquier fecha y hora.
- Sirve para probar los bloqueos de las 00:01, las evidencias y el consumo de vidas.
- Botones extra: Nueva racha, estrella fugaz y reiniciar mi progreso.

## 11. Datos editables

`advientoData` guarda para cada día:

- la cita (`r`)
- el versículo (`v`)
- el reto (`c`)
- el tipo de evidencia (`e`)
- el ícono (`i`)

## Límites a tener en cuenta

- **Todo queda en el dispositivo.** Las evidencias no llegan a un servidor ni las ve el organizador. Si se borran los datos del navegador, o el participante cambia de dispositivo, se pierde el progreso.
- **El micrófono y la reproducción de audio dependen del navegador.** Si el micrófono falla, la alternativa es subir un archivo.
- **Los versículos y los retos son de ejemplo.** Hay que reemplazarlos por los definitivos.
