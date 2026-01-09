# Military Capability Development Tracker

A React-based interactive dashboard for tracking military capability development across multiple countries, informed by lessons from the Russia-Ukraine conflict.

## Features

- **Multi-Country Tracking**: Track readiness metrics for multiple countries
- **Scaled Targets**: Targets automatically adjust based on:
  - Population
  - GDP and GDP per capita
  - Industrial development stage
  - Geography (island, landlocked, coastal, peninsula)
- **Comprehensive Metrics**: 70+ metrics across 4 domains:
  - Land Forces
  - Air Forces
  - Naval Forces
  - Joint Enablers & Cyber
- **CSV Import/Export**: Bulk update metrics via CSV files
- **Table View**: See all metrics in a single table
- **Interactive Charts**: Radar and timeline visualizations

## Quick Start

### Install Dependencies
```bash
npm install
```

### Run Development Server
```bash
npm run dev
```

### Build for Production
```bash
npm run build
```

The built files will be in the `dist` folder.

## Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for detailed deployment instructions.

**Quick Deploy to Vercel:**
1. Push to GitHub
2. Go to https://vercel.com
3. Import your repository
4. Deploy!

## Usage

1. **Add Countries**: Click "Add Country" and enter name/code
2. **Configure Settings**: Click "Settings" to set population, GDP, industrial stage, geography
3. **Edit Metrics**: Expand domains and click "Edit" on any metric
4. **Export Data**: Click "Export CSV" to download all data
5. **Import Data**: Click "Import CSV" to bulk update metrics

## Technology Stack

- React 18
- Vite
- Recharts (charts)
- Lucide React (icons)
- Tailwind CSS (styling)

## Data Storage

All data is stored in browser localStorage. No backend required!

## License

MIT
