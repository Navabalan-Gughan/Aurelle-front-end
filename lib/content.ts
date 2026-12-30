export const NAV = [
  { href: "#experience", label: "Experience", sections: ["experience", "essence"] },
  { href: "#formula", label: "Formula", sections: ["film"] },
  { href: "#ingredients", label: "Ingredients", sections: ["ingredients"] },
  { href: "#product", label: "Product", sections: ["product", "ritual", "gallery"] },
];

export const INGREDIENTS = [
  { name: "Vitamin C", text: "The bright note. Citrus gold, drawn as light leaving the fruit in every direction." },
  { name: "Hyaluronic Acid", text: "The water note. Clear beads strung along a slow helix, weightless and cool." },
  { name: "Botanical Extracts", text: "The green note. Bronze-veined leaves unfolding through a drift of pollen." },
];

export const FILM = [
  { key: "essence", title: "The Essence", text: "It begins as one drop, then another. They meet, and there is no seam." },
  { key: "formula", title: "The Formula", text: "Citrus, water and leaf, held in orbit around a single golden serum." },
  { key: "texture", title: "The Texture", text: "Slow as honey, clear as glass. It folds before it falls." },
  { key: "design", title: "The Design", text: "A block of crystal with a drop missing from its centre. The serum fills the space." },
  { key: "experience", title: "The Experience", text: "Glass, metal, liquid and light, in one object made for the hand." },
];

export const RITUAL = [
  { title: "Prepare the dropper", text: "Draw the cap straight up and let the pipette fill." },
  { title: "Apply a few drops", text: "Hold it still. Each drop gathers, stretches and lets go by itself." },
  { title: "Gently spread the serum", text: "One long, light stroke, from the centre outward." },
];

export const DETAILS = [
  ["Volume", "30 ml, 1.0 fl oz"],
  ["Texture", "A smooth, viscous golden fluid with a glassy finish"],
  ["Bottle", "Thick crystal-clear glass around a drop-shaped chamber"],
  ["Dropper", "Champagne-gold metal cap, reeded grip, glass pipette"],
  ["Carton", "Obsidian board with gold foil line work"],
];

/** Hotspots: `p` is a point in bottle space; the rest is the pose the camera flies to. */
export const SPOTS = [
  { title: "The dropper", text: "A solid champagne-gold cap over a glass pipette. The reeded band gives your fingers a grip.", p: [0.29, 1.32, 0], cap: true, ry: 0.3, rx: 0.05, zoom: 2, fy: 1.35, always: true },
  { title: "The chamber", text: "The space inside the glass is the shape of one falling drop. The serum settles into its curve.", p: [0.3, 0.02, 0.46], cap: false, ry: 0, rx: 0, zoom: 2, fy: 0.08, always: false },
  { title: "The signature", text: "The name is set in gold foil on the front face, small enough to find rather than notice.", p: [-0.44, -0.62, 0.47], cap: false, ry: 0.16, rx: 0, zoom: 2.3, fy: -0.6, always: false },
  { title: "The crystal", text: "The walls are thick and the corners are soft, so the edges bend whatever stands behind them.", p: [0.62, 0.62, 0.4], cap: false, ry: -0.72, rx: 0.06, zoom: 1.8, fy: 0.5, always: false },
] as const;

export const CALLOUTS = [
  { text: "Reeded champagne-gold grip", p: [0.29, 1.3, 0], cap: true, left: false },
  { text: "Solid crystal shoulder", p: [0.6, 0.84, 0.2], cap: false, left: false },
  { text: "Drop-shaped chamber", p: [-0.22, 0.16, 0.46], cap: false, left: true },
] as const;

export const STILLS = [
  { file: "bottle-shoulder", ratio: 1, caption: "Crystal shoulder and collar" },
  { file: "serum-folds", ratio: 1.5, caption: "Serum, folding over itself" },
  { file: "chamber", ratio: 0.8, caption: "The drop inside the glass" },
  { file: "dropper", ratio: 1.5, caption: "Dropper, one drop falling" },
  { file: "refraction", ratio: 0.8, caption: "Edge refraction" },
  { file: "serum-drops", ratio: 1.5, caption: "Golden droplets" },
  { file: "cap", ratio: 0.8, caption: "Reeded gold grip" },
  { file: "carton", ratio: 1.5, caption: "Obsidian carton, gold foil" },
];
