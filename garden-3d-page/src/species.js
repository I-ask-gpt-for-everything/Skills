// Garden-kept heights and leaf-card sizes in metres. Footprint radii come from scene.json.
export const TREES = {
  'Citrus limon': { gr: 'Λεμονιά', h: 1.48, clear: 0.79, minRadius: 0.44, tr: 0.049, bend: 0.077, forks: 4, bark: ['citrus', '#908174'], leaf: 'citrus', card: 0.166, col: '#36642f', fresh: '#54813b', fruit: { col: '#edc532', n: 13, s: 0.026 } },
  'Ficus microcarpa': { gr: 'Φίκος', h: 2.02, clear: 1.23, tr: 0.079, bend: 0.042, forks: 3, bark: ['smooth', '#b6b3aa'], leaf: 'ficus', card: 0.137, col: '#406d36', fresh: '#669447' },
};

export const SHRUBS = {
  'Erigeron karvinskianus': { gr: 'Εριγέρο', h: 0.27, shape: 'mat', leaf: 'erigeron', card: 0.101, col: '#668044', fresh: '#8a9f57', fl: { key: 'daisy', n: 43, size: 0.066, lift: 0.045, own: true } },
  'Pittosporum tobira': { gr: 'Πιττόσπορο', h: 0.61, shape: 'dome', leaf: 'whorl', card: 0.162, col: '#4e7836', fresh: '#73984b', fl: { key: 'cream', n: 14, size: 0.082, lift: 0.038, col: '#fff3db' } },
  'Lavandula angustifolia': { gr: 'Λεβάντα', h: 0.52, shape: 'dome', leaf: 'linear', card: 0.116, col: '#82917a', fresh: '#a1ab94', fl: { key: 'lav', n: 60, lift: 0.25 } },
  'Pistacia lentiscus': { gr: 'Σχίνος', h: 0.48, shape: 'dome', leaf: 'pinnate', card: 0.112, col: '#495c32', fresh: '#687c42', tips: '#76563c' },
  'Nandina domestica': { gr: 'Ναντίνα', h: 1.0, shape: 'canes', leaf: 'nandina', card: 0.287, col: '#668840', fresh: '#929c55', tips: '#a76a46' },
  'Salvia microphylla': { gr: 'Σάλβια μικρόφυλλη', h: 0.72, shape: 'twiggy', leaf: 'salviaLeaf', card: 0.032, col: '#608747', fresh: '#779954', fl: { key: 'salvia', size: 0.088 } },
  'Myrtus communis': { gr: 'Μυρτιά', h: 0.48, shape: 'hedge', leaf: 'myrtleLeaf', card: 0.033, col: '#32562c', fresh: '#48753a', fl: { key: 'myrtle', n: 12, size: 0.055, lift: 0.022, col: '#fffaf0' } },
  "Photinia × fraseri 'Red Robin'": { gr: 'Φωτίνια', h: 1.50, shape: 'upright', leaf: 'photinia', card: 0.196, col: '#426734', fresh: '#628347', flush: 'photiniaFlush' },
  'Hebe (Veronica) sp.': { gr: 'Βερόνικη', h: 0.31, shape: 'dome', leaf: 'hebe', card: 0.090, col: '#3c6337', fresh: '#618348', fl: { key: 'hebeSpike', n: 8, size: 0.072, lift: 0.034, col: '#e7d8ec' } },
};
