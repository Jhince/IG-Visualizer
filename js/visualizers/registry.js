/**
 * Central 6-Genre × 6-Visualizer Registry (36 Visualizers Total)
 * Each genre carries an auto-tuned DSP & kinetic drive profile tailored
 * to how beats in that genre are mastered and structured.
 */

export const GENRES = [
  {
    id: 'industrial',
    label: 'INDUSTRIAL',
    fullName: 'INDUSTRIAL // BRUTALIST',
    subtitle: 'Industrial Techno · Dark Trap · EBM · Hard Techno',
    defaultPalette: 'tungsten',
    recommendedPalettes: ['tungsten', 'sodium', 'phosphor', 'crimson'],
    dsp: { agc: true, fftSmoothing: 0.34 },
    drive: { gain: 1.25, chaosDrive: 1.20, recoil: 0.82, glitch: 0.62, shake: 0.56, bloom: 0.74, grain: 0.48, speed: 1.05 }
  },
  {
    id: 'xeno',
    label: 'XENO / RAGE',
    fullName: 'XENO // RAGE & EXPERIMENTAL',
    subtitle: 'Clipped Rage · Hyperpop · Experimental Bass · Cyber-Alien',
    defaultPalette: 'xenoUv',
    recommendedPalettes: ['xenoUv', 'acidVenom', 'voidIridescent', 'chrome'],
    dsp: { agc: true, fftSmoothing: 0.28 },
    drive: { gain: 1.30, chaosDrive: 1.40, recoil: 0.85, glitch: 0.72, shake: 0.60, bloom: 0.80, grain: 0.42, speed: 1.12 }
  },
  {
    id: 'trap',
    label: 'TRAP / DRILL',
    fullName: 'TRAP // DRILL & 808 BASS',
    subtitle: 'Dark Trap · UK/NY Drill · Phonk · Opium · 808 Hip-Hop',
    defaultPalette: 'crimson',
    recommendedPalettes: ['crimson', 'chrome', 'tungsten', 'voidIridescent'],
    dsp: { agc: true, fftSmoothing: 0.32 },
    drive: { gain: 1.28, chaosDrive: 1.15, recoil: 0.84, glitch: 0.55, shake: 0.52, bloom: 0.72, grain: 0.50, speed: 1.00 }
  },
  {
    id: 'techno',
    label: 'TECHNO / ACID',
    fullName: 'TECHNO // RAVE & ACID',
    subtitle: 'Acid Techno · Warehouse Rave · Hardstyle · Psytrance',
    defaultPalette: 'acidVenom',
    recommendedPalettes: ['acidVenom', 'phosphor', 'chrome', 'tungsten'],
    dsp: { agc: true, fftSmoothing: 0.30 },
    drive: { gain: 1.22, chaosDrive: 1.10, recoil: 0.78, glitch: 0.48, shake: 0.48, bloom: 0.78, grain: 0.38, speed: 1.20 }
  },
  {
    id: 'dnb',
    label: 'DNB / BREAKS',
    fullName: 'DNB // BREAKBEAT & HALFTIME',
    subtitle: 'Neurofunk · Liquid DnB · Jungle · Breakcore · Halftime',
    defaultPalette: 'chrome',
    recommendedPalettes: ['chrome', 'phosphor', 'xenoUv', 'acidVenom'],
    dsp: { agc: true, fftSmoothing: 0.22 },
    drive: { gain: 1.25, chaosDrive: 1.25, recoil: 0.76, glitch: 0.64, shake: 0.46, bloom: 0.74, grain: 0.36, speed: 1.28 }
  },
  {
    id: 'ambient',
    label: 'AMBIENT / LO-FI',
    fullName: 'AMBIENT // LO-FI & CINEMATIC',
    subtitle: 'Lo-Fi Beats · Synthwave · Dark Cinematic · Ambient',
    defaultPalette: 'sunsetTape',
    recommendedPalettes: ['sunsetTape', 'duskVelvet', 'sodium', 'voidIridescent'],
    dsp: { agc: false, fftSmoothing: 0.62 },
    drive: { gain: 1.15, chaosDrive: 0.50, recoil: 0.42, glitch: 0.14, shake: 0.14, bloom: 0.86, grain: 0.48, speed: 0.82 }
  }
];

export const VISUALIZERS = [
  // ===================== GROUP 1: INDUSTRIAL // BRUTALIST (6) =====================
  { id: 'ind_ferro',    genre: 'industrial', code: 'IND-01', name: 'FERRO // REACTOR',   desc: 'Raymarched ferrofluid, 3D gyro & arcs',      shaderMode: 0,  tags: ['808 CORE', '3D GYRO'] },
  { id: 'ind_turbine',  genre: 'industrial', code: 'IND-02', name: 'TURBINE // FORGE',   desc: '16-blade rotor, 4 hydraulic rams & sparks',  shaderMode: 1,  tags: ['KICK RAM', 'SPARKS'] },
  { id: 'ind_sonar',    genre: 'industrial', code: 'IND-03', name: 'SONAR // TERRAIN',   desc: '3D FFT mountain mesh & peak target lock',    shaderMode: 2,  tags: ['3D MESH', 'PITCH LOCK'] },
  { id: 'ind_monolith', genre: 'industrial', code: 'IND-04', name: 'MONOLITH // CRUSH',  desc: '10×10 isometric pistons & strobe truss',     shaderMode: 3,  tags: ['ISO GRID', 'STROBE'] },
  { id: 'ind_press',    genre: 'industrial', code: 'IND-05', name: 'FORGE // PRESS',     desc: 'Slamming hydraulic hammer & molten steel',   shaderMode: 1,  tags: ['HAMMER', 'FRACTURE'] },
  { id: 'ind_bunker',   genre: 'industrial', code: 'IND-06', name: 'BUNKER // RADAR',    desc: 'Subterranean seismic drum & shock radar',    shaderMode: 2,  tags: ['EPICENTER', 'SEISMIC'] },

  // ===================== GROUP 2: XENO // RAGE & EXPERIMENTAL (6) =====================
  { id: 'xeno_tesseract', genre: 'xeno', code: 'XEN-01', name: 'TESSERACT // 4D',     desc: '4D hypercube XW fold, slices & sigils',     shaderMode: 4,  tags: ['4D FOLD', 'SIGILS'] },
  { id: 'xeno_mycelium',  genre: 'xeno', code: 'XEN-02', name: 'MYCELIUM // BIO',     desc: '22-vertebra alien spine, tendrils & eyes',  shaderMode: 5,  tags: ['BIO SPINE', '7 EYES'] },
  { id: 'xeno_attractor', genre: 'xeno', code: 'XEN-03', name: 'ATTRACTOR // GRAV',   desc: '3D chaotic ODE cloud & gravity funnel',     shaderMode: 6,  tags: ['CHAOS ODE', 'WELL'] },
  { id: 'xeno_cortex',    genre: 'xeno', code: 'XEN-04', name: 'CORTEX // GLYPH',     desc: '3D double-helix totem & alien logogram',    shaderMode: 7,  tags: ['HELIX', 'LOGOGRAM'] },
  { id: 'xeno_prism',     genre: 'xeno', code: 'XEN-05', name: 'PRISM // SHARD',      desc: 'Fracturing anti-gravity crystal & lasers',  shaderMode: 4,  tags: ['SHARDS', 'CAUSTICS'] },
  { id: 'xeno_eclipse',   genre: 'xeno', code: 'XEN-06', name: 'ECLIPSE // RIFT',     desc: '24 writhing void ribbons & polarity rift',  shaderMode: 6,  tags: ['TENDRILS', 'INVERT'] },

  // ===================== GROUP 3: TRAP // DRILL & 808 BASS (6) =====================
  { id: 'trap_slide',   genre: 'trap', code: 'TRP-01', name: 'SLIDE // 808 ROAD',   desc: '3D banked highway carving live 808 slides',  shaderMode: 9,  tags: ['808 SLIDE', '3D ROAD'] },
  { id: 'trap_chrome',  genre: 'trap', code: 'TRP-02', name: 'CHROME // SUB CONE',  desc: 'Liquid metallic flexing woofer & shock',     shaderMode: 10, tags: ['SUB FLEX', 'CHROME'] },
  { id: 'trap_ratchet', genre: 'trap', code: 'TRP-03', name: 'RATCHET // HAT GRID', desc: '64-cell ballistic hi-hat strobe matrix',     shaderMode: 3,  tags: ['HAT ROLL', '64-CELL'] },
  { id: 'trap_drill',   genre: 'trap', code: 'TRP-04', name: 'DRILL // BLADE RIG',  desc: 'Slicing angular razor rings & bounce cuts',  shaderMode: 9,  tags: ['SNARE CUT', 'RAZOR'] },
  { id: 'trap_phonk',   genre: 'trap', code: 'TRP-05', name: 'PHONK // CRT DRIFT',  desc: 'VHS tracking warp & diamond cowbell scope',  shaderMode: 8,  tags: ['VHS WARP', 'COWBELL'] },
  { id: 'trap_stack',   genre: 'trap', code: 'TRP-06', name: 'VAULT // STACK WALL', desc: '4×4 club sound-system woofers & VU ladders', shaderMode: 3,  tags: ['WOOFERS', 'VU WALL'] },

  // ===================== GROUP 4: TECHNO // RAVE & ACID (6) =====================
  { id: 'rave_acid',    genre: 'techno', code: 'TEC-01', name: 'ACID // 303 LIQUID', desc: 'Resonant 303 Lissajous & centroid filter',   shaderMode: 5,  tags: ['303 SWEEP', 'ACID'] },
  { id: 'rave_laser',   genre: 'techno', code: 'TEC-02', name: 'WAREHOUSE // LASER', desc: 'Volumetric sweeping club laser rig & cones', shaderMode: 9,  tags: ['LASER FAN', '4/4 KICK'] },
  { id: 'rave_conduit', genre: 'techno', code: 'TEC-03', name: 'CONDUIT // TUNNEL',  desc: 'Brutalist octagonal 3D perspective corridor',shaderMode: 4,  tags: ['3D TUNNEL', 'SNAP'] },
  { id: 'rave_modular', genre: 'techno', code: 'TEC-04', name: 'MODULAR // PATCH',   desc: 'Eurorack panel with vibrating patch cords',  shaderMode: 2,  tags: ['CABLES', 'EURORACK'] },
  { id: 'rave_moire',   genre: 'techno', code: 'TEC-05', name: 'MOIRE // POLAR',     desc: 'Counter-spinning optical Moiré strobe rings',shaderMode: 7,  tags: ['OPTICAL', 'STROBE'] },
  { id: 'rave_loom',    genre: 'techno', code: 'TEC-06', name: 'LOOM // MANDALA',    desc: '120 braided harmonic strings weaving lock',  shaderMode: 6,  tags: ['SACRED', 'PHASE'] },

  // ===================== GROUP 5: DNB // BREAKBEAT & HALFTIME (6) =====================
  { id: 'dnb_neuro',     genre: 'dnb', code: 'DNB-01', name: 'NEURO // FIELD',     desc: '400-vector Reese stereo magnetic force grid', shaderMode: 10, tags: ['REESE', 'VECTORS'] },
  { id: 'dnb_amen',      genre: 'dnb', code: 'DNB-02', name: 'AMEN // SLICER',     desc: '3D perspective live drum transient tracker',  shaderMode: 2,  tags: ['TRANSIENT', 'TRACKER'] },
  { id: 'dnb_velocity',  genre: 'dnb', code: 'DNB-03', name: 'VELOCITY // WARP',   desc: '174 BPM starfield & hyper-grid jump tunnel',  shaderMode: 9,  tags: ['HYPERJUMP', 'SPEED'] },
  { id: 'dnb_fiber',     genre: 'dnb', code: 'DNB-04', name: 'FIBER // TWIN DATA', desc: 'High-speed dual fiber-optic phase ribbons',   shaderMode: 7,  tags: ['OPTIC', 'BEAT GATE'] },
  { id: 'dnb_mercury',   genre: 'dnb', code: 'DNB-05', name: 'MERCURY // LIQUID',  desc: 'Glossy liquid-chrome waves & orbital drops',  shaderMode: 10, tags: ['LIQUID', 'SMOOTH'] },
  { id: 'dnb_breakcore', genre: 'dnb', code: 'DNB-06', name: 'BREAKCORE // SHARD', desc: 'Hyper-chaotic micro-stutter & binary storm',  shaderMode: 3,  tags: ['STUTTER', 'CHAOS'] },

  // ===================== GROUP 6: AMBIENT // LO-FI & CINEMATIC (6) =====================
  { id: 'amb_horizon',  genre: 'ambient', code: 'AMB-01', name: 'HORIZON // OUTRUN',  desc: '3D retro sunset grid, sun & floating ridge', shaderMode: 8,  tags: ['RETRO SUN', '3D GRID'] },
  { id: 'amb_tape',     genre: 'ambient', code: 'AMB-02', name: 'REEL // ANALOG TAPE',desc: 'Spinning tape reels, warm VU needles & dust',shaderMode: 11, tags: ['WOW/FLUT', 'VU METER'] },
  { id: 'amb_nebula',   genre: 'ambient', code: 'AMB-03', name: 'NEBULA // DRIFT',    desc: 'Breathing cosmic rings & chime star motes',  shaderMode: 11, tags: ['COSMIC', 'CHIMES'] },
  { id: 'amb_silk',     genre: 'ambient', code: 'AMB-04', name: 'SILK // RIBBONS',    desc: '14 translucent gliding harmonic silk waves', shaderMode: 11, tags: ['VELVET', 'HARMONIC'] },
  { id: 'amb_eclipse',  genre: 'ambient', code: 'AMB-05', name: 'SOLAR // CORONA',    desc: 'Cinematic planetary eclipse & rising embers',shaderMode: 6,  tags: ['CORONA', 'EMBERS'] },
  { id: 'amb_rain',     genre: 'ambient', code: 'AMB-06', name: 'NOCTURNE // RAIN',   desc: 'Lo-fi rain streaks, glass bokeh & minimal eq',shaderMode: 11,tags: ['RAIN', 'LO-FI'] }
];

export const GENRE_MAP = Object.fromEntries(GENRES.map(g => [g.id, g]));
export const VISUALIZER_MAP = Object.fromEntries(VISUALIZERS.map(v => [v.id, v]));

export function getVisualizersByGenre(genreId) {
  return VISUALIZERS.filter(v => v.genre === genreId);
}
