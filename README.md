# SiloControl

**Monitoreo de silobolsas desde el celular.** Hecho en el hackathon de Aleph Rosario 2026 (tema agro).

🔗 **App (con base de datos):** https://silocontrol.vercel.app

🔗 **Demo sin base (respaldo):** https://matiasbernal.github.io/SiloControl/

## El problema

En Argentina se guarda una parte enorme de la cosecha en silobolsas en el campo. Una bolsa rota o con el grano deteriorándose no se ve desde afuera hasta que es tarde: el productor se entera cuando pasa a revisarla, si pasa. Y muchas bolsas quedan en lotes sin señal de celular.

## Para quién es

**Para el pequeño productor, el que tiene pocas silobolsas (de 1 a 10).**

El monitoreo de silobolsas con sensores ya existe, pero está pensado para el productor grande. El servicio de IOF con Prosegur, por ejemplo, pide comprar un mínimo de 30 lanzas (3 o 4 por bolsa, o sea unas 8 a 10 silobolsas) y cobra entre 10 y 12,5 USD por mes por cada lanza ([CREA, 2022](https://www.contenidoscrea.org.ar/empresa/sensores-remotos-un-custodio-los-silobolsas-n5326116)). El productor que tiene 2 o 3 bolsas queda afuera: hoy no tiene forma de saber qué pasa con su cereal dentro de la bolsa hasta que va a mirarla.

## El modelo: una red compartida con la cooperativa

La parte cara de un sistema de monitoreo es la red: el gateway, su antena y la conexión a internet. Para un productor con pocas bolsas no cierra pagarla solo.

En SiloControl **la red la pone la cooperativa o el acopio de la zona**. Instala un gateway LoRa en altura (por ejemplo, en la planta de silos) que cubre los campos de alrededor, a varios km. Cada productor de la zona:

- compra o alquila solo las lanzas de sus bolsas,
- paga **un abono mensual por bolsa, sin mínimo**: sirve igual con una sola silobolsa,
- no instala ni mantiene infraestructura, y usa la app en el celular que ya tiene.

La cooperativa también gana: conoce el grano que le van a entregar sus socios y en qué estado está, puede anticipar problemas de calidad y ofrecer el servicio como beneficio para sus socios.

## Qué ya existe y en qué nos diferenciamos

| Quién | Qué ofrece | A quién apunta |
|---|---|---|
| [IOF + Prosegur](https://www.contenidoscrea.org.ar/empresa/sensores-remotos-un-custodio-los-silobolsas-n5326116) | Lanzas instaladas por técnicos, monitoreo 24 h, seguro contra robo | Mínimo de 30 lanzas |
| [Wiagro](https://www.agrositio.com.ar/noticia/242393-del-campo-al-celular-llega-el-silobolsa-inteligente-con-monitoreo-satelital-247.html) (también con IpesaSilo, bolsa con sensores de fábrica) | Sensores autoinstalables con conexión satelital, alertas por mail o Telegram | Conectividad satelital por dispositivo |
| [UTelemetry](https://www.infocampo.com.ar/de-las-silobolsas-al-gasoil-y-los-suelos-la-plataforma-que-mide-todas-las-variables-del-campo-en-un-solo-tablero/) | Lanzas "llave en mano" dentro de una plataforma para todo el campo | Establecimientos grandes |
| [SiloReal](https://www.latamfintech.co/articles/fintech-argentina-siloreal-levanta-us-2-5m-para-digitalizar-activos-del-agro-y-ampliar-el-acceso-al-financiamiento) | Verificación de granos para acceder a crédito y seguros | Empresas y financiadores |

Medir CO2, temperatura y humedad ya lo hacen otros. Lo nuestro es **cómo llega al productor chico**:

- **Sin mínimo y por bolsa**, con la red pagada entre todos a través de la cooperativa.
- **Sin costo de conectividad por sensor:** LoRa usa una red propia en vez de un abono satelital o celular por dispositivo.
- **Stock en toneladas y retiros** en la misma app, no solo alertas.
- **Alertas urgentes por WhatsApp**, el canal que el productor ya usa.
- **Respaldo por Bluetooth:** si se cae el gateway, el dato no se pierde.

## La solución

Tres sensores por bolsa miden **CO2, temperatura, humedad, batería y movimiento** una vez por hora.

- Los datos viajan solos y en vivo por **LoRa** (km de alcance) al gateway de la cooperativa, y de ahí a la nube. Un gateway en altura cubre los campos de alrededor.
- **Respaldo:** si el gateway se cae (por ejemplo, una tormenta corta la luz o internet), los sensores guardan las lecturas en su memoria y el **celular las descarga por Bluetooth** al pasar cerca. El dato no se pierde. La app es offline-first: todo queda en cola y se sube solo cuando vuelve la señal, sin duplicados.

El productor ve en el celular el estado de cada bolsa, recibe **alertas** (rotura, deterioro, movimiento, batería, días embolsada) y lleva el **stock en toneladas** y su valor estimado.

La clave técnica: cuando una bolsa se rompe entra aire y **el CO2 cae**; cuando el grano se deteriora, **el CO2 sube**. Por eso la alerta de rotura usa un umbral más bajo que el de atención.

## Qué tiene el prototipo

- **App del productor:** lista de bolsas con semáforo, escaneo de QR, ficha con lecturas por sensor, descarga por Bluetooth, inspección con foto, retiro de toneladas y alta de bolsa.
- **Tablero:** toneladas por grano, valor del stock, mapa del campo con el alcance del gateway, feed de alertas, gráfico de CO2 de 96 h con umbrales, inventario e historial de retiros.
- **Panel de demo:** pausar y acelerar el tiempo, romper una bolsa, iniciar deterioro, animal sobre la bolsa, tormenta que tira el gateway, quitar la señal al celular, diagrama de cómo viaja cada dato y registro del sistema.

**Qué es real y qué es simulado.** No hay hardware todavía, así que el MVP es la app:

- **Real (base de datos en Vercel + Neon Postgres):** las bolsas, el stock en toneladas, las inspecciones, los retiros, las altas y los precios. Cada carga se guarda primero en el celular y se sube a la API cuando hay conexión; el id lo genera el celular, así que un reintento nunca duplica.
- **Simulado en el navegador:** las lecturas de los sensores (CO2, temperatura, humedad), la red LoRa, el gateway, la descarga por Bluetooth y el aviso de WhatsApp. No hay login (un solo productor).

## Cómo está hecho

| Parte | Tecnología |
|---|---|
| App del productor y tablero | Next.js 16 + React 19 + TypeScript + Tailwind; web móvil offline-first (cola en el celular) |
| API | Route handlers de Next.js en Vercel |
| Base de datos | Postgres en Neon (plan free, desde el Marketplace de Vercel) |
| Mapa y gráfico | SVG propio, sin librerías |
| Hardware (diseño) | ESP32 + LoRa 915 MHz, Bluetooth (BLE) de respaldo; sketches sin probar en placa |

Todo corre en planes gratuitos: el costo de infraestructura del MVP es cero.

## Hardware

En [`firmware/`](firmware/) hay sketches de referencia para el **nodo sensor** y el **gateway** (ESP32 con radio LoRa, 915 MHz). **No se probaron en una placa:** son el diseño del hardware. El modelo concreto del sensor de CO2 (NDIR de rango alto, tiene que medir bastante por encima de 12.000 ppm) queda a confirmar contra la hoja de datos.

Detalle del flujo, el formato del paquete y las reglas de alerta: [`docs/arquitectura.md`](docs/arquitectura.md).

## Correr en local

```bash
cd web
npm install
npm run dev
```

Para usar la base, crear `web/.env.local` con `DATABASE_URL` (Postgres de Neon). Sin esa variable la app abre igual, en modo demo.

Abrir http://localhost:3000. Stack: Next.js 16 + TypeScript + Tailwind; API con route handlers de Next y Neon Postgres. Cada push a `main` publica en Vercel y en GitHub Pages ([workflow](.github/workflows/pages.yml), versión estática sin API). El motor de simulación está en [`web/lib/sim.ts`](web/lib/sim.ts) y la API en [`web/app/api/`](web/app/api/).

## Estructura

```
web/                 app del productor + tablero + panel de demo
  app/api/           API: bolsas, cargas del celular, precios, reset
  lib/db.ts          tablas y consultas (Neon Postgres)
  lib/sim.ts         motor de simulación (TypeScript puro)
  components/        PhoneApp, Dashboard, FieldMap, Co2Chart, DemoPanel, Qr
firmware/node/       sketch del nodo sensor (sin probar en placa)
firmware/gateway/    sketch del gateway (sin probar en placa)
docs/                arquitectura, referencia y material del hackathon
```

Campo, productor, bolsas y lecturas son datos de ejemplo.
