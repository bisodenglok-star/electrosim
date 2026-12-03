const SVG_NS = ['http:/', '/www.w3.org', '/2000/svg'].join('');
let currentBlock = 'psu';
let selectedId = 'U7812';
let editMode = false;
let wireMode = false;
let wireStart = null;
let dragging = null;

const DEFAULT_BLOCKS = {
  psu: {
    components: [
      { id: 'SS1', name: 'Soft-Start', sub: 'NTC + Relay 24V', funcType: 'switch_ac', type: 'ic', x: 80, y: 165, inNorm: 220, outNorm: 220, inVal: 220, outVal: 220 },
      { id: 'C400', name: 'Bridge + Elko 400V', sub: 'Penyearah DC Bus', funcType: 'rectifier_hv', type: 'cap', x: 245, y: 165, inNorm: 220, outNorm: 310, inVal: 220, outVal: 310 },
      { id: 'SMPS', name: 'SMPS 200x25', sub: '8050 + 270K/2 + Z9V1', funcType: 'smps_24v', type: 'trafo', x: 425, y: 165, inNorm: 310, outNorm: 24, inVal: 310, outVal: 24 },
      { id: 'C24', name: 'Elko 1000uF/50V', sub: 'Filter Jalur 24V', funcType: 'filter_cap', type: 'cap', x: 590, y: 165, inNorm: 24, outNorm: 24, inVal: 24, outVal: 24 },
      { id: 'U7812', name: 'IC Regulator 7812', sub: 'Suplai Module Unit', funcType: 'reg_linear', type: 'ic', x: 745, y: 165, inNorm: 24, outNorm: 12, inVal: 24, outVal: 12 }
    ],
    wires: [
      { from: 'SS1', to: 'C400' },
      { from: 'C400', to: 'SMPS' },
      { from: 'SMPS', to: 'C24' },
      { from: 'C24', to: 'U7812' }
    ]
  },
  module: {
    components: [
      { id: 'VCC12', name: 'Pin 1-2 Module', sub: 'Suplai +12V Masuk', funcType: 'bus_line', type: 'ic', x: 95, y: 165, inNorm: 12, outNorm: 12, inVal: 12, outVal: 12 },
      { id: 'CA3140', name: 'IC CA3140', sub: 'Op-Amp Current Control', funcType: 'opamp_ctrl', type: 'ic', x: 285, y: 165, inNorm: 12, outNorm: 4.5, inVal: 12, outVal: 4.5 },
      { id: 'PWM', name: 'IC 4017 / PWM', sub: 'Osilator Pulsa', funcType: 'pwm_gen', type: 'ic', x: 485, y: 165, inNorm: 12, outNorm: 5.8, inVal: 12, outVal: 5.8 },
      { id: 'SCR', name: 'SCR MCR100-6', sub: 'Proteksi Temp & OVL', funcType: 'scr_latch', type: 'diode', x: 685, y: 165, inNorm: 0, outNorm: 0, inVal: 0, outVal: 0 }
    ],
    wires: [
      { from: 'VCC12', to: 'CA3140' },
      { from: 'CA3140', to: 'PWM' },
      { from: 'PWM', to: 'SCR' }
    ]
  },
  driver: {
    components: [
      { id: 'TP8050', name: '8050 / 8550', sub: 'Totem Pole + R 55R', funcType: 'totem_pole', type: 'ic', x: 120, y: 165, inNorm: 5.8, outNorm: 11.2, inVal: 5.8, outVal: 11.2 },
      { id: 'FET_DRV', name: 'IRF9Z24 & IRFZ24', sub: '4x MOSFET Driver', funcType: 'fet_driver', type: 'ic', x: 380, y: 165, inNorm: 11.2, outNorm: 12, inVal: 11.2, outVal: 12 },
      { id: 'RC_GDT', name: 'R 2R4 + C 1uF', sub: 'Kopling Primer GDT', funcType: 'rc_coupling', type: 'cap', x: 640, y: 165, inNorm: 12, outNorm: 12, inVal: 12, outVal: 12 }
    ],
    wires: [
      { from: 'TP8050', to: 'FET_DRV' },
      { from: 'FET_DRV', to: 'RC_GDT' }
    ]
  },
  final: {
    components: [
      { id: 'GDT', name: 'Trafo GDT', sub: '15x15x10 (4 Output)', funcType: 'gdt_trafo', type: 'trafo', x: 110, y: 165, inNorm: 12, outNorm: 14.5, inVal: 12, outVal: 14.5 },
      { id: 'GATE_BLOK', name: 'R 10R + 4148 + Z15V', sub: 'Blok Gate 12x Final', funcType: 'gate_clamp', type: 'diode', x: 380, y: 165, inNorm: 14.5, outNorm: 14.5, inVal: 14.5, outVal: 14.5 },
      { id: 'MOS_FINAL', name: '12x K2611 / IRF840', sub: 'Full-Bridge + Dioda Out', funcType: 'final_bridge', type: 'ic', x: 650, y: 165, inNorm: 310, outNorm: 65, inVal: 310, outVal: 65 }
    ],
    wires: [
      { from: 'GDT', to: 'GATE_BLOK' },
      { from: 'GATE_BLOK', to: 'MOS_FINAL' }
    ]
  }
};

let BLOCKS = JSON.parse(localStorage.getItem('welder_logic_v2')) || JSON.parse(JSON.stringify(DEFAULT_BLOCKS));
function saveLocal() { localStorage.setItem('welder_logic_v2', JSON.stringify(BLOCKS)); }

function el(tag, attrs) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const k in attrs) node.setAttribute(k, attrs[k]);
  return node;
}

function analyzeComponentLogic(c) {
  const vin = c.inVal, vout = c.outVal, target = c.outNorm;
  const tol = Math.max(1.0, target * 0.12);

  if (c.funcType === 'reg_linear') {
    if (vin < target + 2.0 && vout < target - 1.0)
      return { status: 'WARN', title: 'Dropout Voltage (Suplai IN Kurang)', reason: `IN real cuma ${vin}V (butuh min ${(target + 2.5).toFixed(1)}V), jadi OUT ikut turun ke ${vout}V. Cek blok 24V sebelumnya.` };
    if (Math.abs(vout - vin) <= 1.5 && vin > target + 3)
      return { status: 'DANGER', title: 'Regulator Bypass / Floating GND', reason: `OUT (${vout}V) sama dengan IN (${vin}V)! Penyebab: 1) Pin 1-3 IC 7812 SHORT, atau 2) Pin 2 (GND) retak/putus sehingga referensi 0V hilang.` };
    if (vin >= target + 2.5 && vout <= 1.0)
      return { status: 'DANGER', title: 'Output Putus / Beban Short', reason: `IN sehat (${vin}V) tapi OUT ${vout}V. Cek IC 7812 putus atau jalur +12V di Module Unit short ke GND.` };
  }
  if (c.funcType === 'rectifier_hv' && vin >= 180 && vout < vin * 1.15)
    return { status: 'WARN', title: 'Elko 400V Kering / Bridge Pincang', reason: `${vin}V AC seharusnya jadi ~${(vin * 1.41).toFixed(0)}V DC. Terukur ${vout}V berarti elko 400V kering atau 1 dioda bridge putus.` };
  if (c.funcType === 'smps_24v') {
    if (vin >= 250 && vout > target + 3.5)
      return { status: 'DANGER', title: 'Feedback SMPS Putus (Open-Loop)', reason: `Zener 9V1 atau R 500R putus sehingga transistor 8050 bekerja maksimal dan OUT melonjak ke ${vout}V.` };
    if (vin >= 250 && vout <= 1.5)
      return { status: 'DANGER', title: 'SMPS Gagal Start / Beban Short', reason: `Cek 2x resistor startup 270K/2 putus, transistor 8050 mati, atau beban 24V short.` };
  }
  if (c.funcType === 'scr_latch' && (vout > 0.7 || vin > 0.7))
    return { status: 'DANGER', title: 'SCR MCR100-6 Mengunci (OC Nyala)', reason: `Tegangan pemicu > 0.7V. Cek Termo Switch (Temp Protect) atau bridge Over Load (100R/50R).` };
  if (c.funcType === 'gate_clamp' && vout > 18.5)
    return { status: 'DANGER', title: 'Over-Voltage Gate Final!', reason: `Terukur ${vout}V (>18V). Zener 15V/18V putus—bahaya MOSFET K2611/IRF840 langsung jebol!` };

  if (vout > target + tol) return { status: 'DANGER', title: `OUT Berlebih (${vout}V > ${target}V)`, reason: `Dengan IN ${vin}V, komponen gagal membatasi tegangan ke ${target}V.` };
  if (vout < target - tol) return { status: 'WARN', title: `OUT Drop/Hilang (${vout}V < ${target}V)`, reason: `Dengan IN ${vin}V, terjadi penurunan tegangan dari target ${target}V.` };
  return { status: 'OK', title: 'Fungsi Komponen Normal', reason: `IN (${vin}V) -> OUT (${vout}V) sesuai spesifikasi (${target}V).` };
}
function getSymbol(type, color) {
  if (type === 'cap') return `<line x1="-22" y1="0" x2="-4" y2="0" stroke="${color}" stroke-width="2"/><line x1="-4" y1="-11" x2="-4" y2="11" stroke="#34d399" stroke-width="2.5"/><line x1="4" y1="-11" x2="4" y2="11" stroke="#34d399" stroke-width="2.5"/><line x1="4" y1="0" x2="22" y2="0" stroke="${color}" stroke-width="2"/>`;
  if (type === 'diode') return `<line x1="-22" y1="0" x2="22" y2="0" stroke="${color}" stroke-width="2"/><polygon points="-8,-9 -8,9 9,0" fill="#a855f7"/><line x1="9" y1="-9" x2="9" y2="9" stroke="#e9d5ff" stroke-width="2"/>`;
  if (type === 'trafo') return `<path d="M-8,-12 Q-2,-6 -8,0 Q-2,6 -8,12 M8,-12 Q2,-6 8,0 Q2,6 8,12" fill="none" stroke="#fbbf24" stroke-width="2"/><line x1="-2" y1="-12" x2="-2" y2="12" stroke="#94a3b8" stroke-width="1.5"/><line x1="2" y1="-12" x2="2" y2="12" stroke="#94a3b8" stroke-width="1.5"/>`;
  return `<rect x="-16" y="-10" width="32" height="20" rx="3" fill="none" stroke="#38bdf8" stroke-width="2"/><line x1="-22" y1="0" x2="-16" y2="0" stroke="#38bdf8" stroke-width="2"/><line x1="16" y1="0" x2="22" y2="0" stroke="#38bdf8" stroke-width="2"/>`;
}

function renderSchematic() {
  const block = BLOCKS[currentBlock];
  const wiresLayer = document.getElementById('wiresLayer');
  const compsLayer = document.getElementById('componentsLayer');
  wiresLayer.innerHTML = ''; compsLayer.innerHTML = '';

  block.wires.forEach(w => {
    const c1 = block.components.find(x => x.id === w.from), c2 = block.components.find(x => x.id === w.to);
    if (!c1 || !c2) return;
    const res = analyzeComponentLogic(c1);
    wiresLayer.appendChild(el('line', { x1: c1.x + 62, y1: c1.y, x2: c2.x - 62, y2: c2.y, stroke: res.status === 'OK' ? '#38bdf8' : '#ef4444', 'stroke-width': 2.5 }));
  });

  block.components.forEach(c => {
    const res = analyzeComponentLogic(c);
    const isFault = res.status !== 'OK', isSel = selectedId === c.id;
    const g = el('g', { transform: `translate(${c.x}, ${c.y})`, style: 'cursor:pointer' });

    const rect = el('rect', { x: -62, y: -44, width: 124, height: 88, rx: 11, fill: isFault ? '#450a0a' : (isSel ? '#0c2d48' : '#0f172a'), stroke: isFault ? '#ef4444' : (isSel ? '#38bdf8' : '#334155'), 'stroke-width': (isFault || isSel) ? 3 : 2 });
    if (isFault) rect.setAttribute('class', 'fault-highlight');
    g.appendChild(rect);

    const sym = el('g', { transform: 'translate(0, -22)' });
    sym.innerHTML = getSymbol(c.type, isFault ? '#fca5a5' : '#94a3b8');
    g.appendChild(sym);

    const title = el('text', { x: 0, y: 2, 'text-anchor': 'middle', fill: '#f8fafc', 'font-size': 10.5, 'font-weight': 'bold' });
    title.textContent = c.name; g.appendChild(title);

    const sub = el('text', { x: 0, y: 14, 'text-anchor': 'middle', fill: '#94a3b8', 'font-size': 8.5 });
    sub.textContent = c.sub; g.appendChild(sub);

    g.appendChild(el('rect', { x: -56, y: 21, width: 52, height: 18, rx: 4, fill: '#020617', stroke: '#0284c7' }));
    const inTxt = el('text', { x: -30, y: 33, 'text-anchor': 'middle', fill: '#38bdf8', 'font-size': 9, 'font-weight': 'bold' });
    inTxt.textContent = `IN:${c.inVal}V`; g.appendChild(inTxt);

    g.appendChild(el('rect', { x: 4, y: 21, width: 52, height: 18, rx: 4, fill: isFault ? '#7f1d1d' : '#064e3b', stroke: isFault ? '#f87171' : '#10b981' }));
    const outTxt = el('text', { x: 30, y: 33, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': 9, 'font-weight': 'bold' });
    outTxt.textContent = `OUT:${c.outVal}V`; g.appendChild(outTxt);

    g.onpointerdown = (e) => {
      e.stopPropagation();
      if (wireMode) {
        if (!wireStart) wireStart = c.id;
        else if (wireStart !== c.id) { block.wires.push({ from: wireStart, to: c.id }); wireStart = null; saveLocal(); renderSchematic(); }
        return;
      }
      selectComp(c.id);
      if (editMode) dragging = { id: c.id, ox: e.clientX, oy: e.clientY, sx: c.x, sy: c.y };
    };
    compsLayer.appendChild(g);
  });
}
function selectComp(id) {
  selectedId = id;
  const c = BLOCKS[currentBlock].components.find(x => x.id === id);
  if (!c) return;
  document.getElementById('compTitle').textContent = `⚡ ${c.name}`;
  document.getElementById('compSub').textContent = c.sub;
  document.getElementById('ioControls').style.display = 'block';
  document.getElementById('inMeasured').value = c.inVal;
  document.getElementById('outMeasured').value = c.outVal;
  document.getElementById('inNormalHint').textContent = `Baku IN: ${c.inNorm} V`;
  document.getElementById('outNormalHint').textContent = `Baku OUT: ${c.outNorm} V`;
  document.getElementById('editFields').style.display = editMode ? 'block' : 'none';
  if (editMode) {
    document.getElementById('edName').value = c.name;
    document.getElementById('edSub').value = c.sub;
    document.getElementById('edInNorm').value = c.inNorm;
    document.getElementById('edOutNorm').value = c.outNorm;
  }
  const res = analyzeComponentLogic(c);
  const diag = document.getElementById('diagBox');
  diag.className = res.status === 'DANGER' ? 'res-box res-danger' : (res.status === 'WARN' ? 'res-box res-warn' : 'res-box res-ok');
  diag.innerHTML = `<b>${res.status === 'DANGER' ? '🚨' : (res.status === 'WARN' ? '⚠️' : '✅')} ${res.title}</b><br/><br/>${res.reason}`;
  renderSchematic();
}

function simulateFromComponent() {
  const block = BLOCKS[currentBlock];
  const idx = block.components.findIndex(x => x.id === selectedId);
  if (idx === -1) return;
  const c = block.components[idx];
  c.inVal = parseFloat(document.getElementById('inMeasured').value) || 0;
  c.outVal = parseFloat(document.getElementById('outMeasured').value) || 0;
  if (idx + 1 < block.components.length) block.components[idx + 1].inVal = c.outVal;
  selectComp(c.id);
}

const svgEl = document.getElementById('schematicSvg');
svgEl.onpointermove = (e) => {
  if (!dragging || !editMode) return;
  const rect = svgEl.getBoundingClientRect();
  const c = BLOCKS[currentBlock].components.find(x => x.id === dragging.id);
  if (c) {
    c.x = Math.round((dragging.sx + (e.clientX - dragging.ox) * (820 / rect.width)) / 10) * 10;
    c.y = Math.round((dragging.sy + (e.clientY - dragging.oy) * (340 / rect.height)) / 10) * 10;
    renderSchematic();
  }
};
svgEl.onpointerup = () => { if (dragging) { dragging = null; saveLocal(); } };

function toggleEditMode() { editMode = !editMode; wireMode = false; wireStart = null; document.getElementById('btnEditMode').classList.toggle('btn-active', editMode); document.getElementById('editToolbar').style.display = editMode ? 'flex' : 'none'; selectComp(selectedId); }
function toggleWireMode() { wireMode = !wireMode; wireStart = null; document.getElementById('btnWireMode').classList.toggle('btn-active', wireMode); }
function updateMeta() { const c = BLOCKS[currentBlock].components.find(x => x.id === selectedId); if (!c) return; c.name = document.getElementById('edName').value; c.sub = document.getElementById('edSub').value; c.inNorm = parseFloat(document.getElementById('edInNorm').value) || 0; c.outNorm = parseFloat(document.getElementById('edOutNorm').value) || 0; saveLocal(); selectComp(c.id); }
function addNewComp(type) { const id = 'C_' + Date.now(); BLOCKS[currentBlock].components.push({ id, name: 'Komponen Baru', sub: 'Nilai...', funcType: 'general', type, x: 400, y: 260, inNorm: 12, outNorm: 12, inVal: 12, outVal: 12 }); saveLocal(); selectComp(id); }
function deleteSelectedComp() { const b = BLOCKS[currentBlock]; b.components = b.components.filter(x => x.id !== selectedId); b.wires = b.wires.filter(w => w.from !== selectedId && w.to !== selectedId); saveLocal(); if (b.components.length) selectComp(b.components[0].id); else renderSchematic(); }
function clearLastWire() { BLOCKS[currentBlock].wires.pop(); saveLocal(); renderSchematic(); }
function loadWelderBlock(key) { currentBlock = key; const f = BLOCKS[key].components[0]; if (f) selectComp(f.id); }
function exportJSON() { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(BLOCKS, null, 2)], { type: 'application/json' })); a.download = 'skema-logika-las.json'; a.click(); }
function importJSON(e) { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = (ev) => { BLOCKS = JSON.parse(ev.target.result); saveLocal(); loadWelderBlock(currentBlock); }; r.readAsText(f); }
function resetAll() { BLOCKS = JSON.parse(JSON.stringify(DEFAULT_BLOCKS)); localStorage.removeItem('welder_logic_v2'); loadWelderBlock(currentBlock); }

selectComp('U7812');
