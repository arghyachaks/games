// Car inventory. Every car is invented for this game (no real brands).
// Performance numbers drive the physics directly: top speed and 0-100 time are what you get on track.

export const CARS = [
  {
    id: "zippy",
    name: "Zippy",
    tagline: "Small, nimble and easy to drive. Perfect first car.",
    klass: "City Hatch",
    style: "hatch",
    price: 0,
    specs: { powerHp: 140, topKmh: 190, zeroTo100: 8.2, weightKg: 1050, drive: "FWD", engine: "1.4L turbo 4-cylinder", gearbox: "6-speed", tyres: "Sport 205/45 R17" },
    handling: 0.92, grip: 1.0, braking: 0.85, nitro: 0.9,
    dims: { length: 3.9, width: 1.78, height: 1.45, wheelR: 0.31, wheelbase: 2.45 },
    paints: ["#ffb703", "#2ec4b6", "#e63946", "#ffffff", "#8338ec", "#1d3557"],
  },
  {
    id: "comet",
    name: "Comet GT",
    tagline: "A balanced sports coupe that is quick everywhere.",
    klass: "Sports Coupe",
    style: "coupe",
    price: 0,
    specs: { powerHp: 380, topKmh: 265, zeroTo100: 4.6, weightKg: 1450, drive: "RWD", engine: "3.0L twin-turbo V6", gearbox: "7-speed dual clutch", tyres: "Performance 255/35 R19" },
    handling: 0.85, grip: 1.05, braking: 0.9, nitro: 1.0,
    dims: { length: 4.45, width: 1.9, height: 1.3, wheelR: 0.34, wheelbase: 2.65 },
    paints: ["#d62828", "#003049", "#f77f00", "#fcbf49", "#eaeaea", "#111111"],
  },
  {
    id: "ridgeback",
    name: "Ridgeback 4x4",
    tagline: "Tough off-roader. Slow on tarmac, unstoppable on grass.",
    klass: "Off-Road SUV",
    style: "suv",
    price: 0,
    specs: { powerHp: 300, topKmh: 210, zeroTo100: 6.9, weightKg: 2100, drive: "AWD", engine: "4.0L V8", gearbox: "8-speed automatic", tyres: "All-terrain 275/65 R18" },
    handling: 0.68, grip: 0.95, braking: 0.75, nitro: 0.9, offroad: 0.9,
    dims: { length: 4.7, width: 2.0, height: 1.85, wheelR: 0.42, wheelbase: 2.85 },
    paints: ["#606c38", "#bc6c25", "#283618", "#f1faee", "#264653", "#9b2226"],
  },
  {
    id: "bolt",
    name: "Bolt Rally",
    tagline: "A rally hot-hatch. Grips on dirt and grass, loves jumps.",
    klass: "Rally Hatch",
    style: "rally",
    price: 1500,
    specs: { powerHp: 300, topKmh: 235, zeroTo100: 5.2, weightKg: 1300, drive: "AWD", engine: "2.0L turbo 4-cylinder", gearbox: "6-speed sequential", tyres: "Gravel 225/45 R18" },
    handling: 0.95, grip: 1.02, braking: 0.88, nitro: 1.0, offroad: 0.75,
    dims: { length: 4.05, width: 1.85, height: 1.44, wheelR: 0.33, wheelbase: 2.55 },
    paints: ["#2b9348", "#ffffff", "#0077b6", "#ffba08", "#d00000", "#212529"],
  },
  {
    id: "thunder",
    name: "Thunder V8",
    tagline: "Old-school muscle. Huge power, loves to slide.",
    klass: "Muscle Car",
    style: "muscle",
    price: 2500,
    specs: { powerHp: 480, topKmh: 275, zeroTo100: 4.2, weightKg: 1750, drive: "RWD", engine: "6.2L supercharged V8", gearbox: "6-speed manual", tyres: "Drag radial 275/40 R20" },
    handling: 0.72, grip: 0.95, braking: 0.8, nitro: 1.2,
    dims: { length: 4.85, width: 1.95, height: 1.35, wheelR: 0.36, wheelbase: 2.85 },
    paints: ["#1b263b", "#ff5400", "#fdf0d5", "#c1121f", "#4f772d", "#000000"],
  },
  {
    id: "aurora",
    name: "Aurora EV",
    tagline: "Silent electric rocket. Instant acceleration.",
    klass: "Electric Sedan",
    style: "sedan",
    price: 4000,
    specs: { powerHp: 620, topKmh: 260, zeroTo100: 3.1, weightKg: 2050, drive: "AWD (dual motor)", engine: "Dual electric motors", gearbox: "Single speed", tyres: "Low-drag 245/40 R21" },
    handling: 0.82, grip: 1.08, braking: 0.92, nitro: 0.85, electric: true,
    dims: { length: 4.9, width: 1.95, height: 1.42, wheelR: 0.35, wheelbase: 2.95 },
    paints: ["#e5e5e5", "#3a86ff", "#0b090a", "#8d99ae", "#ef233c", "#06d6a0"],
  },
  {
    id: "mammoth",
    name: "Mammoth Truck",
    tagline: "A monster pickup. Smashes through grass and sand at speed.",
    klass: "Desert Truck",
    style: "truck",
    price: 5500,
    specs: { powerHp: 520, topKmh: 230, zeroTo100: 5.4, weightKg: 2400, drive: "4WD", engine: "6.7L twin-turbo V8", gearbox: "10-speed automatic", tyres: "Mud-terrain 35x12.5 R17" },
    handling: 0.66, grip: 0.98, braking: 0.78, nitro: 1.1, offroad: 1.0,
    dims: { length: 5.2, width: 2.15, height: 2.0, wheelR: 0.5, wheelbase: 3.2 },
    paints: ["#a4161a", "#f8f9fa", "#343a40", "#e09f3e", "#335c67", "#9c6644"],
  },
  {
    id: "phantom",
    name: "Phantom R",
    tagline: "A hybrid hypercar with brutal speed. Only for champions.",
    klass: "Hypercar",
    style: "hyper",
    price: 8000,
    specs: { powerHp: 950, topKmh: 340, zeroTo100: 2.6, weightKg: 1350, drive: "AWD", engine: "4.0L twin-turbo V8 hybrid", gearbox: "8-speed dual clutch", tyres: "Semi-slick 325/30 R21" },
    handling: 0.95, grip: 1.2, braking: 1.0, nitro: 1.1,
    dims: { length: 4.6, width: 2.05, height: 1.15, wheelR: 0.35, wheelbase: 2.7 },
    paints: ["#7209b7", "#f72585", "#4cc9f0", "#ffd60a", "#111111", "#ffffff"],
  },
  {
    id: "stallion",
    name: "Stallion GT3",
    tagline: "A real race-series GT car with a giant wing. Sticks like glue.",
    klass: "GT Race Car",
    style: "gt",
    price: 12000,
    specs: { powerHp: 620, topKmh: 310, zeroTo100: 3.3, weightKg: 1250, drive: "RWD", engine: "5.2L V10", gearbox: "6-speed paddle shift", tyres: "Racing slick 305/30 R18" },
    handling: 0.97, grip: 1.25, braking: 1.05, nitro: 1.0,
    dims: { length: 4.6, width: 2.0, height: 1.24, wheelR: 0.36, wheelbase: 2.72 },
    paints: ["#f77f00", "#ffffff", "#003566", "#9ef01a", "#e63946", "#111111"],
  },
  {
    id: "vortex",
    name: "Vortex LMP",
    tagline: "A 24-hour endurance prototype. The fastest car in the game.",
    klass: "Le Mans Prototype",
    style: "lmp",
    price: 20000,
    specs: { powerHp: 1050, topKmh: 360, zeroTo100: 2.4, weightKg: 1000, drive: "AWD hybrid", engine: "2.4L turbo V6 + electric", gearbox: "7-speed sequential", tyres: "Racing slick 310/71 R18" },
    handling: 1.0, grip: 1.3, braking: 1.1, nitro: 1.15,
    dims: { length: 4.75, width: 2.1, height: 1.08, wheelR: 0.36, wheelbase: 2.8 },
    paints: ["#00b4d8", "#ffd60a", "#ffffff", "#ff006e", "#3a0ca3", "#111111"],
  },
];

export const RIMS = [
  { id: "sport", name: "Sport 5-spoke", spokes: 5 },
  { id: "mesh", name: "Racing mesh", spokes: 10 },
  { id: "turbo", name: "Turbine", spokes: 7 },
];

export const RIM_COLORS = ["#c0c4c8", "#1a1a1a", "#d4a017", "#ffffff"];

// 0..1 ratings shown as bars in the showroom, derived from the real specs.
export function ratings(car) {
  const s = car.specs;
  return {
    speed: clamp01((s.topKmh - 170) / 180),
    acceleration: clamp01((9 - s.zeroTo100) / 6.6),
    handling: clamp01((car.handling * car.grip - 0.55) / 0.6),
    braking: clamp01((car.braking - 0.6) / 0.42),
    nitro: clamp01((car.nitro - 0.7) / 0.55),
  };
}

export function carById(id) {
  return CARS.find((c) => c.id === id) || CARS[0];
}

function clamp01(x) {
  return Math.max(0.05, Math.min(1, x));
}
