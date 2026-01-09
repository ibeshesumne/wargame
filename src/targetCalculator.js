// Target Calculator - Adjusts base targets based on country characteristics

// Base reference values (for a medium-sized developed country)
const BASE_POPULATION = 50_000_000; // 50 million
const BASE_GDP = 2_000_000_000_000; // $2 trillion
const BASE_GDP_PER_CAPITA = 40_000; // $40k per capita

// Industrial development multipliers
const INDUSTRIAL_MULTIPLIERS = {
  'advanced': 1.2,      // Advanced industrial (US, Germany, Japan)
  'developed': 1.0,     // Developed (Poland, South Korea)
  'developing': 0.7,     // Developing (India, Brazil)
  'emerging': 0.5       // Emerging (Vietnam, Bangladesh)
};

// Geography multipliers
const GEOGRAPHY_MULTIPLIERS = {
  'island': {
    naval: 1.5,         // Islands need stronger navies
    land: 0.8,          // Less land force emphasis
    air: 1.1,           // Slightly more air emphasis
    enablers: 1.0
  },
  'landlocked': {
    naval: 0.3,         // Minimal navy
    land: 1.2,          // More land force emphasis
    air: 1.0,
    enablers: 1.0
  },
  'coastal': {
    naval: 1.0,         // Standard navy
    land: 1.0,
    air: 1.0,
    enablers: 1.0
  },
  'peninsula': {
    naval: 1.3,         // Stronger navy
    land: 0.9,
    air: 1.0,
    enablers: 1.0
  }
};

// Calculate population scaling factor
export const getPopulationFactor = (population, basePopulation = BASE_POPULATION) => {
  // Logarithmic scaling - larger countries need more, but not linearly
  if (!population || population <= 0) return 1.0;
  const ratio = population / basePopulation;
  // Use square root for sub-linear scaling
  return Math.sqrt(ratio);
};

// Calculate GDP scaling factor
export const getGDPFactor = (gdp, baseGDP = BASE_GDP) => {
  if (!gdp || gdp <= 0) return 1.0;
  const ratio = gdp / baseGDP;
  // GDP scales more linearly than population
  return Math.pow(ratio, 0.75);
};

// Calculate per capita GDP factor (affects quality/technology)
export const getGDPPerCapitaFactor = (gdpPerCapita, baseGDPPerCapita = BASE_GDP_PER_CAPITA) => {
  if (!gdpPerCapita || gdpPerCapita <= 0) return 1.0;
  const ratio = gdpPerCapita / baseGDPPerCapita;
  // Higher per capita GDP = better technology/quality
  // Caps at 1.5x for very wealthy countries
  return Math.min(Math.pow(ratio, 0.5), 1.5);
};

// Get industrial development multiplier
export const getIndustrialFactor = (stage = 'developed') => {
  return INDUSTRIAL_MULTIPLIERS[stage] || 1.0;
};

// Get geography multiplier for a specific domain
export const getGeographyFactor = (geography = 'coastal', domain) => {
  const geoMultipliers = GEOGRAPHY_MULTIPLIERS[geography] || GEOGRAPHY_MULTIPLIERS.coastal;
  
  // Map domain keys to geography multipliers
  if (domain === 'land' || domain === 'land_forces') return geoMultipliers.land;
  if (domain === 'air' || domain === 'air_forces') return geoMultipliers.air;
  if (domain === 'naval' || domain === 'naval_forces') return geoMultipliers.naval;
  if (domain === 'enablers' || domain === 'joint_enablers') return geoMultipliers.enablers;
  
  return 1.0;
};

// Calculate scaled target for a metric
export const calculateScaledTarget = (baseTarget, countryData, metricId, domain, phase = 'target') => {
  if (!baseTarget || baseTarget === 0) return 0;
  
  // Check for custom target override first
  if (countryData.targetOverrides && 
      countryData.targetOverrides[metricId] && 
      countryData.targetOverrides[metricId][phase] !== undefined) {
    return countryData.targetOverrides[metricId][phase];
  }
  
  const {
    population = BASE_POPULATION,
    gdp = BASE_GDP,
    gdpPerCapita = BASE_GDP_PER_CAPITA,
    industrialStage = 'developed',
    geography = 'coastal'
  } = countryData;
  
  // Start with base target
  let scaled = baseTarget;
  
  // Apply population factor (for quantity-based metrics)
  const populationFactor = getPopulationFactor(population);
  
  // Apply GDP factor (for overall capacity)
  const gdpFactor = getGDPFactor(gdp);
  
  // Apply per capita GDP factor (for technology/quality metrics)
  const gdpPerCapitaFactor = getGDPPerCapitaFactor(gdpPerCapita);
  
  // Apply industrial development factor
  const industrialFactor = getIndustrialFactor(industrialStage);
  
  // Apply geography factor
  const geographyFactor = getGeographyFactor(geography, domain);
  
  // Determine which factors apply based on metric type
  const isQuantityMetric = [
    'artillery_modern', 'mlrs', 'mbt_modern', 'ifv_heavy', 'atgm_systems', 
    'manpads', 'fpv_drones', 'recon_drones', 'shorad', 'mrad', 'multirole',
    'destroyers', 'fast_attack', 'modern_subs', 'cyber_force'
  ].includes(metricId);
  
  const isTechnologyMetric = [
    'battle_network', 'targeting_cycle', 'cyber_defense', 'space_aware',
    'industrial_surge', 'ammo_production', 'pilot_survival', 'damage_control'
  ].includes(metricId);
  
  const isNavalMetric = [
    'destroyers', 'cruise_missiles', 'fast_attack', 'naval_strike_uav',
    'usv_capability', 'modern_subs', 'sub_missiles', 'mcm_vessels',
    'naval_ad', 'ciws', 'replenishment', 'port_dispersal', 'naval_ew'
  ].includes(metricId);
  
  // Apply scaling factors
  if (isQuantityMetric) {
    // Quantity metrics scale with population and GDP
    scaled *= populationFactor * Math.sqrt(gdpFactor);
  } else if (isTechnologyMetric) {
    // Technology metrics scale with per capita GDP and industrial stage
    scaled *= gdpPerCapitaFactor * industrialFactor;
  } else {
    // Other metrics scale with GDP
    scaled *= Math.sqrt(gdpFactor);
  }
  
  // Apply geography factor for naval metrics
  if (isNavalMetric) {
    scaled *= geographyFactor;
  } else if (domain === 'land') {
    scaled *= getGeographyFactor(geography, 'land');
  } else if (domain === 'air') {
    scaled *= getGeographyFactor(geography, 'air');
  }
  
  // Apply industrial factor to all metrics
  scaled *= industrialFactor;
  
  // Round to reasonable precision
  if (scaled < 1) {
    return Math.round(scaled * 10) / 10;
  } else if (scaled < 10) {
    return Math.round(scaled * 2) / 2;
  } else {
    return Math.round(scaled);
  }
};

// Get all scaled targets for a country
export const getAllScaledTargets = (countryData, domains) => {
  const scaledTargets = {};
  
  Object.entries(domains).forEach(([domainKey, domain]) => {
    domain.capabilities.forEach(capability => {
      capability.metrics.forEach(metric => {
        const key = `${domainKey}_${metric.id}`;
        scaledTargets[metric.id] = {
          developing: calculateScaledTarget(metric.developing, countryData, metric.id, domainKey),
          mature: calculateScaledTarget(metric.mature, countryData, metric.id, domainKey),
          target: calculateScaledTarget(metric.target, countryData, metric.id, domainKey)
        };
      });
    });
  });
  
  return scaledTargets;
};
