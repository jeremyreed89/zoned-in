// ============================================================
//  SCENARIO WALK-THROUGHS  (class votes, presenter steers)
//  PLACEHOLDER. Each node: text, choices [{label, next}], hostNote.
//  Ending nodes: end: true, verdict: 'good' | 'ok' | 'bad', takeaway.
// ============================================================

export const SCENARIOS = [
  {
    id: 'body-shop',
    title: 'The Backyard Body Shop',
    start: 'n1',
    nodes: {
      n1: {
        text: 'A 311 request reads: "Neighbor at 206 Elm St is fixing cars for money. Cars everywhere." You pull up and see four vehicles in the driveway, one on jack stands. What do you do first?',
        choices: [
          { label: 'Knock and talk to the occupant right away', next: 'n2a' },
          { label: 'Check the zoning and case history before engaging', next: 'n2b' },
          { label: 'Write a citation on the spot', next: 'n2c' },
        ],
        hostNote: 'Ask: what do you need to know before you can say anything is a violation?',
      },
      n2a: {
        text: 'The occupant says: "These are my cousins\' cars. I\'m just helping family." You did not check the zoning or the history. What now?',
        choices: [
          { label: 'Document what you see and plan follow-up visits', next: 'n3' },
          { label: 'Accept the explanation and close the case', next: 'endClosed' },
        ],
        hostNote: 'Point out they are now talking without knowing the district or prior cases.',
      },
      n2b: {
        text: 'Research shows the property is R-5(A), with two prior cases for the same complaint, both closed "no violation observed." You knock. The occupant says the cars belong to family. What now?',
        choices: [
          { label: 'Document, note the pattern, and schedule visits at different times', next: 'n3' },
          { label: 'Close it. You cannot prove a business today', next: 'endClosed' },
        ],
        hostNote: 'Repeated closures are a pattern worth noticing. Connect to how residents lose trust.',
      },
      n2c: {
        text: 'The owner contests the citation. In court you have no photos, no history, and no evidence a business is operating. The case is dismissed.',
        end: true, verdict: 'bad',
        takeaway: 'Enforcement without documentation fails. Verify zoning and build the record first.',
      },
      n3: {
        text: 'On your third visit, a Saturday, you see a customer paying cash and a yard sign: "Joe\'s Repair, call 555-0100." What do you do?',
        choices: [
          { label: 'Issue a notice of violation: auto service is not permitted in R-5(A)', next: 'endGood' },
          { label: 'Keep watching for a few more weeks', next: 'endSlow' },
        ],
        hostNote: 'Have them find "Auto service center" on the use chart for R-5(A).',
      },
      endClosed: {
        text: 'The case is closed. Three weeks later the same neighbor calls the council office.',
        end: true, verdict: 'bad',
        takeaway: 'Closing without investigating creates repeat complaints and escalations.',
      },
      endSlow: {
        text: 'You have enough evidence, but the case drags on. The neighbor files a fourth complaint.',
        end: true, verdict: 'ok',
        takeaway: 'Once the record supports the violation, act. Delay costs trust.',
      },
      endGood: {
        text: 'Your notice cites the use, the district, and three dated observations with photos. The owner relocates the business to a CS-zoned shop on Rail Rd.',
        end: true, verdict: 'good',
        takeaway: 'Research, document, then act. The zoning map and use chart are your foundation.',
      },
    },
  },
];
