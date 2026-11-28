# SiloControl: arquitectura

## Flujo del dato

```
 Silobolsa (3 nodos, uno cada ~20 m)
   │  CO2 · temperatura · humedad · batería · acelerómetro, una lectura por hora
   │
   ├── normal (en vivo) ──► LoRa 915 MHz ──► Gateway cooperativa ─► WiFi (Starlink/4G) ──► Nube
   │                        (km de alcance)   confirma con ACK          POST HTTP
   │
   └── gateway caído ─────► guarda en flash (hasta 3000 lecturas por sensor)
       (tormenta, sin luz    │   ├─► al volver el gateway, reenvía todo por LoRa
        o sin internet)      │   └─► respaldo: Bluetooth al pasar con el celular ──► cola offline ──► Nube
                                                                     (se sube sola al volver la señal)

 Nube: deduplica por sensor@t · evalúa reglas de alerta · tablero web · aviso por WhatsApp
```

**LoRa es el canal principal.** El gateway lo instala la cooperativa o el acopio de la zona, con la antena en altura (por ejemplo, en la planta de silos), y cubre los campos de alrededor a varios km. Es una **red compartida**: cada productor paga un abono por bolsa, sin mínimo, y no instala infraestructura. Si algún campo queda lejos, se suma un repetidor LoRa solar o un gateway más. **Bluetooth es el respaldo:** el ESP32 del nodo ya lo trae, así que no agrega costo, y permite sacar los datos aunque el gateway esté caído.

El QR pegado en la bolsa nunca cambia: solo contiene el link fijo `silocontrol.app/b/<ID>`. Los datos viven en la nube; el QR solo identifica la bolsa.

## Formato del paquete

```json
{ "sensor": "B-07-S2", "t": 1796374800, "co2": 3851, "temp": 21.1, "hr": 62, "bat": 87, "mov": false }
```

| Campo | Qué es |
|---|---|
| `sensor` | ID del nodo: bolsa + número de sensor |
| `t` | hora de la lectura, epoch en segundos |
| `co2` | ppm dentro de la bolsa |
| `temp` | °C |
| `hr` | humedad relativa del aire intersticial, % |
| `bat` | batería del nodo, % |
| `mov` | el acelerómetro detectó movimiento desde la lectura anterior |

**Deduplicación:** la clave de cada lectura es `sensor@t`. El nodo reintenta si no recibe ACK, el gateway reintenta si se cae internet y el celular puede subir lecturas que ya llegaron por otra vía: la nube descarta todo lo repetido.

## Reglas de alerta

| Alerta | Condición | Nivel |
|---|---|---|
| Rotura | CO2 < 1.200 ppm habiendo promediado > 2.000 en las lecturas anteriores, o CO2 < 800 | Urgente |
| Deterioro | CO2 > 8.000 ppm | Atención |
| Deterioro activo | CO2 > 12.000 ppm | Urgente |
| Movimiento | acelerómetro activo en las últimas 6 lecturas | Atención |
| Batería baja | < 20 % | Atención |
| Sin datos | más de 24 h sin lecturas en la nube | Sin datos |
| Antigüedad | más de 180 días embolsada | Atención |
| Inspección | más de 21 días sin inspección visual | Atención |
| Humedad al embolsar | sobre la referencia (soja 13 %, maíz 14,5 %, trigo 14 %) | Atención |

El umbral de rotura es **más bajo** que el de atención a propósito: dentro de una bolsa sana el grano respira y el CO2 se mantiene alto; cuando la bolsa se rompe entra aire y el CO2 cae. Los umbrales son de ejemplo para la demo y hay que calibrarlos con datos de campo.

Las alertas urgentes se mandan por WhatsApp al productor (en la demo, simulado).

## Componentes

| Componente | Hardware / tecnología | Estado |
|---|---|---|
| Nodo sensor | ESP32 + LoRa (Heltec WiFi LoRa 32 o TTGO LoRa32), NDIR de CO2 de rango alto, sensor de temperatura y humedad, acelerómetro con interrupción, batería | Sketch de referencia en `firmware/node/`, **sin probar en placa**. Modelo de CO2 a confirmar contra la hoja de datos |
| Gateway | ESP32 + LoRa con WiFi o 4G, instalado por la cooperativa o el acopio y compartido entre los productores de la zona | Sketch de referencia en `firmware/gateway/`, **sin probar en placa** |
| Nube | Recibe POST, deduplica, evalúa reglas | Simulada en el navegador |
| App del productor | Web móvil offline-first: lista, ficha, QR, Bluetooth, inspección, retiro, alta | Prototipo funcionando (simulado) |
| Tablero | Stock, valor, mapa, alertas, gráfico de CO2, inventario, retiros | Prototipo funcionando (simulado) |

## La simulación

`web/lib/sim.ts` reproduce todo el sistema en el navegador: 8 bolsas con 3 sensores cada una, todas dentro del alcance del gateway LoRa, una lectura por sensor por hora, deterioro (el CO2 objetivo sube 320 ppm por hora), rotura (el CO2 cae hacia 470 ppm), tormenta que tira el gateway (respaldo por Bluetooth), celular sin señal y la cola offline. No hay backend, base de datos ni login.
