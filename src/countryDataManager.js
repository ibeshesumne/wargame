// Country Data Manager - Handles localStorage persistence

const STORAGE_KEY = 'military_capability_countries';

// Get default metric values (template)
export const getDefaultMetricValues = () => {
  return {
    artillery_modern: 30,
    mlrs: 8,
    counter_battery: 6,
    ammo_stockpile: 15,
    precision_fires: 2,
    mbt_modern: 20,
    ifv_heavy: 40,
    atgm_systems: 1.5,
    manpads: 0.8,
    engineer_equip: 10,
    fpv_drones: 0.5,
    recon_drones: 1,
    medium_uav: 6,
    counter_uav: 15,
    drone_operators: 0.3,
    shorad: 12,
    mrad: 2,
    lrad: 0,
    ew_tactical: 8,
    ad_missiles: 20,
    multirole: 20,
    standoff_weapons: 1,
    pgm_stock: 3,
    attack_ucav: 4,
    loitering_munitions: 0.5,
    awacs: 0,
    isr_aircraft: 3,
    male_uav: 2,
    sead_capability: 8,
    targeting_pods: 15,
    ew_aircraft: 2,
    hardened_shelters: 20,
    decoy_systems: 5,
    pilot_survival: 40,
    air_refuel: 2,
    base_ad: 4,
    destroyers: 2,
    cruise_missiles: 1,
    fast_attack: 6,
    naval_strike_uav: 4,
    usv_capability: 8,
    modern_subs: 1,
    sub_missiles: 0.5,
    torpedo_stock: 2,
    mine_inventory: 1,
    mcm_vessels: 2,
    naval_ad: 3,
    ciws: 8,
    damage_control: 55,
    replenishment: 2,
    port_dispersal: 2,
    naval_ew: 5,
    recon_sats: 2,
    comms_sats: 1,
    sat_ground: 3,
    space_aware: 2,
    alt_nav: 1,
    cyber_force: 100,
    cyber_defense: 2,
    ew_strategic: 5,
    secure_comms: 2,
    cyber_resilience: 30,
    battle_network: 2,
    targeting_cycle: 45,
    data_fusion: 2,
    dispersed_logistics: 8,
    medical_capacity: 5,
    ammo_production: 1,
    drone_production: 2,
    industrial_surge: 1,
    stockpile_depth: 30
  };
};

// Load all countries from localStorage
export const loadCountries = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (error) {
    console.error('Error loading countries:', error);
  }
  return {};
};

// Save countries to localStorage
export const saveCountries = (countries) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(countries));
  } catch (error) {
    console.error('Error saving countries:', error);
  }
};

// Get a specific country's data
export const getCountryData = (countryId) => {
  const countries = loadCountries();
  return countries[countryId] || null;
};

// Save a country's data
export const saveCountryData = (countryId, countryData) => {
  const countries = loadCountries();
  countries[countryId] = {
    ...countryData,
    lastUpdated: new Date().toISOString()
  };
  saveCountries(countries);
};

// Create a new country with default values
export const createCountry = (name, code, metadata = {}) => {
  const countryId = code.toLowerCase().replace(/\s+/g, '_');
  const countryData = {
    id: countryId,
    name: name,
    code: code.toUpperCase(),
    metrics: getDefaultMetricValues(),
    // Country characteristics for target scaling
    population: metadata.population || 50_000_000,
    gdp: metadata.gdp || 2_000_000_000_000, // in USD
    gdpPerCapita: metadata.gdpPerCapita || 40_000,
    industrialStage: metadata.industrialStage || 'developed', // 'advanced', 'developed', 'developing', 'emerging'
    geography: metadata.geography || 'coastal', // 'island', 'landlocked', 'coastal', 'peninsula'
    createdAt: new Date().toISOString(),
    lastUpdated: new Date().toISOString()
  };
  
  const countries = loadCountries();
  countries[countryId] = countryData;
  saveCountries(countries);
  
  return countryId;
};

// Update country metadata
export const updateCountryMetadata = (countryId, metadata) => {
  const countries = loadCountries();
  if (countries[countryId]) {
    countries[countryId] = {
      ...countries[countryId],
      ...metadata,
      lastUpdated: new Date().toISOString()
    };
    saveCountries(countries);
  }
};

// Update country target overrides
export const updateCountryTargetOverrides = (countryId, targetOverrides) => {
  const countries = loadCountries();
  if (countries[countryId]) {
    if (!countries[countryId].targetOverrides) {
      countries[countryId].targetOverrides = {};
    }
    countries[countryId].targetOverrides = {
      ...countries[countryId].targetOverrides,
      ...targetOverrides
    };
    countries[countryId].lastUpdated = new Date().toISOString();
    saveCountries(countries);
  }
};

// Delete a country
export const deleteCountry = (countryId) => {
  const countries = loadCountries();
  delete countries[countryId];
  saveCountries(countries);
};

// Update a metric value for a country
export const updateCountryMetric = (countryId, metricId, value) => {
  const countries = loadCountries();
  if (countries[countryId]) {
    countries[countryId].metrics[metricId] = parseFloat(value) || 0;
    countries[countryId].lastUpdated = new Date().toISOString();
    saveCountries(countries);
  }
};

// Get all country IDs
export const getAllCountryIds = () => {
  return Object.keys(loadCountries());
};
