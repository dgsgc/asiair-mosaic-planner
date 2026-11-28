// Ready-made equipment for the rig form. Picking an item fills in the numbers;
// every number can still be edited, and "Other" leaves them as typed.
//
// Cameras: pixel size (µm) and image size (px) at bin 1, as the makers give
// them (the effective image, not the total with overscan). Checked against
// makers' and retailers' pages on 28 Nov 2026. DSLR and mirrorless pixel sizes are worked out from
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
    ['ZWO ASI432MM', 9.0, 1608, 1104],
    ['ZWO ASI462MM / MC', 2.9, 1936, 1096],
    ['ZWO ASI482MC', 5.8, 1920, 1080],
    ['ZWO ASI485MC', 2.9, 3840, 2160],
    ['ZWO ASI533MM / MC Pro', 3.76, 3008, 3008],
    ['ZWO ASI585MC (Pro)', 2.9, 3840, 2160],
    ['ZWO ASI662MC', 2.9, 1920, 1080],
    ['ZWO ASI664MC', 2.9, 2704, 1536],
    ['ZWO ASI676MC', 2.0, 3552, 3552],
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
    ['QHY174M / C-GPS', 5.86, 1920, 1200],
    ['QHY178M / C', 2.4, 3072, 2048],
    ['QHY5III462C', 2.9, 1920, 1080],
    ['QHY5III485C', 2.9, 3864, 2180],
    ['QHY5III585C', 2.9, 3856, 2180],
    ['QHY5III678M / C', 2.0, 3856, 2180],
    ['QHY5III715C', 1.45, 3840, 2192],
    ['QHY128C', 5.97, 6036, 4028],
    ['QHY163M / C', 3.8, 4656, 3522],
    ['QHY183M / C', 2.4, 5544, 3684],
    ['QHY268M / C', 3.76, 6252, 4176],
    ['QHY294M / C Pro', 4.63, 4164, 2796],
    ['QHY367C', 4.88, 7376, 4938],
    ['QHY410C', 5.94, 6072, 4044],
    ['QHY411M / C', 3.76, 14208, 10656],
    ['QHY533M / C', 3.76, 3008, 3008],
    ['QHY600M / C', 3.76, 9576, 6388],
  ]],
  ['Player One', [
    ['Player One Ares-M / C Pro', 3.76, 3008, 3008],
    ['Player One Ceres-C', 3.75, 1304, 976],
    ['Player One Mars-M / Mars-M II', 2.9, 1944, 1096],
    ['Player One Mars-C II', 2.9, 1936, 1100],
    ['Player One Neptune-C II', 2.9, 2712, 1538],
    ['Player One Neptune-M', 2.4, 3096, 2078],
    ['Player One Poseidon-M / C Pro', 3.76, 6252, 4176],
    ['Player One Uranus-C', 2.9, 3856, 2180],
    ['Player One Zeus 455M / C Pro', 3.76, 9576, 6388],
  ]],
  ['ToupTek, SVBony, Atik', [
    ['ToupTek ATR2600M / C', 3.76, 6224, 4168],
    ['ToupTek ATR533M / C', 3.76, 3008, 3008],
    ['SVBony SV305', 2.9, 1920, 1080],
    ['SVBony SV405CC', 4.63, 4144, 2822],
    ['SVBony SV505C', 2.9, 2712, 1538],
    ['SVBony SV605CC / SV605MC', 3.76, 3008, 3008],
    ['SVBony SV705C', 2.9, 3856, 2180],
    ['SVBony SV905C', 3.75, 1280, 960],
    ['Atik Horizon', 3.8, 4644, 3506],
    ['Atik 460EX', 4.54, 2750, 2200],
    ['Atik 383L+', 5.4, 3326, 2504],
  ]],
  ['By sensor (Altair, Moravian, Risingcam and other makes)', [
    ['Sony IMX571 APS-C (26 MP)', 3.76, 6248, 4176],
    ['Sony IMX455 full frame (61 MP)', 3.76, 9576, 6388],
    ['Sony IMX533 1″ square (9 MP)', 3.76, 3008, 3008],
    ['Sony IMX294 4/3″ (11.7 MP)', 4.63, 4144, 2822],
    ['Sony IMX585 1/1.2″ (8.3 MP)', 2.9, 3840, 2160],
    ['Sony IMX183 1″ (20 MP)', 2.4, 5496, 3672],
    ['Panasonic MN34230 4/3″ (16 MP)', 3.8, 4656, 3520],
    ['Kodak KAF-8300 (8.3 MP)', 5.4, 3326, 2504],
    ['Sony ICX694 (6 MP)', 4.54, 2750, 2200],
  ]],
  ['Canon', [
    ['Canon EOS 40D', 5.7, 3888, 2592],
    ['Canon EOS 50D', 4.7, 4752, 3168],
    ['Canon EOS 450D / 1000D / 1100D (12 MP)', 5.2, 4272, 2848],
    ['Canon EOS 60D / 7D / 550D–700D (18 MP)', 4.3, 5184, 3456],
    ['Canon EOS 77D / 80D / 200D / 250D / 800D / 2000D / M50 (24 MP)', 3.72, 6000, 4000],
    ['Canon EOS 90D / R7 (32.5 MP)', 3.2, 6960, 4640],
    ['Canon EOS 6D', 6.54, 5472, 3648],
    ['Canon EOS 6D Mark II', 5.67, 6240, 4160],
    ['Canon EOS 5D Mark II', 6.4, 5616, 3744],
    ['Canon EOS 5D Mark III', 6.25, 5760, 3840],
    ['Canon EOS 5D Mark IV', 5.36, 6720, 4480],
    ['Canon EOS R / Ra', 5.36, 6720, 4480],
    ['Canon EOS RP', 5.75, 6240, 4160],
    ['Canon EOS R6', 6.56, 5472, 3648],
    ['Canon EOS R6 Mark II / R8', 5.97, 6000, 4000],
    ['Canon EOS R5', 4.39, 8192, 5464],
  ]],
  ['Nikon', [
    ['Nikon D5100 / D7000 (16 MP)', 4.78, 4928, 3264],
    ['Nikon D3300 / D5300 / D5600 / D7200 (24 MP)', 3.89, 6000, 4000],
    ['Nikon D500 / D7500 (20.9 MP)', 4.2, 5568, 3712],
    ['Nikon D750', 5.97, 6016, 4016],
    ['Nikon D810 / D810A', 4.88, 7360, 4912],
    ['Nikon D850 / Z7 / Z7 II', 4.35, 8256, 5504],
    ['Nikon Z5 / Z6 / Z6 II', 5.9, 6048, 4024],
  ]],
  ['Sony', [
    ['Sony A6000 / A6400 / A6600 (24 MP)', 3.9, 6000, 4000],
    ['Sony A7S / A7S II (12 MP)', 8.4, 4240, 2832],
    ['Sony A7 II / A7 III', 5.93, 6000, 4000],
    ['Sony A7 IV', 5.1, 7008, 4672],
    ['Sony A7R III', 4.5, 7952, 5304],
    ['Sony A7R IV / V', 3.76, 9504, 6336],
  ]],
  ['Fujifilm, OM System, Pentax', [
    ['Fujifilm X-T2 / X-T20 / X-T30 (24 MP)', 3.9, 6000, 4000],
    ['Fujifilm X-T3 / X-T4 (26 MP)', 3.76, 6240, 4160],
    ['Fujifilm X-T5 / X-H2 (40 MP)', 3.03, 7728, 5152],
    ['Olympus / OM System 4/3 (16 MP)', 3.75, 4608, 3456],
    ['Olympus / OM System 4/3 (20 MP)', 3.3, 5184, 3888],
    ['Pentax K-1 / K-1 II', 4.86, 7360, 4912],
  ]],
].map(([group, items]) => [group, items.map(([name, px, w, h]) => ({ name, px, w, h }))]);

export const TELESCOPES = [
  ['Askar', [
    ['Askar FRA300 Pro', 300, 60],
    ['Askar FRA400', 400, 72],
    ['Askar FRA500', 500, 90],
    ['Askar FRA600', 600, 108],
    ['Askar FMA180 Pro', 180, 40],
    ['Askar FMA230 (with its 0.84× reducer)', 230, 50],
    ['Askar 71F', 490, 71],
    ['Askar 103APO', 700, 103],
    ['Askar 107PHQ', 749, 107],
    ['Askar 120APO', 840, 120],
    ['Askar 140APO', 980, 140],
    ['Askar 65PHQ', 416, 65],
    ['Askar SQA55', 264, 55],
    ['Askar SQA85', 408, 85],
  ]],
  ['Celestron', [
    ['Celestron RASA 8', 400, 203],
    ['Celestron RASA 11', 620, 279],
    ['Celestron C6', 1500, 150],
    ['Celestron C8 / EdgeHD 8', 2032, 203],
    ['Celestron C9.25 / EdgeHD 9.25', 2350, 235],
    ['Celestron C11 / EdgeHD 11', 2800, 280],
    ['Celestron C14 / EdgeHD 14', 3910, 356],
  ]],
  ['Ritchey–Chrétien (GSO, Astro-Tech, TS and others)', [
    ['RC6 (152 mm f/9)', 1370, 152],
    ['RC8 (203 mm f/8)', 1624, 203],
    ['RC10 (254 mm f/8)', 2032, 254],
    ['RC12 (305 mm f/8)', 2432, 305],
  ]],
  ['Explore Scientific, Meade, Sharpstar', [
    ['Explore Scientific ED80', 480, 80],
    ['Explore Scientific ED102', 714, 102],
    ['Explore Scientific ED127', 952, 127],
    ['Meade 8″ ACF f/10', 2000, 203],
    ['Meade 10″ ACF f/10', 2500, 254],
    ['Meade 12″ ACF f/10', 3048, 305],
    ['Sharpstar 15028HNT', 420, 150],
  ]],
  ['Sky-Watcher', [
    ['Sky-Watcher Evolux 62ED', 400, 62],
    ['Sky-Watcher Evolux 82ED', 530, 82],
    ['Sky-Watcher Evostar 72ED', 420, 72],
    ['Sky-Watcher Evostar 80ED', 600, 80],
    ['Sky-Watcher Evostar 100ED', 900, 100],
    ['Sky-Watcher Evostar 120ED', 900, 120],
    ['Sky-Watcher Evostar 150ED', 1200, 150],
    ['Sky-Watcher Esprit 80ED', 400, 80],
    ['Sky-Watcher Esprit 100ED', 550, 100],
    ['Sky-Watcher Esprit 120ED', 840, 120],
    ['Sky-Watcher Esprit 150ED', 1050, 150],
    ['Sky-Watcher 130PDS', 650, 130],
    ['Sky-Watcher 150PDS', 750, 150],
    ['Sky-Watcher 200PDS', 1000, 200],
    ['Sky-Watcher Quattro 150P', 600, 150],
    ['Sky-Watcher Quattro 200P', 800, 200],
    ['Sky-Watcher Quattro 250P', 1000, 250],
    ['Sky-Watcher Skymax 127', 1540, 127],
    ['Sky-Watcher Skymax 150', 1800, 150],
  ]],
  ['Takahashi', [
    ['Takahashi FSQ-85EDX', 450, 85],
    ['Takahashi FSQ-106EDX4', 530, 106],
    ['Takahashi FSQ-130ED', 650, 130],
    ['Takahashi FC-76DCU', 570, 76],
    ['Takahashi FC-100DF', 740, 100],
    ['Takahashi TOA-130', 1000, 130],
    ['Takahashi Epsilon-130D', 430, 130],
    ['Takahashi Epsilon-160ED', 530, 160],
    ['Takahashi Epsilon-180ED', 500, 180],
  ]],
  ['William Optics', [
    ['William Optics RedCat 51', 250, 51],
    ['William Optics RedCat 61', 300, 61],
    ['William Optics RedCat 71', 348, 71],
    ['William Optics Zenithstar 61', 360, 61],
    ['William Optics Zenithstar 73', 430, 73],
    ['William Optics GT71', 420, 71],
    ['William Optics GT81', 478, 81],
    ['William Optics FLT 91', 540, 91],
    ['William Optics GT102', 703, 102],
    ['William Optics FLT 120', 780, 120],
    ['William Optics FLT 132', 925, 132],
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
    ['Askar ACL200 (200 mm f/4)', 200, 50],
    ['Sigma 105 mm f/1.4 Art', 105, 75],
    ['Canon EF 200 mm f/2.8L', 200, 71],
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
  { name: '0.65× reducer', f: 0.65 },
  { name: '0.63× reducer', f: 0.63 },
  { name: '0.6× reducer', f: 0.6 },
  { name: '0.5× reducer', f: 0.5 },
  { name: '0.33× reducer (SCT)', f: 0.33 },
  { name: '1.5× Barlow', f: 1.5 },
  { name: '2× Barlow', f: 2 },
];

// Guide scopes: focal length (mm). The off-axis guider uses the telescope's.
export const GUIDE_SCOPES = [
  { name: 'Off-axis guider', fl: null, oag: true },
  { name: '30 mm guide scope (120 mm)', fl: 120 },
  { name: '32 mm guide scope (120–130 mm)', fl: 125 },
  { name: '40 mm guide scope (160 mm)', fl: 160 },
  { name: '50 mm guide scope (162–200 mm)', fl: 180 },
  { name: '50 mm ED guide scope (242 mm)', fl: 242 },
  { name: '60 mm guide scope (240 mm)', fl: 240 },
  { name: '60 mm ED guide scope (300–360 mm)', fl: 330 },
  { name: '80 mm guide scope (400 mm)', fl: 400 },
];

// Guide cameras: names from CAMERAS, so their sizes stay in one place.
export const GUIDE_CAMERAS = [
  'ZWO ASI120MM / MC (Mini)', 'ZWO ASI174MM / MC (Mini)', 'ZWO ASI178MM / MC', 'ZWO ASI220MM Mini',
  'ZWO ASI290MM / MC (Mini)', 'ZWO ASI462MM / MC', 'ZWO ASI662MC', 'ZWO ASI678MM / MC', 'ZWO ASI715MC', 'ZWO ASI432MM',
  'QHY5L-II M / C', 'QHY5III174M', 'QHY5III462C', 'QHY5III678M / C', 'QHY5III715C',
  'Player One Ceres-C', 'Player One Mars-M / Mars-M II', 'Player One Mars-C II', 'Player One Neptune-M', 'SVBony SV305', 'SVBony SV905C',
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
