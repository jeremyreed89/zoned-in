// ============================================================
//  ZONING CASE CHALLENGE  (self-paced on phones)
//  Flow: read complaint -> find parcel on map -> research -> decide -> follow-up.
//  PLACEHOLDER cases built on the Pecan Grove map.
//  address must match a parcel in town.js exactly.
// ============================================================

export const DECISIONS = {
  violation: 'Violation: the use is not permitted in this district',
  permitted: 'No zoning violation: the use is permitted here',
  conditions: 'Possible violation of SUP or PD conditions',
  refer: 'Not a zoning issue: refer to another division',
};

export const CASES = [
  {
    id: 'elm-206',
    title: 'Cars Everywhere',
    address: '206 Elm St',
    complaint: 'Caller reports the neighbor at 206 Elm St is "running a repair shop out of his driveway. Cars come and go all day and he works on them at night."',
    decision: { choices: ['violation', 'permitted', 'conditions', 'refer'], answer: 'violation' },
    explainDecision: '206 Elm St is R-5(A). Auto service center is not permitted in any single family district.',
    followup: {
      q: 'Before issuing a notice, what is the best way to build your case?',
      choices: ['Take the caller\'s word for it', 'Dated photos and observations over several visits', 'Enter the garage to look', 'Ask the owner to admit it in writing'],
      answer: 1,
      explain: 'Multiple dated observations show an ongoing use, not a one-time favor.',
    },
  },
  {
    id: 'oak-106',
    title: 'Apartments Going Up',
    address: '106 Oak St',
    complaint: 'Resident is upset that "they are putting apartments on the empty lot at 106 Oak St. That can\'t be legal next to our townhomes."',
    decision: { choices: ['violation', 'permitted', 'conditions', 'refer'], answer: 'permitted' },
    explainDecision: '106 Oak St is MF-2(A). Multifamily is permitted by right. Not every complaint is a violation.',
    followup: {
      q: 'Construction is active. What should you still verify?',
      choices: ['Nothing, it is permitted', 'That building permits are issued and posted', 'The developer\'s credit score', 'Whether the neighbors approve'],
      answer: 1,
      explain: 'Zoning may allow the use, but construction still needs permits. No permit? Refer to the building inspection side.',
    },
  },
  {
    id: 'main-206',
    title: 'Last Call?',
    address: '206 Main St',
    complaint: 'Multiple calls: the bar at 206 Main St "is open until 2 a.m. with a DJ on the patio every weekend."',
    decision: { choices: ['permitted', 'conditions', 'violation', 'refer'], answer: 'conditions' },
    explainDecision: 'A bar needs an SUP in CR. SUP 2141 allows it, but only until midnight and with no outdoor amplified sound.',
    followup: {
      q: 'Under SUP 2141, what time must the bar close?',
      choices: ['10:00 p.m.', '12:00 midnight', '2:00 a.m.', 'There is no limit'],
      answer: 1,
      explain: 'The SUP conditions are enforceable. Open SUP 2141 in the research panel to see them.',
    },
  },
  {
    id: 'ranch-314',
    title: 'Big Rig, Small Street',
    address: '314 Ranch Rd',
    complaint: 'Caller says an 18-wheeler cab "parks every night in the driveway at 314 Ranch Rd and idles at 5 a.m."',
    decision: { choices: ['permitted', 'violation', 'conditions', 'refer'], answer: 'violation' },
    explainDecision: 'Commercial motor vehicle parking is not permitted in single family districts.',
    followup: {
      q: 'Which zoning district is 314 Ranch Rd in?',
      choices: ['R-7.5(A)', 'R-10(A)', 'R-5(A)', 'D(A)'],
      answer: 1,
      explain: 'Ranch Rd changes districts at 3rd Ave. Reading the map carefully matters.',
    },
  },
  {
    id: 'oak-302',
    title: 'Crowded Nursery',
    address: '302 Oak St',
    complaint: 'A parent tells the council office the church daycare at 302 Oak St "has at least 55 kids crammed in there."',
    decision: { choices: ['violation', 'permitted', 'conditions', 'refer'], answer: 'conditions' },
    explainDecision: '302 Oak St is PD 9. The PD allows child care, but caps it at 40 children.',
    followup: {
      q: 'Where do you find the rules that control this property?',
      choices: ['The base use chart', 'The PD 9 ordinance', 'The church\'s website', 'The 311 notes'],
      answer: 1,
      explain: 'In a PD, the PD ordinance controls. The base use chart does not apply.',
    },
  },
];

// Scoring
export const CASE_POINTS = { findMax: 100, findMin: 40, findPenalty: 20, decision: 200, followup: 100 };
