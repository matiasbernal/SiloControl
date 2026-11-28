# Fuentes de datos y APIs: agro argentino

Las fuentes marcadas con ★ son las que el propio hackathon recomienda en las páginas de los tracks. Probar el acceso temprano y **cachear un JSON local** como respaldo para la demo.

## Clima
- ★ **Open-Meteo**: https://open-meteo.com. Pronóstico + histórico, sin API key. Ej: `https://api.open-meteo.com/v1/forecast?latitude=-32.95&longitude=-60.65&daily=precipitation_sum,temperature_2m_min&past_days=7`
- **SMN Argentina**: datos abiertos en https://www.smn.gob.ar/descarga-de-datos.

## Satélite y territorio
- ★ **Copernicus Browser / Sentinel-2**: https://browser.dataspace.copernicus.eu (NDVI). Para usarlo por API: Sentinel Hub / openEO (requiere registrarse).
- ★ **Google Earth Engine**: requiere una cuenta aprobada, así que conviene tenerla lista de antemano.
- ★ **OpenStreetMap + Overpass Turbo**: https://overpass-turbo.eu. Caminos rurales (`highway=track`, `surface=unpaved`), silos y acopios (`man_made=silo`).
- ★ **OSRM**: https://router.project-osrm.org. Ruteo gratuito (demo pública, con límite de uso).

## Mercados y precios
- ★ **Bolsa de Comercio de Rosario (BCR)**: precios de pizarra, informe semanal y estimaciones. https://www.bcr.com.ar
- ★ **A3 Mercados** (ex MATba-Rofex): futuros y opciones de granos. https://www.a3mercados.com.ar
- ★ **BCRA APIs**: tipo de cambio y variables monetarias. https://www.bcra.gob.ar/BCRAyVos/catalogo-de-APIs-banco-central.asp
- **Bolsa de Cereales de Buenos Aires**: panorama agrícola semanal.

## Estadísticas oficiales
- ★ **MAGyP: estimaciones agrícolas**: superficie, producción y rinde por departamento. https://datosestimaciones.magyp.gob.ar
- ★ **datos.gob.ar**: catálogo nacional (agro, transporte, SENASA).
- ★ **INTA**: informes técnicos, mapas de suelos (GeoINTA), red de estaciones.
- **SENASA**: registros de fitosanitarios y stock ganadero (en datos.gob.ar).

## Datasets para ML o IA
- ★ **PlantVillage (Kaggle)**: imágenes de enfermedades en hojas. Para una demo rápida, Claude Vision suele bastar sin entrenar un modelo.

## Librerías útiles
- Mapas: `leaflet`, `react-leaflet`, `@turf/turf` (geometrías y áreas).
- Python: `requests`, `pandas`, `geopandas`, `shapely`, `osmnx`.
- WhatsApp: Twilio Sandbox (setup rápido) o WhatsApp Cloud API (más lento de configurar).
