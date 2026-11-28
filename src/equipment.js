// Ready-made equipment for the rig form. Picking an item fills in the numbers;
// every number can still be edited, and "Other" leaves them as typed.
//
// Cameras: pixel size (µm) and sensor size (px) at bin 1, from the makers'
// specification pages. DSLR and mirrorless pixel sizes are worked out from
// the sensor width, so they can be a few percent out: a plate solve is better.
// Telescopes: native focal length and aperture (mm). Reducers and flatteners
// multiply the focal length.
//
// To add something, add a line to the right group. Keep names unique.

export const CAMERAS = [
  ['ZWO', [
    ['ZWO ASI071MC Pro', 4.78, 4944, 3284],
    ['ZWO ASI120MM / MC (Mini)', 3.75, 1280, 960],
    ['ZWO ASI174MM / MC (Mini)', 5.86, 1936, 1216],
    ['ZWO ASI178MM / MC', 2.4, 3096, 2080],
    ['ZWO ASI183MM / MC (Pro)', 2.4, 5496, 3672],
    ['ZWO ASI220MM Mini', 4.0, 1920, 1080],
    ['ZWO ASI224MC', 3.75, 1304, 976],
    ['ZWO ASI290MM / MC (Mini)', 2.9, 1936, 1096],
    ['ZWO ASI294MC Pro', 4.63, 4144, 2822],
    ['ZWO ASI294MM Pro (bin 2)', 4.63, 4144, 2822],
    ['ZWO ASI462MM / MC', 2.9, 1936, 1096],
    ['ZWO ASI482MC', 5.8, 1920, 1080],
    ['ZWO ASI485MC', 2.9, 3840, 2160],
    ['ZWO ASI533MM / MC Pro', 3.76, 3008, 3008],
    ['ZWO ASI585MC (Pro)', 2.9, 3840, 2160],
    ['ZWO ASI662MC', 2.9, 1920, 1080],
    ['ZWO ASI678MM / MC', 2.0, 3840, 2160],
    ['ZWO ASI715MC', 1.45, 3864, 2192],
    ['ZWO ASI1600MM / MC Pro', 3.8, 4656, 3520],
    ['ZWO ASI2400MC Pro', 5.94, 6072, 4042],
    ['ZWO ASI2600MM / MC (Pro, Duo, Air)', 3.76, 6248, 4176],
    ['ZWO ASI6200MM / MC Pro', 3.76, 9576, 6388],
  ]],
  ['QHY', [
    ['QHY5L-II M / C', 3.75, 1280, 960],
    ['QHY5III174M', 5.86, 1920, 1200],
    ['QHY5III462C', 2.9, 1920, 1080],
    ['QHY5III485C', 2.9, 3864, 2180],
    ['QHY163M / C', 3.8, 4656, 3522],
    ['QHY183M / C', 2.4, 5544, 3684],
    ['QHY268M / C', 3.76, 6280, 4210],
    ['QHY294M / C Pro', 4.63, 4164, 2796],
    ['QHY533M / C', 3.76, 3008, 3008],
    ['QHY600M / C', 3.76, 9576, 6388],
  ]],
  ['Player One', [
    ['Player One Ares-M / C Pro', 3.76, 3008, 3008],
    ['Player One Mars-C II', 2.9, 1920, 1080],
    ['Player One Poseidon-M / C Pro', 3.76, 6252, 4176],
    ['Player One Uranus-C', 2.9, 3856, 2180],
  ]],
  ['ToupTek, SVBony', [
    ['ToupTek ATR2600M / C', 3.76, 6224, 4168],
    ['ToupTek ATR533M / C', 3.76, 3008, 3008],
    ['SVBony SV605CC', 3.76, 3008, 3008],
    ['SVBony SV705C', 2.9, 3840, 2160],
    ['SVBony SV905C', 2.9, 1920, 1080],
  ]],
  ['Canon', [
    ['Canon EOS 60D / 7D / 550D–700D (18 MP)', 4.3, 5184, 3456],
    ['Canon EOS 80D / 200D / 250D / 2000D (24 MP)', 3.72, 6000, 4000],
    ['Canon EOS 90D / R7 (32.5 MP)', 3.2, 6960, 4640],
    ['Canon EOS 6D', 6.54, 5472, 3648],
    ['Canon EOS 6D Mark II', 5.67, 6240, 4160],
    ['Canon EOS 5D Mark III', 6.25, 5760, 3840],
    ['Canon EOS 5D Mark IV', 5.36, 6720, 4480],
    ['Canon EOS R / Ra', 5.36, 6720, 4480],
    ['Canon EOS RP', 5.75, 6240, 4160],
    ['Canon EOS R6', 6.56, 5472, 3648],
    ['Canon EOS R5', 4.39, 8192, 5464],
  ]],
  ['Nikon, Sony, Fujifilm', [
    ['Nikon D5300 / D5600 / D7200 (24 MP)', 3.89, 6000, 4000],
    ['Nikon D750', 5.97, 6016, 4016],
    ['Nikon D810A', 4.88, 7360, 4912],
    ['Nikon Z6 / Z6 II', 5.9, 6048, 4024],
    ['Sony A7 III', 5.93, 6000, 4000],
    ['Sony A7R IV / V', 3.76, 9504, 6336],
    ['Fujifilm X-T3 / X-T4 (26 MP)', 3.76, 6240, 4160],
  ]],
].map(([group, items]) => [group, items.map(([name, px, w, h]) => ({ name, px, w, h }))]);

export const TELESCOPES = [
  ['Askar', [
    ['Askar FRA300 Pro', 300, 60],
    ['Askar FRA400', 400, 72],
    ['Askar FRA500', 500, 90],
    ['Askar FRA600', 600, 108],
    ['Askar 65PHQ', 416, 65],
    ['Askar SQA55', 264, 55],
    ['Askar SQA85', 408, 85],
  ]],
  ['Celestron', [
    ['Celestron RASA 8', 400, 203],
    ['Celestron RASA 11', 620, 279],
    ['Celestron C8 / EdgeHD 8', 2032, 203],
    ['Celestron C9.25 / EdgeHD 9.25', 2350, 235],
    ['Celestron C11 / EdgeHD 11', 2800, 280],
  ]],
  ['GSO and other RCs', [
    ['RC6 (152 mm f/9)', 1370, 152],
    ['RC8 (203 mm f/8)', 1624, 203],
    ['RC10 (254 mm f/8)', 2000, 254],
  ]],
  ['Sky-Watcher', [
    ['Sky-Watcher Evolux 62ED', 400, 62],
    ['Sky-Watcher Evolux 82ED', 530, 82],
    ['Sky-Watcher Evostar 72ED', 420, 72],
    ['Sky-Watcher Evostar 80ED', 600, 80],
    ['Sky-Watcher Evostar 100ED', 900, 100],
    ['Sky-Watcher Esprit 80ED', 400, 80],
    ['Sky-Watcher Esprit 100ED', 550, 100],
    ['Sky-Watcher Esprit 120ED', 840, 120],
    ['Sky-Watcher Esprit 150ED', 1050, 150],
    ['Sky-Watcher 130PDS', 650, 130],
    ['Sky-Watcher 150PDS', 750, 150],
    ['Sky-Watcher 200PDS', 1000, 200],
    ['Sky-Watcher Quattro 150P', 600, 150],
    ['Sky-Watcher Quattro 200P', 800, 200],
  ]],
  ['Takahashi', [
    ['Takahashi FSQ-85EDX', 450, 85],
    ['Takahashi FSQ-106EDX4', 530, 106],
    ['Takahashi Epsilon-130D', 430, 130],
    ['Takahashi Epsilon-160ED', 530, 160],
  ]],
  ['William Optics', [
    ['William Optics RedCat 51', 250, 51],
    ['William Optics RedCat 61', 300, 61],
    ['William Optics RedCat 71', 350, 71],
    ['William Optics Zenithstar 61', 360, 61],
    ['William Optics Zenithstar 73', 430, 73],
    ['William Optics GT81', 478, 81],
    ['William Optics FLT 91', 540, 91],
  ]],
  ['ZWO', [
    ['ZWO FF65', 416, 65],
    ['ZWO FF80', 600, 80],
    ['ZWO FF107', 749, 107],
  ]],
  ['Camera lenses', [
    ['Lens 14 mm', 14, null],
    ['Lens 17 mm', 17, null],
    ['Lens 24 mm', 24, null],
    ['Lens 35 mm', 35, null],
    ['Lens 50 mm', 50, null],
    ['Lens 85 mm', 85, null],
    ['Lens 100 mm', 100, null],
    ['Lens 135 mm (e.g. Samyang 135 f/2)', 135, 67.5],
    ['Lens 200 mm', 200, null],
    ['Lens 300 mm', 300, null],
    ['Lens 400 mm', 400, null],
  ]],
].map(([group, items]) => [group, items.map(([name, fl, ap]) => ({ name, fl, ap }))]);

// Reducers, flatteners and Barlows: what they multiply the focal length by.
export const REDUCERS = [
  { name: 'None', f: 1 },
  { name: 'Flattener (1.0×)', f: 1, flat: true },
  { name: '0.9× reducer', f: 0.9 },
  { name: '0.85× reducer', f: 0.85 },
  { name: '0.8× reducer', f: 0.8 },
  { name: '0.75× reducer', f: 0.75 },
  { name: '0.72× reducer', f: 0.72 },
  { name: '0.7× reducer', f: 0.7 },
  { name: '0.67× reducer', f: 0.67 },
  { name: '0.63× reducer', f: 0.63 },
  { name: '0.5× reducer', f: 0.5 },
  { name: '1.5× Barlow', f: 1.5 },
  { name: '2× Barlow', f: 2 },
];

// Guide scopes: focal length (mm). The off-axis guider uses the telescope's.
export const GUIDE_SCOPES = [
  { name: 'Off-axis guider', fl: null, oag: true },
  { name: '30 mm guide scope (120 mm)', fl: 120 },
  { name: '32 mm guide scope (120–130 mm)', fl: 125 },
  { name: '50 mm guide scope (162–200 mm)', fl: 180 },
  { name: '50 mm ED guide scope (242 mm)', fl: 242 },
  { name: '60 mm guide scope (240 mm)', fl: 240 },
];

// Guide cameras: names from CAMERAS, so their sizes stay in one place.
export const GUIDE_CAMERAS = [
  'ZWO ASI120MM / MC (Mini)', 'ZWO ASI174MM / MC (Mini)', 'ZWO ASI178MM / MC', 'ZWO ASI220MM Mini',
  'ZWO ASI290MM / MC (Mini)', 'ZWO ASI462MM / MC', 'ZWO ASI662MC', 'ZWO ASI678MM / MC', 'ZWO ASI715MC',
  'QHY5L-II M / C', 'QHY5III174M', 'QHY5III462C', 'Player One Mars-C II', 'SVBony SV905C',
];

export const allCameras = () => CAMERAS.flatMap(([, items]) => items);
export const allTelescopes = () => TELESCOPES.flatMap(([, items]) => items);
export const cameraNamed = (name) => allCameras().find((c) => c.name === name) || null;
export const telescopeNamed = (name) => allTelescopes().find((t) => t.name === name) || null;
export const reducerNamed = (name) => REDUCERS.find((r) => r.name === name) || null;
export const guideScopeNamed = (name) => GUIDE_SCOPES.find((g) => g.name === name) || null;

// Guide image scale in ″/px, or null when something is missing.
export function guideScale(rig) {
  const cam = cameraNamed(rig.guideCamera);
  const scope = guideScopeNamed(rig.guideScope);
  if (!cam || !rig.guideScope) return null;
  const fl = scope?.oag ? rig.focalLength : (rig.guideFocalLength || scope?.fl);
  if (!fl) return null;
  return (206.265 * cam.px) / fl;
}
