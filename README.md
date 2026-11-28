# SiloControl

**Monitoreo de silobolsas desde el celular.** Hecho en el hackathon de Aleph Rosario 2026 (tema agro).

🔗 **Demo:** https://matiasbernal.github.io/SiloControl/

## El problema

En Argentina se guarda una parte enorme de la cosecha en silobolsas en el campo. Una bolsa rota o con el grano deteriorándose no se ve desde afuera hasta que es tarde: el productor se entera cuando pasa a revisarla, si pasa. Y muchas bolsas quedan en lotes sin señal de celular.

## La solución

Tres sensores por bolsa miden **CO2, temperatura, humedad, batería y movimiento** una vez por hora.

- Los datos viajan solos y en vivo por **LoRa** (km de alcance) a un gateway en el casco, y de ahí a la nube. En la mayoría de los campos un solo gateway cubre todas las bolsas.
- **Respaldo:** si el gateway se cae (por ejemplo, una tormenta corta la luz o internet), los sensores guardan las lecturas en su memoria y el **celular las descarga por Bluetooth** al pasar cerca. El dato no se pierde. La app es offline-first: todo queda en cola y se sube solo cuando vuelve la señal, sin duplicados.

El productor ve en el celular el estado de cada bolsa, recibe **alertas** (rotura, deterioro, movimiento, batería, días embolsada) y lleva el **stock en toneladas** y su valor estimado.

La clave técnica: cuando una bolsa se rompe entra aire y **el CO2 cae**; cuando el grano se deteriora, **el CO2 sube**. Por eso la alerta de rotura usa un umbral más bajo que el de atención.

## Qué tiene el prototipo

- **App del productor:** lista de bolsas con semáforo, escaneo de QR, ficha con lecturas por sensor, descarga por Bluetooth, inspección con foto, retiro de toneladas y alta de bolsa.
- **Tablero:** toneladas por grano, valor del stock, mapa del campo con el alcance del gateway, feed de alertas, gráfico de CO2 de 96 h con umbrales, inventario e historial de retiros.
- **Panel de demo:** pausar y acelerar el tiempo, romper una bolsa, iniciar deterioro, animal sobre la bolsa, tormenta que tira el gateway, quitar la señal al celular, diagrama de cómo viaja cada dato y registro del sistema.

Todo corre en el navegador: la nube, los sensores y los datos son **simulados**. No hay backend, login ni WhatsApp real.

## Hardware

En [`firmware/`](firmware/) hay sketches de referencia para el **nodo sensor** y el **gateway** (ESP32 con radio LoRa, 915 MHz). **No se probaron en una placa:** son el diseño del hardware, escrito durante el hackathon. El modelo concreto del sensor de CO2 (NDIR de rango alto, tiene que medir bastante por encima de 12.000 ppm) queda a confirmar contra la hoja de datos.

Detalle del flujo, el formato del paquete y las reglas de alerta: [`docs/arquitectura.md`](docs/arquitectura.md).

## Guion de la demo (2 a 3 min)

1. **Tablero:** 8 bolsas, toneladas y valor del stock. B-03 ya tiene alerta por deterioro.
2. **Rotura:** en el panel de demo, elegir B-01 y "Romper la bolsa". El CO2 cae en el gráfico, la bolsa pasa a urgente y sale el aviso de WhatsApp simulado.
3. **Tormenta:** "Tormenta: se cae el gateway". Los sensores guardan las lecturas y las bolsas se quedan sin datos en la nube. Quitar la señal al celular, escanear el QR de B-07, descargar por Bluetooth y cargar una inspección. Devolver la señal: todo se sube solo. Reconectar el gateway: los sensores mandan lo que faltaba, sin duplicados.
4. **Stock:** retirar 60 t de una bolsa; bajan las toneladas y el valor del stock.
5. **Cierre:** hardware (nodo LoRa + gateway) y próximos pasos.

Tip: para el paso 3 conviene bajar la velocidad a "1 hora por segundo" o pausar.

## Correr en local

```bash
cd web
npm install
npm run dev
```

Abrir http://localhost:3000. Stack: Next.js 16 + TypeScript + Tailwind, exportado como sitio estático. El deploy a GitHub Pages corre solo con cada push a `main` ([workflow](.github/workflows/pages.yml)). El motor de simulación está en [`web/lib/sim.ts`](web/lib/sim.ts).

## Estructura

```
web/                 app del productor + tablero + panel de demo
  lib/sim.ts         motor de simulación (TypeScript puro)
  components/        PhoneApp, Dashboard, FieldMap, Co2Chart, DemoPanel, Qr
firmware/node/       sketch del nodo sensor (sin probar en placa)
firmware/gateway/    sketch del gateway (sin probar en placa)
docs/                arquitectura, referencia y material del hackathon
```

Campo, productor, bolsas y lecturas son datos de ejemplo.
