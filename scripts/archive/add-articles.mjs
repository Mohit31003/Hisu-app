#!/usr/bin/env node
/**
 * Adds 13 new articles (+ quizzes) into content/articles/<id>/
 *   node scripts/add-articles.mjs
 */
import { writeFile, mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIR = path.join(ROOT, 'content', 'articles');

const items = [
  {
    a: {
      id: 'mutual-fund-types', category: 'invest', instrument: 'Mutual fund types',
      title: 'Equity, debt, hybrid, index: what a mutual fund actually holds',
      oneLine: 'The fund type decides the risk, not the fund house. Match it to your horizon.',
      how: [
        'Equity funds hold shares. Over 10+ years they have historically beaten inflation, but they can fall 30–40% in a bad year and take 2–3 years to recover.',
        'Debt funds hold bonds and government paper. They move less, but they are not fixed deposits — when interest rates rise, their NAV can fall.',
        'Hybrid funds mix both. Index funds copy a benchmark like the Nifty 50 at a very low fee, which is why they are a sensible core holding.',
        'Rule of thumb: money needed within 3 years goes to debt or a fixed deposit. Money for 7+ years can go to equity.'
      ],
      numbers: { text: '₹10,000 a month for 10 years: at 12% (equity) about ₹23 lakh; at 7% (debt) about ₹17.3 lakh. The gap is the price of taking equity risk.', toolId: 'sip' },
      suits: ['You are choosing your first fund', 'Your goal is 5+ years away'],
      notSuits: ['You need the money within a year', 'You cannot watch the value fall 30% without selling'],
      watch: ['Last year\'s top fund is rarely next year\'s', 'Sectoral funds are concentrated bets, not diversification', 'Regular plans pay commission; direct plans cost less'],
      related: ['index-funds', 'debt-funds']
    },
    q: [
      { q: 'Equity funds mainly hold…', options: ['Bonds', 'Shares', 'Gold'], a: 1, why: 'Equity funds own company shares, so they carry market risk.' },
      { q: 'Money you need within a year should go to…', options: ['Equity funds', 'Debt funds or an FD', 'Sectoral funds'], a: 1, why: 'Short horizons cannot absorb a market fall.' },
      { q: 'An index fund…', options: ['Tries to beat the market', 'Copies a benchmark at low cost', 'Only holds bonds'], a: 1, why: 'It mirrors an index instead of picking stocks.' }
    ]
  },
  {
    a: {
      id: 'sip-vs-lumpsum', category: 'invest', instrument: 'SIP vs lumpsum',
      title: 'SIP vs lumpsum: which one actually wins',
      oneLine: 'SIP averages your buying price. Lumpsum wins only if the market rises and you can hold through a fall.',
      how: [
        'A SIP invests a fixed amount every month. You buy more units when prices are low and fewer when they are high, so your average cost smooths out.',
        'A lumpsum invests everything on one day. If the market rises from there, it wins — because all the money stays invested for the full period.',
        'The comparison is often unfair: a ₹12 lakh lumpsum and a ₹10,000 monthly SIP both put in ₹12 lakh, but the lumpsum money is invested for years longer.',
        'If you have a large amount and are nervous about timing, an STP moves it from a debt fund into equity over 6–12 months — the middle path.'
      ],
      numbers: { text: '₹12 lakh invested at once at 12% for 10 years grows to about ₹37 lakh. ₹10,000 a month for the same 10 years grows to about ₹23 lakh — the same money, invested later.', toolId: 'lumpsum' },
      suits: ['You received a bonus or maturity amount', 'You want to remove timing decisions'],
      notSuits: ['You have no emergency fund yet — build that first'],
      watch: ['A SIP in a falling market still shows a loss for months', 'Stopping the SIP during a crash locks in the loss', 'Past SIP returns are not a promise'],
      related: ['sip', 'lumpsum']
    },
    q: [
      { q: 'A SIP buys more units when…', options: ['Prices are high', 'Prices are low', 'Never'], a: 1, why: 'A fixed amount buys more units when the price falls.' },
      { q: 'Why can a lumpsum beat a SIP over 10 years?', options: ['It has lower fees', 'The money stays invested longer', 'It avoids tax'], a: 1, why: 'All the money compounds from day one.' },
      { q: 'An STP is used to…', options: ['Move money into equity in instalments', 'Withdraw monthly income', 'Buy insurance'], a: 0, why: 'It spreads entry over months from a debt fund.' }
    ]
  },
  {
    a: {
      id: 'debt-payoff', category: 'basics', instrument: 'Debt payoff',
      title: 'Snowball vs avalanche: the fastest way out of debt',
      oneLine: 'Pay the highest interest rate first (avalanche) or the smallest balance first (snowball).',
      how: [
        'Avalanche: list debts by interest rate, pay minimums on all, throw every spare rupee at the highest rate. It saves the most money.',
        'Snowball: list by smallest balance, clear it fast for a quick win, then move to the next. It costs a little more but keeps people going.',
        'Order matters more than method. Credit cards at 36–42% a year cost far more than a home loan at 8.75%, so cards go first.',
        'Never borrow to invest. A 12% expected return cannot beat a 40% card rate.'
      ],
      numbers: { text: '₹2 lakh of credit card debt at 40% costs about ₹80,000 in interest in a year. The same ₹2 lakh as a personal loan at 14% costs about ₹28,000 — ₹52,000 less for the same money.', toolId: 'loan-emi' },
      suits: ['You have more than one loan or card balance', 'You can free up a fixed amount each month'],
      notSuits: ['You have no emergency fund — one shock pushes you back into debt'],
      watch: ['Minimum due keeps the card alive, not your money safe', 'Balance transfer fees can cancel the saving', 'Closing old cards can hurt your credit score'],
      related: ['credit-card-basics', 'prepayment']
    },
    q: [
      { q: 'The avalanche method pays off first…', options: ['The smallest balance', 'The highest interest rate', 'The newest loan'], a: 1, why: 'It targets the most expensive debt, saving the most interest.' },
      { q: 'The snowball method pays off first…', options: ['The smallest balance', 'The highest rate', 'The largest loan'], a: 0, why: 'Quick wins keep motivation going.' },
      { q: 'Which debt should almost always go first?', options: ['Home loan', 'Credit card balance', 'Education loan'], a: 1, why: 'Cards charge 36–42% a year — far more than any other loan.' }
    ]
  },
  {
    a: {
      id: 'credit-card-fraud', category: 'basics', instrument: 'Card fraud',
      title: 'Card fraud: what to do in the first hour',
      oneLine: 'Block the card, report it, and remember: no bank ever asks for your OTP or CVV.',
      how: [
        'Most card frauds start with a phone call, a link in a message, or a screen-sharing app. The fraudster needs one thing from you: the OTP, the CVV, or your PIN.',
        'The moment you see an unknown transaction, block the card in the app and call the number on the back of the card. Then report on the national cyber-fraud helpline 1930.',
        'Under RBI rules, if you report an unauthorised transaction within 3 working days, your liability is zero. Delay beyond that and the bank can hold you liable for part of the loss.',
        'Keep the dispute reference number. Follow up in writing and ask for the chargeback status.'
      ],
      numbers: { text: 'Reporting within 3 working days: zero liability. Reporting after that can leave you liable for part of the amount, depending on the bank\'s policy.', toolId: null },
      suits: ['Anyone with a credit or debit card', 'You shop online or share card details on calls'],
      notSuits: [],
      watch: ['A "refund" that needs your CVV is a fraud', 'Never install a screen-sharing app for a bank call', 'OTP SMS says "do not share" for a reason'],
      related: ['upi-safety', 'credit-card-basics']
    },
    q: [
      { q: 'To reverse an unauthorised card transaction, report within…', options: ['3 working days', '30 days', '6 months'], a: 0, why: 'Zero liability applies if you report within 3 working days.' },
      { q: 'Which helpline handles financial cyber-fraud?', options: ['1930', '100', '181'], a: 0, why: '1930 is the national cyber-fraud reporting number.' },
      { q: 'A caller claiming to be from your bank asks for the CVV. You should…', options: ['Share it', 'Never share it', 'Share only 3 digits'], a: 1, why: 'No bank asks for CVV, OTP or PIN — ever.' }
    ]
  },
  {
    a: {
      id: 'epf-withdrawal', category: 'salary', instrument: 'EPF withdrawal',
      title: 'EPF withdrawal: when it is tax-free and when it is not',
      oneLine: 'Five years of service makes the whole corpus tax-free. Before that, TDS applies.',
      how: [
        'You can withdraw your PF after two months of leaving a job. Form 19 covers the PF balance, Form 10C covers the pension part.',
        'If you have 5 years of continuous service, the withdrawal is tax-free. With less, TDS at 10% applies when you have submitted PAN (higher without PAN).',
        'While employed, you can take advances for a house, medical treatment, education or marriage — each has its own limit and conditions.',
        'Do not withdraw just because you changed jobs. Transfer the PF to the new employer and let it keep compounding tax-free.'
      ],
      numbers: { text: '₹5 lakh PF withdrawn after 3 years of service: about ₹50,000 TDS at 10%. The same ₹5 lakh after 5 years of service: ₹0 tax.', toolId: 'epf' },
      suits: ['You left a job and have no new PF account', 'You need money for a house or medical treatment'],
      notSuits: ['You changed jobs — transfer it instead', 'You are close to 5 years of service'],
      watch: ['Withdrawing early resets your retirement savings', 'Multiple UANs are a common reason claims get rejected', 'Keep the passbook updated before applying'],
      related: ['epf', 'salary-structure']
    },
    q: [
      { q: 'PF withdrawal is fully tax-free after how many years of service?', options: ['2 years', '5 years', '10 years'], a: 1, why: 'Five continuous years makes the corpus tax-free.' },
      { q: 'Form 10C is used for…', options: ['PF balance', 'Pension (EPS) withdrawal', 'Income tax return'], a: 1, why: 'Form 19 is PF, Form 10C is the pension component.' },
      { q: 'If you change jobs, the better option is…', options: ['Withdraw the PF', 'Transfer it to the new employer', 'Leave it dormant forever'], a: 1, why: 'Transfer keeps the money compounding tax-free.' }
    ]
  },
  {
    a: {
      id: 'ppf-withdrawal', category: 'savings', instrument: 'PPF withdrawal',
      title: 'PPF: loan from year 3, partial withdrawal from year 7',
      oneLine: 'PPF is locked for 15 years, but you can borrow against it early and withdraw part of it later.',
      how: [
        'From the 3rd financial year you can take a loan against your PPF balance, up to 25% of the balance at the end of the 2nd year.',
        'From the 7th year you can make one partial withdrawal per year, up to 50% of the balance at the end of the 4th year.',
        'The account matures after 15 years. You can extend it in 5-year blocks, with or without fresh deposits.',
        'Interest is calculated on the lowest balance between the 5th and the last day of each month — so depositing before the 5th earns more.'
      ],
      numbers: { text: 'Depositing ₹1.5 lakh a year for 4 years at 7.1% builds roughly ₹6.8 lakh. From year 7 you can withdraw up to half of that — about ₹3.4 lakh.', toolId: 'ppf' },
      suits: ['You need money for a house or education in year 7+', 'You want liquidity inside a long lock-in'],
      notSuits: ['You need the full amount before 15 years'],
      watch: ['Deposits after the 5th of the month lose that month\'s interest', 'A partial withdrawal is once per year', 'Premature closure has conditions and a penalty'],
      related: ['ppf', 'ppf-vs-fd']
    },
    q: [
      { q: 'A loan against PPF is available from…', options: ['Year 3', 'Year 7', 'Year 15'], a: 0, why: 'From the third financial year, up to 25% of the second-year balance.' },
      { q: 'Partial withdrawal starts from…', options: ['Year 3', 'Year 7', 'Year 10'], a: 1, why: 'One withdrawal per year from the 7th year, capped at 50% of the 4th-year balance.' },
      { q: 'To earn interest for a month, deposit before…', options: ['The 5th', 'The 15th', 'The last day'], a: 0, why: 'Interest uses the lowest balance between the 5th and month-end.' }
    ]
  },
  {
    a: {
      id: 'insurance-claim', category: 'basics', instrument: 'Health claim',
      title: 'Health insurance claim: cashless vs reimbursement',
      oneLine: 'Cashless needs pre-approval before treatment. Reimbursement needs every bill after it.',
      how: [
        'Inform the insurer early — usually within 24 hours for an emergency admission, and a few days ahead for planned treatment.',
        'Cashless: use a network hospital, show the card, the hospital sends a pre-authorisation request. The insurer pays the hospital directly.',
        'Reimbursement: you pay first, then submit bills, discharge summary, prescriptions and reports. Settlement usually takes 15–30 days.',
        'Check exclusions and the room-rent limit before admission. A room above the cap can cut the whole claim proportionally.'
      ],
      numbers: { text: 'On a ₹2 lakh hospital bill, cashless means you pay nothing upfront; reimbursement means you arrange ₹2 lakh yourself and get it back later.', toolId: null },
      suits: ['You have a policy and a planned admission', 'You want to know what documents to keep'],
      notSuits: ['You are choosing a policy — that is a different decision'],
      watch: ['Non-disclosure can void a claim years later', 'Keep original bills and the discharge summary', 'Ask for the claim rejection reason in writing'],
      related: ['health-insurance', 'term-insurance']
    },
    q: [
      { q: 'Cashless claims require…', options: ['Pre-authorisation from the insurer', 'Only a bill after discharge', 'Nothing'], a: 0, why: 'The hospital requests pre-auth and the insurer approves before treatment.' },
      { q: 'In reimbursement, who pays the hospital first?', options: ['The insurer', 'You do', 'The government'], a: 1, why: 'You pay and then claim the amount back.' },
      { q: 'A room-rent cap can…', options: ['Increase the claim', 'Reduce the claim proportionally', 'Have no effect'], a: 1, why: 'Exceeding the cap can cut the payable amount.' }
    ]
  },
  {
    a: {
      id: 'tax-notice', category: 'tax', instrument: 'Tax notice',
      title: 'Got an income tax notice? Read it before you panic',
      oneLine: 'Most notices are information mismatches, not accusations — reply within the deadline with proof.',
      how: [
        'Check the notice type first. A 143(1) intimation is usually a small mismatch; 139(9) means your return was defective; 148 is a reassessment and needs professional help.',
        'Open the e-proceedings tab on the income tax portal and see exactly what is being asked. The deadline is written there — usually 15–30 days.',
        'Common causes: interest income not reported, TDS mismatch with Form 26AS/AIS, or a deduction claimed without proof.',
        'Reply with documents, not explanations. Form 16, bank interest certificates, rent receipts and the deduction proofs usually close a mismatch notice.'
      ],
      numbers: { text: 'A ₹50,000 TDS mismatch is often closed by uploading Form 16 and the bank interest certificate — no tax, just proof.', toolId: 'income-tax' },
      suits: ['You received any notice on the portal', 'Your AIS shows income you did not report'],
      notSuits: ['You have ignored it for months — get help quickly'],
      watch: ['Do not ignore a notice; penalties grow', 'Reply only on the portal, not to random emails', 'Keep the acknowledgement of every submission'],
      related: ['itr-filing', 'advance-tax']
    },
    q: [
      { q: 'A 143(1) intimation is usually…', options: ['A reassessment', 'A mismatch intimation', 'A refund order only'], a: 1, why: 'It compares your return with the department\'s data.' },
      { q: 'Where do you check the exact question being asked?', options: ['E-proceedings on the portal', 'The bank', 'A newspaper'], a: 0, why: 'The e-proceedings tab shows the notice and the deadline.' },
      { q: 'The best way to close a TDS mismatch is…', options: ['Ignore it', 'Upload Form 16 and interest certificates', 'Pay the tax immediately'], a: 1, why: 'Proof usually closes it without extra tax.' }
    ]
  },
  {
    a: {
      id: 'salary-negotiation', category: 'salary', instrument: 'Salary negotiation',
      title: 'Negotiate fixed pay, not CTC',
      oneLine: 'CTC includes employer PF and gratuity. Variable pay may never arrive. Ask for fixed.',
      how: [
        'Get the full breakdown in writing before you accept: basic, HRA, special allowance, variable, joining bonus, employer PF and gratuity.',
        'A high CTC with 20% variable can pay much less every month than a lower CTC that is all fixed. Compare in-hand, not the headline.',
        'Ask for a higher fixed component instead of a bigger variable. Fixed pay also raises PF and gratuity, which are computed on basic.',
        'Joining bonuses are one-time. Do not treat them as part of your monthly budget or your home-loan eligibility.'
      ],
      numbers: { text: '₹18 lakh CTC with 20% variable versus ₹16 lakh all-fixed: monthly in-hand can differ by ₹15,000+, and the variable may pay zero if targets are missed.', toolId: 'ctc-inhand' },
      suits: ['You have an offer in hand', 'You are switching jobs for a hike'],
      notSuits: ['You are a freelancer negotiating project rates'],
      watch: ['Verbal promises mean nothing without a letter', 'A hike on CTC can be smaller on fixed pay', 'Notice-period buyout terms matter'],
      related: ['ctc', 'salary-structure']
    },
    q: [
      { q: 'CTC includes…', options: ['Only your salary', 'Employer PF and gratuity too', 'Only variable pay'], a: 1, why: 'CTC is the total cost to company, including employer contributions.' },
      { q: 'Which is better for monthly cash flow?', options: ['Higher variable, lower fixed', 'Higher fixed, lower variable', 'Both are equal'], a: 1, why: 'Variable pay depends on targets; fixed pay arrives every month.' },
      { q: 'A joining bonus should be treated as…', options: ['Monthly income', 'One-time income', 'Part of CTC forever'], a: 1, why: 'It is paid once and often has a clawback clause.' }
    ]
  },
  {
    a: {
      id: 'nps-details', category: 'retirement', instrument: 'NPS',
      title: 'NPS in detail: tiers, tax sections and the 40% annuity',
      oneLine: 'Two accounts, two tax sections, and at 60 you must put at least 40% into an annuity.',
      how: [
        'Tier-1 is the retirement account — locked until 60, with tax benefits. Tier-2 is a voluntary account you can withdraw from anytime.',
        'Contributions qualify under 80CCD(1) inside the ₹1.5 lakh 80C limit, plus an extra ₹50,000 under 80CCD(1B) in the old regime. Employer contributions have their own limit.',
        'At 60, at least 40% of the corpus must buy an annuity that pays a pension. The remaining 60% can be withdrawn, mostly tax-free.',
        'You choose the equity/debt mix yourself (auto-choice if you do not). More equity means more ups and downs, and a bigger corpus if you stay invested.'
      ],
      numbers: { text: '₹50,000 a year for 25 years at 10% grows to about ₹49 lakh. Of that, at least ₹19.6 lakh must go into an annuity at 60.', toolId: 'nps' },
      suits: ['You want an extra ₹50,000 deduction', 'You are 10+ years from retirement'],
      notSuits: ['You may need the money before 60', 'You already have a pension from EPS and want liquidity'],
      watch: ['Annuity rates at retirement are out of your control', 'Premature exit rules are strict', 'Do not put everything in one product'],
      related: ['nps-vs-ppf', 'retirement-corpus']
    },
    q: [
      { q: 'At 60, what share of NPS must buy an annuity?', options: ['20%', '40%', '100%'], a: 1, why: 'At least 40% goes into an annuity; 60% can be withdrawn.' },
      { q: 'The extra NPS deduction is under…', options: ['80C', '80CCD(1B)', '80D'], a: 1, why: '₹50,000 extra under 80CCD(1B), in the old regime.' },
      { q: 'Tier-2 of NPS is…', options: ['Locked till 60', 'Withdrawable anytime', 'Only for employers'], a: 1, why: 'Tier-2 is voluntary and has no lock-in.' }
    ]
  },
  {
    a: {
      id: 'nri-basics', category: 'tax', instrument: 'NRI accounts',
      title: 'NRE, NRO or FCNR: which account for which money',
      oneLine: 'NRE is for foreign earnings and is tax-free in India. NRO is for India income and is taxable.',
      how: [
        'NRE account: money you earn abroad, kept in rupees. Interest is tax-free in India and the balance is fully repatriable.',
        'NRO account: income earned in India — rent, pension, dividends. Interest is taxable and TDS applies; repatriation has limits and needs a certificate.',
        'FCNR: a foreign-currency deposit, so it protects you from rupee movement. Interest is tax-free in India.',
        'If you are an NRI with Indian income, you still file an ITR in India. DTAA can reduce double taxation — keep the tax residency certificate.'
      ],
      numbers: { text: '₹10 lakh in an NRO FD at 7% earns ₹70,000 interest; TDS at 30% is about ₹21,000, though a DTAA benefit can lower it. The same money in NRE earns tax-free interest.', toolId: 'fd' },
      suits: ['You moved abroad but have Indian income', 'You want to keep money in India tax-efficiently'],
      notSuits: ['You are a resident Indian — NRE/NRO are not for you'],
      watch: ['NRO repatriation needs Form 15CA/15CB', 'Residential status changes your tax treatment', 'Joint NRE accounts with residents have rules'],
      related: ['fd', 'tax-regime']
    },
    q: [
      { q: 'Interest on an NRE account is…', options: ['Taxable at slab', 'Tax-free in India', 'Taxed at 30%'], a: 1, why: 'NRE interest is exempt in India.' },
      { q: 'Income earned in India by an NRI goes into…', options: ['NRE', 'NRO', 'FCNR'], a: 1, why: 'NRO is for India-sourced income and is taxable.' },
      { q: 'FCNR deposits are held in…', options: ['Rupees', 'Foreign currency', 'Gold'], a: 1, why: 'FCNR is a foreign-currency deposit, protecting against rupee movement.' }
    ]
  },
  {
    a: {
      id: 'investment-scams', category: 'basics', instrument: 'Investment scams',
      title: 'Three red flags that catch almost every investment scam',
      oneLine: 'Guaranteed high returns, urgency, and no SEBI or RBI registration.',
      how: [
        'No legal product guarantees a high fixed return. If someone promises 3% a month, that is 42% a year — nothing legitimate pays that sustainably.',
        'Check registration before you transfer money: SEBI for securities and advisors, RBI for deposits and NBFCs, IRDAI for insurance. The registration number should be verifiable on the regulator\'s site.',
        'Ponzi schemes pay early investors with new investors\' money. They collapse when new money stops — usually within 1–3 years.',
        'Urgency is a weapon: "only today", "limited slots", "my senior will call you". Real investments do not need pressure.'
      ],
      numbers: { text: '₹1 lakh at "3% monthly guaranteed" is 42% a year. If it were real, ₹1 lakh would become ₹66 lakh in 10 years — no legal product does that.', toolId: 'cagr-xirr' },
      suits: ['Someone approached you with an investment offer', 'You see high-return ads on social media'],
      notSuits: [],
      watch: ['WhatsApp and Telegram "trading groups" are the most common trap', 'A fancy office and a website prove nothing', 'Never transfer to a personal account'],
      related: ['upi-safety', 'credit-card-fraud']
    },
    q: [
      { q: 'A promise of 3% per month works out to roughly…', options: ['12% a year', '42% a year', '3% a year'], a: 1, why: '3% × 12 = 36% simple, and about 42% compounded — no legal product sustains that.' },
      { q: 'Which regulator covers securities and investment advisors?', options: ['SEBI', 'IRDAI', 'RBI'], a: 0, why: 'SEBI regulates securities markets and registered advisors.' },
      { q: 'A Ponzi scheme pays early investors with…', options: ['Profits from real assets', 'Money from new investors', 'Government funds'], a: 1, why: 'There is no real business — it collapses when new money stops.' }
    ]
  },
  {
    a: {
      id: 'fd-laddering', category: 'savings', instrument: 'FD laddering',
      title: 'FD laddering: liquidity without giving up the rate',
      oneLine: 'Split one large FD into several tenures so money frees up every year.',
      how: [
        'Instead of ₹5 lakh in a single 5-year FD, open five FDs of ₹1 lakh each for 1, 2, 3, 4 and 5 years.',
        'Every year one FD matures, so you get liquidity without breaking anything, and you reinvest at whatever rate is then available.',
        'If rates rise, your maturing FD gets the higher rate. If rates fall, the longer FDs are already locked at the older, higher rate.',
        'Laddering also helps with tax: interest is spread across years instead of bunching in one.',
        'Keep the ladder simple — 3 to 5 rungs is enough for most people.'
      ],
      numbers: { text: '₹5 lakh in one 5-year FD at 7% becomes about ₹7.01 lakh, but the money is locked. A 5-year ladder gives a similar return with ₹1 lakh becoming available every year.', toolId: 'fd' },
      suits: ['You have a large amount and may need part of it', 'You want to benefit from rising rates'],
      notSuits: ['The amount is small — one FD is simpler', 'You need the highest possible return and no liquidity'],
      watch: ['Each FD has its own rate and maturity date', 'Reinvesting at lower rates can reduce the overall return', 'Premature withdrawal still carries a penalty'],
      related: ['fd', 'ppf-vs-fd']
    },
    q: [
      { q: 'FD laddering means…', options: ['One large long FD', 'Several FDs with different tenures', 'Only overnight FDs'], a: 1, why: 'Multiple tenures create regular maturity dates.' },
      { q: 'The main benefit of a ladder is…', options: ['Higher guaranteed rate', 'Liquidity without breaking an FD', 'Zero tax'], a: 1, why: 'One rung matures every year.' },
      { q: 'If interest rates rise, a ladder helps because…', options: ['All FDs reset automatically', 'Maturing FDs can be reinvested at higher rates', 'It avoids penalty'], a: 1, why: 'Each maturity is a chance to lock a better rate.' }
    ]
  }
];

await mkdir(DIR, { recursive: true });
let added = 0;
for (const item of items) {
  const dir = path.join(DIR, item.a.id);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, 'article.json'), JSON.stringify(item.a, null, 2) + '\n');
  if (Array.isArray(item.q) && item.q.length) {
    await writeFile(path.join(dir, 'quiz.json'), JSON.stringify(item.q, null, 2) + '\n');
  }
  added += 1;
}

const cats = JSON.parse(await readFile(path.join(ROOT, 'content', 'categories.json'), 'utf8'));
cats.updatedOn = new Date().toISOString().slice(0, 10);
await writeFile(path.join(ROOT, 'content', 'categories.json'), JSON.stringify(cats, null, 2) + '\n');

console.log('added', added, 'articles with quizzes');
