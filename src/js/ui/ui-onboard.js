/* js/ui-onboard.js — 3-step first run (English) */
window.FHUIOnboard = (() => {
  const money = (v) => window.FHFormat.money(v);

  function sipFuture(monthly, years, rate) {
    const i = rate / 1200;
    const n = years * 12;
    if (i === 0) return monthly * n;
    return monthly * ((Math.pow(1 + i, n) - 1) / i);
  }

  function render(container, opts) {
    const state = { step: 1, age: 30, income: 0, expense: 0, hasLoan: false, outstanding: 0, emi: 0 };

    function dots() {
      return `<div class="ob-dots">${[1, 2, 3].map((n) => `<span class="ob-dot ${state.step >= n ? 'on' : ''}"></span>`).join('')}</div>`;
    }

    function paint() {
      if (state.step === 1) {
        const years = Math.max(1, 60 - state.age);
        const corpus = sipFuture(10000, years, 12);
        container.innerHTML = `
          <div class="ob-wrap">
            ${dots()}
            <div class="ob-kicker">Step 1 of 3</div>
            <h2 class="ob-title">How old are you?</h2>
            <p class="ob-sub">This sets your retirement horizon. Nothing leaves this phone.</p>

            <div class="ob-chips">
              ${[25, 30, 35, 40, 45].map((a) => `<button type="button" class="ob-chip ${state.age === a ? 'on' : ''}" data-age="${a}">${a}</button>`).join('')}
            </div>
            <input id="obAge" class="ob-input" type="number" inputmode="numeric" value="${state.age}" />

            <div class="ob-live">
              <div class="ob-live-label">If you retire at 60</div>
              <div class="ob-live-value">${years} years to go</div>
              <div class="ob-live-sub">₹10,000/month SIP at 12% → <strong>${money(corpus)}</strong></div>
            </div>

            <button type="button" class="ob-next" id="obNext">Continue</button>
            <button type="button" class="ob-skip" id="obSkip">Skip</button>
          </div>
        `;
      }

      if (state.step === 2) {
        const rate = state.income > 0 ? ((state.income - state.expense) / state.income) * 100 : null;
        const target = state.expense * 6;
        container.innerHTML = `
          <div class="ob-wrap">
            ${dots()}
            <div class="ob-kicker">Step 2 of 3</div>
            <h2 class="ob-title">Your monthly money</h2>
            <p class="ob-sub">Rough numbers are fine — you can change them later.</p>

            <label class="ob-field"><span>Monthly income</span>
              <input id="obIncome" type="number" inputmode="numeric" value="${state.income || ''}" placeholder="45000" />
            </label>
            <label class="ob-field"><span>Monthly expenses</span>
              <input id="obExpense" type="number" inputmode="numeric" value="${state.expense || ''}" placeholder="28000" />
            </label>

            <div class="ob-live">
              <div class="ob-live-label">You save</div>
              <div class="ob-live-value">${rate === null ? '—' : Math.round(rate) + '% · ' + money(state.income - state.expense)}</div>
              <div class="ob-live-sub">Emergency fund target: <strong>${money(target)}</strong> (6 months)</div>
            </div>

            <button type="button" class="ob-next" id="obNext">Continue</button>
            <button type="button" class="ob-skip" id="obSkip">Skip</button>
          </div>
        `;
      }

      if (state.step === 3) {
        const emiShare = state.income > 0 && state.emi > 0 ? (state.emi / state.income) * 100 : null;
        container.innerHTML = `
          <div class="ob-wrap">
            ${dots()}
            <div class="ob-kicker">Step 3 of 3</div>
            <h2 class="ob-title">Do you have a loan?</h2>
            <p class="ob-sub">Home, car, personal or credit card — any one. We subtract the EMI from your expenses so it is not counted twice.</p>

            <div class="ob-toggle">
              <button type="button" class="ob-choice ${!state.hasLoan ? 'on' : ''}" data-loan="no">No loan</button>
              <button type="button" class="ob-choice ${state.hasLoan ? 'on' : ''}" data-loan="yes">Yes</button>
            </div>

            ${state.hasLoan ? `
              <label class="ob-field"><span>Outstanding amount</span>
                <input id="obOut" type="number" inputmode="numeric" value="${state.outstanding || ''}" placeholder="3500000" />
              </label>
              <label class="ob-field"><span>Monthly EMI</span>
                <input id="obEmi" type="number" inputmode="numeric" value="${state.emi || ''}" placeholder="32000" />
              </label>
              ${emiShare !== null ? `
                <div class="ob-live">
                  <div class="ob-live-label">EMI share of income</div>
                  <div class="ob-live-value">${Math.round(emiShare)}%</div>
                  <div class="ob-live-sub">${emiShare > 40 ? 'Above the safe 40% — worth reviewing' : 'Within the safe 40% limit'}</div>
                </div>
              ` : ''}
            ` : ''}

            <button type="button" class="ob-next" id="obNext">See my snapshot</button>
            <button type="button" class="ob-skip" id="obSkip">Skip</button>
          </div>
        `;
      }

      if (state.step === 4) {
        const rate = state.income > 0 ? ((state.income - state.expense) / state.income) * 100 : null;
        const years = Math.max(1, 60 - state.age);
        const corpus = sipFuture(10000, years, 12);
        const netWorth = state.hasLoan ? -state.outstanding : 0;
        container.innerHTML = `
          <div class="ob-wrap">
            <div class="ob-kicker">Your starting point</div>
            <h2 class="ob-title">That's your baseline</h2>

            <div class="ob-snap">
              <div class="ob-snap-row"><span>Savings rate</span><strong>${rate === null ? '—' : Math.round(rate) + '%'}</strong></div>
              <div class="ob-snap-row"><span>Emergency target</span><strong>${money(state.expense * 6)}</strong></div>
              <div class="ob-snap-row"><span>Loan outstanding</span><strong>${state.hasLoan ? money(state.outstanding) : 'None'}</strong></div>
              <div class="ob-snap-row"><span>Retirement (60) with ₹10k SIP</span><strong>${money(corpus)}</strong></div>
            </div>

            <button type="button" class="ob-next" id="obSave">Save and start</button>
            <button type="button" class="ob-skip" id="obCalc">Just use the calculators</button>
          </div>
        `;
      }

      wire();
    }

    function wire() {
      container.querySelectorAll('[data-age]').forEach((b) => {
        b.addEventListener('click', () => { state.age = Number(b.dataset.age); paint(); });
      });

      const ageInput = container.querySelector('#obAge');
      if (ageInput) ageInput.addEventListener('input', () => {
        state.age = Math.max(15, Math.min(80, Number(ageInput.value) || 30));
        const years = Math.max(1, 60 - state.age);
        const live = container.querySelector('.ob-live-value');
        if (live) live.textContent = years + ' years to go';
        const sub = container.querySelector('.ob-live-sub strong');
        if (sub) sub.textContent = money(sipFuture(10000, years, 12));
      });

      const inc = container.querySelector('#obIncome');
      const exp = container.querySelector('#obExpense');
      if (inc) inc.addEventListener('input', () => { state.income = Number(inc.value) || 0; refreshLive(); });
      if (exp) exp.addEventListener('input', () => { state.expense = Number(exp.value) || 0; refreshLive(); });

      function refreshLive() {
        const live = container.querySelector('.ob-live-value');
        const sub = container.querySelector('.ob-live-sub strong');
        if (!live) return;
        const rate = state.income > 0 ? ((state.income - state.expense) / state.income) * 100 : null;
        live.textContent = rate === null ? '—' : Math.round(rate) + '% · ' + money(state.income - state.expense);
        if (sub) sub.textContent = money(state.expense * 6);
      }

      container.querySelectorAll('[data-loan]').forEach((b) => {
        b.addEventListener('click', () => { state.hasLoan = b.dataset.loan === 'yes'; paint(); });
      });

      const out = container.querySelector('#obOut');
      const emi = container.querySelector('#obEmi');
      if (out) out.addEventListener('input', () => { state.outstanding = Number(out.value) || 0; });
      if (emi) emi.addEventListener('input', () => { state.emi = Number(emi.value) || 0; });

      const next = container.querySelector('#obNext');
      if (next) next.addEventListener('click', () => {
        if (state.step === 2) {
          const i = container.querySelector('#obIncome');
          const e = container.querySelector('#obExpense');
          state.income = Number(i.value) || 0;
          state.expense = Number(e.value) || 0;
        }
        if (state.step === 3) {
          const o = container.querySelector('#obOut');
          const m = container.querySelector('#obEmi');
          if (o) state.outstanding = Number(o.value) || 0;
          if (m) state.emi = Number(m.value) || 0;
        }
        state.step = Math.min(4, state.step + 1);
        paint();
      });

      const skip = container.querySelector('#obSkip');
      if (skip) skip.addEventListener('click', () => {
        window.FHStore.setOnboarded(true);
        if (opts.onSkip) opts.onSkip();
      });

      const save = container.querySelector('#obSave');
      if (save) save.addEventListener('click', () => {
        saveAll();
        if (opts.onDone) opts.onDone('money');
      });

      const calc = container.querySelector('#obCalc');
      if (calc) calc.addEventListener('click', () => {
        saveAll();
        if (opts.onDone) opts.onDone('tools');
      });
    }

    function saveAll() {
      window.FHStore.setProfile({
        age: state.age,
        income: Math.round(state.income),
        expense: Math.round(state.expense)
      });

      if (state.income > 0) {
        // EMI alag se Loans me jaata hai, isliye expenses se minus karo (double count na ho)
        const emiPart = state.hasLoan ? Math.max(0, Math.round(state.emi)) : 0;
        const expLine = Math.max(0, Math.round(state.expense) - emiPart);
        window.FHStore.setLines({
          income: [{ label: 'Salary', amount: Math.round(state.income) }],
          expense: expLine > 0 ? [{ label: 'Other expense', amount: expLine, essential: true }] : []
        });
      }

      if (state.hasLoan && state.outstanding > 0) {
        window.FHStore.saveLiability({
          id: 'loan-onboard-' + Date.now(),
          name: 'My loan',
          type: 'other',
          trackMode: 'manual',
          outstanding: Math.round(state.outstanding),
          emi: Math.round(state.emi) || 0,
          rate: 0,
          emiDay: 5
        });
      }

      if (window.FHBudget) window.FHBudget.syncProfile();
      window.FHStore.setOnboarded(true);
    }

    paint();
  }

  return { render };
})();
