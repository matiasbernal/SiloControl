# Banco de ideas: agro (Aleph Rosario 2026)

Criterio para elegir: (1) un dolor concreto de alguien real de la región, (2) se puede demostrar de punta a punta en ~6 h, (3) tiene un "momento wow" en la demo de 3 minutos, (4) usa datos reales o públicos.

Puntaje rápido: **D** = factibilidad de demo en un día (1-5), **W** = efecto "wow" (1-5).

## Track Logística
| Idea | Para quién | D | W |
|---|---|---|---|
| **Ruteo de camiones según el estado de los caminos rurales**: cruza la lluvia de los últimos días (Open-Meteo) con caminos de tierra (OSM) y sugiere una ruta transitable al acopio o puerto. | Transportistas, productores | 4 | 5 |
| **Turnero o predictor de cola en puerto (Gran Rosario)**: estima la espera según época de cosecha y día, y sugiere a qué hora salir. | Camioneros, acopios | 3 | 4 |
| **Bolsa de fletes de vuelta**: matchea camiones que vuelven vacíos con cargas de insumos (backhaul). | Transportistas | 4 | 3 |
| **Monitor de silobolsas**: mapa de silos, alertas de clima y días almacenados, y un registro por WhatsApp. | Productores | 4 | 3 |
| **Planificador de cosecha y logística**: según el NDVI y el pronóstico, cuándo cosechar cada lote y cuántos camiones hacen falta. | Contratistas | 3 | 4 |

## Track Finanzas
| Idea | Para quién | D | W |
|---|---|---|---|
| **Calculadora de margen bruto en vivo**: precios de la BCR o pizarra Rosario + costos + rinde estimado → margen por lote y punto de equilibrio. | Productores chicos | 5 | 3 |
| **Asistente de comercialización**: "¿vendo hoy, guardo o cubro con futuros?" Explica en lenguaje simple con precios de A3 y el escenario. | Productores | 4 | 4 |
| **Score crediticio alternativo**: con datos satelitales del lote (NDVI histórico) + clima, el riesgo para un préstamo o canje de insumos. | Cooperativas, fintech | 3 | 5 |
| **Gestor de canjes (granos por insumos)**: registra y valúa los canjes con precios del día y avisa de los vencimientos. | Acopios, agronomías | 4 | 3 |
| **Seguro paramétrico de sequía o granizo**: se dispara por umbral de lluvia o índice, con un panel del pago simulado (opcionalmente on-chain). | Productores, aseguradoras | 4 | 4 |
| **Tokenización de cosecha o warrants**: un certificado digital de granos en acopio para usar como garantía. | Productores, financieras | 3 | 4 |

## Track General
| Idea | Para quién | D | W |
|---|---|---|---|
| **Agrónomo por WhatsApp con IA**: foto de una hoja → diagnóstico de plaga o enfermedad + recomendación (Claude Vision, PlantVillage). | Productores | 5 | 5 |
| **Cuaderno de campo por voz**: el productor dicta "apliqué 2 L de glifosato en el lote 4" → registro estructurado + trazabilidad. | Productores, auditorías | 5 | 4 |
| **Alerta de heladas o granizo por lote**: pronóstico hiperlocal + notificación accionable. | Productores | 5 | 3 |
| **Trazabilidad de hacienda o leche con QR**: del tambo o campo al consumidor; el consumidor escanea y ve el origen. | Frigoríficos, tambos | 4 | 4 |
| **Monitor satelital de lotes**: dibujás el lote → NDVI de Sentinel-2 en el tiempo + anomalías. | Agrónomos | 3 | 5 |
| **Copiloto de BPA y normativa**: responde sobre fitosanitarios, distancias de aplicación y ordenanzas locales, con fuentes (RAG). | Aplicadores, municipios | 4 | 3 |
| **Matching de maquinaria y contratistas**: disponibilidad de cosechadoras y pulverizadoras por zona. | Productores, contratistas | 4 | 3 |

## Patrones que suelen ganar
- **Un usuario, un problema, un flujo.** Mejor "el camionero X sabe qué camino tomar" que una "plataforma integral del agro".
- **Datos reales en la demo** (precio de hoy, lluvia de ayer, lote real de la zona de Rosario).
- **Interfaz que el usuario ya usa** (WhatsApp, voz o un mapa) en lugar de otro dashboard.
- **Número de impacto en el pitch**: "en Argentina se pierden X por…", con fuente.
