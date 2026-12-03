let currentBlock = 'psu12v';
let faultCompIds = [];
let tpOverrides = {};

const BLOCKS = {
  psu12v: {
    title: 'Blok Auxiliary PSU 24V -> Regulator 12V',
    components: [
      { id: 'IN310', name: 'Elko 400V (DC Bus)', val: '310V DC', x: 70, y: 150 },
      { id: 'T1',    name: 'Trafo SMPS EEL25', val: '24V Out', x: 210, y: 150 },
      { id: 'D1',    name: 'Dioda Fast FR107', val: '24V Rect', x: 330, y: 110 },
      { id: 'C1',    name: 'Elko Filter 24V', val: '1000uF/35V', x: 410, y: 165 },
      { id: 'U1',    name: 'IC Regulator 7812', val: 'IN:24V OUT:12V', x: 540, y: 110 },
      { id: 'FB1',   name: 'Opto PC817 + TL431', val: 'Feedback 24V', x: 310, y: 280 },
      { id: 'GND',   name: 'Jalur Ground (0V)', val: 'Common GND', x: 540, y: 240 }
    ],
    wires: [
      { x1: 122, y1: 150, x2: 158, y2: 150, label: '+310V' },
      { x1: 262, y1: 130, x2: 278, y2: 110, label: 'AC HF' },
      { x1: 382, y1: 110, x2: 488, y2: 110, label: '+24V' },
      { x1: 410, y1: 110, x2: 410, y2: 137, label: '' },
      { x1: 592, y1: 110, x2: 710, y2: 110, label: 'OUT 12V' },
      { x1: 540, y1: 138, x2: 540, y2: 212, label: 'PIN GND' },
      { x1: 455, y1: 110, x2: 455, y2: 280, label: 'Sense 24V' },
      { x1: 455, y1: 280, x2: 362, y2: 280, label: '' },
      { x1: 258, y1: 280, x2: 210, y2: 280, label: 'Feedback' },
      { x1: 210, y1: 280, x2: 210, y2: 178, label: '' }
    ],
    testPoints: [
      { id: 'TP1', normal: '310V', x: 135, y: 105 },
      { id: 'TP2', normal: '24.0V', x: 435, y: 85 },
      { id: 'TP3', normal: '12.0V', x: 665, y: 85 },
      { id: 'TP4', normal: '0.0V', x: 585, y: 185 }
    ]
  },
  pwm3525: {
    title: 'Blok PWM SG3525 & Driver Trafo GDT (15V)',
    components: [
      { id: 'VCC15', name: 'Suplai VCC 15V', val: '15V DC', x: 80, y: 140 },
      { id: 'U2',    name: 'IC PWM SG3525', val: 'Pin 11 & 14 Out', x: 250, y: 140 },
      { id: 'Q1',    name: 'Driver IRF9Z24/Z24', val: 'Totem Pole', x: 440, y: 140 },
      { id: 'GDT',   name: 'Trafo Driver GDT', val: 'Gate IGBT', x: 620, y: 140 },
      { id: 'OC',    name: 'Proteksi OC (Pin 10)', val: 'Shutdown > 0.7V', x: 250, y: 280 }
    ],
    wires: [
      { x1: 132, y1: 140, x2: 198, y2: 140, label: '+15V' },
      { x1: 302, y1: 140, x2: 388, y2: 140, label: 'PWM A/B' },
      { x1: 492, y1: 140, x2: 568, y2: 140, label: 'Drive' },
      { x1: 250, y1: 168, x2: 250, y2: 252, label: 'Pin 10 SD' }
    ],
    testPoints: [
      { id: 'TP1', normal: '15.0V', x: 160, y: 115 },
      { id: 'TP2', normal: '6.8V AC', x: 345, y: 115 },
      { id: 'TP3', normal: '0.0V', x: 310, y: 230 }
    ]
  }
};
function renderSchematic() {
  const block = BLOCKS[currentBlock];
  const wiresLayer = document.getElementById('wiresLayer');
  const compsLayer = document.getElementById('componentsLayer');
  const tpLayer = document.getElementById('tpLayer');
  wiresLayer.innerHTML = ''; compsLayer.innerHTML = ''; tpLayer.innerHTML = '';

  block.wires.forEach(w => {
    const line = document.createElementNS('http://w3.org', 'line');
    line.setAttribute('x1', w.x1); line.setAttribute('y1', w.y1);
    line.setAttribute('x2', w.x2); line.setAttribute('y2', w.y2);
    line.setAttribute('stroke', '#38bdf8'); line.setAttribute('stroke-width', '2.5');
    wiresLayer.appendChild(line);

    if (w.label) {
      const txt = document.createElementNS('http://w3.org', 'text');
      txt.setAttribute('x', (w.x1 + w.x2) / 2);
      txt.setAttribute('y', (w.y1 + w.y2) / 2 - 6);
      txt.setAttribute('text-anchor', 'middle'); txt.setAttribute('fill', '#94a3b8');
      txt.setAttribute('font-size', '10'); txt.textContent = w.label;
      wiresLayer.appendChild(txt);
    }
  });

  block.components.forEach(c => {
    const isFault = faultCompIds.includes(c.id);
    const g = document.createElementNS('http://w3.org', 'g');
    g.setAttribute('transform', `translate(${c.x}, ${c.y})`);

    const rect = document.createElementNS('http://w3.org', 'rect');
    rect.setAttribute('x', '-52'); rect.setAttribute('y', '-28');
    rect.setAttribute('width', '104'); rect.setAttribute('height', '56');
    rect.setAttribute('rx', '10');
    rect.setAttribute('fill', isFault ? '#450a0a' : '#0f172a');
    rect.setAttribute('stroke', isFault ? '#ef4444' : '#334155');
    rect.setAttribute('stroke-width', isFault ? '3' : '2');
    if (isFault) rect.setAttribute('class', 'fault-highlight');
    g.appendChild(rect);

    const title = document.createElementNS('http://w3.org', 'text');
    title.setAttribute('x', '0'); title.setAttribute('y', '-6');
    title.setAttribute('text-anchor', 'middle'); title.setAttribute('fill', isFault ? '#fca5a5' : '#f8fafc');
    title.setAttribute('font-size', '10'); title.setAttribute('font-weight', 'bold');
    title.textContent = c.name;
    g.appendChild(title);

    const sub = document.createElementNS('http://w3.org', 'text');
    sub.setAttribute('x', '0'); sub.setAttribute('y', '12');
    sub.setAttribute('text-anchor', 'middle'); sub.setAttribute('fill', isFault ? '#f87171' : '#38bdf8');
    sub.setAttribute('font-size', '9.5'); sub.textContent = isFault ? 'CEK KOMPONEN INI' : c.val;
    g.appendChild(sub);

    compsLayer.appendChild(g);
  });

  block.testPoints.forEach(tp => {
    const measured = tpOverrides[tp.id];
    const isBad = !!measured;
    const g = document.createElementNS('http://w3.org', 'g');
    g.setAttribute('transform', `translate(${tp.x}, ${tp.y})`);

    const badge = document.createElementNS('http://w3.org', 'rect');
    badge.setAttribute('x', '-44'); badge.setAttribute('y', '-14');
    badge.setAttribute('width', '88'); badge.setAttribute('height', '26');
    badge.setAttribute('rx', '6');
    badge.setAttribute('fill', isBad ? '#7f1d1d' : '#064e3b');
    badge.setAttribute('stroke', isBad ? '#f87171' : '#34d399');
    g.appendChild(badge);

    const txt = document.createElementNS('http://w3.org', 'text');
    txt.setAttribute('x', '0'); txt.setAttribute('y', '3');
    txt.setAttribute('text-anchor', 'middle'); txt.setAttribute('fill', '#ffffff');
    txt.setAttribute('font-size', '10'); txt.setAttribute('font-weight', 'bold');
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

  faultCompIds = [];
  tpOverrides = {};
  if (isNaN(measured)) return;

  if (target === 12 && measured >= 18) {
    currentBlock = 'psu12v';
    document.getElementById('blockSelect').value = 'psu12v';
    faultCompIds = ['U1', 'GND'];
    tpOverrides = { TP3: measured + 'V !', TP4: 'PUTUS' };
    banner.className = 'absolute top-3 left-3 bg-rose-950/95 border border-rose-500 text-rose-200 text-xs px-3 py-1.5 rounded-lg z-10';
    banner.innerHTML = `ANOMALI TEGANGAN TINGGI: Output 12V melonjak jadi <b>${measured}V</b>!`;
    resEl.innerHTML = `
      <div class="p-2.5 rounded-lg bg-rose-950/60 border border-rose-500/60 text-rose-200">
        <b>1. IC Regulator 7812 (U1) Short IN-OUT</b><br/>
        <span class="text-[11px] text-slate-300">Tegangan 24V tembus langsung ke Output. Lepas IC 7812 sebelum menyalakan mesin agar IC PWM tidak ikut rusak.</span>
      </div>
      <div class="p-2.5 rounded-lg bg-amber-950/50 border border-amber-500/50 text-amber-200">
        <b>2. Kaki Ground (Pin 2) 7812 Putus / Retak</b><br/>
        <span class="text-[11px] text-slate-300">Kaki tengah (GND) mengambang membuat tegangan referensi hilang sehingga output naik menyamai input (24V).</span>
      </div>
      <div class="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300">
        <b>Urutan Cek Multitester:</b><br/>
        - Ukur <b>TP4 (Kaki tengah 7812)</b> ke GND utama: harus 0.0 Ohm.<br/>
        - Cek mode dioda Pin 1 (IN) dan Pin 3 (OUT) 7812: jika bunyi buzzer berarti short.
      </div>`;
  } else if (target === 24 && measured >= 28) {
    currentBlock = 'psu12v';
    faultCompIds = ['FB1', 'C1'];
    tpOverrides = { TP2: measured + 'V !', TP3: 'OVERVOLT' };
    banner.className = 'absolute top-3 left-3 bg-rose-950/95 border border-rose-500 text-rose-200 text-xs px-3 py-1.5 rounded-lg z-10';
    banner.innerHTML = `SMPS OVER-VOLTAGE: Jalur 24V naik ke <b>${measured}V</b>!`;
    resEl.innerHTML = `
      <div class="p-2.5 rounded-lg bg-rose-950/60 border border-rose-500/60 text-rose-200">
        <b>1. Feedback Optocoupler PC817 / TL431 Putus</b><br/>
        <span class="text-[11px] text-slate-300">IC SMPS tidak menerima laporan tegangan 24V sehingga duty cycle terus digenjot maksimal.</span>
      </div>
      <div class="p-2.5 rounded-lg bg-amber-950/50 border border-amber-500/50 text-amber-200">
        <b>2. Resistor Pembagi ke Kaki Ref TL431 Melar</b><br/>
        <span class="text-[11px] text-slate-300">Cek resistor SMD pada jalur sense 24V menuju kaki 1 TL431.</span>
      </div>`;
  } else if (measured <= 1) {
    faultCompIds = ['IN310', 'D1', 'U1'];
    tpOverrides = { TP2: '0.0V', TP3: '0.0V' };
    banner.className = 'absolute top-3 left-3 bg-rose-950/95 border border-rose-500 text-rose-200 text-xs px-3 py-1.5 rounded-lg z-10';
    banner.innerHTML = `TEGANGAN HILANG (0V) pada jalur ${target}V!`;
    resEl.innerHTML = `
      <div class="p-2.5 rounded-lg bg-rose-950/60 border border-rose-500/60 text-rose-200">
        <b>1. Beban Konslet (Short Circuit)</b><br/>
        <span class="text-[11px] text-slate-300">Cek resistansi jalur ${target}V ke GND. Sering disebabkan IC PWM SG3525, driver, atau kipas 24V yang short.</span>
      </div>
      <div class="p-2.5 rounded-lg bg-amber-950/50 border border-amber-500/50 text-amber-200">
        <b>2. Resistor Startup / IC SMPS Mati</b><br/>
        <span class="text-[11px] text-slate-300">Pastikan TP1 (310V DC) masuk ke trafo SMPS dan resistor startup tidak putus.</span>
      </div>`;
  } else if (measured < target - 1.5) {
    faultCompIds = ['C1', 'D1'];
    tpOverrides = { TP2: measured + 'V DROP', TP3: measured + 'V DROP' };
    banner.className = 'absolute top-3 left-3 bg-amber-950/95 border border-amber-500 text-amber-200 text-xs px-3 py-1.5 rounded-lg z-10';
    banner.innerHTML = `TEGANGAN DROP: Target ${target}V hanya terbaca <b>${measured}V</b>!`;
    resEl.innerHTML = `
      <div class="p-2.5 rounded-lg bg-amber-950/60 border border-amber-500/60 text-amber-200">
        <b>1. Elko Filter 24V / 12V Kering (ESR Tinggi)</b><br/>
        <span class="text-[11px] text-slate-300">Kapasitor filter kehilangan kapasitas sehingga tegangan jatuh saat dibebani kipas atau relai.</span>
      </div>
      <div class="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300">
        <b>2. Beban Berlebih (Overload)</b><br/>
        <span class="text-[11px]">Lepas soket kipas 24V atau suplai ke board PWM untuk melihat apakah tegangan kembali naik ke ${target}V.</span>
      </div>`;
  } else {
    resetDiagnosis();
    return;
  }

  renderSchematic();
}

function resetDiagnosis() {
  faultCompIds = [];
  tpOverrides = {};
  const banner = document.getElementById('statusBanner');
  banner.className = 'absolute top-3 left-3 bg-emerald-950/90 border border-emerald-500/50 text-emerald-300 text-xs px-3 py-1.5 rounded-lg z-10';
  banner.innerHTML = 'Kondisi Rangkaian: NORMAL';
  renderSchematic();
}

function loadWelderBlock(key) {
  currentBlock = key;
  resetDiagnosis();
}

function loadBgImage(e) {
  const file = e.target.files[0];
  if (!file) return;
  const img = document.getElementById('bgSchematicImg');
  img.src = URL.createObjectURL(file);
  img.classList.remove('hidden');
}

renderSchematic();
