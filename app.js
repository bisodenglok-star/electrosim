const SVG_NS = ['http:/', '/www.w3.org', '/2000/svg'].join('');
let currentBlock = 'psu';
let editMode = false;
let wireMode = false;
let wireStart = null;
let selectedId = null;
let dragging = null;
let faultCompIds = [];
let tpOverrides = {};

const DEFAULT_BLOCKS = {
  psu: {
    components: [
      { id: 'SS1', name: 'Soft-Start', sub: 'NTC + Relay 24V', type: 'ic', x: 75, y: 140 },
      { id: 'C400', name: 'Elko 400V', sub: 'DC Bus 310V', type: 'cap', x: 195, y: 140 },
      { id: 'SMPS', name: 'SMPS 200x25', sub: '8050 + 270K/2', type: 'trafo', x: 325, y: 140 },
      { id: 'C24', name: 'Elko 1000uF/50', sub: 'Filter 24V DC', type: 'cap', x: 455, y: 140 },
      { id: 'U7812', name: 'IC 7812', sub: 'Regulator 12V', type: 'ic', x: 590, y: 110 },
      { id: 'Z9V1', name: 'Zener 9V1 + 500R', sub: 'Feedback SMPS', type: 'diode', x: 325, y: 265 },
      { id: 'GND1', name: 'GND (0V)', sub: 'Kaki 2 / Ground', type: 'gnd', x: 590, y: 235 }
    ],
    wires: [
      { x1: 125, y1: 140, x2: 145, y2: 140, label: '220V' },
      { x1: 245, y1: 140, x2: 275, y2: 140, label: '+310V' },
      { x1: 375, y1: 140, x2: 405, y2: 140, label: '+24V' },
      { x1: 505, y1: 120, x2: 540, y2: 110, label: 'IN 24V' },
      { x1: 640, y1: 110, x2: 745, y2: 110, label: 'OUT 12V' },
      { x1: 590, y1: 142, x2: 590, y2: 203, label: 'GND' },
      { x1: 325, y1: 172, x2: 325, y2: 233, label: 'Sense' }
    ],
    testPoints: [
      { id: 'TP1', normal: '310V', x: 255, y: 95 },
      { id: 'TP2', normal: '24.0V', x: 465, y: 82 },
      { id: 'TP3', normal: '12.0V', x: 700, y: 78 },
      { id: 'TP4', normal: '0.0V', x: 650, y: 185 }
    ]
  },
  module: {
    components: [
      { id: 'CA3140', name: 'IC CA3140', sub: 'Current Control', type: 'ic', x: 110, y: 120 },
      { id: 'POT', name: 'VR 20K / 1K', sub: 'C8050 + Zener 8V2', type: 'ic', x: 110, y: 255 },
      { id: 'PWM', name: 'IC 4017 / PWM', sub: 'Oscillator Out', type: 'ic', x: 310, y: 120 },
      { id: 'SCR', name: 'SCR MCR100-6', sub: 'Latch Proteksi OC', type: 'diode', x: 510, y: 120 },
      { id: 'TEMP', name: 'Temp Protect', sub: 'Termo + LED 120R', type: 'diode', x: 340, y: 255 },
      { id: 'OVL', name: 'Over Load', sub: 'Bridge + 100R/50R', type: 'diode', x: 540, y: 255 }
    ],
    wires: [
      { x1: 110, y1: 152, x2: 110, y2: 223, label: 'Set A' },
      { x1: 160, y1: 120, x2: 260, y2: 120, label: 'I-Sense' },
      { x1: 360, y1: 120, x2: 460, y2: 120, label: 'Shutdown' },
      { x1: 390, y1: 255, x2: 490, y2: 255, label: 'Trigger' },
      { x1: 510, y1: 223, x2: 510, y2: 152, label: 'Gate SCR' }
    ],
    testPoints: [
      { id: 'TP_VCC', normal: '12.0V', x: 210, y: 80 },
      { id: 'TP_SCR', normal: '0.0V (Off)', x: 615, y: 85 },
      { id: 'TP_OC', normal: '0.0V', x: 645, y: 220 }
    ]
  },
  driver: {
    components: [
      { id: 'TP8050', name: '8050 / 8550', sub: 'Totem Pole + 55R', type: 'ic', x: 120, y: 145 },
      { id: 'D_C15', name: 'Dioda C15', sub: '100nF Coupling', type: 'diode', x: 290, y: 145 },
      { id: 'IRF9Z', name: 'IRF9Z24 (P-Ch)', sub: 'High Side Driver', type: 'ic', x: 470, y: 95 },
      { id: 'IRFZ', name: 'IRFZ24 (N-Ch)', sub: 'Low Side Driver', type: 'ic', x: 470, y: 210 },
      { id: 'RC_OUT', name: 'R 2R4 + C 1uF', sub: 'Out ke Trafo GDT', type: 'cap', x: 650, y: 150 }
    ],
    wires: [
      { x1: 170, y1: 145, x2: 240, y2: 145, label: 'Pulsa' },
      { x1: 340, y1: 130, x2: 420, y2: 95, label: 'Gate P' },
      { x1: 340, y1: 160, x2: 420, y2: 210, label: 'Gate N' },
      { x1: 520, y1: 95, x2: 600, y2: 140, label: 'Drain' },
      { x1: 520, y1: 210, x2: 600, y2: 160, label: 'Drain' }
    ],
    testPoints: [
      { id: 'TP_BASE', normal: '5.5V AC', x: 205, y: 95 },
      { id: 'TP_GDT', normal: '12V AC', x: 650, y: 90 }
    ]
  },
  final: {
    components: [
      { id: 'GDT', name: 'Trafo GDT', sub: '15x15x10 (4 Lilit)', type: 'trafo', x: 95, y: 155 },
      { id: 'GATE_R', name: 'R 10R + 4148', sub: 'Zener 15V + 10K', type: 'diode', x: 270, y: 155 },
      { id: 'MOSFET', name: '12x K2611/840', sub: 'Full-Bridge Final', type: 'ic', x: 460, y: 155 },
      { id: 'SNUB', name: 'Snubber Final', sub: 'R 47/10W + 471/1kV', type: 'cap', x: 460, y: 275 },
      { id: 'OUT_D', name: 'Dioda Output', sub: 'STTH6003 / D92-02', type: 'diode', x: 650, y: 155 }
    ],
    wires: [
      { x1: 145, y1: 155, x2: 220, y2: 155, label: 'Sec GDT' },
      { x1: 320, y1: 155, x2: 410, y2: 155, label: 'Gate 15V' },
      { x1: 510, y1: 155, x2: 600, y2: 155, label: 'Trafo Utama' },
      { x1: 460, y1: 187, x2: 460, y2: 243, label: 'D-S' }
    ],
    testPoints: [
      { id: 'TP_G', normal: '14.5V AC', x: 365, y: 105 },
      { id: 'TP_OUT', normal: '65V DC', x: 680, y: 105 }
    ]
  }
};

let BLOCKS = JSON.parse(localStorage.getItem('welder_blocks')) || JSON.parse(JSON.stringify(DEFAULT_BLOCKS));
function saveLocal() { localStorage.setItem('welder_blocks', JSON.stringify(BLOCKS)); }

function el(tag, attrs) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const k in attrs) node.setAttribute(k, attrs[k]);
  return node;
}

function getSymbol(type, color) {
  if (type === 'cap') return `<line x1="-20" y1="0" x2="-4" y2="0" stroke="${color}" stroke-width="2"/><line x1="-4" y1="-10" x2="-4" y2="10" stroke="#34d399" stroke-width="2.5"/><line x1="4" y1="-10" x2="4" y2="10" stroke="#34d399" stroke-width="2.5"/><line x1="4" y1="0" x2="20" y2="0" stroke="${color}" stroke-width="2"/>`;
  if (type === 'diode') return `<line x1="-20" y1="0" x2="20" y2="0" stroke="${color}" stroke-width="2"/><polygon points="-7,-8 -7,8 8,0" fill="#a855f7"/><line x1="8" y1="-8" x2="8" y2="8" stroke="#e9d5ff" stroke-width="2"/>`;
  if (type === 'trafo') return `<path d="M-8,-11 Q-2,-5 -8,0 Q-2,5 -8,11 M8,-11 Q2,-5 8,0 Q2,5 8,11" fill="none" stroke="#fbbf24" stroke-width="2"/><line x1="-2" y1="-11" x2="-2" y2="11" stroke="#94a3b8" stroke-width="1.5"/><line x1="2" y1="-11" x2="2" y2="11" stroke="#94a3b8" stroke-width="1.5"/>`;
  if (type === 'gnd') return `<line x1="0" y1="-10" x2="0" y2="0" stroke="${color}" stroke-width="2"/><line x1="-13" y1="0" x2="13" y2="0" stroke="#e2e8f0" stroke-width="2"/><line x1="-8" y1="5" x2="8" y2="5" stroke="#e2e8f0" stroke-width="2"/><line x1="-3" y1="10" x2="3" y2="10" stroke="#e2e8f0" stroke-width="2"/>`;
  return `<rect x="-15" y="-9" width="30" height="18" rx="3" fill="none" stroke="#38bdf8" stroke-width="2"/><line x1="-20" y1="0" x2="-15" y2="0" stroke="#38bdf8" stroke-width="2"/><line x1="15" y1="0" x2="20" y2="0" stroke="#38bdf8" stroke-width="2"/>`;
}

function renderSchematic() {
  const block = BLOCKS[currentBlock];
  const wiresLayer = document.getElementById('wiresLayer');
  const compsLayer = document.getElementById('componentsLayer');
  const tpLayer = document.getElementById('tpLayer');
  wiresLayer.innerHTML = ''; compsLayer.innerHTML = ''; tpLayer.innerHTML = '';

  block.wires.forEach(w => {
    wiresLayer.appendChild(el('line', { x1: w.x1, y1: w.y1, x2: w.x2, y2: w.y2, stroke: '#38bdf8', 'stroke-width': 2.2 }));
    if (w.label) {
      const txt = el('text', { x: (w.x1 + w.x2) / 2, y: (w.y1 + w.y2) / 2 - 5, 'text-anchor': 'middle', fill: '#94a3b8', 'font-size': 9.5 });
      txt.textContent = w.label;
      wiresLayer.appendChild(txt);
    }
  });

  block.components.forEach(c => {
    const isFault = faultCompIds.includes(c.id);
    const isSel = editMode && selectedId === c.id;
    const g = el('g', { transform: `translate(${c.x}, ${c.y})`, style: editMode ? 'cursor:move' : 'cursor:pointer' });

    const rect = el('rect', {
      x: -50, y: -32, width: 100, height: 64, rx: 9,
      fill: isFault ? '#450a0a' : '#0f172a',
      stroke: isFault ? '#ef4444' : (isSel ? '#38bdf8' : '#334155'),
      'stroke-width': (isFault || isSel) ? 3 : 2
    });
    if (isFault) rect.setAttribute('class', 'fault-highlight');
    g.appendChild(rect);

    const sym = el('g', { transform: 'translate(0, -12)' });
    sym.innerHTML = getSymbol(c.type, isFault ? '#fca5a5' : '#94a3b8');
    g.appendChild(sym);

    const title = el('text', { x: 0, y: 12, 'text-anchor': 'middle', fill: isFault ? '#fca5a5' : '#f8fafc', 'font-size': 10, 'font-weight': 'bold' });
    title.textContent = c.name;
    g.appendChild(title);

    const sub = el('text', { x: 0, y: 24, 'text-anchor': 'middle', fill: isFault ? '#f87171' : '#38bdf8', 'font-size': 8.5 });
    sub.textContent = isFault ? 'CEK KOMPONEN INI' : c.sub;
    g.appendChild(sub);

    g.onpointerdown = (e) => {
      e.stopPropagation();
      if (wireMode) {
        if (!wireStart) { wireStart = { x: c.x, y: c.y }; }
        else {
          const lbl = prompt('Label garis (opsional):', '');
          block.wires.push({ x1: wireStart.x, y1: wireStart.y, x2: c.x, y2: c.y, label: lbl || '' });
          wireStart = null; saveLocal(); renderSchematic();
        }
        return;
      }
      selectComp(c.id);
      if (editMode) dragging = { id: c.id, ox: e.clientX, oy: e.clientY, sx: c.x, sy: c.y };
    };
    compsLayer.appendChild(g);
  });

  block.testPoints.forEach(tp => {
    const measured = tpOverrides[tp.id];
    const isBad = !!measured;
    const g = el('g', { transform: `translate(${tp.x}, ${tp.y})`, style: editMode ? 'cursor:move' : '' });
    g.appendChild(el('rect', { x: -42, y: -12, width: 84, height: 23, rx: 6, fill: isBad ? '#7f1d1d' : '#064e3b', stroke: isBad ? '#f87171' : '#34d399' }));
    const txt = el('text', { x: 0, y: 3, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': 9.5, 'font-weight': 'bold' });
    txt.textContent = `${tp.id}: ${isBad ? measured : tp.normal}`;
    g.appendChild(txt);
    g.onpointerdown = (e) => {
      if (!editMode) return;
      e.stopPropagation();
      dragging = { tp, ox: e.clientX, oy: e.clientY, sx: tp.x, sy: tp.y };
    };
    tpLayer.appendChild(g);
  });
}
const svgEl = document.getElementById('schematicSvg');
svgEl.onpointermove = (e) => {
  if (!dragging || !editMode) return;
  const rect = svgEl.getBoundingClientRect();
  const nx = Math.round((dragging.sx + (e.clientX - dragging.ox) * (780 / rect.width)) / 10) * 10;
  const ny = Math.round((dragging.sy + (e.clientY - dragging.oy) * (360 / rect.height)) / 10) * 10;
  if (dragging.tp) { dragging.tp.x = nx; dragging.tp.y = ny; }
  else {
    const c = BLOCKS[currentBlock].components.find(x => x.id === dragging.id);
    if (c) { c.x = nx; c.y = ny; }
  }
  renderSchematic();
};
svgEl.onpointerup = () => { if (dragging) { dragging = null; saveLocal(); } };

function toggleEditMode() {
  editMode = !editMode; wireMode = false; wireStart = null;
  document.getElementById('btnEditMode').classList.toggle('btn-active', editMode);
  document.getElementById('editToolbar').style.display = editMode ? 'flex' : 'none';
  document.getElementById('editInspector').style.display = (editMode && selectedId) ? 'block' : 'none';
  renderSchematic();
}

function toggleWireMode() {
  wireMode = !wireMode; wireStart = null;
  document.getElementById('btnWireMode').classList.toggle('btn-active', wireMode);
}

function selectComp(id) {
  selectedId = id;
  const c = BLOCKS[currentBlock].components.find(x => x.id === id);
  const panel = document.getElementById('editInspector');
  if (editMode && c) {
    panel.style.display = 'block';
    document.getElementById('edName').value = c.name;
    document.getElementById('edSub').value = c.sub;
  } else { panel.style.display = 'none'; }
  renderSchematic();
}

function updateCompEdit() {
  const c = BLOCKS[currentBlock].components.find(x => x.id === selectedId);
  if (!c) return;
  c.name = document.getElementById('edName').value;
  c.sub = document.getElementById('edSub').value;
  saveLocal(); renderSchematic();
}

function addNewComp(type) {
  const id = 'C_' + Date.now();
  BLOCKS[currentBlock].components.push({ id, name: 'Komponen Baru', sub: 'Nilai...', type, x: 380, y: 180 });
  saveLocal(); selectComp(id);
}

function addNewTP() {
  const lbl = prompt('Nama Test Point (misal TP5):', 'TP5');
  const val = prompt('Tegangan Normal (misal 15V):', '15V');
  if (lbl) { BLOCKS[currentBlock].testPoints.push({ id: lbl, normal: val || '0V', x: 380, y: 80 }); saveLocal(); renderSchematic(); }
}

function deleteSelectedComp() {
  BLOCKS[currentBlock].components = BLOCKS[currentBlock].components.filter(x => x.id !== selectedId);
  selectedId = null; document.getElementById('editInspector').style.display = 'none';
  saveLocal(); renderSchematic();
}

function clearLastWire() { BLOCKS[currentBlock].wires.pop(); saveLocal(); renderSchematic(); }

function exportJSON() {
  const blob = new Blob([JSON.stringify(BLOCKS, null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'skema-mesin-las.json'; a.click();
}

function importJSON(e) {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = (ev) => { BLOCKS = JSON.parse(ev.target.result); saveLocal(); renderSchematic(); };
  r.readAsText(f);
}

function resetToDefault() {
  if (confirm('Kembalikan skema ke setelan baku mesin las?')) {
    BLOCKS = JSON.parse(JSON.stringify(DEFAULT_BLOCKS));
    localStorage.removeItem('welder_blocks');
    faultCompIds = []; tpOverrides = {};
    document.getElementById('statusBanner').className = '';
    document.getElementById('statusBanner').innerHTML = 'Kondisi Rangkaian: NORMAL';
    renderSchematic();
  }
}

function loadWelderBlock(key) { currentBlock = key; faultCompIds = []; tpOverrides = {}; renderSchematic(); }

function runDiagnosis() {
  const target = document.getElementById('targetVolt').value;
  const measured = parseFloat(document.getElementById('measuredVolt').value);
  const resEl = document.getElementById('diagnosisResult');
  const banner = document.getElementById('statusBanner');
  faultCompIds = []; tpOverrides = {};

  if (target === '12' && measured >= 18) {
    currentBlock = 'psu'; document.getElementById('blockSelect').value = 'psu';
    faultCompIds = ['U7812', 'GND1'];
    tpOverrides = { TP3: measured + 'V !', TP4: 'PUTUS' };
    banner.className = 'danger';
    banner.innerHTML = `ANOMALI: Out IC 7812 melonjak jadi <b>${measured}V</b>!`;
    resEl.innerHTML = `
      <div class="res-box res-danger"><b>1. IC 7812 Short IN-OUT</b><br/>24V langsung tembus ke Pin 1-31 Module Unit! Lepas IC 7812 agar CA3140 & 4017 tidak jebol.</div>
      <div class="res-box res-warn"><b>2. Jalur GND (Pin 2) 7812 Putus</b><br/>Solderan kaki tengah 7812 retak membuat output mengambang naik ke 24V.</div>`;
  } else if (target === '24' && measured >= 28) {
    currentBlock = 'psu'; document.getElementById('blockSelect').value = 'psu';
    faultCompIds = ['Z9V1', 'SMPS'];
    tpOverrides = { TP2: measured + 'V !' };
    banner.className = 'danger';
    banner.innerHTML = `SMPS OVERVOLT: Jalur 24V naik ke <b>${measured}V</b>!`;
    resEl.innerHTML = `
      <div class="res-box res-danger"><b>1. Zener 9V1 / Jalur Feedback Putus</b><br/>Cek Zener 9V1, resistor 500R, dan transistor 8050 pada primer SMPS 200x25.</div>`;
  } else if (target === 'oc') {
    currentBlock = 'module'; document.getElementById('blockSelect').value = 'module';
    faultCompIds = ['SCR', 'TEMP', 'OVL'];
    tpOverrides = { TP_SCR: 'TRIGGER ON', TP_OC: '> 0.7V !' };
    banner.className = 'danger';
    banner.innerHTML = `PROTEKSI AKTIF: SCR MCR100-6 Mengunci (Lampu OC Nyala)!`;
    resEl.innerHTML = `
      <div class="res-box res-danger"><b>1. Jalur Over Load (From Source Final)</b><br/>Cek dioda bridge kecil di blok Over Load, resistor 100R/50R, atau MOSFET Final short.</div>
      <div class="res-box res-warn"><b>2. Temp Protect / SCR MCR100-6 Bocor</b><br/>Cek Termo Switch heatsink dan resistor 120R seri LED Ext/Int.</div>`;
  } else if (target === 'gate' && measured < 10) {
    currentBlock = 'driver'; document.getElementById('blockSelect').value = 'driver';
    faultCompIds = ['TP8050', 'IRF9Z', 'IRFZ'];
    tpOverrides = { TP_GDT: measured + 'V DROP' };
    banner.className = 'warn';
    banner.innerHTML = `SINYAL GATE LEMAH / HILANG (${measured}V)!`;
    resEl.innerHTML = `
      <div class="res-box res-danger"><b>1. Totem-Pole 8050 / 8550 atau R 55R Putus</b><br/>Cek keempat transistor 8050/8550 dan resistor 55 Ohm sebelum IRF9Z24/IRFZ24.</div>
      <div class="res-box res-warn"><b>2. Driver IRF9Z24 / IRFZ24 atau C 1uF Mati</b><br/>Pastikan sinyal AC simetris keluar melewati R 2R4 dan C 1uF ke Trafo GDT.</div>`;
  } else if (measured <= 1) {
    currentBlock = 'psu'; document.getElementById('blockSelect').value = 'psu';
    faultCompIds = ['SS1', 'SMPS', 'U7812'];
    tpOverrides = { TP2: '0.0V', TP3: '0.0V' };
    banner.className = 'danger';
    banner.innerHTML = `TEGANGAN HILANG (0V)!`;
    resEl.innerHTML = `
      <div class="res-box res-danger"><b>1. Resistor Startup 270K/2 (2 Buah) Putus</b><br/>Cek dua resistor 270K seri pada blok Power Supply menuju basis transistor SMPS.</div>
      <div class="res-box res-warn"><b>2. Beban Konslet di Module Unit</b><br/>Cabut suplai 12V ke Module Unit; jika 24V normal berarti ada IC short di board atas.</div>`;
  } else {
    alert('Masukkan kondisi gangguan (misal Target 12V tapi terukur 24V, atau pilih Lampu OC Nyala).');
  }
  renderSchematic();
}

renderSchematic();
