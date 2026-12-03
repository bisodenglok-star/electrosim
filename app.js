const SVG_NS = ['http:/', '/www.w3.org', '/2000/svg'].join('');
let currentBlock = 'softstart';
let selectedId = 'NTC1';
let editMode = false, wireMode = false, wireStart = null, dragging = null;

const DEFAULT_BLOCKS = {
  softstart: {
    components: [
      { id: 'AC220',  name: 'Input AC 220V', sub: 'PLN + Cap Filter', funcType: 'ac_in', type: 'trafo', x: 75, y: 120, inNorm: 220, outNorm: 220, inVal: 220, outVal: 220 },
      { id: 'BRIDGE', name: 'Dioda Bridge', sub: 'Penyearah 220AC→310DC', funcType: 'rectifier_hv', type: 'diode', x: 255, y: 120, inNorm: 220, outNorm: 310, inVal: 220, outVal: 310 },
      { id: 'NTC1',   name: 'Termistor NTC', sub: 'Jalur Seri Arus Awal', funcType: 'ntc_res', type: 'ic', x: 455, y: 120, inNorm: 310, outNorm: 305, inVal: 310, outVal: 305 },
      { id: 'DCBUS',  name: 'Elko Utama 400V', sub: 'Rel +310V DC Bus', funcType: 'filter_cap', type: 'cap', x: 675, y: 120, inNorm: 310, outNorm: 310, inVal: 310, outVal: 310 },
      { id: 'TRIG',   name: 'Dioda + R 18K / 301', sub: 'Sensor AC ke Timer', funcType: 'trig_rc', type: 'diode', x: 165, y: 265, inNorm: 220, outNorm: 15, inVal: 220, outVal: 15 },
      { id: 'TIMER',  name: 'Transistor + C 401', sub: 'Rangkaian Delay Waktu', funcType: 'timer_rc', type: 'cap', x: 355, y: 265, inNorm: 15, outNorm: 12, inVal: 15, outVal: 12 },
      { id: 'BYPASS', name: 'MOSFET + Dioda', sub: 'Bypass Paralel NTC', funcType: 'fet_bypass', type: 'ic', x: 555, y: 265, inNorm: 12, outNorm: 310, inVal: 12, outVal: 310 }
    ],
    wires: [
      { from: 'AC220',  to: 'BRIDGE', label: '220V AC' },
      { from: 'BRIDGE', to: 'NTC1',   label: '+310V DC' },
      { from: 'NTC1',   to: 'DCBUS',  label: 'Ke Elko' },
      { from: 'AC220',  to: 'TRIG',   label: 'Cabang AC' },
      { from: 'TRIG',   to: 'TIMER',  label: '15V DC' },
      { from: 'TIMER',  to: 'BYPASS', label: 'Gate 12V' },
      { from: 'BYPASS', to: 'DCBUS',  label: 'Bypass NTC' }
    ]
  }
};

let BLOCKS = JSON.parse(localStorage.getItem('welder_ss_v3')) || JSON.parse(JSON.stringify(DEFAULT_BLOCKS));
function saveLocal() { localStorage.setItem('welder_ss_v3', JSON.stringify(BLOCKS)); }

function el(tag, attrs) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const k in attrs) node.setAttribute(k, attrs[k]);
  return node;
}

function analyzeComponentLogic(c) {
  const vin = c.inVal, vout = c.outVal, target = c.outNorm;
  const tol = Math.max(1.2, target * 0.12);

  if (c.funcType === 'rectifier_hv') {
    if (vin >= 180 && vout <= 10)
      return { status: 'DANGER', title: 'Dioda Bridge Putus / Short!', reason: `AC ${vin}V masuk ke Dioda Bridge tapi DC keluar ${vout}V. Cek 4 kaki Dioda Bridge dengan mode dioda.` };
    if (vin >= 180 && vout < vin * 1.15)
      return { status: 'WARN', title: 'Dioda Bridge Pincang / Elko Kering', reason: `${vin}V AC setelah disearahkan harusnya ~${(vin * 1.41).toFixed(0)}V DC. Terukur ${vout}V berarti 1 dioda putus atau elko utama kering.` };
  }
  if (c.funcType === 'ntc_res') {
    if (vin >= 250 && vout <= 10)
      return { status: 'DANGER', title: 'Termistor NTC Putus / Meledak!', reason: `+310V dari Bridge tidak lewat (${vout}V). NTC putus akibat arus lonjakan short di blok Power Supply atau MOSFET Final.` };
    if (vin >= 250 && vout < 275)
      return { status: 'WARN', title: 'NTC Panas (Jalur Bypass Belum Menutup)', reason: `Tegangan drop ke ${vout}V karena arus masih melewati hambatan NTC—MOSFET Bypass di bawah belum aktif.` };
  }
  if (c.funcType === 'trig_rc' || c.funcType === 'timer_rc') {
    if (vout < 8)
      return { status: 'DANGER', title: 'Rangkaian Delay (R 18K / 301 / C 401) Mati', reason: `Tegangan trigger cuma ${vout}V (normal ${target}V). Cek resistor 18K/301 putus, transistor bocor, atau C 401 short ke GND.` };
  }
  if (c.funcType === 'fet_bypass') {
    if (vin >= 10 && vout < 280)
      return { status: 'DANGER', title: 'MOSFET Bypass Gagal Menghubungkan NTC!', reason: `Gate sudah mendapat sinyal ${vin}V dari Timer, tapi Drain-Source tidak menghantar (${vout}V). MOSFET Bypass putus atau dioda pengamannya mati.` };
  }
  if (vout > target + tol) return { status: 'DANGER', title: `OUT Berlebih (${vout}V > ${target}V)`, reason: `Tegangan keluar melebihi batas normal (${target}V).` };
  if (vout < target - tol) return { status: 'WARN', title: `OUT Drop / Hilang (${vout}V < ${target}V)`, reason: `Tegangan keluar turun di bawah standar (${target}V).` };
  return { status: 'OK', title: 'Jalur & Komponen Normal', reason: `IN (${vin}V) → OUT (${vout}V) sesuai skema Soft-Start.` };
}
function getSymbol(type, color) {
  if (type === 'cap') return `<line x1="-20" y1="0" x2="-4" y2="0" stroke="${color}" stroke-width="2"/><line x1="-4" y1="-10" x2="-4" y2="10" stroke="#34d399" stroke-width="2.5"/><line x1="4" y1="-10" x2="4" y2="10" stroke="#34d399" stroke-width="2.5"/><line x1="4" y1="0" x2="20" y2="0" stroke="${color}" stroke-width="2"/>`;
  if (type === 'diode') return `<line x1="-20" y1="0" x2="20" y2="0" stroke="${color}" stroke-width="2"/><polygon points="-8,-8 -8,8 8,0" fill="#a855f7"/><line x1="8" y1="-8" x2="8" y2="8" stroke="#e9d5ff" stroke-width="2"/>`;
  if (type === 'trafo') return `<path d="M-8,-11 Q-2,-5 -8,0 Q-2,5 -8,11 M8,-11 Q2,-5 8,0 Q2,5 8,11" fill="none" stroke="#fbbf24" stroke-width="2"/><line x1="-2" y1="-11" x2="-2" y2="11" stroke="#94a3b8" stroke-width="1.5"/><line x1="2" y1="-11" x2="2" y2="11" stroke="#94a3b8" stroke-width="1.5"/>`;
  return `<rect x="-15" y="-9" width="30" height="18" rx="3" fill="none" stroke="#38bdf8" stroke-width="2"/><line x1="-20" y1="0" x2="-15" y2="0" stroke="#38bdf8" stroke-width="2"/><line x1="15" y1="0" x2="20" y2="0" stroke="#38bdf8" stroke-width="2"/>`;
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
    const col = res.status === 'OK' ? '#38bdf8' : '#ef4444';
    let d = '';
    if (c1.y === c2.y) {
      d = `M ${c1.x + 62} ${c1.y} L ${c2.x - 62} ${c2.y}`;
    } else if (c2.y > c1.y) {
      d = `M ${c1.x} ${c1.y + 44} L ${c1.x} ${c2.y} L ${c2.x - 62} ${c2.y}`;
    } else {
      d = `M ${c1.x + 62} ${c1.y} L ${c2.x} ${c1.y} L ${c2.x} ${c2.y + 44}`;
    }
    wiresLayer.appendChild(el('path', { d, fill: 'none', stroke: col, 'stroke-width': 2.5 }));
    if (w.label) {
      const lx = c1.y === c2.y ? (c1.x + c2.x) / 2 : (c2.y > c1.y ? c1.x + 35 : c2.x - 38);
      const ly = c1.y === c2.y ? c1.y - 7 : (c2.y > c1.y ? c2.y - 7 : c1.y - 7);
      const txt = el('text', { x: lx, y: ly, 'text-anchor': 'middle', fill: '#94a3b8', 'font-size': 9, 'font-weight': 'bold' });
      txt.textContent = w.label;
      wiresLayer.appendChild(txt);
    }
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

    const title = el('text', { x: 0, y: 2, 'text-anchor': 'middle', fill: '#f8fafc', 'font-size': 10, 'font-weight': 'bold' });
    title.textContent = c.name; g.appendChild(title);

    const sub = el('text', { x: 0, y: 14, 'text-anchor': 'middle', fill: '#94a3b8', 'font-size': 8.2 });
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
        else if (wireStart !== c.id) { block.wires.push({ from: wireStart, to: c.id, label: '' }); wireStart = null; saveLocal(); renderSchematic(); }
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
  const c = block.components.find(x => x.id === selectedId);
  if (!c) return;
  c.inVal = parseFloat(document.getElementById('inMeasured').value) || 0;
  c.outVal = parseFloat(document.getElementById('outMeasured').value) || 0;
  block.wires.filter(w => w.from === c.id).forEach(w => {
    const next = block.components.find(x => x.id === w.to);
    if (next) next.inVal = c.outVal;
  });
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
function addNewComp(type) { const id = 'C_' + Date.now(); BLOCKS[currentBlock].components.push({ id, name: 'Komponen Baru', sub: 'Nilai...', funcType: 'general', type, x: 400, y: 180, inNorm: 12, outNorm: 12, inVal: 12, outVal: 12 }); saveLocal(); selectComp(id); }
function deleteSelectedComp() { const b = BLOCKS[currentBlock]; b.components = b.components.filter(x => x.id !== selectedId); b.wires = b.wires.filter(w => w.from !== selectedId && w.to !== selectedId); saveLocal(); if (b.components.length) selectComp(b.components[0].id); else renderSchematic(); }
function clearLastWire() { BLOCKS[currentBlock].wires.pop(); saveLocal(); renderSchematic(); }
function loadWelderBlock(key) { if (BLOCKS[key]) { currentBlock = key; selectComp(BLOCKS[key].components[0].id); } }
function exportJSON() { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(BLOCKS, null, 2)], { type: 'application/json' })); a.download = 'skema-softstart.json'; a.click(); }
function importJSON(e) { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = (ev) => { BLOCKS = JSON.parse(ev.target.result); saveLocal(); selectComp(BLOCKS[currentBlock].components[0].id); }; r.readAsText(f); }
function resetAll() { BLOCKS = JSON.parse(JSON.stringify(DEFAULT_BLOCKS)); localStorage.removeItem('welder_ss_v3'); selectComp('NTC1'); }

selectComp('NTC1');
