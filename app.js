const SVG_NS = ['http:/', '/www.w3.org', '/2000/svg'].join('');
let currentBlock = 'softstart';
let selectedId = 'NTC1';
let editMode = false, wireMode = false, wireStart = null, dragging = null;

const DEFAULT_BLOCKS = {
  softstart: {
    components: [
      { id: 'AC220', name: 'AC 220V + Cap', sub: 'Input PLN + Filter', funcType: 'ac_in', type: 'trafo', x: 75, y: 120, inNorm: 220, outNorm: 220, inVal: 220, outVal: 220 },
      { id: 'TRIG', name: 'Dioda + R 18K', sub: 'Penyearah Trigger (301)', funcType: 'trig_rc', type: 'diode', x: 75, y: 255, inNorm: 220, outNorm: 15, inVal: 220, outVal: 15 },
      { id: 'NTC1', name: 'Termistor NTC', sub: 'Penahan Arus Awal', funcType: 'ntc_res', type: 'ic', x: 255, y: 120, inNorm: 220, outNorm: 215, inVal: 220, outVal: 215 },
      { id: 'DELAY', name: 'R Seri + C 401', sub: 'Timer Penunda Soft-Start', funcType: 'timer_rc', type: 'cap', x: 255, y: 255, inNorm: 15, outNorm: 12, inVal: 15, outVal: 12 },
      { id: 'BRIDGE', name: 'Dioda Bridge', sub: 'Penyearah Utama AC-DC', funcType: 'rectifier_hv', type: 'diode', x: 445, y: 120, inNorm: 215, outNorm: 310, inVal: 215, outVal: 310 },
      { id: 'FET_SS', name: 'MOSFET + Dioda', sub: 'Sakelar Bypass NTC', funcType: 'fet_bypass', type: 'ic', x: 445, y: 255, inNorm: 12, outNorm: 310, inVal: 12, outVal: 310 },
      { id: 'DCBUS', name: 'Elko DC Bus', sub: 'Output +310V ke PSU', funcType: 'filter_cap', type: 'cap', x: 645, y: 185, inNorm: 310, outNorm: 310, inVal: 310, outVal: 310 }
    ],
    wires: [
      { from: 'AC220', to: 'NTC1' },
      { from: 'AC220', to: 'TRIG' },
      { from: 'TRIG', to: 'DELAY' },
      { from: 'NTC1', to: 'BRIDGE' },
      { from: 'DELAY', to: 'FET_SS' },
      { from: 'BRIDGE', to: 'DCBUS' },
      { from: 'FET_SS', to: 'DCBUS' }
    ]
  }
};

let BLOCKS = JSON.parse(localStorage.getItem('welder_ss_detail')) || JSON.parse(JSON.stringify(DEFAULT_BLOCKS));
function saveLocal() { localStorage.setItem('welder_ss_detail', JSON.stringify(BLOCKS)); }

function el(tag, attrs) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const k in attrs) node.setAttribute(k, attrs[k]);
  return node;
}

function analyzeComponentLogic(c) {
  const vin = c.inVal, vout = c.outVal, target = c.outNorm;
  const tol = Math.max(1.2, target * 0.12);

  if (c.funcType === 'ntc_res') {
    if (vin >= 180 && vout <= 10)
      return { status: 'DANGER', title: 'Termistor NTC Putus / Meledak!', reason: `AC masuk ${vin}V tapi keluar ${vout}V. NTC putus (sering akibat komponen short di blok Power Supply/Final).` };
    if (vin >= 180 && vout < 190)
      return { status: 'WARN', title: 'NTC Panas / Bypass Belum Aktif', reason: `Tegangan turun ke ${vout}V karena arus masih tertahan NTC—MOSFET bypass belum menutup.` };
  }
  if (c.funcType === 'trig_rc' || c.funcType === 'timer_rc') {
    if (vout < 8)
      return { status: 'DANGER', title: 'Jalur Pemicu Soft-Start Mati (R 18K / C 401)', reason: `Tegangan pemicu cuma ${vout}V (normal ${target}V). Cek resistor 18K putus, dioda bocor, atau C 401 short ke GND.` };
  }
  if (c.funcType === 'fet_bypass') {
    if (vin >= 10 && vout < 280)
      return { status: 'DANGER', title: 'MOSFET / Relay Bypass Gagal Menutup', reason: `Sinyal Gate masuk (${vin}V), tetapi jalur utama tidak terhubung penuh (${vout}V). MOSFET bypass putus.` };
  }
  if (c.funcType === 'rectifier_hv') {
    if (vin >= 180 && vout < vin * 1.15)
      return { status: 'WARN', title: 'Dioda Bridge Pincang / Beban Berat', reason: `${vin}V AC seharusnya menjadi ~${(vin * 1.41).toFixed(0)}V DC. Terukur ${vout}V berarti 1 dioda bridge putus atau elko utama kering.` };
    if (vin >= 180 && vout <= 5)
      return { status: 'DANGER', title: 'Dioda Bridge Putus / Jalur 310V Short', reason: `AC ${vin}V masuk tapi DC keluar ${vout}V. Cek Dioda Bridge dengan mode dioda.` };
  }
  if (vout > target + tol) return { status: 'DANGER', title: `OUT Berlebih (${vout}V > ${target}V)`, reason: `Tegangan keluar melebihi spesifikasi (${target}V).` };
  if (vout < target - tol) return { status: 'WARN', title: `OUT Drop / Hilang (${vout}V < ${target}V)`, reason: `Tegangan keluar turun di bawah standar (${target}V).` };
  return { status: 'OK', title: 'Fungsi Komponen Normal', reason: `IN (${vin}V) -> OUT (${vout}V) bekerja sesuai skema Soft-Start.` };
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
    const x1 = c1.x === c2.x ? c1.x : c1.x + 62;
    const y1 = c1.x === c2.x ? c1.y + 44 : c1.y;
    const x2 = c1.x === c2.x ? c2.x : c2.x - 62;
    const y2 = c1.x === c2.x ? c2.y - 44 : c2.y;
    wiresLayer.appendChild(el('line', { x1, y1, x2, y2, stroke: res.status === 'OK' ? '#38bdf8' : '#ef4444', 'stroke-width': 2.5 }));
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
function resetAll() { BLOCKS = JSON.parse(JSON.stringify(DEFAULT_BLOCKS)); localStorage.removeItem('welder_ss_detail'); selectComp('NTC1'); }

selectComp('NTC1');
