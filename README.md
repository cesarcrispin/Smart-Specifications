# Smart Specifications

Sistema analítico de recomendación de celulares basado en la relación características-precio, desarrollado por **Juan José Ospina Ospina** y **Julio César Crispín Osorio**.

## Características principales

* **Filtro por presupuesto en COP:** convierte precios de lanzamiento en USD a pesos colombianos usando la tasa fija de referencia de **$3.630,89 COP/USD** (TRM del 27 de noviembre de 2026) y filtra modelos dentro del presupuesto máximo ingresado.
* **Recomendación por actividad o prioridades técnicas:** permite elegir una actividad principal (*Jugar/Gaming*, *Fotografía*, *Videos y series*, *Trabajo/Multitarea*, *Uso diario*) o seleccionar prioridades manuales (*procesador*, *RAM*, *batería*, *cámaras*, *pantalla*).
* **Puntuación ponderada determinista:** normaliza las variables entre los modelos candidatos (`0` a `1`) y calcula un puntaje ponderado cuyos pesos suman `1.0`.
* **Enfoque informativo:** no realiza ventas, reservas ni redirecciones a tiendas, y advierte que los valores son de referencia de lanzamiento.

## Estructura del proyecto

```text
smart-specifications/
├── data/
│   ├── raw/                  # Dataset original sin modificar (Mobiles Dataset 2025)
│   └── processed/            # Dataset limpio en CSV
├── scripts/
│   └── prepare_data.py       # Limpieza, conversión USD -> COP, correlaciones y exportación JSON
├── web/
│   ├── index.html            # Interfaz web
│   ├── assets/               # Recursos visuales (ej. ícono)
│   ├── data/
│   │   └── clean_mobiles.json
│   └── src/
│       ├── recommender.js    # Motor de filtrado, normalización y ranking
│       └── app.js            # Lógica de interfaz y eventos
└── tests/
    └── test_cases.mjs        # Casos de prueba automatizados (CP1 - CP8)
