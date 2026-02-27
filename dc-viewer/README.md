# ICEYE D&C Viewer

> Part of [ICEYE App Examples](https://github.com/iceye-ltd/app-examples) - Example applications demonstrating ICEYE API integration

A lightweight, browser-based viewer for visualizing ICEYE Detect & Classify (D&C) results overlaid on SAR imagery.

[![License](https://img.shields.io/badge/license-MIT-blue)](../LICENSE)

> **⚠️ Disclaimer:** This is a demo application for educational purposes. It is not intended for production use as-is. Support is provided on a best-effort basis.

---

## Overview

Load your D&C task outputs and instantly see detection results on an interactive map. No build step, no dependencies to install — just open `index.html` in your browser.

### How It Works

1. **Load SAR Image** → Select the quickortho PNG and KML files from your task products
2. **Load Detections** → Select the GeoJSON file from the derivatives endpoint
3. **Explore** → Pan, zoom, and click detections to see classification details

**Use this to:** Quickly visualize D&C results, verify detections against SAR imagery, or as a starting point for building your own viewer.

---

## Quick Start

### Prerequisites

- A modern web browser
- Data from an ICEYE D&C task:

| File | API endpoint | Description |
|------|-------------|-------------|
| Quickortho PNG | `GET /tasking/v2/tasks/{taskID}/products` | SAR image preview (`quickortho-png` asset) |
| Quickortho KML | `GET /tasking/v2/tasks/{taskID}/products` | Geolocation bounds (`quickortho-kml` asset) |
| Detections GeoJSON | `GET /tasking/v2/tasks/{taskID}/derivatives` | D&C detection results |

**Companion Guide:** [Detect and Classify](https://docs.iceye.com/constellation/api/how-to/detect-and-classify/) — full API workflow for creating D&C tasks and retrieving results.

### 1. Clone & open

```bash
git clone https://github.com/iceye-ltd/app-examples.git
cd app-examples/dc-viewer
open index.html
```

### 2. Load your data

- Click **Load SAR + KML** and select both the `.png` and `.kml` files (Cmd/Ctrl+click to multi-select)
- Click **Load Detections** and select your `.geojson` file

**That's it!**

---

## Controls

| Control | Description |
|---------|-------------|
| Street Map | Toggle OpenStreetMap base layer |
| Satellite | Toggle Esri satellite imagery |
| SAR Image | Toggle the ICEYE SAR overlay |
| Detections | Toggle detection polygons |
| SAR Opacity | Adjust transparency of the SAR image |

- **Hover** over a detection to highlight it
- **Click** a detection to see its classification, confidence score, and alternative classification

## Detection type colors

The viewer automatically detects the type of GeoJSON (vessels, aircraft, or vehicles) from the `analysis.type` field and applies a color palette. A legend is displayed on the map.

## Troubleshooting

| Problem | Solution |
|---------|----------|
| SAR image not showing | Make sure you loaded both the PNG and KML files together |
| "Need KML file for positioning" | Load the matching `.kml` file alongside the PNG |
| GeoJSON parse error | Verify you downloaded the actual file content, not just the signed URL |
| Image in wrong location | Use the KML that matches your PNG (same filename prefix) |

## Contributing

Contributions are welcome!

**To contribute:**
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

MIT License - see [LICENSE](../LICENSE) file for details.

## Support

- **Issues:** [GitHub Issues](https://github.com/iceye-ltd/app-examples/issues)
- **ICEYE Docs:** https://docs.iceye.com/constellation/api/
