// The five circuits. Each is a closed curve through control points (metres, x east, z south), plus its
// features. Feature positions are given as points near the track ([x, z]); the game finds the spot on the track.
//   water    -> bridges wherever the road crosses it
//   overpass -> where a figure-8 crosses itself, one pass goes over the other
//   hills    -> smooth crests (dunes); fast cars take off over them
//   jumps    -> kicker ramps
//   tunnels  -> covered sections: ridge (grassy hill), block (city building), mesa (red rock), cliff (sea cliff), lava (black volcanic rock)

export const TRACKS = [
  {
    id: "gp", name: "Grand Prix Circuit", theme: "gp", region: "Green Valley",
    desc: "Grandstands, a jump, two river bridges and a tunnel.",
    banner: "RACING STARS  ★  GRAND PRIX",
    control: [[-250, 0], [0, 0], [250, 0], [380, 20], [450, 90], [460, 190], [400, 260], [300, 270], [230, 230], [180, 250],
      [150, 320], [60, 360], [-60, 340], [-120, 280], [-100, 200], [-160, 150], [-280, 160], [-380, 120], [-420, 40], [-370, -5]],
    halfW: 8,
    water: { kind: "river", x: (z) => 300 + 26 * Math.sin(z / 95) + 10 * Math.sin(z / 37), width: 36 },
    jumps: [{ at: 180, len: 24, h: 1.9 }],
    tunnels: [{ from: 1280, to: 1432, cover: "ridge" }],
  },
  {
    id: "city", name: "Tokyo Streets", theme: "city", region: "Tokyo",
    desc: "A figure-8 street race through Tokyo: giant screens, neon signs, an overpass and a tunnel.",
    banner: "TOKYO  ★  東京ナイトグランプリ",
    control: [[264, 219], [354, 219], [411, 135], [430, 0], [411, -135], [354, -219], [264, -219], [146, -135], [0, 0], [-146, 135],
      [-264, 219], [-354, 219], [-411, 135], [-430, 0], [-411, -135], [-354, -219], [-264, -219], [-146, -135], [0, 0], [146, 135]],
    halfW: 7.5, runoff: 4,
    overpass: true,
    jumps: [{ pt: [-310, 222], len: 22, h: 1.6 }],
    tunnels: [{ pt: [427, -70], pt2: [427, 70], cover: "block" }],
  },
  {
    id: "desert", name: "Desert Canyon", theme: "desert", region: "Red Desert",
    desc: "Rolling dunes to fly over, two jumps and a tunnel through a red mesa.",
    banner: "DESERT CANYON  ★  RALLY",
    control: [[-500, 0], [-100, 0], [250, -30], [500, 30], [650, 180], [620, 380], [480, 480], [250, 440], [120, 560], [-100, 620],
      [-330, 560], [-420, 420], [-300, 300], [-450, 200], [-620, 150], [-640, 40]],
    halfW: 8.5,
    hills: [{ pt: [-330, 0], len: 90, h: 3.4 }, { pt: [-190, 0], len: 80, h: 3.0 }, { pt: [640, 260], len: 90, h: 3.2 }, { pt: [-560, 165], len: 80, h: 2.8 }],
    jumps: [{ pt: [120, -18], len: 26, h: 2.2 }, { pt: [10, 600], len: 24, h: 2.0 }],
    tunnels: [{ pt: [470, 478], pt2: [300, 452], cover: "mesa" }],
  },
  {
    id: "coast", name: "Ocean Coast", theme: "coast", region: "Sunny Coast",
    desc: "Beach road, a long bridge over the lagoon, a lighthouse and a cliff tunnel.",
    banner: "OCEAN COAST  ★  CUP",
    control: [[-450, 0], [-150, 0], [150, 10], [380, 60], [520, 170], [540, 320], [430, 400], [260, 360], [120, 420], [-60, 470],
      [-260, 430], [-380, 330], [-330, 220], [-470, 160], [-560, 70]],
    halfW: 8,
    water: { kind: "area", inside: (x, z) => z < -75 + 12 * Math.sin(x / 90) || (x / 115) ** 2 + ((z + 28) / 50) ** 2 < 1 },
    jumps: [{ pt: [400, 75], len: 22, h: 1.8 }],
    hills: [{ pt: [190, 380], len: 90, h: 3 }],
    tunnels: [{ pt: [-372, 318], pt2: [-345, 232], cover: "cliff" }],
  },
  {
    id: "volcano", name: "Volcano Island", theme: "volcano", region: "Volcano Island",
    desc: "Race round an erupting volcano: a bridge over a lava river, a jump and a lava-rock tunnel.",
    banner: "VOLCANO ISLAND  ★  FIRE CUP",
    control: [[-300, 330], [0, 350], [250, 330], [420, 250], [480, 80], [430, -100], [470, -260], [330, -380], [120, -350], [-60, -420],
      [-260, -380], [-400, -250], [-380, -80], [-470, 60], [-450, 220]],
    halfW: 8,
    water: { kind: "river", x: (z) => 30 * Math.sin(z / 70) + 12 * Math.sin(z / 23), width: 30, zMin: 190 },
    jumps: [{ pt: [445, -170], len: 24, h: 2.0 }],
    hills: [{ pt: [478, 60], len: 90, h: 3.2 }, { pt: [-440, 150], len: 80, h: 2.8 }],
    tunnels: [{ pt: [-250, -385], pt2: [-395, -255], cover: "lava" }],
  },
];

export function trackById(id) { return TRACKS.find((t) => t.id === id) || TRACKS[0]; }
