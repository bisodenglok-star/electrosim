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
