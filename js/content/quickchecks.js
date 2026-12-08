import { BONUS_SETS } from './bonus.js';

// ============================================================
//  QUICK CHECKS  (Kahoot-style, presenter-paced)
//  PLACEHOLDER questions. Each set is one burst during lecture.
//  answer = index of the correct choice (0 = first).
//  time = seconds on the clock.
// ============================================================

const CORE_SETS = [
  {
    id: 'basics',
    title: 'Check 1: Zoning Basics',
    questions: [
      {
        q: 'In a district name like R-7.5(A), what does the "7.5" tell you?',
        choices: ['Maximum height is 7.5 stories', 'Minimum lot size is 7,500 sq ft', '7.5 dwelling units per acre', 'It is Zone 7, Area 5'],
        answer: 1, time: 20,
        explain: 'The number in a single family district is the minimum lot size in thousands of square feet.',
      },
      {
        q: 'What is a Specific Use Permit (SUP)?',
        choices: ['A permit to build a fence', 'Approval for a specific use at a specific location, often with conditions', 'A business license', 'A temporary event permit'],
        answer: 1, time: 20,
        explain: 'An SUP allows a use that is not permitted by right, only at that site, and usually with conditions and a time limit.',
      },
      {
        q: 'A use is NOT listed as permitted in a district. What does that generally mean?',
        choices: ['It is allowed', 'It is not allowed', 'The officer decides', 'It is allowed if neighbors agree'],
        answer: 1, time: 15,
        explain: 'If the use regulations do not allow it in that district, it is not permitted there.',
      },
      {
        q: 'Where do the custom rules for a Planned Development (PD) district live?',
        choices: ['The base use chart', 'The PD ordinance', 'The HOA bylaws', 'The certificate of occupancy'],
        answer: 1, time: 20,
        explain: 'Each PD has its own ordinance. Always pull it before making a call in a PD.',
      },
    ],
  },
  {
    id: 'map',
    title: 'Check 2: Reading the Map',
    questions: [
      {
        q: 'A complaint says a business is running out of a house. What is your FIRST research step?',
        choices: ['Issue a notice', 'Confirm the zoning of the property', 'Call the complainant', 'Search social media'],
        answer: 1, time: 20,
        explain: 'You cannot decide whether a use is allowed until you know which district the property is in.',
      },
      {
        q: 'An overlay (like a conservation district) does what?',
        choices: ['Replaces the base zoning', 'Adds rules on top of the base zoning', 'Only applies to commercial property', 'Expires after one year'],
        answer: 1, time: 20,
        explain: 'The base district still applies. The overlay layers extra standards on top.',
      },
      {
        q: 'When the use classification is genuinely unclear, who should you consult?',
        choices: ['The property owner', 'Your supervisor and zoning staff', 'The complainant', 'Nobody, make your best guess'],
        answer: 1, time: 15,
        explain: 'Unclear classifications get elevated. A wrong call wastes time and damages credibility.',
      },
      {
        q: 'A lot in R-5(A) is 4,200 sq ft and was platted decades ago. What should you think about?',
        choices: ['It must be demolished', 'Nonconforming lot rules may apply', 'It is automatically commercial', 'Nothing, lot size never matters'],
        answer: 1, time: 25,
        explain: 'Older lots that do not meet current minimums may be legally nonconforming.',
      },
    ],
  },
];

export const QUICK_SETS = [...CORE_SETS, ...BONUS_SETS];
