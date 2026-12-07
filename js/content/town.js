// ============================================================
//  PECAN GROVE - the made-up teaching town
//  PLACEHOLDER CONTENT. District rules here are a training
//  simplification, not the Dallas Development Code. Jeremy
//  will replace/verify against Chapter 51A.
// ============================================================

export const TOWN_NAME = 'Pecan Grove';

// District look-up: color on the map + plain-language summary shown to cadets.
export const DISTRICTS = {
  'R-10(A)':  { color: '#fff1a8', group: 'Single Family', summary: 'Single family. 10,000 sq ft minimum lot.' },
  'R-7.5(A)': { color: '#ffe377', group: 'Single Family', summary: 'Single family. 7,500 sq ft minimum lot.' },
  'R-5(A)':   { color: '#ffd04a', group: 'Single Family', summary: 'Single family. 5,000 sq ft minimum lot.' },
  'D(A)':     { color: '#ffb547', group: 'Duplex', summary: 'Duplex. Single family or two-family dwellings.' },
  'TH-3(A)':  { color: '#f39a4c', group: 'Townhouse', summary: 'Townhouse. Up to 12 dwelling units per acre.' },
  'MF-2(A)':  { color: '#d98536', group: 'Multifamily', summary: 'Multifamily. Apartments and other residential.' },
  'CR':       { color: '#f48a8a', group: 'Retail', summary: 'Community Retail. Shops, restaurants, services.' },
  'MU-1':     { color: '#c79be2', group: 'Mixed Use', summary: 'Mixed Use. Office, retail and residential together.' },
  'CS':       { color: '#b9b9db', group: 'Commercial', summary: 'Commercial Service. Auto and contractor-type uses.' },
  'LI':       { color: '#a1a1c4', group: 'Industrial', summary: 'Light Industrial. Warehousing, light manufacturing.' },
  'IR':       { color: '#8383a9', group: 'Industrial', summary: 'Industrial Research. Heavier industrial and trucking.' },
  'PD 9':     { color: '#9ed9a3', group: 'Planned Development', summary: 'Planned Development No. 9. Custom rules set by ordinance. Check the PD.' },
};

// Overlay / special documents cadets can open while researching a parcel.
export const DOCUMENTS = {
  'SUP 2141': {
    title: 'Specific Use Permit No. 2141',
    body: [
      'Use: Bar, lounge, or tavern.',
      'Location: 206 Main St, Pecan Grove (CR district).',
      'Hours of operation: 11:00 a.m. to 12:00 midnight, daily.',
      'Outdoor amplified sound is prohibited on the patio.',
      'Time limit: expires three years from passage, eligible for renewal.',
    ],
  },
  'PD 9': {
    title: 'Planned Development District No. 9',
    body: [
      'Permitted uses: Church; child-care facility (accessory to the church).',
      'Child-care facility is limited to a maximum of 40 children.',
      'Child-care hours: 6:30 a.m. to 6:30 p.m., Monday through Friday.',
      'Off-street parking: 1 space per 4 seats in the sanctuary.',
    ],
  },
  'CD 3': {
    title: 'Conservation District No. 3 (Old Pecan)',
    body: [
      'Preserves the character of the original neighborhood.',
      'Front porches must be retained. New garages must be located behind the house.',
      'Fences in the front yard may not exceed 4 feet.',
    ],
  },
};

// ---- Street grid ----
export const STREETS = ['Ranch Rd', 'Elm St', 'Main St', 'Oak St', 'Rail Rd', 'Levee Dr']; // horizontal, top to bottom
export const AVENUES = ['1st Ave', '2nd Ave', '3rd Ave', '4th Ave'];                         // vertical, left to right
const AX = [24, 324, 624, 924];
const SY = [24, 244, 464, 684, 904, 1124];
export const MAP_W = 948;
export const MAP_H = 1148;
export const ROAD = 30;

// Each block faces the street above it. lots = current use of each lot, left to right.
// overlay can be set for the whole block or per lot with "lotOverlays".
const BLOCKS = [
  // Row 0: Ranch Rd
  { r: 0, c: 0, district: 'R-7.5(A)', lots: ['Single-family home', 'Single-family home', 'Single-family home', 'Single-family home', 'Single-family home'] },
  { r: 0, c: 1, district: 'R-7.5(A)', lots: ['Single-family home', 'Single-family home', 'Single-family home with detached garage', 'Single-family home', 'Vacant lot'] },
  { r: 0, c: 2, district: 'R-10(A)', lots: ['Single-family home', 'Single-family home', 'Single-family home', 'Single-family home; truck tractor parked in driveway'] },
  // Row 1: Elm St
  { r: 1, c: 0, district: 'R-7.5(A)', overlay: 'CD 3', lots: ['Single-family home', 'Single-family home', 'Single-family home', 'Single-family home', 'Single-family home'] },
  { r: 1, c: 1, district: 'R-5(A)', lots: ['Single-family home', 'Single-family home; several vehicles in driveway', 'Single-family home', 'Single-family home', 'Single-family home', 'Single-family home'] },
  { r: 1, c: 2, district: 'D(A)', lots: ['Duplex', 'Duplex', 'Single-family home', 'Duplex'] },
  // Row 2: Main St
  { r: 2, c: 0, district: 'CR', lots: ['Restaurant (no drive-through)', 'Retail store', 'Personal service (salon)'] },
  { r: 2, c: 1, district: 'CR', lots: ['Retail store', 'Bar with patio', 'Vacant storefront'], lotOverlays: { 1: 'SUP 2141' } },
  { r: 2, c: 2, district: 'MU-1', lots: ['Office over ground-floor retail', 'Apartments over ground-floor retail'] },
  // Row 3: Oak St
  { r: 3, c: 0, district: 'MF-2(A)', lots: ['Apartments (24 units)', 'Vacant lot with construction fencing'] },
  { r: 3, c: 1, district: 'TH-3(A)', lots: ['Townhouse', 'Townhouse', 'Townhouse', 'Townhouse', 'Townhouse', 'Townhouse'] },
  { r: 3, c: 2, district: 'PD 9', lots: ['Church with child-care facility'] },
  // Row 4: Rail Rd
  { r: 4, c: 0, district: 'CS', lots: ['Auto service center', "Contractor's maintenance yard"] },
  { r: 4, c: 1, district: 'LI', lots: ['Warehouse', 'Light manufacturing'] },
  { r: 4, c: 2, district: 'IR', lots: ['Truck terminal'] },
];

function buildParcels() {
  const out = [];
  for (const b of BLOCKS) {
    const x0 = AX[b.c] + ROAD / 2 + 6, x1 = AX[b.c + 1] - ROAD / 2 - 6;
    const y0 = SY[b.r] + ROAD / 2 + 6, y1 = SY[b.r + 1] - ROAD / 2 - 6;
    const n = b.lots.length, w = (x1 - x0) / n, h = y1 - y0;
    b.lots.forEach((use, i) => {
      const num = (b.c + 1) * 100 + 2 + i * 4;
      const street = STREETS[b.r];
      const overlay = (b.lotOverlays && b.lotOverlays[i]) || b.overlay || null;
      out.push({
        id: `${num}-${street}`.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        address: `${num} ${street}`,
        num, street,
        district: b.district,
        overlay,
        use,
        lotSqFt: Math.round((w * h * 0.85) / 10) * 10,
        x: x0 + i * w, y: y0, w, h,
        block: `${b.r}-${b.c}`,
      });
    });
  }
  return out;
}

export const PARCELS = buildParcels();
export const BLOCK_LIST = BLOCKS.map((b) => ({
  ...b,
  x: AX[b.c] + ROAD / 2 + 6, y: SY[b.r] + ROAD / 2 + 6,
  w: AX[b.c + 1] - AX[b.c] - ROAD - 12, h: SY[b.r + 1] - SY[b.r] - ROAD - 12,
}));
export const GRID = { AX, SY };

export const parcelByAddress = (addr) =>
  PARCELS.find((p) => p.address.toLowerCase() === String(addr).toLowerCase());
export const parcelById = (id) => PARCELS.find((p) => p.id === id);
