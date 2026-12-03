let currentBlock = 'psu12v';
let faultCompIds = [];
let tpOverrides = {};

const BLOCKS = {
  psu12v: {
    title: 'Blok Auxiliary PSU 24V → Regulator 12V (Suplai PWM & Kipas)',
    components: [
      { id: 'IN310', name: 'Elko 400V (DC Bus)', type: 'cap', val: '310V DC', x: 70, y: 150 },
      { id: 'T1',    name: 'Trafo SMPS EEL25', type: 'trafo', val: '24V Out', x: 210, y: 150 },
      { id: 'D1',    name: 'Dioda Fast FR107', type: 'diode', val: '24V Rect', x: 330, y: 110 },
      { id: 'C1',    name: 'Elko Filter 24V', type: 'cap', val: '1000µF/35V', x: 410, y: 165 },
      { id: 'U1',    name: 'IC Regulator 7812', type: 'ic', val: 'IN:24V OUT:12V', x: 540, y: 110 },
      { id: 'FB1',   name: 'Opto PC817 + TL431', type: 'ic', val: 'Feedback 24V', x: 310, y: 280 },
      { id: 'GND',   name: 'Jalur Ground (0V)', type: 'gnd', val: 'Common GND', x: 540, y: 240 }
    ],
    wires: [
      { from:, to:, label: '+310V' },
      { from:, to:, label: 'AC HF' },
      { from:, to:, label: '+24V' },
      { from:, to:, label: '' },
      { from:, to:, label: 'OUT 12V' },
      { from:, to:, label: 'PIN GND' },
      { from:, to:, label: 'Sense 24V' },
      { from:, to:, label: '' },
      { from:, to:, label: 'PWM Control' },
      { from:, to:, label: '' }
    ],
    testPoints: [
      { id: 'TP1', label: 'TP1 (DC Bus)', normal: '310V', x: 135, y: 105 },
      { id: 'TP2', label: 'TP2 (Jalur 24V)', normal: '24.0V', x: 435, y: 85 },
      { id: 'TP3', label: 'TP3 (Output PWM)', normal: '12.0V', x: 665, y: 85 },
      { id: 'TP4', label: 'TP4 (Kaki GND 7812)', normal: '0.0V', x: 585, y: 185 }
    ]
  },
  pwm3525: {
    title: 'Blok PWM SG3525 & Driver Trafo GDT (15V)',
    components: [
      { id: 'VCC15', name: 'Suplai VCC 15V', type: 'ic', val: '15V DC', x: 80, y: 140 },
      { id: 'U2',    name: 'IC PWM SG3525', type: 'ic', val: 'Pin 11 & 14 Out', x: 250, y: 140 },
      { id: 'Q1',    name: 'Driver IRF9Z24/Z24', type: 'ic', val: 'Totem Pole', x: 440, y: 140 },
      { id: 'GDT',   name: 'Trafo Driver GDT', type: 'trafo', val: 'Gate IGBT', x: 620, y: 140 },
      { id: 'OC',    name: 'Proteksi OC (Pin 10)', type: 'diode', val: 'Shutdown < 0.7V', x: 250, y: 280 }
    ],
    wires: [
      { from:, to:, label: '+15V' },
      { from:, to:, label: 'PWM A/B' },
      { from:, to:, label: 'Drive' },
      { from:, to:, label: 'Pin 10 SD' }
    ],
    testPoints: [
      { id: 'TP1', label: 'TP1 (Pin 15 VCC)', normal: '15.0V', x: 160, y: 115 },
      { id: 'TP2', label: 'TP2 (Out 11/14)', normal: '6.8V AC/DC', x: 345, y: 115 },
      { id: 'TP3', label: 'TP3 (Pin 10 OC)', normal: '0.0V (Normal)', x: 310, y: 230 }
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
    line.setAttribute('x1', w.from[0]); line.setAttribute('y1', w.from[1]);
    line.setAttribute('x2', w.to[0]); line.setAttribute('y2', w.to[1]);
    line.setAttribute('stroke', '#38bdf8'); line.setAttribute('stroke-width', '2.5');
    wiresLayer.appendChild(line);

    if (w.label) {
      const txt = document.createElementNS('http://w3.org', 'text');
      txt.setAttribute('x', (w.from[0] + w.to[0]) / 2);
      txt.setAttribute('y', (w.from[1] + w.to[1]) / 2 - 6);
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
    sub.setAttribute('font-size', '9.5'); sub.textContent = isFault ? '⚠️ CEK KOMPONEN INI' : c.val;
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

  // KASUS 1: Target 12V tapi terukur melonjak ke ~24V (atau > 15V)
  if (target === 12 && measured >= 18) {
    currentBlock = 'psu12v';
    document.getElementById('blockSelect').value = 'psu12v';
    faultCompIds = ['U1', 'GND'];
    tpOverrides = { TP3: measured + 'V ⚠️', TP4: 'PUTUS / FLOATING' };
    banner.className = 'absolute top-3 left-3 bg-rose-950/95 border border-rose-500 text-rose-200 text-xs px-3 py-1.5 rounded-lg z-10';
    banner.innerHTML = `🚨 ANOMALI TEGANGAN TINGGI: Output 12V melonjak jadi <b>${measured}V</b>!`;

    resEl.innerHTML = `
      <div class="p-2.5 rounded-lg bg-rose-950/60 border border-rose-500/60 text-rose-200">
        <b>1. IC Regulator 7812 (U1) Short IN-OUT</b><br/>
        <span class="text-[11px] text-slate-300">Tegangan input 24V langsung tembus ke kaki Output tanpa diturunkan. Wajib lepas IC 7812 sebelum menyalakan mesin agar IC PWM SG3525 tidak ikut jebol!</span>
      </div>
      <div class="p-2.5 rounded-lg bg-amber-950/50 border border-amber-500/50 text-amber-200">
        <b>2. Kaki Ground (Pin 2) 7812 Putus / Retak Solderan</b><br/>
        <span class="text-[11px] text-slate-300">Jika kaki tengah (GND) IC 7812 mengambang (tidak terhubung ke 0V), tegangan referensi hilang dan output otomatis naik menyamai input (24V).</span>
      </div>
      <div class="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300">
        <b>Urutan Cek Multitester:</b><br/>
        • Ukur <b>TP4 (Kaki tengah 7812)</b> ke GND utama: harus <b>0.0 Ohm</b>.<br/>
        • Cek mode dioda antara <b>Pin 1 (IN) dan Pin 3 (OUT)</b> 7812: jika bunyi buzzer/0Ω berarti IC short.
      </div>`;
  }
  // KASUS 2: Target 24V melonjak tinggi (> 28V)
  else if (target === 24 && measured >= 28) {
    currentBlock = 'psu12v';
    faultCompIds = ['FB1', 'C1'];
    tpOverrides = { TP2: measured + 'V ⚠️', TP3: 'BAHAYA OVERVOLT' };
    banner.className = 'absolute top-3 left-3 bg-rose-950/95 border border-rose-500 text-rose-200 text-xs px-3 py-1.5 rounded-lg z-10';
    banner.innerHTML = `🚨 SMPS OVER-VOLTAGE: Jalur 24V naik ke <b>${measured}V</b>!`;

    resEl.innerHTML = `
      <div class="p-2.5 rounded-lg bg-rose-950/60 border border-rose-500/60 text-rose-200">
        <b>1. Jalur Feedback Optocoupler PC817 / TL431 Putus</b><br/>
        <span class="text-[11px] text-slate-300">IC PWM SMPS tidak menerima laporan bahwa tegangan sudah mencapai 24V, sehingga duty cycle terus digenjot maksimal.</span>
      </div>
      <div class="p-2.5 rounded-lg bg-amber-950/50 border border-amber-500/50 text-amber-200">
        <b>2. Resistor Pembagi Tegangan ke Kaki Ref TL431 Melar/Putus</b><br/>
        <span class="text-[11px] text-slate-300">Cek resistor SMD/gelang pada jalur sense 24V menuju kaki 1 TL431.</span>
      </div>`;
  }
  // KASUS 3: Tegangan 0V / Mati Total
  else if (measured <= 1) {
    faultCompIds = ['IN310', 'D1', 'U1'];
    tpOverrides = { TP2: '0.0V', TP3: '0.0V' };
    banner.className = 'absolute top-3 left-3 bg-rose-950/95 border border-rose-500 text-rose-200 text-xs px-3 py-1.5 rounded-lg z-10';
    banner.innerHTML = `🚨 TEGANGAN HILANG (0V) pada jalur ${target}V!`;

    resEl.innerHTML = `
      <div class="p-2.5 rounded-lg bg-rose-950/60 border border-rose-500/60 text-rose-200">
        <b>1. Beban Konslet (Short Circuit)</b><br/>
        <span class="text-[11px] text-slate-300">Cek resistansi jalur ${target}V ke GND. Sering disebabkan IC PWM SG3525, transistor driver, atau kipas 24V yang short.</span>
      </div>
      <div class="p-2.5 rounded-lg bg-amber-950/50 border border-amber-500/50 text-amber-200">
        <b>2. Resistor Startup / IC SMPS (UC3843 / TOP224 / TNY) Mati</b><br/>
        <span class="text-[11px] text-slate-300">Pastikan <b>TP1 (310V DC)</b> masuk ke trafo SMPS dan resistor startup tidak putus.</span>
      </div>`;
  }
  // KASUS 4: Tegangan Drop (lebih rendah dari target)
  else if (measured < target - 1.5) {
    faultCompIds = ['C1', 'D1'];
    tpOverrides = { TP2: measured + 'V (DROP)', TP3: measured + 'V (DROP)' };
    banner.className = 'absolute top-3 left-3 bg-amber-950/95 border border-amber-500 text-amber-200 text-xs px-3 py-1.5 rounded-lg z-10';
    banner.innerHTML = `⚠️ TEGANGAN DROP: Target ${target}V hanya terbaca <b>${measured}V</b>!`;

    resEl.innerHTML = `
      <div class="p-2.5 rounded-lg bg-amber-950/60 border border-amber-500/60 text-amber-200">
        <b>1. Elko Filter 24V / 12V Kering (ESR Tinggi)</b><br/>
        <span class="text-[11px] text-slate-300">Kapasitor filter kehilangan kapasitas sehingga tegangan langsung jatuh saat dibebani kipas atau relai.</span>
      </div>
      <div class="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300">
        <b>2. Beban Berlebih (Overload) pada Jalur Output</b><br/>
        <span class="text-[11px]">Coba lepas soket kipas 24V atau suplai ke board PWM untuk melihat apakah tegangan kembali naik ke ${target}V.</span>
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
  banner.innerHTML = '✅ Kondisi Rangkaian: NORMAL';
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
