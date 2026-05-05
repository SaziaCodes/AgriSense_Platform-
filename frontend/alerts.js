// src/services/alerts.js

export const RANGES = {
  moisture:   { label: 'Soil Moisture',   unit: '',      low: 350,  high: 520,   decimals: 0 },
  soil_temp:  { label: 'Soil Temp',       unit: '°C',    low: 15,   high: 35,    decimals: 1 },
  soil_ph:    { label: 'Soil pH',         unit: '',      low: 5.5,  high: 7.5,   decimals: 1 },
  ec:         { label: 'EC',              unit: ' dS/m', low: 0.5,  high: 3.0,   decimals: 2 },
  nitrogen:   { label: 'Nitrogen',        unit: ' mg/kg',low: 20,   high: 160,   decimals: 0 },
  phosphorus: { label: 'Phosphorus',      unit: ' mg/kg',low: 10,   high: 80,    decimals: 0 },
  potassium:  { label: 'Potassium',       unit: ' mg/kg',low: 50,   high: 250,   decimals: 0 },
  air_temp:   { label: 'Air Temp',        unit: '°C',    low: 15,   high: 38,    decimals: 1 },
  humidity:   { label: 'Humidity',        unit: '%',     low: 30,   high: 80,    decimals: 0 },
  light:      { label: 'Light',           unit: ' lux',  low: 1000, high: 70000, decimals: 0 },
};

export function getStatus(key, value) {
  const r = RANGES[key];
  if (!r || value === null || value === undefined) return 'unknown';
  if (value < r.low || value > r.high) return 'critical';
  const lowWarn  = r.low  + (r.high - r.low) * 0.1;
  const highWarn = r.high - (r.high - r.low) * 0.05;
  if (value < lowWarn || value > highWarn) return 'warning';
  return 'ok';
}

export function buildAlerts(data) {
  if (!data) return [];
  const alerts = [];
  const messages = {
    moisture:   { low: 'Soil is too dry — pump should activate',          high: 'Soil is over-watered — check drainage' },
    soil_ph:    { low: 'pH too acidic — apply lime to raise it',          high: 'pH too alkaline — apply sulfur to lower it' },
    nitrogen:   { low: 'Nitrogen deficient — apply nitrogen fertiliser',  high: 'Nitrogen too high — reduce fertilisation' },
    soil_temp:  { low: 'Soil too cold — growth may be slowed',            high: 'Soil overheating — apply mulch cover' },
    humidity:   { low: 'Low humidity — monitor for drought stress',       high: 'High humidity — risk of fungal disease' },
    air_temp:   { low: 'Air temperature too low for optimal growth',      high: 'Heat stress risk — consider shade cloth' },
    ec:         { low: 'EC too low — nutrient solution is weak',          high: 'EC too high — risk of nutrient burn' },
    light:      { low: 'Insufficient light — consider grow lights',       high: 'Excessive light — risk of leaf scorch' },
    phosphorus: { low: 'Phosphorus deficient — check fertiliser mix',     high: 'Phosphorus too high' },
    potassium:  { low: 'Potassium deficient — apply potash',              high: 'Potassium too high' },
  };

  for (const [key, r] of Object.entries(RANGES)) {
    const val = data[key];
    if (val === null || val === undefined) continue;
    const status = getStatus(key, val);
    if (status === 'ok' || status === 'unknown') continue;
    const msg = messages[key];
    const side = val < r.low ? 'low' : 'high';
    const disp = r.decimals === 0 ? Math.round(val) : val.toFixed(r.decimals);
    alerts.push({
      key,
      severity: status,
      label: r.label,
      value: `${disp}${r.unit}`,
      message: msg?.[side] || `${r.label} out of range`,
    });
  }
  return alerts;
}

export function buildSuggestions(data) {
  if (!data) return [];
  const tips = [];
  if (data.moisture < 350)  tips.push({ icon: '💧', text: 'Increase watering — moisture below dry threshold (350).' });
  if (data.moisture > 520)  tips.push({ icon: '🚿', text: 'Reduce irrigation — moisture above wet threshold (520).' });
  if (data.soil_ph < 5.5)   tips.push({ icon: '📈', text: `Raise pH (currently ${data.soil_ph?.toFixed(1)}) — apply agricultural lime.` });
  if (data.soil_ph > 7.5)   tips.push({ icon: '📉', text: `Lower pH (currently ${data.soil_ph?.toFixed(1)}) — add sulfur or acidic compost.` });
  if (data.nitrogen < 20)   tips.push({ icon: '🌿', text: `Nitrogen critically low (${data.nitrogen} mg/kg) — apply urea or compost.` });
  if (data.soil_temp > 35)  tips.push({ icon: '🌡', text: `Soil temp ${data.soil_temp?.toFixed(1)}°C too high — apply mulch or shade cover.` });
  if (data.humidity < 30)   tips.push({ icon: '🌬', text: `Low humidity (${data.humidity}%) — monitor for drought stress.` });
  if (data.light < 1000)    tips.push({ icon: '☀', text: `Only ${data.light} lux — consider supplemental LED grow lights.` });
  if (tips.length === 0)    tips.push({ icon: '✓', text: 'All parameters within optimal range. Keep monitoring daily.' });
  return tips;
}
