// CHISPAZO · datos del juego: armas, equipo especial, drones y campaña.
// Todo es diseño propio: nombres, valores y misiones.

export const MARCA = {
  nombre: 'CHISPAZO',
  lema: 'La arena eres tú',
};

// tipo: semi | rafaga | auto | escopeta | franco | explosiva | rayo | cadena | pulso
export const ARMAS = [
  { id: 'chispita', nombre: 'PX-9', alias: 'Chispita', tipo: 'semi', dano: 22, cadencia: 3.2, cargador: 12, recarga: 1.1, dispersion: 0.012, zoom: 1.6, precio: 0, nivel: 1, desc: 'La de toda la vida. Fiable y sin dramas.' },
  { id: 'mechero', nombre: 'PX-4K', alias: 'Mechero', tipo: 'semi', dano: 16, cadencia: 5, cargador: 18, recarga: 1.0, dispersion: 0.02, zoom: 1.5, precio: 150, nivel: 1, desc: 'Pequeña, rápida y pesada como un mosquito.' },
  { id: 'grapadora', nombre: 'VR-3', alias: 'Grapadora', tipo: 'rafaga', dano: 18, cadencia: 9, cargador: 24, recarga: 1.4, dispersion: 0.015, zoom: 1.6, precio: 300, nivel: 1, desc: 'Tres grapas por apretón. Clac-clac-clac.' },
  { id: 'trueno', nombre: 'RV-44', alias: 'Trueno', tipo: 'semi', dano: 55, cadencia: 1.6, cargador: 6, recarga: 1.6, dispersion: 0.008, zoom: 1.8, precio: 400, nivel: 2, desc: 'Revólver que suena como una tormenta en verano.' },
  { id: 'zumbido', nombre: 'KX-11', alias: 'Zumbido', tipo: 'auto', dano: 12, cadencia: 11, cargador: 32, recarga: 1.5, dispersion: 0.03, zoom: 1.4, precio: 500, nivel: 2, desc: 'Automática. Mantén pulsado y que no pare.' },
  { id: 'escupefuegos', nombre: 'SG-12', alias: 'Escupefuegos', tipo: 'escopeta', perdigones: 9, dano: 10, cadencia: 1.2, cargador: 6, recarga: 2.0, dispersion: 0.09, zoom: 1.2, precio: 600, nivel: 2, desc: 'Escopeta. De cerca no perdona.' },
  { id: 'culebrilla', nombre: 'KX-17C', alias: 'Culebrilla', tipo: 'auto', dano: 15, cadencia: 9, cargador: 30, recarga: 1.6, dispersion: 0.022, zoom: 1.6, precio: 800, nivel: 3, desc: 'Automática nerviosa que se cuela por todas partes.' },
  { id: 'aguja', nombre: 'LR-7', alias: 'Aguja', tipo: 'franco', dano: 90, cadencia: 0.9, cargador: 5, recarga: 2.2, dispersion: 0.002, zoom: 4, precio: 900, nivel: 3, desc: 'Francotiradora. Con la mirilla, un pinchazo y fuera.' },
  { id: 'tormenta', nombre: 'TX-80', alias: 'Tormenta', tipo: 'auto', dano: 20, cadencia: 8, cargador: 30, recarga: 1.8, dispersion: 0.018, zoom: 2.0, precio: 1200, nivel: 4, desc: 'Fusil automático con buena mirilla.' },
  { id: 'portazo', nombre: 'SG-2D', alias: 'Portazo', tipo: 'escopeta', perdigones: 8, dano: 14, cadencia: 2.0, cargador: 2, recarga: 1.6, dispersion: 0.07, zoom: 1.2, precio: 1500, nivel: 4, desc: 'Dos cañones, dos portazos.' },
  { id: 'bengalazo', nombre: 'GL-4', alias: 'Bengalazo', tipo: 'explosiva', dano: 70, area: 0.12, cadencia: 1.0, cargador: 4, recarga: 2.4, dispersion: 0.01, zoom: 1.5, precio: 1600, nivel: 5, desc: 'Cada disparo revienta en un abanico de chispas.' },
  { id: 'cortocircuito', nombre: 'HX-26', alias: 'Cortocircuito', tipo: 'auto', dano: 26, cadencia: 7, cargador: 25, recarga: 2.0, dispersion: 0.02, zoom: 1.8, precio: 1800, nivel: 5, desc: 'Automática pesada. Huele a cable quemado.' },
  { id: 'petardo', nombre: 'GL-6M', alias: 'Petardo', tipo: 'explosiva', dano: 45, area: 0.18, cadencia: 1.4, cargador: 6, recarga: 2.6, dispersion: 0.02, zoom: 1.4, precio: 2000, nivel: 6, desc: 'Lanzapetardos. Ideal para enjambres.' },
  { id: 'farola', nombre: 'LR-50', alias: 'Farola', tipo: 'franco', dano: 150, cadencia: 0.6, cargador: 4, recarga: 2.6, dispersion: 0.001, zoom: 5, precio: 2200, nivel: 6, desc: 'Francotiradora de largo alcance. Ilumina y apaga.' },
  { id: 'rayo', nombre: 'HL-1', alias: 'Hilo de Luz', tipo: 'rayo', dano: 8, cadencia: 20, cargador: 100, recarga: 2.5, dispersion: 0.005, zoom: 1.6, precio: 2400, nivel: 7, desc: 'Rayo continuo. Pinta la línea y no la sueltes.' },
  { id: 'avispero', nombre: 'MX-140', alias: 'Avispero', tipo: 'auto', dano: 14, cadencia: 14, cargador: 80, recarga: 3.2, dispersion: 0.04, zoom: 1.3, precio: 2500, nivel: 7, desc: 'Ametralladora. Mucho ruido y muchas nueces.' },
  { id: 'chatarrero', nombre: 'ZX-3', alias: 'Chatarrero', tipo: 'cadena', dano: 30, saltos: 2, cadencia: 2.5, cargador: 15, recarga: 1.8, dispersion: 0.015, zoom: 1.6, precio: 2600, nivel: 8, desc: 'La chispa salta de un dron a otro.' },
  { id: 'ventilador', nombre: 'SG-AX', alias: 'Ventilador', tipo: 'escopeta', perdigones: 7, dano: 9, cadencia: 3.5, cargador: 12, recarga: 2.4, dispersion: 0.08, zoom: 1.2, precio: 2800, nivel: 8, desc: 'Escopeta automática. Barre la habitación.' },
  { id: 'apagon', nombre: 'PZ-8', alias: 'Apagón', tipo: 'pulso', dano: 40, cadencia: 1.2, cargador: 8, recarga: 2.0, dispersion: 0.01, zoom: 1.6, precio: 3000, nivel: 9, desc: 'Cada impacto deja al dron frito un momento.' },
  { id: 'relampago', nombre: 'LR-22', alias: 'Relámpago', tipo: 'franco', dano: 60, cadencia: 2, cargador: 10, recarga: 2.2, dispersion: 0.004, zoom: 3, precio: 3200, nivel: 9, desc: 'Francotiradora rápida para gente con pulso.' },
  { id: 'dinamo', nombre: 'DX-1', alias: 'Dinamo', tipo: 'auto', dano: 30, cadencia: 10, cargador: 40, recarga: 2.0, dispersion: 0.015, zoom: 2.0, precio: 5000, nivel: 10, desc: 'La joya del taller. Cuando suena, se acaba la fiesta.' },
];

export const TIPOS_ARMA = {
  semi: 'Semiautomática', rafaga: 'Ráfaga', auto: 'Automática', escopeta: 'Escopeta', franco: 'Francotiradora',
  explosiva: 'Explosiva', rayo: 'Rayo continuo', cadena: 'Chispa en cadena', pulso: 'Aturdidora',
};

// Mejoras del taller: 3 niveles cada una.
export const MEJORAS = {
  dano: { nombre: 'Daño', paso: 0.12, desc: '+12% de daño por nivel' },
  cargador: { nombre: 'Cargador', paso: 0.2, desc: '+20% de balas por nivel' },
  recarga: { nombre: 'Recarga', paso: -0.12, desc: '12% más rápida por nivel' },
  cadencia: { nombre: 'Cadencia', paso: 0.1, desc: '+10% de disparos por nivel' },
};
export const MEJORA_MAX = 3;
export function precioMejora(arma, nivelActual) {
  return Math.max(100, Math.round((arma.precio || 300) * 0.3 * (nivelActual + 1) / 10) * 10);
}

export const EQUIPO = {
  granada: { nombre: 'Granada', icono: '💣', cargas: 2, dano: 120, area: 0.35, retardo: 1.1, desc: 'Explota donde apuntas al segundo.' },
  cohete: { nombre: 'Cohete', icono: '🚀', cargas: 1, dano: 220, area: 0.2, desc: 'Impacto brutal y onda expansiva.' },
  cegadora: { nombre: 'Cegadora', icono: '✨', cargas: 1, aturdir: 3.5, desc: 'Deja fritos a todos los que tienes delante.' },
};
// Mochila: cargas extra de equipo (taller)
export const MOCHILA_MAX = 2;
export const PRECIO_MOCHILA = [600, 1500];
// Blindaje: vida extra del jugador
export const BLINDAJE_MAX = 3;
export const PRECIO_BLINDAJE = [500, 1200, 2500];

// Ovnis invasores: aparecen poco a poco según avanzas por las zonas.
// dist en metros, velocidades en m/s, ritmo de disparo en segundos. zona = dónde aparecen por primera vez.
export const DRONES = {
  sonda: { nombre: 'Sonda', clase: 'Exploradora', num: '01', forma: 'sonda', zona: 0, vida: 40, radio: 0.45, vel: 2.2, distIdeal: 5, dano: 8, ritmo: 3.2, puntos: 100, color: '#4FC3F7', desc: 'Esfera exploradora con un ojo que lo escanea todo. Dispara rayos cortos.' },
  platillo: { nombre: 'Platillo', clase: 'Asalto', num: '02', forma: 'platillo', zona: 0, vida: 60, radio: 0.55, vel: 1.8, distIdeal: 8, dano: 10, ritmo: 2.2, puntos: 150, color: '#FF4D5E', desc: 'Disco de asalto. Se queda lejos y dispara: la mirilla es tu amiga.' },
  biomeca: { nombre: 'Biomeca', clase: 'Enjambre', num: '03', forma: 'biomeca', zona: 1, vida: 25, radio: 0.4, vel: 4.5, distIdeal: 0, kamikaze: true, sigilo: true, dano: 18, puntos: 120, color: '#7CFF6B', desc: 'Bio-mecánico sigiloso. Se camufla de lejos y va directo a por ti.' },
  protector: { nombre: 'Protector', clase: 'Escudo', num: '04', forma: 'protector', zona: 1, vida: 80, escudo: 80, radio: 0.6, vel: 1.1, distIdeal: 4, dano: 14, ritmo: 3.5, puntos: 250, color: '#FFB547', desc: 'Cristal con escudo hexagonal. Rompe la coraza y luego el núcleo.' },
  defensor: { nombre: 'Defensor', clase: 'Anillos', num: '05', forma: 'defensor', zona: 2, vida: 45, radio: 0.45, vel: 2.5, distIdeal: 6, dano: 8, ritmo: 2.6, salta: true, puntos: 180, color: '#A78BFA', desc: 'Anillos que giran a su alrededor. Salta de sitio cuando menos te lo esperas.' },
};
// Nombres antiguos (por si llega una misión guardada de la versión anterior)
export const ALIAS_DRONES = { zumbador: 'sonda', tabano: 'platillo', avispa: 'biomeca', escarabajo: 'protector', polilla: 'defensor' };

// Naves nodriza: los jefes de cada zona.
export const JEFES = {
  vigia: { nombre: 'Nodriza Vigía', clase: 'Nodriza', num: 'J1', forma: 'nodriza', vida: 1200, radio: 1.3, vel: 1, distIdeal: 7, dano: 12, ritmo: 1.6, invoca: 'sonda', cadaInvoca: 7, puntos: 3000, color: '#B56BFF', jefe: true, desc: 'La primera nave nodriza. Lenta, enorme y suelta sondas.' },
  acorazada: { nombre: 'Nodriza Acorazada', clase: 'Nodriza', num: 'J2', forma: 'nodriza', vida: 1800, escudo: 600, radio: 1.5, vel: 0.8, distIdeal: 6, dano: 16, ritmo: 2.0, invoca: 'biomeca', cadaInvoca: 6, puntos: 4500, color: '#FFB547', jefe: true, desc: 'Casco blindado del tamaño de un camión. Lanza enjambres de biomecas.' },
  tormenta: { nombre: 'Nodriza Tormenta', clase: 'Nodriza', num: 'J3', forma: 'nodriza', vida: 2400, radio: 1.5, vel: 1.4, distIdeal: 8, dano: 12, ritmo: 1.0, rafaga: 3, invoca: 'platillo', cadaInvoca: 8, puntos: 6000, color: '#FF4D5E', jefe: true, desc: 'Dispara en ráfagas y llama a sus platillos.' },
  madre: { nombre: 'Nodriza Madre', clase: 'Nodriza', num: 'J4', forma: 'nodriza', vida: 3200, escudo: 800, radio: 1.7, vel: 1.2, distIdeal: 7, dano: 15, ritmo: 1.2, rafaga: 3, invoca: 'defensor', cadaInvoca: 6, salta: true, puntos: 9000, color: '#B56BFF', jefe: true, desc: 'El origen de la invasión. Si la derribas, se acabó.' },
};

export const ZONAS = [
  { id: 'salon', nombre: 'El Salón', desc: 'Las primeras sondas entran por la ventana.', jefe: 'vigia' },
  { id: 'garaje', nombre: 'El Garaje', desc: 'Llegan los enjambres biomecánicos y los escudos dorados.', jefe: 'acorazada' },
  { id: 'azotea', nombre: 'La Azotea', desc: 'Antenas, tendederos y un cielo lleno de anillos.', jefe: 'tormenta' },
  { id: 'descampado', nombre: 'El Descampado', desc: 'Toda la flota invasora. Sin techo y sin excusas.', jefe: 'madre' },
];

// Objetivos: eliminar (acaba con todas las oleadas), aguantar (sobrevive X s),
// proteger (que no rompan la batería), jefe (derriba la nodriza).
const o = (tipo, n, cada = 1.2) => ({ tipo, n, cada });

export const MISIONES = [
  // El Salón · sondas y platillos
  { id: 's1', zona: 0, titulo: 'Visita en el sofá', objetivo: 'eliminar', oleadas: [[o('sonda', 3, 2)], [o('sonda', 5, 1.6)]], brief: 'Tres sondas exploran tu salón. Que no lleguen a la nevera.' },
  { id: 's2', zona: 0, titulo: 'Platillos a la vista', objetivo: 'eliminar', oleadas: [[o('sonda', 4, 1.6)], [o('platillo', 3, 1.6), o('sonda', 2, 2)]], brief: 'Llegan los primeros platillos. Disparan desde lejos: prueba la mirilla.' },
  { id: 's3', zona: 0, titulo: 'Un minuto de gloria', objetivo: 'aguantar', tiempo: 60, oleadas: [[o('sonda', 30, 2.2), o('platillo', 8, 6)]], brief: 'No paran de entrar por la ventana. Aguanta 60 segundos en pie.' },
  { id: 's4', zona: 0, titulo: 'La batería del mando', objetivo: 'proteger', oleadas: [[o('sonda', 6, 1.5)], [o('platillo', 4, 1.6), o('sonda', 4, 1.4)]], brief: 'Van a por la batería que tienes delante. Si cae, se acabó la partida.' },
  { id: 's5', zona: 0, titulo: 'Escuadrilla roja', objetivo: 'eliminar', oleadas: [[o('platillo', 3, 2)], [o('platillo', 4, 1.6), o('sonda', 5, 1.2)], [o('sonda', 8, 1)]], brief: 'Una formación de platillos de asalto. Gira rápido y no les des tregua.' },
  { id: 's6', zona: 0, titulo: 'Nodriza Vigía', objetivo: 'jefe', jefe: 'vigia', oleadas: [[o('sonda', 4, 1.5)]], brief: 'La primera nave nodriza. Grande, lenta y no para de soltar sondas.' },
  // El Garaje · + biomecas y protectores
  { id: 'g1', zona: 1, titulo: 'Enjambre en el garaje', objetivo: 'eliminar', oleadas: [[o('biomeca', 4, 1.4), o('sonda', 3, 1.6)], [o('biomeca', 6, 1.1), o('platillo', 2, 2)]], brief: 'Los biomecas atacan en enjambre y van a por ti. Dispárales primero.' },
  { id: 'g2', zona: 1, titulo: 'Escudos dorados', objetivo: 'eliminar', oleadas: [[o('protector', 2, 3), o('sonda', 4, 1.5)], [o('protector', 3, 2.5)]], brief: 'Los protectores llevan escudo. Rompe la coraza y luego el núcleo.' },
  { id: 'g3', zona: 1, titulo: 'Hora punta', objetivo: 'aguantar', tiempo: 75, oleadas: [[o('sonda', 25, 2), o('biomeca', 15, 3.5), o('protector', 4, 15)]], brief: 'El garaje es un hormiguero de ovnis. 75 segundos sin caer.' },
  { id: 'g4', zona: 1, titulo: 'La batería del coche', objetivo: 'proteger', oleadas: [[o('biomeca', 8, 1)], [o('protector', 2, 3), o('sonda', 6, 1.2)], [o('biomeca', 10, 0.8)]], brief: 'Sin batería no hay coche. Sin coche no hay vacaciones.' },
  { id: 'g5', zona: 1, titulo: 'Flota mixta', objetivo: 'eliminar', oleadas: [[o('sonda', 6, 1), o('biomeca', 6, 1)], [o('platillo', 3, 1.5), o('protector', 2, 2)], [o('biomeca', 8, 0.8)]], brief: 'De todo un poco. Cambia de arma si hace falta.' },
  { id: 'g6', zona: 1, titulo: 'Nodriza Acorazada', objetivo: 'jefe', jefe: 'acorazada', oleadas: [[o('protector', 2, 3)]], brief: 'Un casco blindado del tamaño de un camión. Paciencia y metralla.' },
  // La Azotea · + defensores
  { id: 'a1', zona: 2, titulo: 'Cielo abierto', objetivo: 'eliminar', oleadas: [[o('platillo', 4, 1.5), o('sonda', 6, 1)], [o('platillo', 6, 1.2)]], brief: 'Aquí arriba disparan desde todas partes. Gira sin miedo.' },
  { id: 'a2', zona: 2, titulo: 'Anillos giratorios', objetivo: 'eliminar', oleadas: [[o('defensor', 4, 1.8)], [o('defensor', 4, 1.5), o('platillo', 2, 2)]], brief: 'Llegan los defensores: anillos que giran y saltan de sitio.' },
  { id: 'a3', zona: 2, titulo: 'Tormenta seca', objetivo: 'aguantar', tiempo: 90, oleadas: [[o('platillo', 14, 5), o('biomeca', 20, 3.5), o('sonda', 20, 3)]], brief: 'Noventa segundos de chaparrón metálico.' },
  { id: 'a4', zona: 2, titulo: 'Tendedero peligroso', objetivo: 'proteger', oleadas: [[o('biomeca', 10, 0.9)], [o('defensor', 5, 1.2), o('biomeca', 6, 1)], [o('protector', 3, 2)]], brief: 'La batería de la antena está en el tendedero. Defiéndela.' },
  { id: 'a5', zona: 2, titulo: 'Élite orbital', objetivo: 'eliminar', elite: true, oleadas: [[o('protector', 3, 1.5), o('platillo', 3, 1.5)], [o('defensor', 6, 0.9), o('biomeca', 8, 0.7)]], brief: 'Ovnis de élite: más vida y más mala leche.' },
  { id: 'a6', zona: 2, titulo: 'Nodriza Tormenta', objetivo: 'jefe', jefe: 'tormenta', oleadas: [[o('platillo', 3, 2)]], brief: 'Dispara en ráfagas y llama a sus platillos. Muévete.' },
  // El Descampado · toda la flota
  { id: 'd1', zona: 3, titulo: 'Sin techo', objetivo: 'eliminar', elite: true, oleadas: [[o('sonda', 10, 0.7), o('biomeca', 8, 0.8)], [o('platillo', 6, 1), o('protector', 3, 2)]], brief: 'Campo abierto. Nada te cubre las espaldas.' },
  { id: 'd2', zona: 3, titulo: 'Noche de anillos', objetivo: 'eliminar', elite: true, oleadas: [[o('defensor', 8, 0.9)], [o('defensor', 10, 0.7), o('biomeca', 6, 1)]], brief: 'Giran, saltan y se ríen de ti. Que no se rían mucho.' },
  { id: 'd3', zona: 3, titulo: 'El generador', objetivo: 'proteger', elite: true, oleadas: [[o('biomeca', 12, 0.7)], [o('protector', 4, 1.5), o('platillo', 4, 1.5)], [o('biomeca', 14, 0.5)]], brief: 'El generador da luz a todo el barrio. Ni un rasguño.' },
  { id: 'd4', zona: 3, titulo: 'Dos minutos', objetivo: 'aguantar', elite: true, tiempo: 120, oleadas: [[o('sonda', 30, 3), o('biomeca', 30, 3), o('platillo', 12, 9), o('protector', 6, 18), o('defensor', 10, 11)]], brief: 'Toda la flota invasora, durante dos minutos.' },
  { id: 'd5', zona: 3, titulo: 'La última flota', objetivo: 'eliminar', elite: true, oleadas: [[o('sonda', 8, 0.6), o('platillo', 4, 1)], [o('protector', 4, 1.2), o('defensor', 6, 0.8)], [o('biomeca', 16, 0.5)]], brief: 'Antes de la nodriza final, el ejército entero.' },
  { id: 'd6', zona: 3, titulo: 'Nodriza Madre', objetivo: 'jefe', elite: true, jefe: 'madre', oleadas: [[o('defensor', 4, 1.5), o('biomeca', 4, 1.5)]], brief: 'El origen de la invasión. Si la derribas, se acabó. Si no, te derriba ella.' },
];

// Misión donde aparece por primera vez cada ovni (para el sello «NUEVO»)
export function primeraAparicion(tipo) {
  const i = MISIONES.findIndex((m) => m.jefe === tipo || m.oleadas.flat().some((g) => g.tipo === tipo));
  return i < 0 ? null : MISIONES[i].id;
}

export const OBJETIVOS = {
  eliminar: 'Elimina todas las oleadas',
  aguantar: 'Aguanta hasta que acabe el tiempo',
  proteger: 'Protege la batería',
  jefe: 'Derriba la nave nodriza',
};

// Criterios de estrellas (iguales para todas las misiones, para que se entiendan a la primera)
export const ESTRELLAS = [
  'Completa la misión',
  'Termina con al menos la mitad de vida',
  'Acierta el 45% de los disparos',
];

export const JUGADOR = { vida: 100, escudo: 50, regenEscudo: 14, esperaRegen: 3 };

export function nivelDesdeXp(xp) { return Math.floor(Math.sqrt(xp / 120)) + 1; }
export function xpParaNivel(n) { return (n - 1) * (n - 1) * 120; }
