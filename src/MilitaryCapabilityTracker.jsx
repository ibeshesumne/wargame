import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, LineChart, Line } from 'recharts';
import { ChevronDown, ChevronRight, TrendingUp, AlertTriangle, CheckCircle, Zap, Plus, Globe, Edit2, Trash2, Save, X, Table as TableIcon, Settings, Download, Upload, FileText } from 'lucide-react';
import { 
  loadCountries, 
  saveCountryData, 
  createCountry, 
  deleteCountry, 
  updateCountryMetric,
  updateCountryMetadata,
  updateCountryTargetOverrides,
  getAllCountryIds,
  getDefaultMetricValues
} from './countryDataManager';
import { calculateScaledTarget } from './targetCalculator';
import MetricsTableView from './MetricsTableView';
import { exportCountriesToCSV, downloadCSV, importCSV, createImportTemplate } from './csvManager';

// Country Settings Panel Component
const CountrySettingsPanel = ({ country, onSave, onClose }) => {
  const [population, setPopulation] = useState(country.population || 50_000_000);
  const [gdp, setGdp] = useState(country.gdp || 2_000_000_000_000);
  const [gdpPerCapita, setGdpPerCapita] = useState(country.gdpPerCapita || 40_000);
  const [industrialStage, setIndustrialStage] = useState(country.industrialStage || 'developed');
  const [geography, setGeography] = useState(country.geography || 'coastal');

  const handleSave = () => {
    onSave({
      population: parseFloat(population) || 50_000_000,
      gdp: parseFloat(gdp) || 2_000_000_000_000,
      gdpPerCapita: parseFloat(gdpPerCapita) || 40_000,
      industrialStage,
      geography
    });
    onClose();
  };

  return (
    <div className="mt-4 p-4 bg-white rounded-lg border-2 border-purple-200">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-slate-700">Country Characteristics (Affect Target Scaling)</h3>
        <button onClick={onClose} className="text-slate-500 hover:text-slate-700">
          <X className="w-5 h-5" />
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Population</label>
          <input
            type="number"
            value={population}
            onChange={(e) => setPopulation(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            placeholder="50,000,000"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">GDP (USD)</label>
          <input
            type="number"
            value={gdp}
            onChange={(e) => setGdp(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            placeholder="2,000,000,000,000"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">GDP Per Capita (USD)</label>
          <input
            type="number"
            value={gdpPerCapita}
            onChange={(e) => setGdpPerCapita(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            placeholder="40,000"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Industrial Stage</label>
          <select
            value={industrialStage}
            onChange={(e) => setIndustrialStage(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
          >
            <option value="advanced">Advanced (US, Germany, Japan)</option>
            <option value="developed">Developed (Poland, South Korea)</option>
            <option value="developing">Developing (India, Brazil)</option>
            <option value="emerging">Emerging (Vietnam, Bangladesh)</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Geography</label>
          <select
            value={geography}
            onChange={(e) => setGeography(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
          >
            <option value="island">Island (UK, Japan)</option>
            <option value="landlocked">Landlocked (Switzerland, Austria)</option>
            <option value="coastal">Coastal (USA, France)</option>
            <option value="peninsula">Peninsula (Italy, South Korea)</option>
          </select>
        </div>
      </div>
      <div className="mt-4 flex gap-2">
        <button
          onClick={handleSave}
          className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600"
        >
          Save Settings
        </button>
        <button
          onClick={onClose}
          className="px-4 py-2 bg-slate-300 text-slate-700 rounded-lg hover:bg-slate-400"
        >
          Cancel
        </button>
      </div>
      <div className="mt-3 text-xs text-slate-600 bg-slate-50 p-2 rounded">
        <strong>Note:</strong> These factors automatically adjust target values. Larger populations and GDPs increase quantity targets. Higher per-capita GDP and advanced industrial stages increase technology targets. Geography affects domain emphasis (islands need stronger navies, landlocked countries emphasize land forces).
      </div>
    </div>
  );
};

const MilitaryCapabilityTracker = () => {
  const [expandedDomains, setExpandedDomains] = useState({});
  const [selectedPhase, setSelectedPhase] = useState('current');
  const [showLessons, setShowLessons] = useState(false);
  const [countries, setCountries] = useState({});
  const [selectedCountryId, setSelectedCountryId] = useState(null);
  const [showAddCountry, setShowAddCountry] = useState(false);
  const [newCountryName, setNewCountryName] = useState('');
  const [newCountryCode, setNewCountryCode] = useState('');
  const [editingMetric, setEditingMetric] = useState(null);
  const [editValue, setEditValue] = useState('');
  const [showTableView, setShowTableView] = useState(false);
  const [showCountrySettings, setShowCountrySettings] = useState(false);
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [importPhase, setImportPhase] = useState('current');
  const [importFile, setImportFile] = useState(null);
  const [importError, setImportError] = useState(null);
  const [importSuccess, setImportSuccess] = useState(null);

  // Load countries on mount
  useEffect(() => {
    const loadedCountries = loadCountries();
    setCountries(loadedCountries);
    
    // Auto-select first country or create default
    const countryIds = Object.keys(loadedCountries);
    if (countryIds.length === 0) {
      // Create a default country
      const defaultId = createCountry('Default Country', 'DEF');
      setSelectedCountryId(defaultId);
      setCountries(loadCountries());
    } else {
      setSelectedCountryId(countryIds[0]);
    }
  }, []);

  const phases = {
    current: { label: 'Current State (Year 0-5)', color: '#ef4444' },
    developing: { label: 'Developing (Year 5-15)', color: '#f59e0b' },
    mature: { label: 'Mature (Year 15-25)', color: '#10b981' },
    target: { label: 'Target State', color: '#3b82f6' }
  };

  const ukraineLessons = [
    { category: 'Critical', lesson: 'Mass drone warfare (FPV, reconnaissance) is essential at all echelons', priority: 'Immediate' },
    { category: 'Critical', lesson: 'Artillery ammunition stockpiles must support sustained high-intensity conflict (10,000+ rounds/day)', priority: 'Immediate' },
    { category: 'Critical', lesson: 'Integrated air defense across all layers (SHORAD to strategic SAMs) is survival prerequisite', priority: 'Immediate' },
    { category: 'Critical', lesson: 'Electronic warfare capabilities needed at battalion level and below', priority: 'Year 1-3' },
    { category: 'High', lesson: 'Counter-battery radar and precision fires critical to artillery survival', priority: 'Year 1-3' },
    { category: 'High', lesson: 'Infantry survivability requires vast quantities of anti-tank weapons', priority: 'Immediate' },
    { category: 'High', lesson: 'Secure tactical communications resistant to jamming/interception essential', priority: 'Year 1-3' },
    { category: 'Medium', lesson: 'Fortification engineering and mine warfare capabilities underestimated in planning', priority: 'Year 3-5' },
    { category: 'Medium', lesson: 'Logistics resilience and dispersed supply chains critical under precision strike', priority: 'Year 3-5' },
    { category: 'Medium', lesson: 'Medical evacuation capacity must plan for sustained high casualties', priority: 'Year 1-3' }
  ];

  // Domain template structure (without current values)
  const domains = {
    land: {
      name: 'Land Forces',
      weight: 0.28,
      capabilities: [
        {
          name: 'Fires & Strike',
          lessons: ['Artillery dominance shapes battlefield', 'Deep strike essential for logistics interdiction'],
          metrics: [
            { id: 'artillery_modern', label: 'Modern Artillery (155mm+ w/ digital FCS)', unit: 'systems', developing: 150, mature: 300, target: 400, weight: 0.25, critical: true },
            { id: 'mlrs', label: 'Long-Range Rocket Systems (70km+)', unit: 'systems', developing: 40, mature: 80, target: 120, weight: 0.2, critical: true },
            { id: 'counter_battery', label: 'Counter-Battery Radar Systems', unit: 'systems', developing: 30, mature: 60, target: 80, weight: 0.15, critical: true },
            { id: 'ammo_stockpile', label: 'Artillery Ammunition (Days of Supply)', unit: 'days', developing: 60, mature: 120, target: 180, weight: 0.25, critical: true },
            { id: 'precision_fires', label: 'Precision Strike Munitions Stock', unit: '1000s', developing: 10, mature: 25, target: 40, weight: 0.15, critical: false }
          ]
        },
        {
          name: 'Maneuver Forces',
          lessons: ['Combined arms integration vital', 'Infantry survival requires heavy IFV protection'],
          metrics: [
            { id: 'mbt_modern', label: 'Modern MBTs (Active Protection)', unit: 'units', developing: 120, mature: 250, target: 350, weight: 0.2, critical: false },
            { id: 'ifv_heavy', label: 'Heavy IFVs (High protection)', unit: 'units', developing: 200, mature: 400, target: 550, weight: 0.25, critical: true },
            { id: 'atgm_systems', label: 'Modern ATGM Systems', unit: '1000s', developing: 8, mature: 18, target: 25, weight: 0.2, critical: true },
            { id: 'manpads', label: 'MANPADS Inventory', unit: '1000s', developing: 4, mature: 8, target: 12, weight: 0.15, critical: true },
            { id: 'engineer_equip', label: 'Combat Engineering Equipment', unit: 'sets', developing: 40, mature: 80, target: 100, weight: 0.2, critical: true }
          ]
        },
        {
          name: 'ISR & Drone Warfare (Critical)',
          lessons: ['Drones essential at platoon level', 'UAV losses 100+ per day normal in high-intensity'],
          metrics: [
            { id: 'fpv_drones', label: 'FPV Attack Drones (Monthly Production)', unit: '1000s/mo', developing: 5, mature: 15, target: 25, weight: 0.3, critical: true },
            { id: 'recon_drones', label: 'Tactical Recon Drones (Small UAV)', unit: '1000s', developing: 8, mature: 20, target: 30, weight: 0.25, critical: true },
            { id: 'medium_uav', label: 'Medium UAV (Bayraktar-class)', unit: 'systems', developing: 30, mature: 60, target: 80, weight: 0.15, critical: true },
            { id: 'counter_uav', label: 'Counter-UAS Systems', unit: 'systems', developing: 100, mature: 250, target: 400, weight: 0.2, critical: true },
            { id: 'drone_operators', label: 'Trained Drone Operators', unit: '1000s', developing: 3, mature: 8, target: 12, weight: 0.1, critical: true }
          ]
        },
        {
          name: 'Air Defense & EW',
          lessons: ['Layered AD prevents air dominance', 'EW needed at tactical level'],
          metrics: [
            { id: 'shorad', label: 'Mobile SHORAD Systems', unit: 'systems', developing: 80, mature: 180, target: 250, weight: 0.25, critical: true },
            { id: 'mrad', label: 'Medium-Range AD (NASAMS-class)', unit: 'batteries', developing: 10, mature: 20, target: 28, weight: 0.2, critical: true },
            { id: 'lrad', label: 'Long-Range AD (Patriot-class)', unit: 'batteries', developing: 4, mature: 8, target: 12, weight: 0.15, critical: false },
            { id: 'ew_tactical', label: 'Tactical EW Systems (Battalion+)', unit: 'systems', developing: 50, mature: 120, target: 180, weight: 0.25, critical: true },
            { id: 'ad_missiles', label: 'AD Missile Stockpile (Days Supply)', unit: 'days', developing: 60, mature: 120, target: 180, weight: 0.15, critical: true }
          ]
        }
      ]
    },
    air: {
      name: 'Air Forces',
      weight: 0.25,
      capabilities: [
        {
          name: 'Strike & Interdiction',
          lessons: ['Contested airspace limits manned sorties', 'Standoff weapons essential'],
          metrics: [
            { id: 'multirole', label: 'Multirole Fighters (4th/5th Gen)', unit: 'aircraft', developing: 60, mature: 100, target: 130, weight: 0.25, critical: true },
            { id: 'standoff_weapons', label: 'Standoff Munitions (Storm Shadow-class)', unit: '100s', developing: 5, mature: 12, target: 20, weight: 0.3, critical: true },
            { id: 'pgm_stock', label: 'PGM Stockpile (JDAM-class)', unit: '1000s', developing: 15, mature: 35, target: 50, weight: 0.2, critical: true },
            { id: 'attack_ucav', label: 'Armed UCAVs (Reaper-class)', unit: 'systems', developing: 20, mature: 40, target: 60, weight: 0.15, critical: true },
            { id: 'loitering_munitions', label: 'Loitering Munitions', unit: '1000s', developing: 3, mature: 8, target: 12, weight: 0.1, critical: true }
          ]
        },
        {
          name: 'ISR & Control',
          lessons: ['Real-time ISR enables precision strikes', 'SEAD/DEAD necessary for air ops'],
          metrics: [
            { id: 'awacs', label: 'AWACS/AEW Platforms', unit: 'aircraft', developing: 2, mature: 4, target: 6, weight: 0.2, critical: false },
            { id: 'isr_aircraft', label: 'Manned ISR Aircraft', unit: 'aircraft', developing: 8, mature: 14, target: 18, weight: 0.15, critical: false },
            { id: 'male_uav', label: 'MALE UAV (Global Hawk-class)', unit: 'systems', developing: 6, mature: 12, target: 16, weight: 0.25, critical: true },
            { id: 'sead_capability', label: 'SEAD/DEAD Aircraft w/ ARMs', unit: 'aircraft', developing: 20, mature: 35, target: 45, weight: 0.25, critical: true },
            { id: 'targeting_pods', label: 'Advanced Targeting Pods', unit: 'pods', developing: 45, mature: 75, target: 95, weight: 0.15, critical: false }
          ]
        },
        {
          name: 'Survivability & Support',
          lessons: ['Contested airspace requires hardened bases', 'AD suppression ongoing requirement'],
          metrics: [
            { id: 'ew_aircraft', label: 'Dedicated EW Aircraft', unit: 'aircraft', developing: 6, mature: 10, target: 12, weight: 0.2, critical: true },
            { id: 'hardened_shelters', label: 'Hardened Aircraft Shelters', unit: 'shelters', developing: 60, mature: 100, target: 130, weight: 0.15, critical: true },
            { id: 'decoy_systems', label: 'Decoy/Deception Systems', unit: 'sets', developing: 25, mature: 50, target: 70, weight: 0.1, critical: false },
            { id: 'pilot_survival', label: 'Pilot Survival Training (SERE)', unit: '% qualified', developing: 75, mature: 90, target: 95, weight: 0.15, critical: false },
            { id: 'air_refuel', label: 'Aerial Refueling Aircraft', unit: 'aircraft', developing: 4, mature: 7, target: 9, weight: 0.15, critical: false },
            { id: 'base_ad', label: 'Airbase AD Systems', unit: 'batteries', developing: 12, mature: 20, target: 26, weight: 0.25, critical: true }
          ]
        }
      ]
    },
    naval: {
      name: 'Naval Forces',
      weight: 0.22,
      capabilities: [
        {
          name: 'Strike & Sea Control',
          lessons: ['Naval surface vessels vulnerable to land-based missiles', 'Standoff strike primary role'],
          metrics: [
            { id: 'destroyers', label: 'Destroyers/Frigates (VLS-equipped)', unit: 'ships', developing: 8, mature: 14, target: 18, weight: 0.25, critical: true },
            { id: 'cruise_missiles', label: 'Naval Cruise Missiles (Tomahawk-class)', unit: '100s', developing: 5, mature: 12, target: 18, weight: 0.25, critical: true },
            { id: 'fast_attack', label: 'Fast Attack Craft (Missile-armed)', unit: 'ships', developing: 16, mature: 26, target: 32, weight: 0.15, critical: true },
            { id: 'naval_strike_uav', label: 'Naval Strike UAVs', unit: 'systems', developing: 20, mature: 40, target: 60, weight: 0.2, critical: true },
            { id: 'usv_capability', label: 'Unmanned Surface Vessels', unit: 'vessels', developing: 40, mature: 80, target: 120, weight: 0.15, critical: true }
          ]
        },
        {
          name: 'Submarine Warfare',
          lessons: ['Submarines provide asymmetric advantage', 'Mine warfare underestimated threat'],
          metrics: [
            { id: 'modern_subs', label: 'Modern Attack Submarines', unit: 'boats', developing: 4, mature: 8, target: 10, weight: 0.35, critical: true },
            { id: 'sub_missiles', label: 'Sub-Launched Cruise Missiles', unit: '100s', developing: 3, mature: 7, target: 10, weight: 0.25, critical: true },
            { id: 'torpedo_stock', label: 'Advanced Torpedo Stockpile', unit: '100s', developing: 6, mature: 12, target: 16, weight: 0.15, critical: false },
            { id: 'mine_inventory', label: 'Naval Mine Inventory', unit: '1000s', developing: 5, mature: 12, target: 18, weight: 0.15, critical: true },
            { id: 'mcm_vessels', label: 'Mine Countermeasure Vessels', unit: 'ships', developing: 6, mature: 10, target: 12, weight: 0.1, critical: true }
          ]
        },
        {
          name: 'Naval Defense & Logistics',
          lessons: ['Naval losses difficult to replace', 'Distributed logistics essential'],
          metrics: [
            { id: 'naval_ad', label: 'Ship-Based AD Systems (Modern)', unit: 'ships equipped', developing: 10, mature: 16, target: 20, weight: 0.25, critical: true },
            { id: 'ciws', label: 'CIWS/Point Defense Systems', unit: 'systems', developing: 24, mature: 40, target: 50, weight: 0.2, critical: true },
            { id: 'damage_control', label: 'Damage Control Training', unit: '% crew qualified', developing: 75, mature: 88, target: 95, weight: 0.15, critical: false },
            { id: 'replenishment', label: 'Fleet Replenishment Ships', unit: 'ships', developing: 4, mature: 6, target: 8, weight: 0.15, critical: false },
            { id: 'port_dispersal', label: 'Dispersed Port Facilities', unit: 'facilities', developing: 5, mature: 8, target: 10, weight: 0.15, critical: true },
            { id: 'naval_ew', label: 'Naval EW Systems', unit: 'systems', developing: 15, mature: 25, target: 32, weight: 0.1, critical: true }
          ]
        }
      ]
    },
    enablers: {
      name: 'Joint Enablers & Cyber',
      weight: 0.25,
      capabilities: [
        {
          name: 'Space & Strategic ISR',
          lessons: ['Satellite recon essential for targeting', 'Space assets vulnerable to attack'],
          metrics: [
            { id: 'recon_sats', label: 'Reconnaissance Satellites', unit: 'satellites', developing: 6, mature: 12, target: 16, weight: 0.3, critical: true },
            { id: 'comms_sats', label: 'Military Communications Satellites', unit: 'satellites', developing: 4, mature: 8, target: 10, weight: 0.25, critical: true },
            { id: 'sat_ground', label: 'Satellite Ground Stations', unit: 'stations', developing: 8, mature: 14, target: 18, weight: 0.15, critical: false },
            { id: 'space_aware', label: 'Space Situational Awareness', unit: 'maturity 1-5', developing: 3, mature: 4, target: 5, weight: 0.15, critical: false },
            { id: 'alt_nav', label: 'Alternative PNT Systems', unit: 'systems', developing: 3, mature: 5, target: 6, weight: 0.15, critical: true }
          ]
        },
        {
          name: 'Cyber & Electronic Warfare',
          lessons: ['Cyber attacks on infrastructure constant', 'Communications disruption primary tactic'],
          metrics: [
            { id: 'cyber_force', label: 'Offensive Cyber Personnel', unit: 'personnel', developing: 500, mature: 1200, target: 1800, weight: 0.25, critical: true },
            { id: 'cyber_defense', label: 'Defensive Cyber Capability', unit: 'maturity 1-5', developing: 3, mature: 4, target: 5, weight: 0.25, critical: true },
            { id: 'ew_strategic', label: 'Strategic EW Systems', unit: 'systems', developing: 15, mature: 30, target: 40, weight: 0.2, critical: true },
            { id: 'secure_comms', label: 'Jam-Resistant Tactical Radios', unit: '1000s', developing: 10, mature: 25, target: 35, weight: 0.2, critical: true },
            { id: 'cyber_resilience', label: 'Critical Infrastructure Cyber Hardening', unit: '% protected', developing: 60, mature: 80, target: 90, weight: 0.1, critical: true }
          ]
        },
        {
          name: 'C4ISR & Logistics',
          lessons: ['Real-time targeting loop wins battles', 'Logistics under constant attack'],
          metrics: [
            { id: 'battle_network', label: 'Integrated Battle Network', unit: 'maturity 1-5', developing: 3, mature: 4, target: 5, weight: 0.3, critical: true },
            { id: 'targeting_cycle', label: 'Sensor-to-Shooter Time', unit: 'minutes', developing: 20, mature: 10, target: 5, weight: 0.25, critical: true },
            { id: 'data_fusion', label: 'Multi-Source Data Fusion Centers', unit: 'centers', developing: 6, mature: 10, target: 12, weight: 0.15, critical: true },
            { id: 'dispersed_logistics', label: 'Dispersed Logistics Hubs', unit: 'hubs', developing: 25, mature: 45, target: 60, weight: 0.15, critical: true },
            { id: 'medical_capacity', label: 'Battlefield Medical Capacity', unit: 'beds/1000 troops', developing: 12, mature: 20, target: 25, weight: 0.15, critical: true }
          ]
        },
        {
          name: 'Sustainability & Industry',
          lessons: ['Sustained conflict requires mass production', 'Ammunition consumption exceeds peacetime estimates 10x'],
          metrics: [
            { id: 'ammo_production', label: 'Annual Ammunition Production Capacity', unit: 'maturity 1-5', developing: 3, mature: 4, target: 5, weight: 0.3, critical: true },
            { id: 'drone_production', label: 'Domestic Drone Production', unit: '1000s/year', developing: 25, mature: 100, target: 200, weight: 0.25, critical: true },
            { id: 'industrial_surge', label: 'Defense Industrial Surge Capacity', unit: 'maturity 1-5', developing: 2, mature: 4, target: 5, weight: 0.2, critical: true },
            { id: 'stockpile_depth', label: 'Strategic Stockpile (Days of Combat)', unit: 'days', developing: 90, mature: 180, target: 270, weight: 0.25, critical: true }
          ]
        }
      ]
    }
  };

  // Get current metric value for selected country
  const getCurrentValue = (metricId) => {
    if (!selectedCountryId || !countries[selectedCountryId]) {
      return getDefaultMetricValues()[metricId] || 0;
    }
    return countries[selectedCountryId].metrics[metricId] || getDefaultMetricValues()[metricId] || 0;
  };

  // Get metric with current value and scaled targets
  const getMetricWithCurrent = (metricTemplate, domainKey) => {
    const countryData = selectedCountryId ? countries[selectedCountryId] : null;
    const current = getCurrentValue(metricTemplate.id);
    
    // Calculate scaled targets based on country characteristics
    const developing = countryData 
      ? calculateScaledTarget(metricTemplate.developing, countryData, metricTemplate.id, domainKey, 'developing')
      : metricTemplate.developing;
    const mature = countryData
      ? calculateScaledTarget(metricTemplate.mature, countryData, metricTemplate.id, domainKey, 'mature')
      : metricTemplate.mature;
    const target = countryData
      ? calculateScaledTarget(metricTemplate.target, countryData, metricTemplate.id, domainKey, 'target')
      : metricTemplate.target;
    
    return {
      ...metricTemplate,
      current,
      developing,
      mature,
      target
    };
  };

  const calculateProgress = (metric, phase) => {
    const current = metric.current;
    const target = metric[phase];
    if (!target || target === 0) return 0;
    return Math.min((current / target) * 100, 100);
  };

  const calculateCapabilityScore = (capability, phase, domainKey) => {
    let totalScore = 0;
    let totalWeight = 0;
    capability.metrics.forEach(metricTemplate => {
      const metric = getMetricWithCurrent(metricTemplate, domainKey);
      const progress = calculateProgress(metric, phase);
      totalScore += progress * metric.weight;
      totalWeight += metric.weight;
    });
    return totalWeight > 0 ? totalScore / totalWeight : 0;
  };

  const calculateDomainScore = (domain, phase, domainKey) => {
    let totalScore = 0;
    let totalWeight = 0;
    domain.capabilities.forEach(capability => {
      const score = calculateCapabilityScore(capability, phase, domainKey);
      const weight = 1 / domain.capabilities.length;
      totalScore += score * weight;
      totalWeight += weight;
    });
    return totalScore;
  };

  const calculateOverallScore = (phase) => {
    let totalScore = 0;
    Object.entries(domains).forEach(([domainKey, domain]) => {
      const score = calculateDomainScore(domain, phase, domainKey);
      totalScore += score * domain.weight;
    });
    return totalScore;
  };

  const handleAddCountry = () => {
    if (newCountryName && newCountryCode) {
      const countryId = createCountry(newCountryName, newCountryCode);
      setCountries(loadCountries());
      setSelectedCountryId(countryId);
      setNewCountryName('');
      setNewCountryCode('');
      setShowAddCountry(false);
    }
  };

  const handleDeleteCountry = (countryId) => {
    if (window.confirm(`Delete ${countries[countryId]?.name}?`)) {
      deleteCountry(countryId);
      const updated = loadCountries();
      setCountries(updated);
      const remainingIds = Object.keys(updated);
      if (remainingIds.length > 0) {
        setSelectedCountryId(remainingIds[0]);
      } else {
        setSelectedCountryId(null);
      }
    }
  };

  const handleEditMetric = (metricId) => {
    setEditingMetric(metricId);
    setEditValue(getCurrentValue(metricId).toString());
  };

  const handleSaveMetric = () => {
    if (selectedCountryId && editingMetric) {
      updateCountryMetric(selectedCountryId, editingMetric, editValue);
      setCountries(loadCountries());
      setEditingMetric(null);
      setEditValue('');
    }
  };

  const handleExportCSV = () => {
    try {
      const csvContent = exportCountriesToCSV(domains);
      const filename = `military_capability_tracker_${new Date().toISOString().split('T')[0]}.csv`;
      downloadCSV(csvContent, filename);
    } catch (error) {
      console.error('Export error:', error);
      alert('Error exporting CSV: ' + error.message);
    }
  };

  const handleDownloadTemplate = () => {
    try {
      const csvContent = createImportTemplate(domains, importPhase);
      const filename = `import_template_${importPhase}_${new Date().toISOString().split('T')[0]}.csv`;
      downloadCSV(csvContent, filename);
    } catch (error) {
      console.error('Template error:', error);
      alert('Error creating template: ' + error.message);
    }
  };

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      setImportFile(file);
      setImportError(null);
      setImportSuccess(null);
    }
  };

  const handleImportCSV = () => {
    if (!importFile) {
      setImportError('Please select a CSV file');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const csvText = e.target.result;
        const countryUpdates = importCSV(csvText, importPhase);
        
        // Apply updates
        let updatedCount = 0;
        Object.entries(countryUpdates).forEach(([countryId, updates]) => {
          // Update metrics (current values)
          Object.entries(updates.metrics || {}).forEach(([metricId, value]) => {
            updateCountryMetric(countryId, metricId, value);
            updatedCount++;
          });
          
          // Update target overrides (for developing/mature/target phases)
          if (updates.targetOverrides) {
            updateCountryTargetOverrides(countryId, updates.targetOverrides);
            updatedCount += Object.keys(updates.targetOverrides).length;
          }
          
          // Update metadata
          if (Object.keys(updates.metadata || {}).length > 0) {
            updateCountryMetadata(countryId, updates.metadata);
          }
        });
        
        // Reload countries
        setCountries(loadCountries());
        setImportSuccess(`Successfully imported ${updatedCount} metric values for ${Object.keys(countryUpdates).length} countries`);
        setImportError(null);
        setImportFile(null);
        
        // Reset file input
        const fileInput = document.getElementById('csv-file-input');
        if (fileInput) fileInput.value = '';
        
      } catch (error) {
        setImportError('Error importing CSV: ' + error.message);
        setImportSuccess(null);
      }
    };
    
    reader.onerror = () => {
      setImportError('Error reading file');
      setImportSuccess(null);
    };
    
    reader.readAsText(importFile);
  };

  const toggleDomain = (domainKey) => {
    setExpandedDomains(prev => ({
      ...prev,
      [domainKey]: !prev[domainKey]
    }));
  };

  const getStatusIcon = (progress) => {
    if (progress >= 90) return <CheckCircle className="w-5 h-5 text-green-500" />;
    if (progress >= 60) return <TrendingUp className="w-5 h-5 text-yellow-500" />;
    return <AlertTriangle className="w-5 h-5 text-red-500" />;
  };

  const overallScore = calculateOverallScore(selectedPhase);
  const selectedCountry = selectedCountryId ? countries[selectedCountryId] : null;

  const radarData = Object.entries(domains).map(([key, domain]) => ({
    domain: domain.name,
    current: calculateDomainScore(domain, 'target', key),
    fullMark: 100
  }));

  const timelineData = [
    { year: 'Year 0', score: calculateOverallScore('current') },
    { year: 'Year 5', score: 35 },
    { year: 'Year 10', score: calculateOverallScore('developing') },
    { year: 'Year 15', score: 65 },
    { year: 'Year 20', score: calculateOverallScore('mature') },
    { year: 'Year 25', score: calculateOverallScore('target') }
  ];

  return (
    <div className="w-full max-w-7xl mx-auto p-6 bg-slate-50">
      <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <h1 className="text-3xl font-bold text-slate-800 mb-2">Military Capability Development Tracker</h1>
            <p className="text-slate-600">Multi-Country Readiness Tracking - Informed by Russia-Ukraine Conflict Lessons</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() => setShowTableView(!showTableView)}
              className={`px-4 py-2 rounded-lg transition-colors flex items-center gap-2 ${
                showTableView 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-blue-500 text-white hover:bg-blue-600'
              }`}
            >
              <TableIcon className="w-4 h-4" />
              {showTableView ? 'Hide' : 'Show'} Table View
            </button>
            <button
              onClick={handleExportCSV}
              className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </button>
            <button
              onClick={() => setShowImportDialog(!showImportDialog)}
              className="px-4 py-2 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600 transition-colors flex items-center gap-2"
            >
              <Upload className="w-4 h-4" />
              Import CSV
            </button>
            <button
              onClick={() => setShowLessons(!showLessons)}
              className="px-4 py-2 bg-amber-500 text-white rounded-lg hover:bg-amber-600 transition-colors flex items-center gap-2"
            >
              <Zap className="w-4 h-4" />
              {showLessons ? 'Hide' : 'Show'} Lessons
            </button>
          </div>
        </div>

        {/* Country Selection */}
        <div className="mb-6 p-4 bg-slate-100 rounded-lg">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <Globe className="w-5 h-5 text-slate-600" />
              <span className="font-semibold text-slate-700">Country:</span>
            </div>
            <select
              value={selectedCountryId || ''}
              onChange={(e) => setSelectedCountryId(e.target.value)}
              className="px-4 py-2 border border-slate-300 rounded-lg bg-white text-slate-700 font-medium"
            >
              {Object.values(countries).map(country => (
                <option key={country.id} value={country.id}>
                  {country.name} ({country.code})
                </option>
              ))}
            </select>
            <button
              onClick={() => setShowAddCountry(!showAddCountry)}
              className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Add Country
            </button>
            {selectedCountryId && (
              <>
                <button
                  onClick={() => setShowCountrySettings(!showCountrySettings)}
                  className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors flex items-center gap-2"
                >
                  <Settings className="w-4 h-4" />
                  Settings
                </button>
                <button
                  onClick={() => handleDeleteCountry(selectedCountryId)}
                  className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors flex items-center gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete
                </button>
              </>
            )}
          </div>

          {showAddCountry && (
            <div className="mt-4 p-4 bg-white rounded-lg border-2 border-green-200">
              <h3 className="font-semibold text-slate-700 mb-3">Add New Country</h3>
              <div className="flex gap-3">
                <input
                  type="text"
                  placeholder="Country Name"
                  value={newCountryName}
                  onChange={(e) => setNewCountryName(e.target.value)}
                  className="flex-1 px-3 py-2 border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  placeholder="Country Code (e.g., USA)"
                  value={newCountryCode}
                  onChange={(e) => setNewCountryCode(e.target.value.toUpperCase())}
                  className="w-32 px-3 py-2 border border-slate-300 rounded-lg"
                  maxLength={3}
                />
                <button
                  onClick={handleAddCountry}
                  className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600"
                >
                  Create
                </button>
                <button
                  onClick={() => {
                    setShowAddCountry(false);
                    setNewCountryName('');
                    setNewCountryCode('');
                  }}
                  className="px-4 py-2 bg-slate-300 text-slate-700 rounded-lg hover:bg-slate-400"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {selectedCountry && (
            <div className="mt-3 text-sm text-slate-600">
              Last updated: {new Date(selectedCountry.lastUpdated).toLocaleString()}
            </div>
          )}

          {showCountrySettings && selectedCountry && (
            <CountrySettingsPanel 
              country={selectedCountry}
              onSave={(metadata) => {
                updateCountryMetadata(selectedCountryId, metadata);
                setCountries(loadCountries());
              }}
              onClose={() => setShowCountrySettings(false)}
            />
          )}
        </div>

        {/* Import Dialog */}
        {showImportDialog && (
          <div className="mb-6 p-4 bg-indigo-50 border-2 border-indigo-200 rounded-lg">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-indigo-900">Import CSV Data</h3>
              <button onClick={() => {
                setShowImportDialog(false);
                setImportError(null);
                setImportSuccess(null);
                setImportFile(null);
              }} className="text-indigo-500 hover:text-indigo-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Select Phase to Import
                </label>
                <select
                  value={importPhase}
                  onChange={(e) => setImportPhase(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                >
                  <option value="current">Current Values</option>
                  <option value="developing">Developing Targets (5-15yr)</option>
                  <option value="mature">Mature Targets (15-25yr)</option>
                  <option value="target">Final Targets</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  CSV File
                </label>
                <div className="flex gap-2">
                  <input
                    id="csv-file-input"
                    type="file"
                    accept=".csv"
                    onChange={handleFileSelect}
                    className="flex-1 px-3 py-2 border border-slate-300 rounded-lg"
                  />
                  <button
                    onClick={handleDownloadTemplate}
                    className="px-4 py-2 bg-slate-500 text-white rounded-lg hover:bg-slate-600 transition-colors flex items-center gap-2"
                  >
                    <FileText className="w-4 h-4" />
                    Template
                  </button>
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  Download template to see required format, or use exported CSV as reference
                </p>
              </div>
              
              {importFile && (
                <div className="text-sm text-slate-700 bg-white p-2 rounded">
                  Selected: {importFile.name}
                </div>
              )}
              
              {importError && (
                <div className="text-sm text-red-700 bg-red-50 p-3 rounded border border-red-200">
                  {importError}
                </div>
              )}
              
              {importSuccess && (
                <div className="text-sm text-green-700 bg-green-50 p-3 rounded border border-green-200">
                  {importSuccess}
                </div>
              )}
              
              <div className="flex gap-2">
                <button
                  onClick={handleImportCSV}
                  disabled={!importFile}
                  className={`px-4 py-2 rounded-lg transition-colors flex items-center gap-2 ${
                    importFile
                      ? 'bg-indigo-500 text-white hover:bg-indigo-600'
                      : 'bg-slate-300 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <Upload className="w-4 h-4" />
                  Import
                </button>
                <button
                  onClick={() => {
                    setShowImportDialog(false);
                    setImportError(null);
                    setImportSuccess(null);
                    setImportFile(null);
                    const fileInput = document.getElementById('csv-file-input');
                    if (fileInput) fileInput.value = '';
                  }}
                  className="px-4 py-2 bg-slate-300 text-slate-700 rounded-lg hover:bg-slate-400"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {showLessons && (
          <div className="bg-amber-50 border-2 border-amber-200 rounded-lg p-4 mb-6">
            <h3 className="text-lg font-bold text-amber-900 mb-3">Critical Battlefield Lessons from Ukraine</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {ukraineLessons.map((lesson, idx) => (
                <div key={idx} className="bg-white rounded p-3 border-l-4 border-amber-500">
                  <div className="flex items-start justify-between mb-1">
                    <span className={`text-xs font-bold px-2 py-1 rounded ${
                      lesson.category === 'Critical' ? 'bg-red-100 text-red-800' :
                      lesson.category === 'High' ? 'bg-orange-100 text-orange-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {lesson.category}
                    </span>
                    <span className="text-xs text-slate-600">{lesson.priority}</span>
                  </div>
                  <p className="text-sm text-slate-700">{lesson.lesson}</p>
                </div>
              ))}
            </div>
          </div>
        )}
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg p-6 text-white">
            <h3 className="text-lg font-semibold mb-2">Overall Capability Score</h3>
            <div className="text-5xl font-bold mb-2">{overallScore.toFixed(1)}%</div>
            <div className="text-sm opacity-90">
              {selectedCountry ? `${selectedCountry.name} - ` : ''}Progress toward {phases[selectedPhase].label}
            </div>
          </div>
          
          <div className="bg-white border-2 border-slate-200 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-slate-700 mb-3">Select Target Phase</h3>
            <div className="space-y-2">
              {Object.entries(phases).map(([key, phase]) => (
                <button
                  key={key}
                  onClick={() => setSelectedPhase(key)}
                  className={`w-full p-3 rounded text-left transition-all ${
                    selectedPhase === key 
                      ? 'bg-blue-500 text-white shadow-md' 
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <div className="font-medium">{phase.label}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <div className="bg-white border-2 border-slate-200 rounded-lg p-4">
            <h3 className="text-lg font-semibold text-slate-800 mb-4">Domain Capability Assessment</h3>
            <ResponsiveContainer width="100%" height={300}>
              <RadarChart data={radarData}>
                <PolarGrid />
                <PolarAngleAxis dataKey="domain" />
                <PolarRadiusAxis angle={90} domain={[0, 100]} />
                <Radar name="Current Progress" dataKey="current" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.6} />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-white border-2 border-slate-200 rounded-lg p-4">
            <h3 className="text-lg font-semibold text-slate-800 mb-4">Capability Development Timeline</h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={timelineData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="year" />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Line type="monotone" dataKey="score" stroke="#3b82f6" strokeWidth={3} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Table View */}
      {showTableView && selectedCountry && (
        <div className="mb-6">
          <MetricsTableView
            domains={domains}
            countryData={selectedCountry}
            getCurrentValue={getCurrentValue}
            calculateScaledTarget={(baseTarget, countryData, metricId, domainKey) => 
              calculateScaledTarget(baseTarget, countryData, metricId, domainKey)
            }
          />
        </div>
      )}

      {!showTableView && Object.entries(domains).map(([domainKey, domain]) => {
        const domainScore = calculateDomainScore(domain, selectedPhase);
        const isExpanded = expandedDomains[domainKey];
        
        return (
          <div key={domainKey} className="bg-white rounded-lg shadow-lg mb-4">
            <button
              onClick={() => toggleDomain(domainKey)}
              className="w-full p-6 flex items-center justify-between hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-center gap-4">
                {isExpanded ? <ChevronDown className="w-5 h-5 text-slate-600" /> : <ChevronRight className="w-5 h-5 text-slate-600" />}
                <div className="text-left">
                  <h2 className="text-xl font-bold text-slate-800">{domain.name}</h2>
                  <p className="text-sm text-slate-600">Capability Score: {domainScore.toFixed(1)}%</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {getStatusIcon(domainScore)}
                <span className="text-sm font-semibold text-slate-700">{domainScore.toFixed(1)}%</span>
              </div>
            </button>
            
            {isExpanded && (
              <div className="px-6 pb-6">
                {domain.capabilities.map((capability, capIdx) => {
                  const capabilityScore = calculateCapabilityScore(capability, selectedPhase, domainKey);
                  return (
                    <div key={capIdx} className="mb-6 border-t border-slate-200 pt-4">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-lg font-semibold text-slate-700">{capability.name}</h3>
                        <span className="text-sm font-medium text-slate-600">{capabilityScore.toFixed(1)}%</span>
                      </div>
                      
                      {capability.lessons && capability.lessons.length > 0 && (
                        <div className="mb-3 text-sm text-amber-700 bg-amber-50 p-2 rounded">
                          <strong>Lessons:</strong> {capability.lessons.join(' • ')}
                        </div>
                      )}
                      
                      <div className="space-y-3">
                        {capability.metrics.map((metricTemplate, metricIdx) => {
                          const metric = getMetricWithCurrent(metricTemplate, domainKey);
                          const progress = calculateProgress(metric, selectedPhase);
                          const phaseValue = metric[selectedPhase];
                          const isEditing = editingMetric === metric.id;
                          
                          return (
                            <div key={metricIdx} className="bg-slate-50 rounded-lg p-4">
                              <div className="flex items-start justify-between mb-2">
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-1">
                                    <span className="font-medium text-slate-800">{metric.label}</span>
                                    {metric.critical && (
                                      <span className="text-xs bg-red-100 text-red-800 px-2 py-0.5 rounded">Critical</span>
                                    )}
                                  </div>
                                  <div className="text-sm text-slate-600">
                                    {isEditing ? (
                                      <div className="flex items-center gap-2 mt-2">
                                        <input
                                          type="number"
                                          value={editValue}
                                          onChange={(e) => setEditValue(e.target.value)}
                                          className="w-24 px-2 py-1 border border-slate-300 rounded"
                                          step="any"
                                        />
                                        <span>{metric.unit}</span>
                                        <button
                                          onClick={handleSaveMetric}
                                          className="px-3 py-1 bg-green-500 text-white rounded hover:bg-green-600 text-sm"
                                        >
                                          <Save className="w-4 h-4" />
                                        </button>
                                        <button
                                          onClick={() => {
                                            setEditingMetric(null);
                                            setEditValue('');
                                          }}
                                          className="px-3 py-1 bg-slate-300 text-slate-700 rounded hover:bg-slate-400 text-sm"
                                        >
                                          <X className="w-4 h-4" />
                                        </button>
                                      </div>
                                    ) : (
                                      <>
                                        Current: {metric.current.toLocaleString(undefined, { maximumFractionDigits: 1 })} {metric.unit} → Target ({phases[selectedPhase].label}): {phaseValue.toLocaleString(undefined, { maximumFractionDigits: 1 })} {metric.unit}
                                        <button
                                          onClick={() => handleEditMetric(metric.id)}
                                          className="ml-2 px-2 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 text-xs flex items-center gap-1"
                                        >
                                          <Edit2 className="w-3 h-3" />
                                          Edit
                                        </button>
                                      </>
                                    )}
                                  </div>
                                </div>
                                <div className="text-right">
                                  <div className="text-lg font-bold text-slate-700">{progress.toFixed(1)}%</div>
                                  {getStatusIcon(progress)}
                                </div>
                              </div>
                              <div className="w-full bg-slate-200 rounded-full h-2">
                                <div
                                  className={`h-2 rounded-full transition-all ${
                                    progress >= 90 ? 'bg-green-500' :
                                    progress >= 60 ? 'bg-yellow-500' :
                                    'bg-red-500'
                                  }`}
                                  style={{ width: `${progress}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
      )}
    </div>
  );
};

export default MilitaryCapabilityTracker;
