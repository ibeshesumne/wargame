// CSV Manager - Handles export and import of country data

import { loadCountries } from './countryDataManager';
import { calculateScaledTarget } from './targetCalculator';

// Export all countries to CSV
export const exportCountriesToCSV = (domains) => {
  const countries = loadCountries();
  const rows = [];
  
  // Header row
  const header = [
    'Country ID',
    'Country Name',
    'Country Code',
    'Domain',
    'Capability',
    'Metric ID',
    'Metric Label',
    'Unit',
    'Critical',
    'Current Value',
    'Developing Target',
    'Mature Target',
    'Final Target',
    'Current Progress (%)',
    'Developing Progress (%)',
    'Mature Progress (%)',
    'Target Progress (%)',
    'Population',
    'GDP',
    'GDP Per Capita',
    'Industrial Stage',
    'Geography'
  ];
  rows.push(header);
  
  // Data rows
  Object.values(countries).forEach(country => {
    Object.entries(domains).forEach(([domainKey, domain]) => {
      domain.capabilities.forEach(capability => {
        capability.metrics.forEach(metric => {
          const current = country.metrics[metric.id] || 0;
          const developing = calculateScaledTarget(metric.developing, country, metric.id, domainKey);
          const mature = calculateScaledTarget(metric.mature, country, metric.id, domainKey);
          const target = calculateScaledTarget(metric.target, country, metric.id, domainKey);
          
          // Calculate progress percentages
          const currentProgress = target > 0 ? Math.min((current / target) * 100, 100) : 0;
          const developingProgress = developing > 0 ? Math.min((current / developing) * 100, 100) : 0;
          const matureProgress = mature > 0 ? Math.min((current / mature) * 100, 100) : 0;
          const targetProgress = target > 0 ? Math.min((current / target) * 100, 100) : 0;
          
          const row = [
            country.id,
            country.name,
            country.code,
            domain.name,
            capability.name,
            metric.id,
            metric.label,
            metric.unit,
            metric.critical ? 'Yes' : 'No',
            current,
            developing,
            mature,
            target,
            currentProgress.toFixed(2),
            developingProgress.toFixed(2),
            matureProgress.toFixed(2),
            targetProgress.toFixed(2),
            country.population || '',
            country.gdp || '',
            country.gdpPerCapita || '',
            country.industrialStage || '',
            country.geography || ''
          ];
          rows.push(row);
        });
      });
    });
  });
  
  // Convert to CSV string
  const csvContent = rows.map(row => 
    row.map(cell => {
      // Escape commas and quotes in cell values
      const cellStr = String(cell || '');
      if (cellStr.includes(',') || cellStr.includes('"') || cellStr.includes('\n')) {
        return `"${cellStr.replace(/"/g, '""')}"`;
      }
      return cellStr;
    }).join(',')
  ).join('\n');
  
  return csvContent;
};

// Download CSV file
export const downloadCSV = (csvContent, filename) => {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

// Parse CSV file
export const parseCSV = (csvText) => {
  const lines = csvText.split('\n').filter(line => line.trim());
  if (lines.length < 2) return [];
  
  const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
  const rows = [];
  
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    const values = [];
    let current = '';
    let inQuotes = false;
    
    for (let j = 0; j < line.length; j++) {
      const char = line[j];
      
      if (char === '"') {
        if (inQuotes && line[j + 1] === '"') {
          current += '"';
          j++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        values.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    values.push(current.trim());
    
    if (values.length === headers.length) {
      const row = {};
      headers.forEach((header, index) => {
        row[header] = values[index];
      });
      rows.push(row);
    }
  }
  
  return rows;
};

// Import CSV and update country metrics
export const importCSV = (csvText, phase = 'current') => {
  const rows = parseCSV(csvText);
  if (rows.length === 0) {
    throw new Error('CSV file is empty or invalid');
  }
  
  // Group rows by country
  const countryUpdates = {};
  
  rows.forEach(row => {
    const countryId = row['Country ID'] || row['country_id'] || row['CountryID'];
    const metricId = row['Metric ID'] || row['metric_id'] || row['MetricID'];
    
    if (!countryId || !metricId) {
      return; // Skip invalid rows
    }
    
    if (!countryUpdates[countryId]) {
      countryUpdates[countryId] = {
        metrics: {},
        metadata: {}
      };
    }
    
    // Update metric value based on phase
    let value = null;
    if (phase === 'current') {
      value = parseFloat(row['Current Value'] || row['current_value'] || row['CurrentValue'] || row['Value'] || row['Current']);
    } else if (phase === 'developing') {
      value = parseFloat(row['Developing Target'] || row['developing_target'] || row['DevelopingTarget'] || row['Developing'] || row['Value']);
    } else if (phase === 'mature') {
      value = parseFloat(row['Mature Target'] || row['mature_target'] || row['MatureTarget'] || row['Mature'] || row['Value']);
    } else if (phase === 'target') {
      value = parseFloat(row['Final Target'] || row['final_target'] || row['FinalTarget'] || row['Target'] || row['Value']);
    }
    
    if (value !== null && !isNaN(value)) {
      if (phase === 'current') {
        countryUpdates[countryId].metrics[metricId] = value;
      } else {
        // Store custom target overrides
        if (!countryUpdates[countryId].targetOverrides) {
          countryUpdates[countryId].targetOverrides = {};
        }
        if (!countryUpdates[countryId].targetOverrides[metricId]) {
          countryUpdates[countryId].targetOverrides[metricId] = {};
        }
        countryUpdates[countryId].targetOverrides[metricId][phase] = value;
      }
    }
    
    // Update metadata if present
    if (row['Population']) {
      countryUpdates[countryId].metadata.population = parseFloat(row['Population']) || undefined;
    }
    if (row['GDP']) {
      countryUpdates[countryId].metadata.gdp = parseFloat(row['GDP']) || undefined;
    }
    if (row['GDP Per Capita'] || row['GDP Per Capita']) {
      countryUpdates[countryId].metadata.gdpPerCapita = parseFloat(row['GDP Per Capita'] || row['GDP Per Capita']) || undefined;
    }
    if (row['Industrial Stage']) {
      countryUpdates[countryId].metadata.industrialStage = row['Industrial Stage'];
    }
    if (row['Geography']) {
      countryUpdates[countryId].metadata.geography = row['Geography'];
    }
  });
  
  return countryUpdates;
};

// Create CSV template for import
export const createImportTemplate = (domains, phase = 'current') => {
  const rows = [];
  
  // Header row
  const header = [
    'Country ID',
    'Country Name',
    'Country Code',
    'Domain',
    'Capability',
    'Metric ID',
    'Metric Label',
    'Unit',
    phase === 'current' ? 'Current Value' : 
    phase === 'developing' ? 'Developing Target' : 
    phase === 'mature' ? 'Mature Target' : 
    'Final Target'
  ];
  rows.push(header);
  
  // Template rows (one per metric, no country data)
  Object.entries(domains).forEach(([domainKey, domain]) => {
    domain.capabilities.forEach(capability => {
      capability.metrics.forEach(metric => {
        const row = [
          '', // Country ID - fill in
          '', // Country Name - fill in
          '', // Country Code - fill in
          domain.name,
          capability.name,
          metric.id,
          metric.label,
          metric.unit,
          '' // Value - fill in
        ];
        rows.push(row);
      });
    });
  });
  
  const csvContent = rows.map(row => 
    row.map(cell => {
      const cellStr = String(cell || '');
      if (cellStr.includes(',') || cellStr.includes('"') || cellStr.includes('\n')) {
        return `"${cellStr.replace(/"/g, '""')}"`;
      }
      return cellStr;
    }).join(',')
  ).join('\n');
  
  return csvContent;
};
