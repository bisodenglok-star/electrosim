const SVG_NS = ['http:/', '/www.w3.org', '/2000/svg'].join('');
let selectedId = 'NTC';

const SCHEMATIC = {
  nodes: [
    { id: 'AC', name: 'AC 220V', type: 'ac', x: 75, y: 165, inV: 220, outV: 220, normOut: 220,
      msgOk: 'Tegangan PLN 220V AC masuk normal.', msgBad: 'Tegangan AC input hilang atau drop di bawah 190V.' },
    { id: 'TRIG', name: 'Dioda + R18K/301', type: 'res_v', x: 165, y: 140, inV: 220, outV: 15, normOut: 15,
      msgOk: 'Penyearah & pembagi tegangan 18K/301 menyuplai 15V ke timer.', msgBad: 'R 18K / 301 putus atau dioda bocor -> rangkaian timer Soft-Start mati.' },
    { id: 'TR_C', name: 'Transistor + C401', type: 'npn', x: 265, y: 175, inV: 15, outV: 12, normOut: 12,
      msgOk: 'Timer C 401 & transistor aktif memberi bias 12V ke Gate MOSFET.', msgBad: 'C 401 short ke GND atau transistor rusak -> MOSFET bypass gagal membuka.' },
    { id: 'NTC', name: 'Termistor NTC', type: 'res_h', x: 355, y: 95, inV: 220, outV: 215, normOut: 215,
      msgOk: 'NTC menahan lonjakan arus awal saat mesin baru dinyalakan.', msgBad: 'NTC putus/meledak (tanda ada short di blok PSU/Final) atau NTC panas karena bypass gagal.' },
    { id: 'FET', name: 'MOSFET Bypass', type: 'mosfet', x: 475, y: 175, inV: 12, outV: 310, normOut: 310,
      msgOk: 'MOSFET menutup jalur bypass sehingga arus penuh mengalir ke Dioda Bridge.', msgBad: 'MOSFET bypass putus (open) -> arus terus lewat NTC sehingga NTC panas/gosong.' },
    { id: 'BRIDGE', name: 'Dioda Bridge', type: 'bridge', x: 575, y: 245, inV: 215, outV: 310, normOut: 310,
      msgOk: 'Dioda Bridge menyearahkan 220V AC menjadi +310V DC Bus.', msgBad: 'Dioda Bridge putus/short -> tidak ada +310V DC di rel utama.' },
    { id: 'ELKO', name: 'Elko Utama 400V', type: 'cap_v', x: 705, y: 165, inV: 310, outV: 310, normOut: 310,
      msgOk: 'Rel atas (+310V DC) & rel bawah (0V GND) siap menyuplai SMPS & Final.', msgBad: 'Elko utama kering/drop -> tegangan DC Bus turun di bawah 280V.' }
  ]
};
function el(tag, attrs) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  return n;
}

function drawCircuitLines(svg) {
  const lines = [
    // Rel Utama Atas (+310V DC) & Rel Bawah (0V GND)
    'M 575 45 L 770 45',
    'M 575 295 L 770 295',
    // Jalur AC 220V -> NTC -> Bridge
    'M 75 145 L 75 95 L 320 95',
    'M 390 95 L 575 95 L 575 215',
    'M 75 185 L 75 275 L 545 275',
    // Cabang Trigger 18K/301 -> Transistor + C401 -> Gate MOSFET
    'M 165 95 L 165 115',
    'M 165 165 L 165 275',
    'M 165 175 L 245 175',
    'M 265 145 L 265 95',
    'M 265 205 L 265 275',
    'M 285 175 L 445 175',
    // Jalur Drain-Source MOSFET paralel melintasi NTC
    'M 475 95 L 475 150',
    'M 475 200 L 475 245 L 545 245',
    // Output Bridge ke Rel +310V & Rel 0V
    'M 575 215 L 575 45',
    'M 575 275 L 575 295',
    // Elko Utama di antara Rel Atas & Bawah
    'M 705 45 L 705 155',
    'M 705 175 L 705 295'
  ];
  lines.forEach(d => svg.appendChild(el('path', { d, fill: 'none', stroke: '#64748b', 'stroke-width': 1.8 })));

  // Label Rel & Ground
  const tPlus = el('text', { x: 755, y: 38, fill: '#38bdf8', 'font-size': 11, 'font-weight': 'bold' });
  tPlus.textContent = '+310V DC'; svg.appendChild(tPlus);
  const tGnd = el('text', { x: 755, y: 312, fill: '#94a3b8', 'font-size': 11, 'font-weight': 'bold' });
  tGnd.textContent = '0V (GND)'; svg.appendChild(tGnd);
}

function getRealSymbol(type, col) {
  if (type === 'ac') return `<circle cx="0" cy="0" r="18" fill="#090d16" stroke="${col}" stroke-width="2"/><path d="M-8,0 Q-4,-8 0,0 T8,0" fill="none" stroke="${col}" stroke-width="2"/>`;
  if (type === 'res_h') return `<rect x="-35" y="-12" width="70" height="24" fill="#090d16"/><polyline points="-35,0 -22,0 -18,-9 -10,9 -2,-9 6,9 14,-9 22,9 26,0 35,0" fill="none" stroke="${col}" stroke-width="2.2"/>`;
  if (type === 'res_v') return `<rect x="-12" y="-25" width="24" height="50" fill="#090d16"/><polyline points="0,-25 0,-18 -8,-14 8,-7 -8,0 8,7 -8,14 0,18 0,25" fill="none" stroke="${col}" stroke-width="2"/>`;
  if (type === 'npn') return `<circle cx="0" cy="0" r="18" fill="#090d16" stroke="${col}" stroke-width="1.5"/><line x1="-6" y1="-10" x2="-6" y2="10" stroke="${col}" stroke-width="2.5"/><line x1="-18" y1="0" x2="-6" y2="0" stroke="${col}" stroke-width="2"/><line x1="-6" y1="-5" x2="8" y2="-14" stroke="${col}" stroke-width="2"/><line x1="-6" y1="5" x2="8" y2="14" stroke="${col}" stroke-width="2"/>`;
  if (type === 'mosfet') return `<circle cx="0" cy="0" r="20" fill="#090d16" stroke="${col}" stroke-width="1.5"/><line x1="-8" y1="-11" x2="-8" y2="11" stroke="${col}" stroke-width="2.5"/><line x1="-22" y1="0" x2="-8" y2="0" stroke="${col}" stroke-width="2"/><line x1="-3" y1="-11" x2="-3" y2="11" stroke="${col}" stroke-width="1.8"/><line x1="-3" y1="-8" x2="10" y2="-8" stroke="${col}" stroke-width="2"/><line x1="-3" y1="8" x2="10" y2="8" stroke="${col}" stroke-width="2"/>`;
  if (type === 'bridge') return `<polygon points="0,-26 26,0 0,26 -26,0" fill="#090d16" stroke="${col}" stroke-width="2"/><text x="0" y="4" text-anchor="middle" fill="${col}" font-size="10" font-weight="bold">~ ±</text>`;
  return `<rect x="-16" y="-10" width="32" height="20" fill="#090d16"/><line x1="-14" y1="-6" x2="14" y2="-6" stroke="#34d399" stroke-width="3"/><line x1="-14" y1="6" x2="14" y2="6" stroke="#34d399" stroke-width="3"/>`;
}

function renderSchematic() {
  const wires = document.getElementById('wiresLayer');
  const comps = document.getElementById('componentsLayer');
  wires.innerHTML = ''; comps.innerHTML = '';
  drawCircuitLines(wires);

  SCHEMATIC.nodes.forEach(n => {
    const isBad = Math.abs(n.outV - n.normOut) > Math.max(1.5, n.normOut * 0.12);
    const isSel = selectedId === n.id;
    const col = isBad ? '#ef4444' : (isSel ? '#fbbf24' : '#38bdf8');
    const g = el('g', { transform: `translate(${n.x}, ${n.y})`, style: 'cursor:pointer' });

    if (isSel || isBad) {
      g.appendChild(el('circle', { r: 28, fill: isBad ? 'rgba(239,68,68,0.18)' : 'rgba(251,191,36,0.12)', stroke: col, 'stroke-dasharray': '3 2' }));
    }

    const sym = el('g', {});
    sym.innerHTML = getRealSymbol(n.type, col);
    g.appendChild(sym);

    const lbl = el('text', { x: 0, y: -26, 'text-anchor': 'middle', fill: '#f8fafc', 'font-size': 10, 'font-weight': 'bold' });
    lbl.textContent = n.name; g.appendChild(lbl);

    const vTag = el('text', { x: 0, y: 36, 'text-anchor': 'middle', fill: isBad ? '#fca5a5' : '#34d399', 'font-size': 9.5, 'font-weight': 'bold' });
    vTag.textContent = `IN:${n.inV}V → OUT:${n.outV}V`; g.appendChild(vTag);

    g.onpointerdown = () => selectComp(n.id);
    comps.appendChild(g);
  });
}

function selectComp(id) {
  selectedId = id;
  const n = SCHEMATIC.nodes.find(x => x.id === id);
  if (!n) return;
  document.getElementById('compTitle').textContent = `⚡ ${n.name}`;
  document.getElementById('compSub').textContent = 'Simbol Skema Asli Soft-Start';
  document.getElementById('ioControls').style.display = 'block';
  document.getElementById('inMeasured').value = n.inV;
  document.getElementById('outMeasured').value = n.outV;
  document.getElementById('inNormalHint').textContent = `Baku IN: ${n.inV} V`;
  document.getElementById('outNormalHint').textContent = `Baku OUT: ${n.normOut} V`;

  const isBad = Math.abs(n.outV - n.normOut) > Math.max(1.5, n.normOut * 0.12);
  const diag = document.getElementById('diagBox');
  diag.className = isBad ? 'res-box res-danger' : 'res-box res-ok';
  diag.innerHTML = isBad ? `🚨 <b>Gangguan pada ${n.name}:</b><br/><br/>${n.msgBad}` : `✅ <b>${n.name} Normal:</b><br/><br/>${n.msgOk}`;
  renderSchematic();
}

function simulateFromComponent() {
  const n = SCHEMATIC.nodes.find(x => x.id === selectedId);
  if (!n) return;
  n.inV = parseFloat(document.getElementById('inMeasured').value) || 0;
  n.outV = parseFloat(document.getElementById('outMeasured').value) || 0;
  selectComp(n.id);
}

function resetAll() { location.reload(); }
selectComp('NTC');
