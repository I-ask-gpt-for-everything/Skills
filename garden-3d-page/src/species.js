// What each species looks like in this page. Heights and widths are metres for an established plant.
// form: mound (shrub), grass (tuft). `fl` adds flowers: dots (small flowers on the surface), spike or ball (stems above the foliage).

export const TREES = {
  'Punica granatum': { gr: 'Ροδιά', H: 3.3, clear: 1.0, k: 1.3, stems: 3, tr: 0.065, bark: ['furrow', '#84745f'], leaf: ['lance', 0.4, '#5a8f36'], fruit: { col: '#d5472b', n: 30, s: 0.05 } },
  'Citrus lemon': { gr: 'Λεμονιά', H: 3.3, clear: 1.05, k: 1.25, tr: 0.085, bark: ['smooth', '#77705c'], leaf: ['ovate', 0.5, '#2f6a2c'], fruit: { col: '#efd036', n: 40, s: 0.03, long: 1.3 } },
  'Prunus armeniaca': { gr: 'Βερικοκιά', H: 4.0, clear: 1.35, k: 1.4, tr: 0.11, bark: ['furrow', '#5f5046'], leaf: ['round', 0.5, '#4f8a3a'], fruit: { col: '#f0a23c', n: 36, s: 0.023 } },
  'Pyrus communis': { gr: 'Αχλαδιά', H: 4.8, clear: 1.5, k: 1.2, tr: 0.11, tall: 1, bark: ['furrow', '#5d564c'], leaf: ['ovate', 0.5, '#467f35'] },
  'Platanus orientalis': { gr: 'Πλάτανος', H: 8.6, clear: 3.4, k: 1.0, tr: 0.26, scaff: 7, bark: ['mottle', '#bfb89c'], leaf: ['plane', 0.6, '#5f8f42'], cpc: 95 },
  'Pinus pinea': { gr: 'Κουκουναριά', H: 8.8, clear: 5.6, k: 1.05, tr: 0.24, umbrella: 1, scaff: 7, bark: ['plate', '#6e4a34'], leaf: ['needle', 0.7, '#47703a'], cpc: 90 },
  "Prunus serrulata 'kanzan'": { gr: 'Ιαπωνική κερασιά ‘Kanzan’', H: 4.6, clear: 1.6, k: 1.35, tr: 0.1, vase: 1, bark: ['cherry', '#6a3f33'], leaf: ['ovate', 0.5, '#7a8a4a'], bloom: { col: '#e98bb6', frac: 0.72 } },
  'Citrus japonica': { gr: 'Κουμκουάτ', H: 2.4, clear: 0.85, k: 1.05, tr: 0.055, bark: ['smooth', '#77705c'], leaf: ['small', 0.42, '#2f6d2e'], fruit: { col: '#f08a1e', n: 60, s: 0.022, long: 1.25 } },
  'Cercis siliquastrum': { gr: 'Κουτσουπιά', H: 4.3, clear: 1.2, k: 1.3, stems: 3, tr: 0.075, bark: ['furrow', '#4f463f'], leaf: ['heart', 0.5, '#6f9a52'], bloom: { col: '#c64f9c', frac: 0.82 }, cauli: 1 },
};

// Finished 3D Plants from the plant library. `scale` fits the model to the size drawn in the plan.
export const MODELS = {
  'Olea europaea multistem': { gr: 'Ελιά', glb: 'olive', scale: 0.78, R: 2.1, H: 3.9 },
  'Arbutus unedo multistem': { gr: 'Κουμαριά', glb: 'strawberry', scale: 0.8, R: 1.6, H: 3.6 },
  'Ceratonia siliqua': { gr: 'Χαρουπιά', glb: 'carob', scale: 0.58, R: 2.3, H: 3.5 },
  'Cupressus sempervirens': { gr: 'Κυπαρίσσι', glb: 'cypress', scale: 0.72, R: 0.95, H: 8.6 },
};

// Shrub fields. shape: dome (cushion), upright (taller than wide, stems tucked in at the foot), mat (ground cover), ball.
// loose: share of shoots that stand out of the outline. dense: more leaves. cs: leaf card size factor.
// fl.key on the leaf surface: dots, tiny, rock, umbel, pea, caper. On stems: spike, lav, panicle, tier, ball, thistle, drum, cyme.
// fl.own: the flower picture carries its own colours.
const S = {
  // tall Mediterranean shrubs
  'Atriplex halimus': { gr: 'Αλιμιά', h: 1.5, w: 1.5, leaf: 'small', col: '#b9c2b4', loose: 0.18, cs: 1.0 },
  'Medicago arborea': { gr: 'Μηδική η δενδρώδης', h: 1.4, w: 1.3, leaf: 'trifoliate', col: '#7f9763', loose: 0.2, fl: { key: 'pea', col: '#f0a81e', k: 0.16 } },
  'Spartium junceum': { gr: 'Σπάρτο', form: 'grass', h: 2.0, w: 1.2, col: '#5f8650', blades: 12, fl: { key: 'spike', col: '#f4d21f', k: 16, len: 1.9, low: 0.2, lean: 0.5, sink: 0, wide: 0.42 } },
  'Perovskia atriplicifolia': { gr: 'Περόβσκια', h: 0.5, w: 0.8, leaf: 'lance', col: '#a9b3a3', shape: 'upright', fl: { key: 'panicle', col: '#8f8fd8', k: 14, len: 0.95, low: 0.3, lean: 0.5, sink: 0.4, wide: 0.55 } },
  'Elaeagnus × ebbingei': { gr: 'Ελαίαγνος', h: 1.9, w: 1.6, leaf: 'ovate', col: '#7a8c62', loose: 0.15 },
  'Phillyrea angustifolia': { gr: 'Φιλλύρεα', h: 1.8, w: 1.4, leaf: 'lance', col: '#3f5c35', dense: 1.2, cs: 0.85 },
  // medium shrubs 1
  'Teucrium marum': { gr: 'Τεύκριο (γατόχορτο)', h: 0.3, w: 0.55, leaf: 'small', col: '#aab6a6', dense: 1.2, fl: { key: 'tiny', col: '#d66fb0', k: 0.5 } },
  'Eryngium planum': { gr: 'Ερύγγιο', h: 0.16, w: 0.42, leaf: 'ovate', col: '#5f8058', shape: 'mat', fl: { key: 'thistle', col: '#7f93d2', k: 7, len: 0.8, low: 0.4, lean: 0.35, sink: 0.1 } },
  'Cistus salviifolius': { gr: 'Λαδανιά (κίστος)', h: 0.5, w: 0.95, leaf: 'small', col: '#6f8659', fl: { key: 'rock', col: '#ffffff', k: 0.3 } },
  "Myrtus communis 'tarentina'": { gr: 'Μυρτιά ‘Tarentina’', h: 0.8, w: 0.85, leaf: 'small', col: '#35582e', shape: 'ball', dense: 1.5, cs: 0.72 },
  'Westringia fruticosa': { gr: 'Γουεστρίγκια', h: 0.95, w: 1.15, leaf: 'linear', col: '#8fa08b', dense: 1.3, fl: { key: 'tiny', col: '#f1eef8', k: 0.22 } },
  'Achillea umbellata': { gr: 'Αχίλλεια', h: 0.14, w: 0.5, leaf: 'small', col: '#c3cbc0', shape: 'mat', fl: { key: 'umbel', col: '#ffffff', k: 0.5, size: 0.9 } },
  // medium shrubs 2
  'Lavandula dentata': { gr: 'Λεβάντα η οδοντωτή', h: 0.6, w: 0.85, leaf: 'linear', col: '#8f9e87', dense: 1.2, fl: { key: 'lav', col: '#9a86d6', k: 34, len: 0.42, low: 0.4, lean: 0.7, sink: 0.25, wide: 0.7 } },
  'Scabiosa cretica': { gr: 'Σκαμπιόζα Κρήτης', h: 0.45, w: 0.7, leaf: 'lance', col: '#a3b19d', fl: { key: 'ball', col: '#c2abe6', k: 9, len: 0.4, low: 0.35, lean: 0.8, sink: 0.2, wide: 1 } },
  'Phlomis fruticosa': { gr: 'Ασφάκα', h: 0.9, w: 1.15, leaf: 'ovate', col: '#98a584', fl: { key: 'tier', own: 1, k: 16, len: 0.5, low: 0.45, lean: 0.75, sink: 0.35, wide: 0.7 } },
  'Euphorbia characias': { gr: 'Γαλατσίδα (ευφόρβια)', h: 0.55, w: 0.9, leaf: 'linear', col: '#7d9a86', fl: { key: 'cyme', col: '#c3d64a', k: 9, len: 0.5, low: 0.3, lean: 0.9, sink: 0.5, wide: 0.7 } },
  "Helianthemum × 'fire dragon'": { gr: 'Ηλιάνθεμο ‘Fire Dragon’', h: 0.22, w: 0.6, leaf: 'small', col: '#93a48c', fl: { key: 'rock', col: '#ef5a2c', k: 0.4, size: 0.6 } },
  "Teucrium fruticans 'azureum'": { gr: 'Τεύκριο ‘Azureum’', h: 1.1, w: 1.25, leaf: 'small', col: '#aab7af', loose: 0.22, fl: { key: 'tiny', col: '#6f84dc', k: 0.3, size: 1.1 } },
  // groundcovers and low grasses
  'Crithmum maritimum': { gr: 'Κρίταμο', h: 0.35, w: 0.6, leaf: 'fleshy', col: '#8fae8c', fl: { key: 'umbel', col: '#dfe38a', k: 0.3 } },
  'Teucrium aureum': { gr: 'Τεύκριο το χρυσό', h: 0.14, w: 0.5, leaf: 'small', col: '#b9bd96', shape: 'mat', fl: { key: 'umbel', col: '#f0dd4e', k: 0.45, size: 0.8 } },
  'Festuca amethystina': { gr: 'Φεστούκα', form: 'grass', h: 0.33, w: 0.45, col: '#7f9ca4', blades: 9 },
  'Frankenia laevis': { gr: 'Φρανκένια', h: 0.08, w: 0.65, leaf: 'linear', col: '#5f7d57', shape: 'mat', fl: { key: 'tiny', col: '#ec8fbd', k: 0.4, size: 0.8 } },
  'Sesleria autumnalis': { gr: 'Σεσλέρια', form: 'grass', h: 0.42, w: 0.5, col: '#9ab653', blades: 9 },
  'Capparis spinosa': { gr: 'Κάππαρη', h: 0.38, w: 1.3, leaf: 'round', col: '#6a9062', shape: 'mat', lobes: 3, loose: 0.3, fl: { key: 'caper', own: 1, k: 0.1, size: 1.25 } },
  // ornamental mix
  'Stipa barbata': { gr: 'Στίπα', form: 'grass', h: 0.5, w: 0.5, col: '#a9aa76', blades: 7, plume: { col: '#ece6cf', len: 0.95 } },
  'Allium sphaerocephalon': { gr: 'Άλλιο', form: 'grass', h: 0.3, w: 0.25, col: '#7f9c6a', blades: 4, fl: { key: 'drum', col: '#8e2f5e', k: 5, len: 0.72, low: 0.2, lean: 0.25, sink: 0, inside: 0.3 } },
  // monocultures
  'Pistacia lentiscus': { gr: 'Σχίνος', h: 1.25, w: 1.9, lobes: 4, leaf: 'pinnate', col: '#3f6038', shape: 'dome', dense: 1.25, fruit: { col: '#b3261e', n: 14, s: 0.012 } },
  // medium shrubs 3
  'Centaurea ragusina': { gr: 'Κενταύρια', h: 0.42, w: 0.65, leaf: 'pinnatifid', col: '#d3d9d1', fl: { key: 'ball', col: '#f0d235', k: 5, len: 0.36, low: 0.5, lean: 0.7, sink: 0.15, wide: 1 } },
  // existing planting named in the current-condition plan
  'Pittosporum tobira': { gr: 'Πιττόσπορο', h: 1.5, w: 1.6, leaf: 'whorl', col: '#3c6a35', shape: 'dome', dense: 1.3 },
  'Juniperus': { gr: 'Γιουνίπερος', h: 0.45, w: 1.6, leaf: 'scale', col: '#5f8072', shape: 'mat', lobes: 4, loose: 0.3 },
  'Abelia × grandiflora': { gr: 'Αβέλια', h: 1.3, w: 1.4, leaf: 'small', col: '#5b7a3f', loose: 0.22, fl: { key: 'tiny', col: '#fbeef2', k: 0.22, size: 1.2 } },
};
export const SHRUBS = S;

// Fill with one row per bed layer of the new drawing: [layer code, Greek name, [Latin names]].
export const MIX_BY_LAYER = [];
