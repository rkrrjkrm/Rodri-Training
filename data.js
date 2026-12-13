/* ============================================================
   DATOS DEL PLAN — máquinas, rutinas, running y nutrición
   ============================================================ */

// Catálogo de máquinas de tu Fitness Park
const BRANDS = {
  PS: { name: 'Technogym Pure Strength', short: 'Pure Strength', tag: 'Discos' },
  S9: { name: 'Technogym Selection 900', short: 'Selection 900', tag: 'Placas' },
  HS: { name: 'Hammer Strength', short: 'Hammer Strength', tag: 'Discos' },
};

const M = (brand, name) => ({ brand, name });

/* ---------- FUERZA ----------
   Cada ejercicio tiene varias OPCIONES de máquina:
   si una está ocupada, cambias a la siguiente sin perder el registro. */
const SESSIONS = {
  A: {
    id: 'A', type: 'gym', code: 'FUERZA A', title: 'Empuje',
    subtitle: 'Pecho · Hombro · Tríceps', duration: 60, color: '#EA475C',
    focus: ['Pecho', 'Hombro', 'Tríceps'],
    warmup: '5’ bici o elíptica + 2 series de aproximación ligeras en la primera máquina.',
    exercises: [
      { id: 'a1', name: 'Press de pecho horizontal', muscle: 'Pecho', sets: 4, reps: '6-8', rest: 150, rir: '1-2',
        tip: 'Escápulas juntas y abajo. Baja controlado 2″, empuja explosivo.',
        options: [M('HS', 'Iso-Lateral Horizontal Press'), M('PS', 'Chest Press'), M('S9', 'Chest Press')] },
      { id: 'a2', name: 'Press inclinado', muscle: 'Pecho superior', sets: 3, reps: '8-10', rest: 120, rir: '1-2',
        tip: 'Codos a 45º del torso. Piensa en llevar el pecho hacia las manos.',
        options: [M('PS', 'Incline Chest Press'), M('PS', 'Wide Chest Press')] },
      { id: 'a3', name: 'Aperturas', muscle: 'Pecho', sets: 3, reps: '12-15', rest: 90, rir: '0-1',
        tip: 'Codos ligeramente flexionados y fijos. Aprieta 1″ arriba.',
        options: [M('S9', 'Pectoral'), M('S9', 'Multi Flight (cruce de poleas)')] },
      { id: 'a4', name: 'Press de hombro', muscle: 'Hombro', sets: 3, reps: '8-10', rest: 120, rir: '1-2',
        tip: 'Espalda pegada al respaldo, no arquees la zona lumbar.',
        options: [M('HS', 'Iso-Lateral Shoulder Press'), M('PS', 'Shoulder Press'), M('S9', 'Shoulder Press')] },
      { id: 'a5', name: 'Elevaciones laterales', muscle: 'Hombro lateral', sets: 3, reps: '12-15', rest: 60, rir: '0-1',
        tip: 'Sube con el codo, no con la mano. Sin impulso.',
        options: [M('HS', 'Iso-Lateral Lateral Raise'), M('S9', 'Delts Machine'), M('S9', 'Multi Flight (polea baja)')] },
      { id: 'a6', name: 'Fondos / extensión de tríceps', muscle: 'Tríceps', sets: 3, reps: '10-12', rest: 60, rir: '0-1',
        tip: 'Codos cerrados y bloquea arriba.',
        options: [M('PS', 'Seated Dip'), M('S9', 'Arm Extension'), M('S9', 'Multi Flight (polea alta, cuerda)')] },
    ],
  },
  B: {
    id: 'B', type: 'gym', code: 'FUERZA B', title: 'Pierna',
    subtitle: 'Cuádriceps · Glúteo · Femoral', duration: 65, color: '#EA475C',
    focus: ['Cuádriceps', 'Glúteo', 'Femoral'],
    warmup: '5’ bici + movilidad de cadera y tobillo + 2 series ligeras de hack.',
    exercises: [
      { id: 'b1', name: 'Sentadilla en máquina', muscle: 'Cuádriceps', sets: 4, reps: '6-8', rest: 150, rir: '1-2',
        tip: 'Baja hasta que el muslo pase la paralela, rodillas en línea con los pies.',
        options: [M('PS', 'Hack Squat'), M('HS', 'V-Squat')] },
      { id: 'b2', name: 'Prensa de piernas', muscle: 'Cuádriceps', sets: 3, reps: '10-12', rest: 120, rir: '1-2',
        tip: 'No despegues la pelvis del asiento. No bloquees rodillas.',
        options: [M('PS', 'Linear Leg Press'), M('HS', 'Linear Leg Press'), M('PS', 'Leg Press'), M('S9', 'Leg Press')] },
      { id: 'b3', name: 'Hip thrust', muscle: 'Glúteo', sets: 3, reps: '8-10', rest: 120, rir: '1-2',
        tip: 'Barbilla al pecho, pausa 1″ arriba apretando glúteo.',
        options: [M('PS', 'Hip Thrust'), M('PS', 'Rear Kick')] },
      { id: 'b4', name: 'Extensión de cuádriceps', muscle: 'Cuádriceps', sets: 3, reps: '12-15', rest: 90, rir: '0-1',
        tip: 'Aguanta 1″ arriba, baja en 3″.',
        options: [M('HS', 'Iso-Lateral Leg Extension'), M('PS', 'Leg Extension'), M('S9', 'Leg Extension')] },
      { id: 'b5', name: 'Curl femoral', muscle: 'Femoral', sets: 3, reps: '10-12', rest: 90, rir: '0-1',
        tip: 'Cadera pegada al banco, controla la bajada.',
        options: [M('S9', 'Prone Leg Curl'), M('HS', 'Iso-Lateral Leg Curl'), M('S9', 'Leg Curl'), M('PS', 'Standing Leg Curl')] },
      { id: 'b6', name: 'Abductor / Aductor', muscle: 'Cadera', sets: 2, reps: '15', rest: 60, rir: '1',
        tip: 'Movimiento controlado, sin rebotes.',
        options: [M('PS', 'Standing Abductor'), M('S9', 'Abductor'), M('S9', 'Adductor')] },
      { id: 'b7', name: 'Gemelo', muscle: 'Gemelo', sets: 4, reps: '12-15', rest: 60, rir: '0-1',
        tip: 'Estira abajo 2″, sube a tope de puntillas.',
        options: [M('PS', 'Seated Calf'), M('PS', 'Calf')] },
    ],
  },
  C: {
    id: 'C', type: 'gym', code: 'FUERZA C', title: 'Tirón',
    subtitle: 'Espalda · Bíceps · Deltoide posterior', duration: 60, color: '#EA475C',
    focus: ['Espalda', 'Bíceps', 'Hombro post.'],
    warmup: '5’ remo o elíptica + 2 series ligeras de jalón.',
    exercises: [
      { id: 'c1', name: 'Jalón amplio', muscle: 'Dorsal', sets: 4, reps: '8-10', rest: 120, rir: '1-2',
        tip: 'Lleva los codos hacia los bolsillos, pecho arriba.',
        options: [M('HS', 'Iso-Lateral Wide Pulldown'), M('PS', 'Pulldown'), M('S9', 'Lat Machine')] },
      { id: 'c2', name: 'Remo con pecho apoyado', muscle: 'Espalda media', sets: 4, reps: '8-10', rest: 120, rir: '1-2',
        tip: 'Pecho pegado al apoyo, junta escápulas al final.',
        options: [M('PS', 'Row'), M('S9', 'Upper Back'), M('PS', 'Low Row')] },
      { id: 'c3', name: 'Jalón frontal / neutro', muscle: 'Dorsal', sets: 3, reps: '10-12', rest: 90, rir: '1',
        tip: 'Rango completo: estira arriba, aprieta abajo.',
        options: [M('HS', 'Iso-Lateral Front Lat Pulldown'), M('S9', 'Vertical Traction'), M('S9', 'Pulldown')] },
      { id: 'c4', name: 'Remo bajo', muscle: 'Espalda', sets: 3, reps: '10-12', rest: 90, rir: '1',
        tip: 'Torso quieto, tira con los codos.',
        options: [M('S9', 'Low Row'), M('S9', 'Pulley'), M('PS', 'Low Row')] },
      { id: 'c5', name: 'Pullover', muscle: 'Dorsal', sets: 3, reps: '12', rest: 90, rir: '0-1',
        tip: 'Brazos casi rectos, siente el estiramiento del dorsal.',
        options: [M('PS', 'Pullover'), M('S9', 'Multi Flight (pullover en polea)')] },
      { id: 'c6', name: 'Curl de bíceps', muscle: 'Bíceps', sets: 3, reps: '10-12', rest: 60, rir: '0-1',
        tip: 'Codos fijos, baja en 3″.',
        options: [M('HS', 'Seated Arm Curl'), M('PS', 'Biceps'), M('S9', 'Arm Curl')] },
      { id: 'c7', name: 'Pájaros / face pull', muscle: 'Hombro posterior', sets: 3, reps: '15', rest: 60, rir: '0-1',
        tip: 'Abre los brazos sin encoger los hombros.',
        options: [M('S9', 'Reverse Fly'), M('S9', 'Multi Flight (face pull)')] },
    ],
  },
  D: {
    id: 'D', type: 'gym', code: 'FUERZA D', title: 'Torso + Brazos',
    subtitle: 'Pecho · Espalda · Hombro · Brazos', duration: 60, color: '#EA475C',
    focus: ['Torso', 'Bíceps', 'Tríceps'],
    warmup: '5’ elíptica + 1-2 series ligeras de press y jalón.',
    exercises: [
      { id: 'd1', name: 'Press de pecho amplio', muscle: 'Pecho', sets: 3, reps: '8-10', rest: 120, rir: '1-2',
        tip: 'Agarre amplio, siente el estiramiento abajo.',
        options: [M('PS', 'Wide Chest Press'), M('HS', 'Iso-Lateral Horizontal Press'), M('S9', 'Chest Press')] },
      { id: 'd2', name: 'Jalón / dominada asistida', muscle: 'Dorsal', sets: 3, reps: '8-10', rest: 120, rir: '1-2',
        tip: 'Barbilla por encima de las manos en cada repetición.',
        options: [M('S9', 'Vertical Traction'), M('HS', 'Iso-Lateral Front Lat Pulldown'), M('PS', 'Pulldown')] },
      { id: 'd3', name: 'Press inclinado', muscle: 'Pecho superior', sets: 3, reps: '10', rest: 90, rir: '1',
        tip: 'Pausa de 1″ abajo.',
        options: [M('PS', 'Incline Chest Press'), M('S9', 'Chest Press (asiento bajo)')] },
      { id: 'd4', name: 'Remo', muscle: 'Espalda', sets: 3, reps: '10', rest: 90, rir: '1',
        tip: 'Tira hacia el ombligo, junta escápulas.',
        options: [M('S9', 'Upper Back'), M('PS', 'Row'), M('PS', 'Low Row')] },
      { id: 'd5', name: 'Elevaciones laterales', muscle: 'Hombro lateral', sets: 3, reps: '15', rest: 60, rir: '0',
        tip: 'Última serie: al fallo + parciales.',
        options: [M('S9', 'Delts Machine'), M('HS', 'Iso-Lateral Lateral Raise'), M('S9', 'Multi Flight (polea baja)')] },
      { id: 'd6', name: 'Curl de bíceps', muscle: 'Bíceps', sets: 3, reps: '12', rest: 45, rir: '0',
        tip: 'Superserie con el tríceps: sin descanso entre ambos.',
        options: [M('S9', 'Arm Curl'), M('HS', 'Seated Arm Curl'), M('PS', 'Biceps')] },
      { id: 'd7', name: 'Extensión de tríceps', muscle: 'Tríceps', sets: 3, reps: '12', rest: 90, rir: '0',
        tip: 'Bloquea arriba y aprieta.',
        options: [M('S9', 'Arm Extension'), M('PS', 'Seated Dip'), M('S9', 'Multi Flight (polea alta, cuerda)')] },
    ],
  },

  /* ---------- RUNNING (al aire libre) ---------- */
  R1: {
    id: 'R1', type: 'run', code: 'RUNNING 1', title: 'Rodaje aeróbico',
    subtitle: 'Base aeróbica · ritmo cómodo', duration: 40, color: '#F3EEE6',
    focus: ['Zona 2', 'Base', 'Técnica'],
    options: [
      { name: 'Rodaje Z2', desc: 'Ritmo conversacional: deberías poder hablar. RPE 4-5.', km: '6-8 km',
        blocks: [{ l: 'Calentar', m: 5, z: 1 }, { l: 'Rodaje Z2', m: 35, z: 2 }, { l: '4 rectas 80 m', m: 3, z: 4 }, { l: 'Soltar', m: 2, z: 1 }] },
      { name: 'Progresivo', desc: 'Empiezas suave y cada bloque un poco más rápido.', km: '6-7 km',
        blocks: [{ l: 'Suave', m: 15, z: 2 }, { l: 'Medio', m: 15, z: 3 }, { l: 'Alegre', m: 5, z: 4 }, { l: 'Soltar', m: 5, z: 1 }] },
      { name: 'Fartlek 1:1', desc: '8 cambios: 1′ rápido / 1′ trote. Juega con el ritmo.', km: '5-6 km',
        blocks: [{ l: 'Calentar', m: 10, z: 2 }, { l: '8 × (1′ rápido + 1′ suave)', m: 16, z: 4 }, { l: 'Enfriar', m: 6, z: 1 }] },
    ],
  },
  R2: {
    id: 'R2', type: 'run', code: 'RUNNING 2', title: 'Calidad',
    subtitle: 'Velocidad · umbral · potencia', duration: 45, color: '#F3EEE6',
    focus: ['Series', 'Umbral', 'Cuestas'],
    options: [
      { name: 'Series 6 × 800 m', desc: 'A ritmo de 5K. Recuperación: 2′ trotando.', km: '7-8 km',
        blocks: [{ l: 'Calentar + técnica', m: 12, z: 2 }, { l: '6 × 800 m', m: 24, z: 5 }, { l: 'Enfriar', m: 8, z: 1 }] },
      { name: 'Tempo 20′', desc: 'Ritmo "cómodamente duro". RPE 7. Puedes decir frases cortas.', km: '7-8 km',
        blocks: [{ l: 'Calentar', m: 10, z: 2 }, { l: 'Tempo', m: 20, z: 4 }, { l: 'Enfriar', m: 10, z: 1 }] },
      { name: 'Cuestas 8 × 60″', desc: 'Sube fuerte, baja trotando. Busca una pendiente del 5-8 %.', km: '5-6 km',
        blocks: [{ l: 'Calentar', m: 12, z: 2 }, { l: '8 × 60″ cuesta', m: 16, z: 5 }, { l: 'Enfriar', m: 8, z: 1 }] },
    ],
  },
  REST: {
    id: 'REST', type: 'rest', code: 'DESCANSO', title: 'Recuperación',
    subtitle: 'Paseo, movilidad y dormir bien', duration: 0, color: '#A0A4AD',
    focus: ['Paseo', 'Movilidad', 'Sueño'],
  },
};

// Semana tipo: 0 = domingo … 6 = sábado
const WEEK = { 1: 'A', 2: 'R1', 3: 'B', 4: 'C', 5: 'R2', 6: 'D', 0: 'REST' };
const DAY_SHORT = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
const DAY_LONG = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const ZONE_COLORS = { 1: '#3A3D44', 2: '#6E7380', 3: '#C9B8A6', 4: '#F08A98', 5: '#EA475C' };

/* ---------- NUTRICIÓN ----------
   Valores por 100 g (o 100 ml). Las cantidades de las comidas
   se escalan automáticamente a tus calorías objetivo. */
const FOODS = {
  avena: { n: 'Copos de avena', k: 370, p: 13, c: 60, f: 7 },
  leche: { n: 'Leche semidesnatada', k: 46, p: 3.3, c: 4.8, f: 1.6, u: 'ml' },
  whey: { n: 'Proteína whey', k: 380, p: 78, c: 6, f: 5 },
  platano: { n: 'Plátano', k: 89, p: 1.1, c: 23, f: 0.3 },
  cacahuete: { n: 'Crema de cacahuete', k: 600, p: 25, c: 16, f: 50 },
  pan: { n: 'Pan integral', k: 250, p: 10, c: 42, f: 3.5 },
  huevo: { n: 'Huevos', k: 143, p: 12.6, c: 0.7, f: 9.5, unit: 60, uname: 'ud' },
  aguacate: { n: 'Aguacate', k: 160, p: 2, c: 9, f: 15 },
  pavo: { n: 'Pechuga de pavo', k: 105, p: 20, c: 2, f: 2 },
  tomate: { n: 'Tomate', k: 18, p: 0.9, c: 3.9, f: 0.2 },
  skyr: { n: 'Skyr / yogur proteico', k: 63, p: 11, c: 4, f: 0.2 },
  frutosrojos: { n: 'Frutos rojos', k: 50, p: 1, c: 11, f: 0.3 },
  nueces: { n: 'Nueces', k: 654, p: 15, c: 14, f: 65 },
  arroz: { n: 'Arroz (en crudo)', k: 360, p: 7, c: 79, f: 0.6 },
  pasta: { n: 'Pasta (en crudo)', k: 358, p: 12.5, c: 72, f: 1.5 },
  patata: { n: 'Patata', k: 77, p: 2, c: 17, f: 0.1 },
  boniato: { n: 'Boniato', k: 86, p: 1.6, c: 20, f: 0.1 },
  pollo: { n: 'Pechuga de pollo', k: 110, p: 23, c: 0, f: 1.5 },
  ternera: { n: 'Ternera picada magra', k: 135, p: 21, c: 0, f: 5 },
  salmon: { n: 'Salmón', k: 208, p: 20, c: 0, f: 13 },
  atun: { n: 'Atún al natural', k: 110, p: 25, c: 0, f: 1 },
  merluza: { n: 'Merluza', k: 80, p: 18, c: 0, f: 1 },
  garbanzos: { n: 'Garbanzos cocidos', k: 140, p: 8, c: 20, f: 2.5 },
  verduras: { n: 'Verduras variadas', k: 30, p: 2, c: 5, f: 0.3 },
  aceite: { n: 'Aceite de oliva virgen extra', k: 884, p: 0, c: 0, f: 100, u: 'ml' },
  quesofresco: { n: 'Queso fresco batido 0 %', k: 46, p: 8, c: 3.5, f: 0.2 },
  tortitas: { n: 'Tortitas de arroz', k: 387, p: 8, c: 81, f: 3 },
  manzana: { n: 'Fruta (manzana, pera…)', k: 52, p: 0.3, c: 14, f: 0.2 },
  chocolate: { n: 'Chocolate negro 85 %', k: 600, p: 10, c: 20, f: 50 },
  wrap: { n: 'Tortilla de trigo (wrap)', k: 300, p: 8, c: 50, f: 7 },
  hummus: { n: 'Hummus', k: 170, p: 8, c: 14, f: 10 },
  mozzarella: { n: 'Mozzarella light', k: 160, p: 20, c: 2, f: 8 },
  tomatefrito: { n: 'Tomate triturado', k: 30, p: 1.3, c: 5, f: 0.2 },
};

const MEALS = [
  { id: 'desayuno', name: 'Desayuno', time: '08:00', icon: '☀', options: [
    { name: 'Bowl de avena proteica', items: [['avena', 70], ['leche', 250], ['whey', 30], ['platano', 100], ['cacahuete', 15]] },
    { name: 'Tostadas con huevo y aguacate', items: [['pan', 100], ['huevo', 120], ['aguacate', 60], ['pavo', 50], ['tomate', 50], ['manzana', 150]] },
    { name: 'Skyr bowl con fruta y nueces', items: [['skyr', 300], ['avena', 50], ['frutosrojos', 100], ['nueces', 20], ['platano', 100]] },
  ]},
  { id: 'media', name: 'Media mañana', time: '11:30', icon: '◐', options: [
    { name: 'Yogur proteico + fruta', items: [['skyr', 200], ['manzana', 150], ['nueces', 15]] },
    { name: 'Bocadillo de pavo', items: [['pan', 70], ['pavo', 60], ['tomate', 50], ['aceite', 5]] },
    { name: 'Batido de proteína', items: [['leche', 300], ['whey', 30], ['platano', 60]] },
  ]},
  { id: 'comida', name: 'Comida', time: '14:30', icon: '●', options: [
    { name: 'Arroz con pollo y verduras', items: [['arroz', 100], ['pollo', 180], ['verduras', 200], ['aceite', 15]] },
    { name: 'Pasta boloñesa fit', items: [['pasta', 100], ['ternera', 150], ['tomatefrito', 150], ['aceite', 10], ['mozzarella', 30]] },
    { name: 'Bowl de garbanzos y atún', items: [['garbanzos', 250], ['atun', 120], ['verduras', 150], ['aceite', 15], ['pan', 40]] },
  ]},
  { id: 'merienda', name: 'Pre / post entreno', time: '18:00', icon: '⚡', options: [
    { name: 'Tortitas + crema de cacahuete', items: [['tortitas', 30], ['cacahuete', 20], ['platano', 100], ['quesofresco', 150]] },
    { name: 'Wrap de pavo y hummus', items: [['wrap', 60], ['pavo', 80], ['hummus', 30], ['tomate', 50]] },
    { name: 'Skyr con chocolate', items: [['skyr', 250], ['chocolate', 15], ['frutosrojos', 100]] },
  ]},
  { id: 'cena', name: 'Cena', time: '21:30', icon: '☾', options: [
    { name: 'Salmón con patata asada', items: [['salmon', 150], ['patata', 250], ['verduras', 200], ['aceite', 10]] },
    { name: 'Tortilla francesa + boniato', items: [['huevo', 180], ['boniato', 200], ['verduras', 150], ['pan', 40], ['aceite', 5]] },
    { name: 'Merluza con arroz y aguacate', items: [['merluza', 200], ['arroz', 70], ['verduras', 200], ['aceite', 10], ['aguacate', 50]] },
  ]},
];

const HABITS = [
  { id: 'creatina', name: 'Creatina 5 g', icon: '◆' },
  { id: 'pasos', name: '8.000 pasos', icon: '↗' },
  { id: 'sueno', name: 'Dormir 7-8 h', icon: '☾' },
  { id: 'movilidad', name: '10′ movilidad', icon: '∿' },
];

const GOALS = {
  volumen: { name: 'Ganar músculo', delta: 300, prot: 2.0 },
  recomp: { name: 'Recomposición', delta: 0, prot: 2.2 },
  definicion: { name: 'Definir', delta: -400, prot: 2.3 },
};
