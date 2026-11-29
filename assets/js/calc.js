/* VoltEdge backup calculator - pure functions (no DOM), so the maths can be unit-tested.
   Every assumption is exported in ASSUMPTIONS and shown on the page. Estimates only. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.VECalc = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var ASSUMPTIONS = {
    headroom: 1.25,                  // inverter continuous rating >= peak running load x 1.25
    dod: { lithium: 0.8, leadacid: 0.5 }, // usable depth of discharge by battery type
    efficiency: 0.9,                 // battery + inverter round-trip efficiency
    systemVoltage: 48,               // nominal battery bank voltage used for the Ah figure
    psh: 5,                          // default peak sun hours per day (planning figure)
    losses: 0.2,                     // solar system losses (heat, wiring, dust, conversion)
    panelW: 450,                     // generic panel rating used to count panels
    inverterSizesKW: [1, 1.5, 2, 3, 3.6, 5, 6, 8, 10, 12, 15],
    highPowerW: 1500                 // appliances at or above this are flagged as usually kept off backup
  };

  /* Typical running watts. Fridges and freezers cycle, so their hours are compressor running time. */
  var CATALOGUE = [
    { id: 'lights', name: 'LED lights', watts: 10, hours: 5, unit: 'per bulb' },
    { id: 'router', name: 'Wi-Fi router', watts: 12, hours: 8 },
    { id: 'phones', name: 'Phone charging', watts: 10, hours: 2, unit: 'per phone' },
    { id: 'laptop', name: 'Laptop', watts: 60, hours: 4 },
    { id: 'tv', name: 'LED television', watts: 80, hours: 3 },
    { id: 'decoder', name: 'Satellite decoder', watts: 20, hours: 3 },
    { id: 'fridge', name: 'Fridge', watts: 150, hours: 4, surge: true, note: 'Cycles on and off: hours are running time' },
    { id: 'freezer', name: 'Chest freezer', watts: 120, hours: 4, surge: true, note: 'Cycles on and off: hours are running time' },
    { id: 'security', name: 'Security lights and alarm', watts: 30, hours: 8 },
    { id: 'fan', name: 'Ceiling fan', watts: 60, hours: 6 },
    { id: 'desktop', name: 'Desktop computer and screen', watts: 150, hours: 6 },
    { id: 'printer', name: 'Office printer (average)', watts: 50, hours: 1 },
    { id: 'pos', name: 'Till and card machine', watts: 40, hours: 8 },
    { id: 'display', name: 'Shop display fridge', watts: 350, hours: 5, surge: true, note: 'Cycles on and off: hours are running time' },
    { id: 'pump', name: 'Borehole pump (0.75 kW)', watts: 750, hours: 1, surge: true },
    { id: 'microwave', name: 'Microwave', watts: 1000, hours: 0.2 },
    { id: 'kettle', name: 'Kettle', watts: 2000, hours: 0.2 }
  ];

  var PRESETS = {
    home: { label: 'Home essentials', outage: 8, items: { lights: 8, router: 1, phones: 3, tv: 1, decoder: 1, fridge: 1, laptop: 1, security: 1 } },
    office: { label: 'Small office', outage: 8, items: { lights: 10, router: 1, laptop: 4, desktop: 2, printer: 1, phones: 6, fan: 2 } },
    shop: { label: 'Shop', outage: 10, items: { lights: 12, pos: 1, display: 1, router: 1, security: 1, fan: 2, phones: 2 } }
  };

  function num(v, fallback) { var n = Number(v); return isFinite(n) && n >= 0 ? n : fallback; }
  function roundUp(v, step) { return Math.ceil(v / step - 1e-9) * step; }

  function compute(state, overrides) {
    var a = ASSUMPTIONS;
    var o = overrides || {};
    var outage = Math.max(0.5, Math.min(24, num(state.outageHours, 8)));
    var chem = state.chemistry === 'leadacid' ? 'leadacid' : 'lithium';
    var dod = o.dod != null ? o.dod : a.dod[chem];
    var eff = o.efficiency != null ? o.efficiency : a.efficiency;
    var items = (state.items || []).filter(function (it) { return it.on && num(it.qty, 0) > 0 && num(it.watts, 0) > 0; });

    var peakW = 0, energyWh = 0, clamped = [], surge = false, highPower = [];
    items.forEach(function (it) {
      var qty = num(it.qty, 0), w = num(it.watts, 0), h = num(it.hours, 0);
      var used = Math.min(h, outage);
      if (h > outage) clamped.push(it.name);
      peakW += qty * w;
      energyWh += qty * w * used;
      if (it.surge) surge = true;
      if (w >= a.highPowerW) highPower.push(it.name);
    });

    var needKW = peakW * a.headroom / 1000;
    var inverterKW = null, overRange = false;
    if (peakW > 0) {
      for (var i = 0; i < a.inverterSizesKW.length; i++) { if (a.inverterSizesKW[i] >= needKW - 1e-9) { inverterKW = a.inverterSizesKW[i]; break; } }
      if (inverterKW === null) overRange = true;
    }
    var energyKWh = energyWh / 1000;
    var batteryKWh = energyKWh > 0 ? roundUp(energyKWh / (dod * eff), 0.1) : 0;
    var batteryAh = batteryKWh > 0 ? Math.ceil(batteryKWh * 1000 / a.systemVoltage) : 0;
    var usableKWh = batteryKWh * dod;

    var solar = null;
    if (state.solar && state.solar.on && energyKWh > 0) {
      var psh = Math.max(2, Math.min(8, num(state.solar.psh, a.psh)));
      var kwpNeeded = energyKWh / (psh * (1 - a.losses));
      var panels = Math.max(1, Math.ceil(kwpNeeded * 1000 / a.panelW));
      solar = { psh: psh, kwpNeeded: kwpNeeded, panels: panels, kwp: panels * a.panelW / 1000 };
    }

    var warnings = [];
    if (surge) warnings.push('Motor loads (fridges, freezers, pumps) draw a start-up surge, often two to three times their running power. The inverter’s surge rating must cover it.');
    if (highPower.length) warnings.push(highPower.join(', ') + ': high-power appliances are usually kept off backup systems because they drain batteries quickly.');
    if (clamped.length) warnings.push('Hours were capped at the ' + outage + '-hour outage for: ' + clamped.join(', ') + '.');
    if (overRange) warnings.push('A peak above ' + a.inverterSizesKW[a.inverterSizesKW.length - 1] + ' kW needs several inverters or a three-phase design. That always needs a site assessment.');

    return {
      outageHours: outage, chemistry: chem, dod: dod, efficiency: eff,
      peakW: peakW, needKW: needKW, inverterKW: inverterKW, overRange: overRange,
      loadShare: inverterKW ? peakW / (inverterKW * 1000) : (peakW > 0 ? 1 : 0),
      energyWh: energyWh, energyKWh: energyKWh,
      batteryKWh: batteryKWh, batteryAh: batteryAh, usableKWh: usableKWh,
      solar: solar, surge: surge, warnings: warnings, count: items.length
    };
  }

  function summary(r) {
    if (!r.count) return 'No appliances selected yet.';
    var parts = [
      'Peak load ' + Math.round(r.peakW) + ' W',
      'energy per ' + r.outageHours + '-hour outage ' + r.energyKWh.toFixed(2) + ' kWh',
      r.inverterKW ? 'inverter about ' + r.inverterKW + ' kW' : 'inverter: needs a multi-inverter design',
      'battery about ' + r.batteryKWh.toFixed(1) + ' kWh (' + r.batteryAh + ' Ah at ' + ASSUMPTIONS.systemVoltage + ' V, ' + (r.chemistry === 'leadacid' ? 'lead-acid' : 'lithium') + ')'
    ];
    if (r.solar) parts.push('solar about ' + r.solar.kwp.toFixed(2) + ' kWp (' + r.solar.panels + ' panels at ' + ASSUMPTIONS.panelW + ' W)');
    return parts.join('; ') + '.';
  }

  return { ASSUMPTIONS: ASSUMPTIONS, CATALOGUE: CATALOGUE, PRESETS: PRESETS, compute: compute, summary: summary };
});
