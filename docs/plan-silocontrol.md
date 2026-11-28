# SiloControl: plan de ejecución

**Escrito a las 14:50 del sábado 28/11/2026.** Cierre de entregas en Hacki: 18:00 (subir a las 17:45).

Este plan está pensado para ejecutarse de corrido en una sesión nueva. Reemplaza a `docs/plan.md`, que es de la idea anterior (caminos rurales) y **no se sube al repo**.

## Qué es

Monitoreo de silobolsas: tres sensores por bolsa (CO2, temperatura, humedad, batería, acelerómetro) que mandan datos por LoRa a un gateway en el casco, o por Bluetooth al celular cuando la bolsa está fuera de alcance. El productor ve en el celular el estado de cada bolsa, recibe alertas (rotura, deterioro, movimiento) y lleva el stock en toneladas.

Lo principal es **la app que usa el productor**. Tiene que funcionar como demo para un pitch de 2 a 3 minutos.

## Estado actual

- Repo público creado y vacío: https://github.com/matiasbernal/SiloControl
- La carpeta local todavía **no tiene remoto ni commits**. Falta `git remote add origin https://github.com/matiasbernal/SiloControl.git`.
- `web/` ya tiene el scaffold de `create-next-app` (Next 16.4.6, React 19.3, Tailwind 4.3.3, TypeScript, App Router, sin ESLint, sin carpeta `src`). No se tocó nada adentro.
- `web/AGENTS.md` lo generó `create-next-app`: leerlo antes de escribir código de Next.
- `docs/referencia/simulacion-artefacto.html` es el código completo del artefacto que hizo el equipo esta mañana, dentro del hackathon. **Es la fuente de verdad** de la simulación, las reglas de alerta, los textos y las pantallas. Portarlo, no reinventarlo.

## Decisiones cerradas

- **Sin fletes.** Sacar todo lo que sea envíos, camiones, pedidos de flete y destinos. El retiro queda solo para **descontar toneladas** y llevar el stock de cada bolsa. En el artefacto eso implica eliminar `S.fletes`, el bloque `#fletes`, el cálculo `Math.ceil(tn/30)`, el selector de destino y los textos "pedir flete".
- **Sin backend.** La nube se simula en el navegador. No hay base de datos, login ni WhatsApp real (la alerta urgente se muestra como aviso "WhatsApp a Juan (simulado)").
- **Carpeta:** se trabaja en esta misma carpeta, conectada al repo nuevo.
- **Origen del artefacto:** hecho hoy por el equipo desde la cuenta de otro integrante. No hace falta aclaración especial en el README.

## Stack

- Next.js + TypeScript + Tailwind en `web/`, exportado como sitio estático (`output: "export"`).
- Motor de simulación en TypeScript puro, sin dependencias de React.
- Mapa del campo y gráfico de CO2 en SVG propio, como en el artefacto. Sin librerías de gráficos ni de mapas.
- Deploy: GitHub Pages con un workflow de Actions (se puede dejar andando sin intervención). Vercel es alternativa si alguien del equipo importa el repo a mano; en ese caso el directorio raíz es `web`.
- `next.config.ts`: `basePath` tomado de una variable de entorno (`PAGES_BASE_PATH`), vacía en local y en Vercel, `/SiloControl` en el workflow de Pages. `images.unoptimized: true`.

- Ojo: el `next.config.ts` generado trae `cacheComponents` y `partialPrefetching` activados. No está verificado que convivan con `output: "export"`; si el build falla, sacarlos (la app es una sola página cliente, no los necesita). Consultar `node_modules/next/dist/docs/` antes de tocar la config.

## Estructura del repo

```
web/                    app del productor + tablero + panel de demo
  lib/sim.ts            motor: estado, hourStep, send, evalAlerts, operaciones
  lib/format.ts         fechas, números es-AR, "hace N h"
  components/           PhoneApp, Dashboard, FieldMap, Co2Chart, DemoPanel, Qr
  app/page.tsx          pantalla única (componente cliente)
firmware/node/          sketch del nodo sensor
firmware/gateway/       sketch del gateway
docs/arquitectura.md    flujo del dato, formato del paquete, componentes
README.md
```

Se suben también `CLAUDE.md`, `docs/ideas.md`, `docs/datos.md`, `docs/checklist.md` y `docs/referencia/`. No se sube `docs/plan.md`.

## App: qué entra

Pantalla única. En escritorio: marco de celular a la izquierda con la app del productor, tablero a la derecha y panel de demo abajo. En un celular real: solo la app del productor a pantalla completa, con el tablero y el panel de demo en pestañas.

**App del productor**
1. **Mis silobolsas:** lista con semáforo, grano, toneladas, tipo de enlace y lecturas pendientes. Botón "Escanear QR".
2. **Escanear QR:** grilla de QR simulados; tocar uno abre la ficha.
3. **Ficha de la bolsa:** estado, alertas activas, tabla por sensor (CO2, temperatura, humedad), último dato, humedad al embolsar, última inspección, batería mínima, valor estimado en USD y QR fijo. Botón "Conectar por Bluetooth y descargar" cuando hay lecturas guardadas en los sensores.
4. **Nueva inspección:** estado, humedad medida, foto y notas. "Parche realizado" normaliza los sensores.
5. **Retirar:** toneladas a retirar. Descuenta del stock y deja un registro en el feed ("Retiro de N t. Quedan M t"). Nada más.
6. **Alta de bolsa:** grano, toneladas, humedad y tipo de enlace. **Es lo primero que se corta** si falta tiempo.
7. **Offline-first:** inspecciones, retiros y altas van a una cola en el celular. Sin señal quedan en cola; al volver la señal se suben solas. Barra superior con la hora, el estado de la cola y el botón de señal.

**Tablero**
- Cuatro indicadores: toneladas totales por grano, valor estimado del stock, bolsas urgentes y en atención, datos sin llegar a la nube.
- Mapa SVG del campo con las bolsas, el casco y el círculo de alcance del gateway.
- Feed de alertas.
- Gráfico de CO2 de la bolsa seleccionada, últimas 96 h, con las tres líneas de umbral.
- Tabla de inventario: bolsa, grano, toneladas, días, CO2 máximo, último dato, enlace y estado. Precios de referencia editables (soja 300, maíz 180, trigo 200 USD/t).
- Historial de retiros (bolsa, toneladas, fecha) en lugar de la lista de fletes.

**Panel de demo** (separado visualmente de la app, es para manejar el pitch)
- Pausar, velocidad (1 h, 6 h o 1 día por segundo) y reiniciar.
- Eventos sobre una bolsa: romper, iniciar deterioro, animal sobre la bolsa, reparar.
- Cortar gateway y quitar señal al celular.
- Diagrama "cómo viaja cada dato" y registro del sistema.

## Motor de simulación (portar tal cual)

Del artefacto, sin cambiar los números:
- 8 bolsas, 3 sensores cada una. B-01 a B-05 por LoRa; B-06 a B-08 por Bluetooth. B-03 arranca con deterioro en el sensor 2.
- `hourStep`: una lectura por sensor por hora. Deterioro: el objetivo de CO2 sube 320 ppm por hora. Rotura: el CO2 cae hacia 470 ppm.
- Cada lectura tiene ID `sensor@hora`; la nube descarta duplicados. Con el gateway caído o sin enlace, el sensor guarda hasta 3000 lecturas.
- Reglas de alerta (`evalAlerts`):
  - Rotura (urgente): CO2 menor a 1200 ppm habiendo estado arriba de 2000, o menor a 800.
  - Deterioro: más de 8000 ppm atención, más de 12000 ppm urgente.
  - Movimiento en las últimas 6 lecturas, batería menor a 20 %, sin datos hace más de 24 h.
  - Más de 180 días embolsada, sin inspección hace más de 21 días, humedad al embolsar sobre la referencia (soja 13, maíz 14,5, trigo 14).
- El umbral de rotura es más bajo que el de atención a propósito: cuando entra aire, el CO2 cae.

Notas de implementación:
- El motor usa `Math.random` y la hora: inicializarlo solo en el cliente (dentro de `useEffect`) para evitar errores de hidratación.
- Guardar el estado en un `ref` mutable y forzar el render con un contador; no hace falta una librería de estado.
- La foto de la inspección se guarda con `URL.createObjectURL`, como en el artefacto.

## Firmware (código de referencia, sin probar en hardware)

El README tiene que decir explícitamente que no se probó en una placa.

- **Placa:** ESP32 con radio LoRa integrada (tipo Heltec WiFi LoRa 32 o TTGO LoRa32). Trae Bluetooth para las bolsas fuera de alcance, bajo consumo y memoria para guardar lecturas.
- **Nodo:** se despierta cada hora, lee CO2, temperatura, humedad, batería y acelerómetro, y transmite por LoRa punto a punto en 915 MHz. Si no recibe confirmación, guarda la lectura en flash y reintenta en el próximo ciclo. El acelerómetro despierta al nodo por interrupción.
- **Gateway:** otro ESP32 LoRa que recibe, confirma y reenvía por WiFi a la nube con un POST HTTP.
- **Paquete:** el mismo JSON que muestra el registro de la simulación: `{ sensor, t, co2, temp, hr, bat, mov }`. La nube deduplica por `sensor@t`.
- **Sensor de CO2:** tiene que medir bastante por encima de 12.000 ppm. El modelo concreto (NDIR de rango alto) queda **a confirmar contra la hoja de datos**; no afirmar un modelo como validado.
- Si el equipo tiene una placa a mano, ajustar pines y librerías a ese modelo.

## Guion de la demo (2 a 3 min)

1. **Tablero (20 s):** 8 bolsas, toneladas y valor del stock. B-03 ya está en atención por deterioro.
2. **Rotura (40 s):** "Romper la bolsa" en B-01 a velocidad alta. El CO2 cae en el gráfico, la bolsa pasa a urgente y sale el aviso de WhatsApp simulado.
3. **Sin cobertura (50 s):** B-07 no tiene datos en la nube. Quitar la señal, escanear el QR, descargar por Bluetooth y cargar una inspección. Devolver la señal: todo se sube solo, sin duplicados.
4. **Stock (20 s):** retirar 60 t de una bolsa; bajan las toneladas y el valor del stock.
5. **Cierre (20 s):** hardware (nodo LoRa + gateway) y próximos pasos.

## Orden de trabajo y horarios

| Hora | Qué |
|---|---|
| 14:50–15:20 | `lib/sim.ts` portado. `git remote add`, primer commit y push. Workflow de Pages funcionando con una página mínima. |
| 15:20–16:20 | App del productor y tablero. |
| 16:20–16:45 | Panel de demo, flujo offline y pulido. Probar el guion completo en el browser, en ancho de celular y de escritorio. |
| 16:45–17:15 | Firmware, `docs/arquitectura.md` y README. |
| **17:00** | **Freeze de features.** Solo arreglos. |
| 17:15–17:45 | Ensayo cronometrado del pitch y subida a Hacki (repo + link a la demo). |

Commits chicos y push seguido. Antes de dar por cerrado cada bloque: `npm run build` en `web/` y recorrer el flujo en el browser.

## Qué se corta si falta tiempo (en este orden)

1. Alta de bolsa.
2. Foto en la inspección.
3. Diagrama "cómo viaja cada dato" (queda solo el registro).
4. Sketch del gateway (queda solo el del nodo, más el documento de arquitectura).

No se negocian: lista y ficha de bolsas, alertas de rotura y deterioro con el gráfico, cola offline con sincronización y retiro de toneladas.
