// ============================================================
//  SIMPLIFIED USE CHART  (PLACEHOLDER - TRAINING ONLY)
//  P = permitted by right   S = Specific Use Permit required
//  A = accessory use only   - = not permitted
//  PD districts: always "see the PD ordinance".
//  Replace with your verified Chapter 51A use regulations.
// ============================================================

export const CHART_DISTRICTS = ['R-10(A)', 'R-7.5(A)', 'R-5(A)', 'D(A)', 'TH-3(A)', 'MF-2(A)', 'CR', 'MU-1', 'CS', 'LI', 'IR'];

// Columns follow CHART_DISTRICTS, left to right.
const ROWS = [
  ['Residential', 'Single-family dwelling',            'P P P P P P - - - - -'],
  ['Residential', 'Duplex',                            '- - - P P P - - - - -'],
  ['Residential', 'Multifamily (apartments)',          '- - - - - P - P - - -'],
  ['Residential', 'Home occupation',                   'A A A A A A - A - - -'],
  ['Institutional', 'Church',                          'P P P P P P P P P P P'],
  ['Institutional', 'Child-care facility',             'S S S S S S P P P P -'],
  ['Retail & Service', 'Restaurant without drive-in',  '- - - - - - P P P P -'],
  ['Retail & Service', 'General merchandise / retail', '- - - - - - P P P P -'],
  ['Retail & Service', 'Personal service (salon)',     '- - - - - - P P P - -'],
  ['Retail & Service', 'Bar, lounge, or tavern',       '- - - - - - S S S S -'],
  ['Auto & Commercial', 'Auto service center',         '- - - - - - S - P P P'],
  ['Auto & Commercial', 'Commercial motor vehicle parking', '- - - - - - - - S P P'],
  ['Auto & Commercial', "Contractor's maintenance yard", '- - - - - - - - P P P'],
  ['Auto & Commercial', 'Outside storage',             '- - - - - - - - S P P'],
  ['Industrial', 'Warehouse',                          '- - - - - - - - P P P'],
  ['Industrial', 'Light manufacturing (inside)',       '- - - - - - - - - P P'],
  ['Industrial', 'Truck terminal',                     '- - - - - - - - - S P'],
];

export const USES = ROWS.map(([cat, use, codes]) => {
  const v = codes.split(/\s+/);
  const byDistrict = {};
  CHART_DISTRICTS.forEach((d, i) => { byDistrict[d] = v[i]; });
  return { cat, use, byDistrict };
});

export const CODE_LABEL = { P: 'Permitted', S: 'SUP required', A: 'Accessory only', '-': 'Not permitted' };
