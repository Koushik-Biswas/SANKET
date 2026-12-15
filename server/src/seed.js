// Synthetic, schematic pilot data. NOT official boundaries, populations or shelter lists.
// Coordinates are on a 1000 x 560 schematic canvas used by the dashboard map.

export const corridors = [
  { id: 'A', name: 'Corridor A | Balason', focus: 'Mirik - Dudhia - Matigara', purpose: 'Hill-to-plain rainfall, landslide/road disruption and downstream flood exposure', cn: 78, area: 380, lag: 3 },
  { id: 'B', name: 'Corridor B | Dooars', focus: 'Jaldhaka - Murti - Diana', purpose: 'Floodplain inundation, embankment exposure and upstream river-rise signals', cn: 72, area: 620, lag: 4 },
];

export const villages = [
  { id: 'mirik', name: 'Mirik (upper slopes)', corridor: 'A', x: 120, y: 120, pop: 1800, schools: 2, slope: 0.82, floodplain: 0.15, node: 'n1' },
  { id: 'panighata', name: 'Panighata', corridor: 'A', x: 210, y: 210, pop: 1400, schools: 1, slope: 0.6, floodplain: 0.35, node: 'n2' },
  { id: 'dudhia', name: 'Dudhia (bridge / river)', corridor: 'A', x: 300, y: 290, pop: 2200, schools: 2, slope: 0.45, floodplain: 0.8, node: 'n3' },
  { id: 'simulbari', name: 'Simulbari', corridor: 'A', x: 360, y: 380, pop: 1600, schools: 1, slope: 0.3, floodplain: 0.6, node: 'n4' },
  { id: 'matigara', name: 'Matigara (foothills)', corridor: 'A', x: 450, y: 460, pop: 3400, schools: 3, slope: 0.1, floodplain: 0.7, node: 'n5' },
  { id: 'nagrakata', name: 'Nagrakata (upstream)', corridor: 'B', x: 600, y: 110, pop: 2100, schools: 2, slope: 0.35, floodplain: 0.55, node: 'n7' },
  { id: 'chalsa', name: 'Chalsa', corridor: 'B', x: 700, y: 190, pop: 1500, schools: 1, slope: 0.4, floodplain: 0.5, node: 'n8' },
  { id: 'mal', name: 'Mal (river settlements)', corridor: 'B', x: 760, y: 290, pop: 3000, schools: 3, slope: 0.1, floodplain: 0.9, node: 'n9' },
  { id: 'odlabari', name: 'Odlabari', corridor: 'B', x: 650, y: 360, pop: 1700, schools: 1, slope: 0.15, floodplain: 0.65, node: 'n10' },
  { id: 'dhupguri', name: 'Dhupguri (downstream)', corridor: 'B', x: 880, y: 430, pop: 3800, schools: 4, slope: 0.05, floodplain: 0.85, node: 'n11' },
];

export const shelters = [
  { id: 's1', name: 'Shelter A | Hilltop school', node: 'n6', x: 90, y: 300, capacity: 900, status: 'verified', accessible: true },
  { id: 's2', name: 'Shelter B | Community hall', node: 'n12', x: 560, y: 470, capacity: 1500, status: 'provisional', accessible: true },
  { id: 's3', name: 'Shelter C | Tea estate high ground', node: 'n13', x: 860, y: 140, capacity: 1100, status: 'verified', accessible: false },
  { id: 's4', name: 'Shelter D | Block office', node: 'n14', x: 560, y: 250, capacity: 700, status: 'unknown', accessible: true },
];

export const nodes = {
  n1: [120, 120], n2: [210, 210], n3: [300, 290], n4: [360, 380], n5: [450, 460], n6: [90, 300],
  n7: [600, 110], n8: [700, 190], n9: [760, 290], n10: [650, 360], n11: [880, 430], n12: [560, 470],
  n13: [860, 140], n14: [560, 250],
};

// edges: [id, from, to, label, river crossing?]
export const edges = [
  ['e1', 'n1', 'n2', 'Mirik road', false], ['e2', 'n2', 'n3', 'Dudhia descent', false],
  ['e3', 'n3', 'n4', 'Balason bridge', true], ['e4', 'n4', 'n5', 'Matigara link', false],
  ['e5', 'n1', 'n6', 'Ridge track', false], ['e6', 'n2', 'n6', 'Panighata spur', false],
  ['e7', 'n5', 'n12', 'Foothill highway', false], ['e8', 'n4', 'n14', 'Inter-corridor road', false],
  ['e9', 'n14', 'n7', 'Nagrakata road', false], ['e10', 'n7', 'n8', 'Chalsa road', false],
  ['e11', 'n8', 'n13', 'Estate road', false], ['e12', 'n8', 'n9', 'Murti crossing', true],
  ['e13', 'n9', 'n11', 'Embankment road', true], ['e14', 'n10', 'n9', 'Odlabari link', false],
  ['e15', 'n10', 'n12', 'Diana crossing', true], ['e16', 'n14', 'n10', 'Block road', false],
  ['e17', 'n11', 'n13', 'Dhupguri bypass', false], ['e18', 'n3', 'n14', 'Dudhia east road', false],
  ['e19', 'n12', 'n11', 'Plains highway', false],
];

export const sources = [
  { id: 'imd', name: 'IMD APIs (AWS/ARG, nowcast, radar)', resolution: 'Station / radar', latencyMin: 15, access: 'Access request pending', ref: 'R7' },
  { id: 'imerg', name: 'NASA GPM IMERG Early', resolution: '0.1° (~10 km), 30 min', latencyMin: 240, access: 'Open', ref: 'R8' },
  { id: 's1', name: 'Copernicus Sentinel-1 SAR', resolution: '10 m, revisit days', latencyMin: 4320, access: 'Open', ref: 'R9' },
  { id: 'dem', name: 'Copernicus DEM GLO-30', resolution: '30 m DSM, static', latencyMin: 0, access: 'Open', ref: 'R10' },
  { id: 'smap', name: 'NASA SMAP Enhanced L3', resolution: '9 km, daily', latencyMin: 1440, access: 'Open', ref: 'R15' },
  { id: 'cwc', name: 'CWC / India-WRIS river gauges', resolution: 'Gauge points', latencyMin: 60, access: 'Data-sharing agreement needed', ref: '-' },
  { id: 'osm', name: 'OpenStreetMap / Census / DDMA', resolution: 'Vector', latencyMin: 0, access: 'ODbL attribution', ref: 'R11' },
];
