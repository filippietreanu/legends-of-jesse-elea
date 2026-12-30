// The plan of Transylvania: where everything is. x runs west to east, z runs north to south; the sea is at 30 and the sky ends at 96.
// The island is made by hand (the seed only moves trees, flowers and small stones), so the generator, the castle's puzzles, the rides
// and the train all read the same places from here.
export const BIOMES = ['Black Sea', 'Golden Shore', 'Flower Meadows', 'Beech Woods', 'Pine Woods', 'The Misty Wood', 'Sunflower Fields', 'High Pastures', 'The Carpathians', 'Snowy Peaks', 'Moonlight River'];
export const CAMP = { x: 184, z: 184, y: 42 };
// the ridge of the Carpathians: x, z, how high, how wide
export const RIDGE = [[44, 196, 50, 26], [50, 152, 66, 34], [62, 112, 78, 38], [88, 66, 85, 42], [134, 40, 88, 40], [180, 44, 80, 34], [222, 36, 88, 40], [268, 38, 87, 40], [308, 62, 86, 42], [336, 104, 76, 38], [346, 150, 58, 28]];
// the castle rock, high above the river
export const CASTLE = { x: 121, z: 107, y: 57, hw: 25, hd: 21, gate: { x: 149, z: 106 } };
// the mountain lake (its water stands far above the sea) and the waterfall that leaves it
export const LAKE = { x: 268, z: 94, rx: 23, rz: 17, y: 59, bed: 9, out: { x: 262, z: 114 } };
// the river: x, z, half width, how wide the gorge is, how steep (1 cliff … 0 meadow)
export const RIVER = [[262, 124, 5, 11, 1], [240, 133, 4, 10, 1], [214, 138, 4, 10, 1], [188, 140, 4, 9, 1], [164, 145, 4, 9, 1], [140, 149, 4.5, 9, 1], [112, 148, 4.5, 9, 1], [88, 158, 4.5, 10, 0.9], [74, 182, 5, 12, 0.6], [78, 208, 5, 14, 0.35], [92, 234, 5.5, 16, 0.12], [100, 262, 5.5, 16, 0.08], [92, 292, 6, 16, 0.05], [80, 322, 7, 18, 0], [70, 352, 10, 20, 0], [64, 380, 14, 22, 0]];
export const VILLAGE = { x: 150, z: 246, y: 37, hw: 36, hd: 30 };
export const PARK = { x: 284, z: 228, y: 36, hw: 52, hd: 50 };
export const FIELD = { x: 210, z: 246, hw: 19, hd: 22, y: 37 }; // sunflowers
export const RUNWAY = { x: 262, z: 316, y: 34, hw: 44, hd: 7 };
export const BALLOONS = { x: 190, z: 292, y: 36, r: 13 };
export const SHEEPFOLD = { x: 58, z: 262, y: 38, r: 13 };
export const MISTY = { x: 52, z: 214, r: 34 };
// roads: a list of points x, z, y (the height is smoothed in between) and how wide
export const ROADS = [
  { w: 2, p: [[184, 186, 41], [178, 200, 40], [166, 216, 38], [156, 232, 37], [150, 246, 37], [150, 262, 37], [150, 280, 37]] }, // camp to the village and its station
  { w: 2, p: [[184, 184, 41], [198, 192, 40], [214, 206, 38], [226, 220, 37], [234, 228, 36]] }, // camp to the park
  { w: 2, p: [[156, 236, 37], [178, 240, 37], [186, 240, 37]] }, // village to the sunflowers
  { w: 2, p: [[184, 182, 41], [186, 168, 43], [188, 156, 46], [188, 150, 47]] }, // camp to the big bridge
  { w: 2, p: [[188, 128, 47], [180, 122, 49], [170, 115, 53], [160, 108, 57], [152, 106, 57]] }, // bridge to the castle
  { w: 2, p: [[188, 128, 47], [198, 124, 48], [216, 122, 50], [234, 118, 52], [241, 113, 53], [236, 108, 54], [218, 108, 55], [203, 106, 56], [198, 100, 57], [206, 95, 58], [222, 95, 59], [234, 93, 60], [243, 92, 60]] }, // up the hairpins to the lake
  { w: 1, p: [[150, 262, 37], [128, 266, 37], [112, 264, 36]] }, // to the mill bridge
  { w: 1, p: [[88, 262, 36], [74, 262, 37], [62, 262, 38]] }, // to the sheepfold
  { w: 1, p: [[150, 280, 37], [170, 288, 36], [188, 292, 36], [206, 300, 35], [222, 312, 34]] }, // to the balloons and the airfield
];
// the fast train goes right round the island: x, z, height of the rails
export const TRAIN = [[150, 288, 39], [190, 303, 38], [232, 304, 38], [268, 298, 38], [284, 294, 38], [316, 288, 38], [342, 264, 39], [348, 228, 41], [347, 194, 44], [341, 162, 49], [326, 136, 55], [304, 118, 60], [292, 106, 61], [294, 84, 62], [280, 70, 62], [250, 66, 62], [216, 70, 61], [186, 78, 60], [160, 80, 59], [128, 72, 59], [94, 76, 58], [74, 96, 56], [66, 124, 53], [54, 156, 48], [42, 190, 44], [38, 226, 41], [46, 258, 39], [66, 284, 38], [92, 292, 38], [118, 288, 38]];
export const STOPS = [{ i: 0, name: 'Sunflower Valley' }, { i: 4, name: 'Moonlight Park' }, { i: 12, name: 'Moon Lake' }, { i: 18, name: 'Dracula\'s Castle' }];
// the adventure park, laid out along a main street from the west gate to the fountain
export const RIDES = {
  gate: { x: 233, z: 228 }, plaza: { x: 280, z: 230 }, wheel: { x: 277, z: 200, r: 17 }, ship: { x: 268, z: 189 }, bumper: { x: 252, z: 211, hw: 9, hd: 7 }, carousel: { x: 260, z: 242 }, drop: { x: 304, z: 236 }, ghost: { x: 250, z: 262, hw: 12, hd: 10 }, trees: { x: 277, z: 262 },
  steel: { x: 300, z: 206 }, wooden: { x: 312, z: 262 }, bat: { x: 246, z: 190 },
};
export const PLACES = [['Dracula\'s Castle', 121, 107], ['Sunflower Valley', 150, 246], ['Moonlight Park', 284, 228], ['Moon Lake', 268, 94], ['The Misty Wood', 52, 214], ['Airfield', 262, 316], ['Balloon Meadow', 190, 292], ['The Sheepfold', 58, 262], ['Your camp', 184, 184], ['The Bread Field', 139, 178], ['The Gun Terrace', 162, 113, 15], ['Top of the Carpathians', 127, 46], ['The Vampires\' Nest', 78, 224, 15]]; // (the fourth number: how far below the mark its name stands on the map)
