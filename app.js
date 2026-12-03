const SVG_NS = ['http:/', '/www.w3.org', '/2000/svg'].join('');
let currentBlock = 'psu12v';
let faultCompIds = [];
let tpOverrides = {};

const BLOCKS = {
  psu12v: {
    components: [
      { id: 'IN310', name: 'Elko 400V', sub: '310V DC Bus', type: 'cap', x: 75, y: 150 },
      { id: 'T1',    name: 'Trafo SMPS', sub: 'EEL25 24V', type: 'trafo', x: 215, y: 150 },
      { id: 'D1',    name: 'Dioda FR107', sub: 'Penyearah 24V', type: 'diode', x: 345, y: 110 },
      { id: 'C1',    name: 'Elko 1000uF', sub: 'Filter 24V', type: 'cap', x: 425, y: 185 },
      { id: 'U1',    name: 'IC 7812', sub: 'Regulator 12V', type: 'ic', x: 560, y: 110 },
      { id: 'FB1',   name: 'PC817+TL431', sub: 'Feedback 24V', type: 'ic', x: 315, y: 285 },
      { id: 'GND',   name: 'GND (0V)', sub: 'Kaki 2 / Ground', type: 'gnd', x: 560, y: 245 }
    ],
    wires: [
      { x1: 125, y1: 150, x2: 165, y2: 150, label: '+310V' },
      { x1: 265, y1: 130, x2: 295, y2: 110, label: 'AC HF' },
      { x1: 395, y1: 110, x2: 510, y2: 110, label: '+24V' },
      { x1: 425, y1: 110, x2: 425, y2: 157, label: '' },
      { x1: 610, y1: 110, x2: 725, y2: 110, label: 'OUT 12V' },
      { x1: 560, y1: 138, x2: 560, y2: 217, label: 'GND' },
      { x1: 475, y1: 110, x2: 475, y2: 285, label: 'Sense 24V' },
      { x1: 475, y1: 285, x2: 365, y2: 285, label: '' },
      { x1: 265, y1: 285, x2: 215, y2: 285, label: 'Opto FB' },
      { x1: 215, y1: 285, x2: 215, y2: 178, label: '' }
    ],
    testPoints: [
      { id: 'TP1', normal: '310V', x: 145, y: 105 },
      { id: 'TP2', normal: '24.0V', x: 450, y: 78 },
      { id: 'TP3', normal: '12.0V', x: 680, y: 78 },
      { id: 'TP4', normal: '0.0V', x: 615, y: 185 }
    ]
  },
  pwm3525: {
    components: [
      { id: 'VCC15', name: 'Suplai 15V', sub: 'VCC PWM', type: 'ic', x: 85, y: 140 },
      { id: 'U2',    name: 'IC SG3525', sub: 'Pin 11 & 14', type: 'ic', x: 255, y: 140 },
      { id: 'Q1',    name: 'Driver FET', sub: 'IRF9Z24 / Z24', type: 'ic', x: 445, y: 140 },
      { id: 'GDT',   name: 'Trafo GDT', sub: 'Gate IGBT', type: 'trafo', x: 630, y: 140 },
      { id: 'OC',    name: 'Proteksi OC', sub: 'Pin 10 Shutdown', type: 'diode', x: 255, y: 280 }
    ],
    wires: [
      { x1: 135, y1: 140, x2: 205, y2: 140, label: '+15V' },
      { x1: 305, y1: 140, x2: 395, y2: 140, label: 'PWM A/B' },
      { x1: 495, y1: 140, x2: 580, y2: 140, label: 'Drive' },
      { x1: 255, y1: 168, x2: 255, y2: 252, label: 'Pin 10' }
    ],
    testPoints: [
      { id: 'TP1', normal: '15.0V', x: 170, y: 108 },
      { id: 'TP2', normal: '6.8V AC', x: 350, y: 108 },
      { id: 'TP3', normal: '0.0V', x: 320, y: 225 }
    ]
  }
};
function el(tag, attrs) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const k in attrs) node.setAttribute(k, attrs[k]);
  return node;
}

function getSymbol(type, color) {
  if (type === 'cap') return `<line x1="-22" y1="0" x2="-4" y2="0" stroke="${color}" stroke-width="2"/><line x1="-4" y1="-11" x2="-4" y2="11" stroke="#34d399" stroke-width="2.5"/><line x1="4" y1="-11" x2="4" y2="11" stroke="#34d399" stroke-width="2.5"/><line x1="4" y1="0" x2="22" y2="0" stroke="${color}" stroke-width="2"/>`;
  if (type === 'diode') return `<line x1="-22" y1="0" x2="22" y2="0" stroke="${color}" stroke-width="2"/><polygon points="-7,-9 -7,9 8,0" fill="#a855f7"/><line x1="8" y1="-9" x2="8" y2="9" stroke="#e9d5ff" stroke-width="2"/>`;
  if (type === 'trafo') return `<path d="M-8,-12 Q-2,-6 -8,0 Q-2,6 -8,12 M8,-12 Q2,-6 8,0 Q2,6 8,12" fill="none" stroke="#fbbf24" stroke-width="2"/><line x1="-2" y1="-12" x2="-2" y2="12" stroke="#94a3b8" stroke-width="1.5"/><line x1="2" y1="-12" x2="2" y2="12" stroke="#94a3b8" stroke-width="1.5"/>`;
  if (type === 'gnd') return `<line x1="0" y1="-12" x2="0" y2="0" stroke="${color}" stroke-width="2"/><line x1="-14" y1="0" x2="14" y2="0" stroke="#e2e8f0" stroke-width="2"/><line x1="-8" y1="5" x2="8" y2="5" stroke="#e2e8f0" stroke-width="2"/><line x1="-3" y1="10" x2="3" y2="10" stroke="#e2e8f0" stroke-width="2"/>`;
  return `<rect x="-16" y="-10" width="32" height="20" rx="3" fill="none" stroke="#38bdf8" stroke-width="2"/><line x1="-22" y1="-4" x2="-16" y2="-4" stroke="#38bdf8" stroke-width="2"/><line x1="-22" y1="4" x2="-16" y2="4" stroke="#38bdf8" stroke-width="2"/><line x1="16" y1="0" x2="22" y2="0" stroke="#38bdf8" stroke-width="2"/>`;
}

function renderSchematic() {
  const block = BLOCKS[currentBlock];
  const wiresLayer = document.getElementById('wiresLayer');
  const compsLayer = document.getElementById('componentsLayer');
  const tpLayer = document.getElementById('tpLayer');
  wiresLayer.innerHTML = ''; compsLayer.innerHTML = ''; tpLayer.innerHTML = '';

  block.wires.forEach(w => {
    wiresLayer.appendChild(el('line', { x1: w.x1, y1: w.y1, x2: w.x2, y2: w.y2, stroke: '#38bdf8', 'stroke-width': 2.5 }));
    if (w.label) {
      const txt = el('text', { x: (w.x1 + w.x2) / 2, y: (w.y1 + w.y2) / 2 - 6, 'text-anchor': 'middle', fill: '#94a3b8', 'font-size': 10 });
      txt.textContent = w.label;
      wiresLayer.appendChild(txt);
    }
  });

  block.components.forEach(c => {
    const isFault = faultCompIds.includes(c.id);
    const g = el('g', { transform: `translate(${c.x}, ${c.y})` });

    const rect = el('rect', {
      x: -50, y: -32, width: 100, height: 64, rx: 10,
      fill: isFault ? '#450a0a' : '#0f172a',
      stroke: isFault ? '#ef4444' : '#334155',
      'stroke-width': isFault ? 3 : 2
    });
    if (isFault) rect.setAttribute('class', 'fault-highlight');
    g.appendChild(rect);

    const sym = el('g', { transform: 'translate(0, -12)' });
    sym.innerHTML = getSymbol(c.type, isFault ? '#fca5a5' : '#94a3b8');
    g.appendChild(sym);

    const title = el('text', { x: 0, y: 12, 'text-anchor': 'middle', fill: isFault ? '#fca5a5' : '#f8fafc', 'font-size': 10, 'font-weight': 'bold' });
    title.textContent = c.name;
    g.appendChild(title);

    const sub = el('text', { x: 0, y: 24, 'text-anchor': 'middle', fill: isFault ? '#f87171' : '#38bdf8', 'font-size': 9 });
    sub.textContent = isFault ? 'CEK KOMPONEN INI' : c.sub;
    g.appendChild(sub);

    compsLayer.appendChild(g);
  });

  block.testPoints.forEach(tp => {
    const measured = tpOverrides[tp.id];
    const isBad = !!measured;
    const g = el('g', { transform: `translate(${tp.x}, ${tp.y})` });
    g.appendChild(el('rect', { x: -42, y: -13, width: 84, height: 24, rx: 6, fill: isBad ? '#7f1d1d' : '#064e3b', stroke: isBad ? '#f87171' : '#34d399' }));
    const txt = el('text', { x: 0, y: 3, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': 9.5, 'font-weight': 'bold' });
    txt.textContent = `${tp.id}: ${isBad ? measured : tp.normal}`;
    g.appendChild(txt);
    tpLayer.appendChild(g);
  });
}

function runDiagnosis() {
  const target = parseFloat(document.getElementById('targetVolt').value);
  const measured = parseFloat(document.getElementById('measuredVolt').value);
  const resEl = document.getElementById('diagnosisResult');
  const banner = document.getElementById('statusBanner');
  faultCompIds = []; tpOverrides = {};
  if (isNaN(measured)) return;

  if (target === 12 && measured >= 18) {
    currentBlock = 'psu12v';
    document.getElementById('blockSelect').value = 'psu12v';
    faultCompIds = ['U1', 'GND'];
    tpOverrides = { TP3: measured + 'V !', TP4: 'PUTUS' };
    banner.className = 'danger';
    banner.innerHTML = `ANOMALI TEGANGAN TINGGI: Output 12V melonjak jadi <b>${measured}V</b>!`;
    resEl.innerHTML = `
      <div class="res-box res-danger"><b>1. IC Regulator 7812 (U1) Short IN-OUT</b><br/>Tegangan 24V langsung tembus ke kaki Output tanpa diturunkan. Lepas IC 7812 dulu agar IC PWM SG3525 aman.</div>
      <div class="res-box res-warn"><b>2. Kaki Ground (Pin 2) 7812 Putus / Retak</b><br/>Jika kaki tengah (GND) mengambang, referensi 0V hilang sehingga output naik menyamai input (24V).</div>
      <div class="res-box"><b>Urutan Cek Multitester:</b><br/>- Ukur TP4 (kaki tengah 7812) ke GND utama: harus 0.0 Ohm.<br/>- Cek mode dioda Pin 1 (IN) dan Pin 3 (OUT) 7812.</div>`;
  } else if (target === 24 && measured >= 28) {
    currentBlock = 'psu12v';
    faultCompIds = ['FB1', 'C1'];
    tpOverrides = { TP2: measured + 'V !', TP3: 'OVERVOLT' };
    banner.className = 'danger';
    banner.innerHTML = `SMPS OVER-VOLTAGE: Jalur 24V naik ke <b>${measured}V</b>!`;
    resEl.innerHTML = `
      <div class="res-box res-danger"><b>1. Optocoupler PC817 / TL431 Putus</b><br/>IC SMPS tidak menerima umpan balik 24V sehingga duty cycle terus digenjot maksimal.</div>
      <div class="res-box res-warn"><b>2. Resistor Sense ke Kaki Ref TL431 Melar</b><br/>Cek resistor pembagi tegangan pada jalur 24V menuju kaki 1 TL431.</div>`;
  } else if (measured <= 1) {
    faultCompIds = ['IN310', 'D1', 'U1'];
    tpOverrides = { TP2: '0.0V', TP3: '0.0V' };
    banner.className = 'danger';
    banner.innerHTML = `TEGANGAN HILANG (0V) pada jalur ${target}V!`;
    resEl.innerHTML = `
      <div class="res-box res-danger"><b>1. Jalur Beban Konslet (Short)</b><br/>Cek resistansi jalur ${target}V ke GND (sering IC PWM SG3525, driver FET, atau kipas 24V short).</div>
      <div class="res-box res-warn"><b>2. Resistor Startup / IC SMPS Mati</b><br/>Pastikan TP1 (310V DC) masuk ke trafo SMPS dan resistor startup tidak putus.</div>`;
  } else if (measured < target - 1.5) {
    faultCompIds = ['C1', 'D1'];
    tpOverrides = { TP2: measured + 'V DROP', TP3: measured + 'V DROP' };
    banner.className = 'warn';
    banner.innerHTML = `TEGANGAN DROP: Target ${target}V hanya terbaca <b>${measured}V</b>!`;
    resEl.innerHTML = `
      <div class="res-box res-warn"><b>1. Elko Filter 24V / 12V Kering (ESR Tinggi)</b><br/>Kapasitas elko turun sehingga tegangan langsung jatuh saat dibebani kipas atau relai.</div>
      <div class="res-box"><b>2. Beban Berlebih (Overload)</b><br/>Lepas soket kipas 24V atau suplai ke board PWM untuk cek apakah tegangan kembali normal.</div>`;
  } else {
    resetDiagnosis();
    return;
  }
  renderSchematic();
}

function resetDiagnosis() {
  faultCompIds = []; tpOverrides = {};
  const banner = document.getElementById('statusBanner');
  banner.className = '';
  banner.innerHTML = 'Kondisi Rangkaian: NORMAL';
  renderSchematic();
}

function loadWelderBlock(key) { currentBlock = key; resetDiagnosis(); }

function loadBgImage(e) {
  const file = e.target.files[0]; if (!file) return;
  const img = document.getElementById('bgSchematicImg');
  img.src = URL.createObjectURL(file);
  img.style.display = 'block';
}

renderSchematic();
