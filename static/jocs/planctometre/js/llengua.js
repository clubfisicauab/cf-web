// Planctometre: en quina llengua es veu el joc (català o castellà).
//
// El text català del codi és la clau: tr('Passa') torna «Pasa» si es juga en castellà. Si falta una
// traducció surt el català; tests/llengua.test.mjs avisa de les que falten.
// Les respostes es desen i s'envien sempre amb el nom català: així la gràfica del dia és de tothom.
// (js/idiomes.js és una altra cosa: les llengües en què es poden escriure les respostes.)

export const LLENGUES = ['ca', 'es'];
const CLAU = 'planckton.llengua';

let actual = 'ca';
export const llengua = () => actual;
export function posaLlengua(l) {
  actual = LLENGUES.includes(l) ? l : 'ca';
}

// L'adreça (?lang=es) mana sobre el que hi ha desat; si no hi ha res, català.
export function triaLlengua(params, magatzem) {
  for (const l of [params.get('lang'), magatzem.getItem(CLAU)]) if (LLENGUES.includes(l)) return l;
  return 'ca';
}
export function desaLlengua(magatzem, l) {
  magatzem.setItem(CLAU, l);
}

// tr('Pregunta {i} de {n}', { i: 1, n: 7 })
export function tr(text, valors = {}) {
  const t = actual === 'es' ? (ES[text] ?? text) : text;
  return t.replace(/\{(\w+)\}/g, (tot, k) => (k in valors ? String(valors[k]) : tot));
}

// El que es veu d'una fitxa i d'una resposta (vegeu fitxa.js).
export const enunciatDe = (f) => (actual === 'es' && f.es?.enunciat) || f.enunciat;
export const fetDe = (f) => (actual === 'es' && f.es?.fet) || f.diaria.fet;
export const nomDe = (r) => (actual === 'es' && r.es) || r.nom;

export const ES = {
  // Pàgina
  'Set preguntes de física cada dia. Com més rara és la resposta, més avall baixes, de la mida d\'una persona fins a la longitud de Planck.':
    'Siete preguntas de física cada día. Cuanto más rara es la respuesta, más abajo bajas, del tamaño de una persona hasta la longitud de Planck.',
  'Pregunta': 'Pregunta',
  'Punts': 'Puntos',
  'Mida': 'Tamaño',
  'aquí no ha mirat ningú': 'aquí no ha mirado nadie',
  'tu': 'tú',
  'Baixant des de l\'univers observable. Prem qualsevol tecla per saltar-ho.': 'Bajando desde el universo observable. Pulsa cualquier tecla para saltarlo.',
  'Set preguntes de física. Com més rara és la resposta, més avall baixes, de la mida d\'una persona fins a la longitud de Planck.':
    'Siete preguntas de física. Cuanto más rara es la respuesta, más abajo bajas, del tamaño de una persona hasta la longitud de Planck.',
  'Cada dia, set preguntes iguals per a tothom. Només es pot jugar un cop.': 'Cada día, siete preguntas iguales para todo el mundo. Solo se puede jugar una vez.',
  'segons per escriure una resposta. Si no és a la llista, pots tornar-hi mentre quedi temps.': 'segundos para escribir una respuesta. Si no está en la lista, puedes volver a intentarlo mientras quede tiempo.',
  'Cada 20 punts baixes un ordre de magnitud. Amb 700 arribes a 10⁻³⁵ m.': 'Cada 20 puntos bajas un orden de magnitud. Con 700 llegas a 10⁻³⁵ m.',
  'Punts per resposta': 'Puntos por respuesta',
  'Descobriment (la resposta del dia)': 'Descubrimiento (la respuesta del día)',
  'Llengua': 'Lengua',
  'Carregant': 'Cargando',
  'Sense rellotge': 'Sin reloj',
  'Arxiu de dies passats': 'Archivo de días pasados',
  'Arxiu': 'Archivo',
  'Els dies passats es poden jugar, però no compten per a la ratxa ni per a les estadístiques.': 'Los días pasados se pueden jugar, pero no cuentan para la racha ni para las estadísticas.',
  'Torna': 'Volver',
  'Envia': 'Enviar',
  'Escriu una resposta': 'Escribe una respuesta',
  'Resposta': 'Respuesta',
  'Segons que queden': 'Segundos que quedan',
  'Passa': 'Pasar',
  'Baixa': 'Bajar',
  'de 700 punts': 'de 700 puntos',
  'Copia el resultat': 'Copiar el resultado',
  'Torna a l\'inici': 'Volver al inicio',
  'Totes les respostes': 'Todas las respuestas',

  // Portada i arxiu
  'La propera, d\'aquí a {temps}.': 'La próxima, dentro de {temps}.',
  'La propera serà el {dia}.': 'La próxima será el {dia}.',
  'menys d\'un minut': 'menos de un minuto',
  'Partida de prova': 'Partida de prueba',
  'Comença la baixada': 'Empezar la bajada',
  'No hi ha cap pregunta jugable': 'No hay ninguna pregunta jugable',
  'Mira el resultat d\'avui': 'Ver el resultado de hoy',
  'Avui ja has baixat fins a {mida} ({punts} punts).': 'Hoy ya has bajado hasta {mida} ({punts} puntos).',
  'Continua la baixada': 'Continuar la bajada',
  'Avui ja has respost {n} de les {total} preguntes. Pots continuar on ho havies deixat.': 'Hoy ya has respondido {n} de las {total} preguntas. Puedes continuar donde lo dejaste.',
  'Avui no hi ha partida': 'Hoy no hay partida',
  'Mentrestant, pots jugar els dies passats.': 'Mientras tanto, puedes jugar los días pasados.',
  'Avui no hi ha Planctometre.': 'Hoy no hay Planctometre.',
  'Ratxa {ratxa} · millor {millor} · mitjana {mitjana}': 'Racha {ratxa} · mejor {millor} · media {mitjana}',
  '{n} punts': '{n} puntos',
  'a mitges': 'a medias',
  'per jugar': 'por jugar',
  'No s\'han pogut carregar les preguntes': 'No se han podido cargar las preguntas',

  // Partida
  'La pregunta que havies deixat a mitges compta com a 0.': 'La pregunta que habías dejado a medias cuenta como 0.',
  'Pregunta {i} de {n}': 'Pregunta {i} de {n}',
  'Vols dir «{nom}»? Torna a enviar per confirmar-ho o corregeix-ho.': '¿Quieres decir «{nom}»? Vuelve a enviar para confirmarlo o corrígelo.',
  'Massa general. Quin, concretament?': 'Demasiado general. ¿Cuál, en concreto?',
  '«{text}» no és a la llista. Prova\'n una altra.': '«{text}» no está en la lista. Prueba otra.',
  'S\'ha acabat el temps.': 'Se ha acabado el tiempo.',
  'Has passat.': 'Has pasado.',
  '+{punts} punts · baixes {ordres} ordres de magnitud': '+{punts} puntos · bajas {ordres} órdenes de magnitud',
  '0 punts · et quedes on eres': '0 puntos · te quedas donde estabas',
  'Ara ets a {mida}.': 'Ahora estás a {mida}.',
  'Mira el resultat': 'Ver el resultado',

  // Nivells
  'Sense senyal': 'Sin señal',
  'No ha arribat res al detector.': 'No ha llegado nada al detector.',
  'Soroll de fons': 'Ruido de fondo',
  'És la resposta que diu tothom.': 'Es la respuesta que da todo el mundo.',
  'Fals positiu': 'Falso positivo',
  'Semblava rara, però l\'ha dita molta gent.': 'Parecía rara, pero la ha dicho mucha gente.',
  'Fluctuació': 'Fluctuación',
  'Destaca una mica. Encara podria ser casualitat.': 'Destaca un poco. Aún podría ser casualidad.',
  'Evidència': 'Evidencia',
  'Poca gent hi pensa.': 'Poca gente piensa en ella.',
  'Anomalia': 'Anomalía',
  'Gairebé ningú no hi pensa.': 'Casi nadie piensa en ella.',
  'Descobriment': 'Descubrimiento',
  'És la resposta del dia.': 'Es la respuesta del día.',

  // Resum
  'Corba de punts dels jugadors, amb la teva posició': 'Curva de puntos de los jugadores, con tu posición',
  'Punts de cada pregunta': 'Puntos de cada pregunta',
  'Els jugadors d\'avui': 'Los jugadores de hoy',
  'Els jugadors d\'aquell dia': 'Los jugadores de ese día',
  'Encara hi ha jugat molt poca gent ({n}).': 'Todavía ha jugado muy poca gente ({n}).',
  'Has baixat més avall que el {pc} dels {n} jugadors d\'avui.': 'Has bajado más que el {pc} de los {n} jugadores de hoy.',
  'Has baixat més avall que el {pc} dels {n} jugadors d\'aquell dia.': 'Has bajado más que el {pc} de los {n} jugadores de ese día.',
  'Els altres jugadors són inventats (mode de demostració).': 'Los demás jugadores son inventados (modo de demostración).',
  '(arxiu)': '(archivo)',
  '(prova)': '(prueba)',
  '(proves)': '(pruebas)',
  'arxiu': 'archivo',
  'sense rellotge': 'sin reloj',
  'Has dit «{nom}»': 'Has dicho «{nom}»',
  'ho ha dit el {pc} % de la gent': 'lo ha dicho el {pc} % de la gente',
  'Sense resposta': 'Sin respuesta',
  'La resposta del dia': 'La respuesta del día',
  'Partides': 'Partidas',
  'Ratxa': 'Racha',
  'Millor ratxa': 'Mejor racha',
  'Mitjana': 'Media',
  'Millor': 'Mejor',
  'Les teves partides': 'Tus partidas',
  'Només compten les partides jugades el seu dia. Es guarden en aquest navegador.': 'Solo cuentan las partidas jugadas en su día. Se guardan en este navegador.',
  'Torna a jugar': 'Volver a jugar',
  'Copiat': 'Copiado',
  'Selecciona-ho i copia-ho': 'Selecciónalo y cópialo',

  // Etiquetes del dibuix (escena.js)
  '{n} mil milions d\'anys llum': '{n} mil millones de años luz',
  '{n} milions d\'anys llum': '{n} millones de años luz',
  '{n} any llum': '{n} año luz',
  '{n} anys llum': '{n} años luz',
  'L\'univers observable': 'El universo observable',
  'en som al centre: és tot el que la llum ha tingut temps d\'arribar-nos': 'estamos en el centro: es todo aquello cuya luz ha tenido tiempo de llegarnos',
  'El supercúmul de Laniakea': 'El supercúmulo de Laniakea',
  'les galàxies llisquen cap al Gran Atractor': 'las galaxias se deslizan hacia el Gran Atractor',
  'El Grup Local': 'El Grupo Local',
  'Andròmeda és a 2,5 milions d\'anys llum': 'Andrómeda está a 2,5 millones de años luz',
  'La Via Làctia': 'La Vía Láctea',
  'el Sol és a uns 26 000 anys llum del centre': 'el Sol está a unos 26 000 años luz del centro',
  'El braç d\'Orió': 'El brazo de Orión',
  'el Sol és en un braç petit de la galàxia': 'el Sol está en un brazo pequeño de la galaxia',
  'Les estrelles veïnes': 'Las estrellas vecinas',
  'la més propera, Pròxima del Centaure, és a 4,2 anys llum': 'la más cercana, Próxima Centauri, está a 4,2 años luz',
  'El núvol d\'Oort': 'La nube de Oort',
  'd\'aquí venen molts cometes': 'de aquí vienen muchos cometas',
  'L\'òrbita de Sedna': 'La órbita de Sedna',
  'un any de Sedna dura uns 11 000 anys': 'un año de Sedna dura unos 11 000 años',
  'El sistema solar': 'El sistema solar',
  'la llum del Sol triga unes 4 hores a arribar a Neptú': 'la luz del Sol tarda unas 4 horas en llegar a Neptuno',
  'Els planetes interiors': 'Los planetas interiores',
  'la llum del Sol triga 8 minuts a arribar a la Terra': 'la luz del Sol tarda 8 minutos en llegar a la Tierra',
  'La Terra i la Lluna': 'La Tierra y la Luna',
  'el telescopi James Webb és a 1,5 milions de km, al punt L2': 'el telescopio James Webb está a 1,5 millones de km, en el punto L2',
  'La Terra': 'La Tierra',
  'Catalunya': 'Cataluña',
  'El campus de la UAB': 'El campus de la UAB',
  'La Facultat de Ciències': 'La Facultad de Ciencias',
  'Una aula': 'Un aula',
  'Tu': 'Tú',
  'alçada': 'altura',
  'envergadura ≈ alçada': 'envergadura ≈ altura',
  'Una moneda d\'un euro': 'Una moneda de un euro',
  'Un gra de sorra': 'Un grano de arena',
  'Un cabell': 'Un cabello',
  'Un glòbul vermell': 'Un glóbulo rojo',
  'Un bacteri': 'Una bacteria',
  'Un virus': 'Un virus',
  'La doble hèlix de l\'ADN': 'La doble hélice del ADN',
  'Una molècula d\'aigua': 'Una molécula de agua',
  'Un àtom d\'hidrogen': 'Un átomo de hidrógeno',
  'gairebé tot és buit; el nucli encara és cent vegades més petit': 'casi todo es vacío; el núcleo aún es cien veces más pequeño',
  'Un nucli d\'urani': 'Un núcleo de uranio',
  'Un protó': 'Un protón',
  'El mar de gluons': 'El mar de gluones',
  'parells de quarks i antiquarks que apareixen i desapareixen': 'pares de quarks y antiquarks que aparecen y desaparecen',
  'Un quark': 'Un quark',
  'mida < 10⁻¹⁹ m': 'tamaño < 10⁻¹⁹ m',
  'si té mida, és més petita que el que pot veure l\'LHC': 'si tiene tamaño, es menor de lo que puede ver el LHC',
  'Aquí no ha mirat ningú': 'Aquí no ha mirado nadie',
  'cap experiment no arriba tan avall': 'ningún experimento llega tan abajo',
  'Gran unificació?': '¿Gran unificación?',
  'les tres forces del model estàndard podrien ser una de sola': 'las tres fuerzas del modelo estándar podrían ser una sola',
  'Longitud de Planck': 'Longitud de Planck',
  'la física que coneixem ja no hi serveix': 'la física que conocemos ya no sirve aquí',

  // Fites del regle i franges finals (escala.js)
  'moneda': 'moneda',
  'gra de sorra': 'grano de arena',
  'cabell': 'cabello',
  'glòbul vermell': 'glóbulo rojo',
  'bacteri': 'bacteria',
  'virus': 'virus',
  'ADN': 'ADN',
  'àtom': 'átomo',
  'λ de Compton': 'λ de Compton',
  'nucli d\'urani': 'núcleo de uranio',
  'protó': 'protón',
  'força feble': 'fuerza débil',
  'límit de l\'LHC': 'límite del LHC',
  'gran unificació': 'gran unificación',
  'Planck': 'Planck',
  'univers observable': 'universo observable',
  'Via Làctia': 'Vía Láctea',
  'sistema solar': 'sistema solar',
  'òrbita de la Lluna': 'órbita de la Luna',
  'la Terra': 'la Tierra',
  'el campus': 'el campus',
  'Ja ets més petit que una moneda d\'un euro.': 'Ya eres más pequeño que una moneda de un euro.',
  'Ja ets més petit que un gra de sorra.': 'Ya eres más pequeño que un grano de arena.',
  'Ja ets més prim que un cabell.': 'Ya eres más fino que un cabello.',
  'Ja ets més petit que un glòbul vermell.': 'Ya eres más pequeño que un glóbulo rojo.',
  'Ja ets més petit que un bacteri.': 'Ya eres más pequeño que una bacteria.',
  'Ja ets més petit que un virus.': 'Ya eres más pequeño que un virus.',
  'Ja ets més prim que la doble hèlix de l\'ADN.': 'Ya eres más fino que la doble hélice del ADN.',
  'Ja ets dins de l\'àtom.': 'Ya estás dentro del átomo.',
  'Ja ets més petit que la longitud d\'ona de Compton de l\'electró.': 'Ya eres más pequeño que la longitud de onda de Compton del electrón.',
  'Ja ets dins d\'un nucli d\'urani.': 'Ya estás dentro de un núcleo de uranio.',
  'Ja ets dins del protó.': 'Ya estás dentro del protón.',
  'Ja ets més petit que l\'abast de la força feble.': 'Ya eres más pequeño que el alcance de la fuerza débil.',
  'Ja ets on no ha mirat mai cap experiment.': 'Ya estás donde ningún experimento ha mirado nunca.',
  'Ja ets a l\'escala de gran unificació, si n\'hi ha.': 'Ya estás en la escala de gran unificación, si la hay.',
  'Ets a la longitud de Planck. Més avall, la física que coneixem ja no serveix.': 'Estás en la longitud de Planck. Más abajo, la física que conocemos ya no sirve.',
  'Encara a escala humana': 'Aún a escala humana',
  'encara a escala humana': 'aún a escala humana',
  'Món microscòpic': 'Mundo microscópico',
  'al món microscòpic': 'en el mundo microscópico',
  'Món molecular': 'Mundo molecular',
  'al món de les molècules': 'en el mundo de las moléculas',
  'Dins de l\'àtom': 'Dentro del átomo',
  'dins de l\'àtom': 'dentro del átomo',
  'Dins del protó': 'Dentro del protón',
  'dins del protó': 'dentro del protón',
  'On no ha mirat ningú': 'Donde no ha mirado nadie',
  'on no ha mirat mai cap experiment': 'donde ningún experimento ha mirado nunca',
  'La longitud de Planck': 'La longitud de Planck',
  'a la longitud de Planck': 'en la longitud de Planck',
};
