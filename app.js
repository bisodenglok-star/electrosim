let components = [], wires = [], selectedId = null, pendingPin = null, dragging = null;
let counters = { battery: 1, resistor: 1, capacitor: 1, led: 1, diode: 1, switch: 1, ground: 1 };

const DEFAULTS = {
  battery:   { prefix: 'V', val: '9V',    pins: [{ id: 'p1', x: -40, y: 0 }, { id: 'p2', x: 40, y: 0 }] },
  resistor:  { prefix: 'R', val: '1kΩ',   pins: [{ id: 'p1', x: -40, y: 0 }, { id: 'p2', x: 40, y: 0 }] },
  capacitor: { prefix: 'C', val: '100µF', pins: [{ id: 'p1', x: -40, y: 0 }, { id: 'p2', x: 40, y: 0 }] },
  led:       { prefix: 'D', val: 'Merah', pins: [{ id: 'p1', x: -40, y: 0 }, { id: 'p2', x: 40, y: 0 }] },
  diode:     { prefix: 'D', val: '1N4007',pins: [{ id: 'p1', x: -40, y: 0 }, { id: 'p2', x: 40, y: 0 }] },
  switch:    { prefix: 'S', val: 'SPST',  pins: [{ id: 'p1', x: -40, y: 0 }, { id: 'p2', x: 40, y: 0 }] },
  ground:    { prefix: 'GND', val: '0V',  pins: [{ id: 'p1', x: 0, y: -25 }] }
};

function getSymbolSVG(type) {
  if (type === 'battery') return `<line x1="-40" y1="0" x2="-8" y2="0" stroke="#94a3b8" stroke-width="2"/><line x1="-8" y1="-16" x2="-8" y2="16" stroke="#fbbf24" stroke-width="3"/><line x1="0" y1="-8" x2="0" y2="8" stroke="#fbbf24" stroke-width="3"/><line x1="8" y1="-16" x2="8" y2="16" stroke="#fbbf24" stroke-width="3"/><line x1="8" y1="0" x2="40" y2="0" stroke="#94a3b8" stroke-width="2"/>`;
  if (type === 'resistor') return `<polyline points="-40,0 -24,0 -20,-10 -12,10 -4,-10 4,10 12,-10 20,10 24,0 40,0" fill="none" stroke="#38bdf8" stroke-width="2.2"/>`;
  if (type === 'capacitor') return `<line x1="-40" y1="0" x2="-5" y2="0" stroke="#94a3b8" stroke-width="2"/><line x1="-5" y1="-15" x2="-5" y2="15" stroke="#34d399" stroke-width="3"/><line x1="5" y1="-15" x2="5" y2="15" stroke="#34d399" stroke-width="3"/><line x1="5" y1="0" x2="40" y2="0" stroke="#94a3b8" stroke-width="2"/>`;
  if (type === 'led') return `<line x1="-40" y1="0" x2="40" y2="0" stroke="#94a3b8" stroke-width="2"/><polygon points="-10,-12 -10,12 12,0" fill="#f43f5e" stroke="#fda4af" stroke-width="1.5"/><line x1="12" y1="-12" x2="12" y2="12" stroke="#fda4af" stroke-width="2.5"/>`;
  if (type === 'diode') return `<line x1="-40" y1="0" x2="40" y2="0" stroke="#94a3b8" stroke-width="2"/><polygon points="-10,-12 -10,12 12,0" fill="#a855f7" stroke="#d8b4fe" stroke-width="1.5"/><line x1="12" y1="-12" x2="12" y2="12" stroke="#d8b4fe" stroke-width="2.5"/>`;
  if (type === 'switch') return `<line x1="-40" y1="0" x2="-14" y2="0" stroke="#94a3b8" stroke-width="2"/><circle cx="-14" cy="0" r="3" fill="#fb923c"/><line x1="-14" y1="0" x2="12" y2="-14" stroke="#fb923c" stroke-width="2.5"/><circle cx="14" cy="0" r="3" fill="#fb923c"/><line x1="14" y1="0" x2="40" y2="0" stroke="#94a3b8" stroke-width="2"/>`;
  return `<line x1="0" y1="-25" x2="0" y2="0" stroke="#94a3b8" stroke-width="2"/><line x1="-16" y1="0" x2="16" y2="0" stroke="#e2e8f0" stroke-width="2.5"/><line x1="-10" y1="6" x2="10" y2="6" stroke="#e2e8f0" stroke-width="2"/><line x1="-4" y1="12" x2="4" y2="12" stroke="#e2e8f0" stroke-width="2"/>`;
}

function getPinWorldPos(comp, pin) {
  const rad = (comp.rotation * Math.PI) / 180;
  return {
    x: comp.x + (pin.x * Math.cos(rad) - pin.y * Math.sin(rad)),
    y: comp.y + (pin.x * Math.sin(rad) + pin.y * Math.cos(rad))
  };
}

function addComponent(type) {
  const def = DEFAULTS[type];
  const id = 'c_' + Date.now();
  components.push({ id, type, label: def.prefix + counters[type]++, value: def.val, x: 180, y: 150, rotation: 0 });
  selectComponent(id);
}

function selectComponent(id) {
  selectedId = id;
  const comp = components.find(c => c.id === id);
  document.getElementById('inspectorEmpty').classList.toggle('hidden', !!comp);
  const form = document.getElementById('inspectorForm');
  form.classList.toggle('hidden', !comp);
  form.classList.toggle('flex', !!comp);
  if (comp) {
    document.getElementById('propLabel').value = comp.label;
    document.getElementById('propValue').value = comp.value;
  }
  render();
}

function updateSelectedProp() {
  const comp = components.find(c => c.id === selectedId);
  if (!comp) return;
  comp.label = document.getElementById('propLabel').value;
  comp.value = document.getElementById('propValue').value;
  render();
}

function rotateSelected() {
  const comp = components.find(c => c.id === selectedId);
  if (comp) { comp.rotation = (comp.rotation + 90) % 360; render(); }
}

function deleteSelected() {
  components = components.filter(c => c.id !== selectedId);
  wires = wires.filter(w => w.fromComp !== selectedId && w.toComp !== selectedId);
  selectComponent(null);
}

function handlePinClick(e, compId, pinId) {
  e.stopPropagation();
  const hint = document.getElementById('wireHint');
  if (!pendingPin) {
    pendingPin = { compId, pinId };
    hint.classList.remove('hidden');
  } else {
    if (pendingPin.compId !== compId) {
      wires.push({ id: 'w_' + Date.now(), fromComp: pendingPin.compId, fromPin: pendingPin.pinId, toComp: compId, toPin: pinId });
    }
    pendingPin = null;
    hint.classList.add('hidden');
  }
  render();
}
function render() {
  const wiresLayer = document.getElementById('wiresLayer');
  const compsLayer = document.getElementById('componentsLayer');
  wiresLayer.innerHTML = ''; compsLayer.innerHTML = '';

  wires.forEach(w => {
    const c1 = components.find(c => c.id === w.fromComp);
    const c2 = components.find(c => c.id === w.toComp);
    if (!c1 || !c2) return;
    const p1 = getPinWorldPos(c1, DEFAULTS[c1.type].pins.find(p => p.id === w.fromPin));
    const p2 = getPinWorldPos(c2, DEFAULTS[c2.type].pins.find(p => p.id === w.toPin));
    const midX = (p1.x + p2.x) / 2;
    const path = document.createElementNS('http://w3.org', 'path');
    path.setAttribute('d', `M ${p1.x} ${p1.y} L ${midX} ${p1.y} L ${midX} ${p2.y} L ${p2.x} ${p2.y}`);
    path.setAttribute('fill', 'none'); path.setAttribute('stroke', '#38bdf8'); path.setAttribute('stroke-width', '2.5');
    path.onclick = (e) => { e.stopPropagation(); if(confirm('Hapus kabel?')) { wires = wires.filter(x => x.id !== w.id); render(); } };
    wiresLayer.appendChild(path);
  });

  components.forEach(comp => {
    const g = document.createElementNS('http://w3.org', 'g');
    g.setAttribute('transform', `translate(${comp.x}, ${comp.y})`);

    if (comp.id === selectedId) {
      const box = document.createElementNS('http://w3.org', 'rect');
      box.setAttribute('x', '-46'); box.setAttribute('y', '-28'); box.setAttribute('width', '92'); box.setAttribute('height', '56');
      box.setAttribute('rx', '8'); box.setAttribute('fill', 'rgba(56,189,248,0.08)'); box.setAttribute('stroke', '#38bdf8');
      g.appendChild(box);
    }

    const sym = document.createElementNS('http://w3.org', 'g');
    sym.setAttribute('transform', `rotate(${comp.rotation})`);
    sym.innerHTML = getSymbolSVG(comp.type);
    g.appendChild(sym);

    const lbl = document.createElementNS('http://w3.org', 'text');
    lbl.setAttribute('x', '0'); lbl.setAttribute('y', '-20'); lbl.setAttribute('text-anchor', 'middle');
    lbl.setAttribute('fill', '#e2e8f0'); lbl.setAttribute('font-size', '11'); lbl.setAttribute('font-weight', 'bold');
    lbl.textContent = `${comp.label} (${comp.value})`;
    g.appendChild(lbl);

    DEFAULTS[comp.type].pins.forEach(pin => {
      const pos = getPinWorldPos(comp, pin);
      const c = document.createElementNS('http://w3.org', 'circle');
      c.setAttribute('cx', pos.x - comp.x); c.setAttribute('cy', pos.y - comp.y); c.setAttribute('r', '6');
      const active = pendingPin && pendingPin.compId === comp.id && pendingPin.pinId === pin.id;
      c.setAttribute('fill', active ? '#facc15' : '#0ea5e9'); c.setAttribute('class', 'pin-dot');
      c.onpointerdown = (e) => handlePinClick(e, comp.id, pin.id);
      g.appendChild(c);
    });

    g.onpointerdown = (e) => { e.stopPropagation(); selectComponent(comp.id); dragging = { id: comp.id, ox: e.clientX - comp.x, oy: e.clientY - comp.y }; };
    compsLayer.appendChild(g);
  });

  document.getElementById('compCount').textContent = components.length;
  document.getElementById('bomList').innerHTML = components.map(c => `
    <div onclick="selectComponent('${c.id}')" class="p-2 rounded bg-slate-950/80 border ${c.id === selectedId ? 'border-sky-500' : 'border-slate-800'} flex justify-between cursor-pointer">
      <span><b>${c.label}</b> (${c.type})</span><span class="text-sky-400 font-mono">${c.value}</span>
    </div>`).join('');
}

const svgEl = document.getElementById('schematicSvg');
svgEl.onpointermove = (e) => {
  if (!dragging) return;
  const comp = components.find(c => c.id === dragging.id);
  if (comp) { comp.x = Math.round((e.clientX - dragging.ox) / 12) * 12; comp.y = Math.round((e.clientY - dragging.oy) / 12) * 12; render(); }
};
svgEl.onpointerup = () => { dragging = null; };
svgEl.onpointerdown = () => { selectComponent(null); pendingPin = null; document.getElementById('wireHint').classList.add('hidden'); render(); };

function exportSchema() {
  const blob = new Blob([JSON.stringify({ app: 'ElectroSim', components, wires }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'skema.json'; a.click();
}

function importSchema(e) {
  const file = e.target.files[0]; if (!file) return;
  const r = new FileReader();
  r.onload = (ev) => {
    try { const d = JSON.parse(ev.target.result); components = d.components || []; wires = d.wires || []; selectComponent(null); }
    catch { alert('File JSON tidak valid'); }
  };
  r.readAsText(file);
}

function clearCanvas() { if (confirm('Kosongkan kanvas?')) { components = []; wires = []; selectComponent(null); } }

function loadPreset(key) {
  if (key === 'led') {
    components = [
      { id: 'c1', type: 'battery', label: 'V1', value: '9V', x: 140, y: 180, rotation: 90 },
      { id: 'c2', type: 'resistor', label: 'R1', value: '470Ω', x: 260, y: 108, rotation: 0 },
      { id: 'c3', type: 'led', label: 'D1', value: 'Merah', x: 380, y: 180, rotation: 90 },
      { id: 'c4', type: 'ground', label: 'GND1', value: '0V', x: 260, y: 276, rotation: 0 }
    ];
    wires = [
      { id: 'w1', fromComp: 'c1', fromPin: 'p1', toComp: 'c2', toPin: 'p1' },
      { id: 'w2', fromComp: 'c2', fromPin: 'p2', toComp: 'c3', toPin: 'p1' },
      { id: 'w3', fromComp: 'c3', fromPin: 'p2', toComp: 'c4', toPin: 'p1' },
      { id: 'w4', fromComp: 'c1', fromPin: 'p2', toComp: 'c4', toPin: 'p1' }
    ];
  } else if (key === 'divider') {
    components = [
      { id: 'c1', type: 'battery', label: 'Vin', value: '12V', x: 140, y: 180, rotation: 90 },
      { id: 'c2', type: 'resistor', label: 'R1', value: '10kΩ', x: 280, y: 120, rotation: 90 },
      { id: 'c3', type: 'resistor', label: 'R2', value: '10kΩ', x: 280, y: 240, rotation: 90 },
      { id: 'c4', type: 'ground', label: 'GND', value: '0V', x: 280, y: 312, rotation: 0 }
    ];
    wires = [
      { id: 'w1', fromComp: 'c1', fromPin: 'p1', toComp: 'c2', toPin: 'p1' },
      { id: 'w2', fromComp: 'c2', fromPin: 'p2', toComp: 'c3', toPin: 'p1' },
      { id: 'w3', fromComp: 'c3', fromPin: 'p2', toComp: 'c4', toPin: 'p1' },
      { id: 'w4', fromComp: 'c1', fromPin: 'p2', toComp: 'c4', toPin: 'p1' }
    ];
  }
  selectComponent(null);
  document.getElementById('presetSelect').value = '';
}

loadPreset('led');
