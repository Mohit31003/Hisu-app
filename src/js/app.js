/* js/app.js */
(() => {
  // theme pehle set karo taaki flash na ho
  const initialTheme = (window.FHStore && window.FHStore.theme()) || 'light';
  document.documentElement.setAttribute('data-theme', initialTheme);

  function loadCalcScripts(files) {
    return Promise.all(
      (files || []).map((name) => new Promise((resolve) => {
        const s = document.createElement('script');
        s.src = `./js/calc/${name}.js`;
        s.onload = () => resolve();
        s.onerror = () => resolve();
        document.body.appendChild(s);
      }))
    );
  }

  function initApp() {
    if (window.FHBudget) { try { window.FHBudget.syncProfile(); } catch (e) {} }
    if (window.FHRates && typeof window.FHRates.refresh === 'function') window.FHRates.refresh();

    const state = {
      tab: 'money',
      page: null,          // 'favourites' | 'learn' | 'guide' | 'glossary' | 'about'
      guideId: null,
      learnCatId: null,
      articleId: null,
      editInstrumentId: null,
      formReturn: 'money',
      formType: null,
      editBillId: null,
      pathId: null,
      focusQuiz: false,
      editGoalId: null,
      editLiabilityId: null,
      loanReturn: 'loans',
      activeToolId: null,
      initialValues: null,
      searchQuery: '',
      searchOpen: false
    };

    const els = {
      mainView: document.getElementById('mainView'),
      drawer: document.getElementById('sideDrawer'),
      drawerBody: document.getElementById('drawerBody'),
      backdrop: document.getElementById('drawerBackdrop'),
      menuBtn: document.getElementById('menuBtn'),
      closeDrawerBtn: document.getElementById('closeDrawerBtn'),
      searchToggleBtn: document.getElementById('searchToggleBtn'),
      searchBarWrap: document.getElementById('searchBarWrap'),
      searchInput: document.getElementById('searchInput'),
      navRates: document.getElementById('navRatesBtn'),
      navTools: document.getElementById('navToolsBtn'),
      navMoney: document.getElementById('navMoneyBtn'),
      navBills: document.getElementById('navBillsBtn'),
      navMore: document.getElementById('navMoreBtn'),
      toast: document.getElementById('toast')
    };

    const NAV = { tools: els.navTools, rates: els.navRates, money: els.navMoney, bills: els.navBills, more: els.navMore };

    function showToast(msg) {
      els.toast.textContent = msg;
      els.toast.classList.remove('hidden');
      clearTimeout(showToast._t);
      showToast._t = setTimeout(() => els.toast.classList.add('hidden'), 1800);
    }

    function setDrawer(open) {
      // drawer hata diya gaya hai - kuch na karo
      if (!els.drawer || !els.backdrop) return;
      els.drawer.classList.toggle('closed', !open);
      els.backdrop.classList.toggle('hidden', !open);
      if (open) renderDrawer();
    }

    function renderDrawer() {
      if (!els.drawerBody || !window.FHUIDrawer) return;
      window.FHUIDrawer.render(els.drawerBody, {
        onOpenTool: (id) => openTool(id),
        onOpenFavourites: () => { state.page = 'favourites'; state.activeToolId = null; state.tab = 'tools'; render(); },
        onOpenTab: (tab, cat) => {
          state.tab = tab;
          state.page = null;
          state.activeToolId = null;
          if (tab === 'tools' && cat) {
            state.searchQuery = cat;
            els.searchInput.value = cat;
            setSearchOpen(true);
          }
          render();
        },
        onNotify: showToast,
        onOpenPage: (page) => { state.page = page; state.guideId = null; render(); },
        onClose: () => setDrawer(false)
      });
    }

    function setSearchOpen(open, focusIt = false) {
      state.searchOpen = open;
      els.searchBarWrap.classList.toggle('hidden', !open);
      els.searchToggleBtn.classList.toggle('active', open);
      if (focusIt && open) els.searchInput.focus();
    }

    function updateNavActive() {
      // Compare (tab 'tax') ka apna button nahi hai — us waqt Tools highlight rahega
      const activeKey = state.tab === 'tax' ? 'tools' : state.tab;
      Object.keys(NAV).forEach((k) => {
        if (!NAV[k]) return;
        NAV[k].classList.toggle('active', activeKey === k);
      });
    }

    function openTool(id, inputs) {
      state.activeToolId = id;
      state.initialValues = inputs || null;
      if (window.FHStore) window.FHStore.pushRecent(id);
      render();
    }

    function savePlan(tool, out, values) {
      const plans = window.FHStore.plans();
      const existing = plans.find((p) => p.type === tool.id);
      const plan = {
        id: existing ? existing.id : tool.id + '-' + Date.now(),
        type: tool.id,
        title: tool.name.replace(' Calculator', ''),
        heroLabel: out.heroLabel || 'Result',
        heroValue: out.heroValue || '',
        inputs: Object.assign({}, values),
        updatedOn: new Date().toISOString().slice(0, 10)
      };
      window.FHStore.savePlan(plan);
      showToast('Saved to Planner');
    }

    function renderTool() {
      const tool = window.FHRegistry.find((t) => t.id === state.activeToolId);
      if (!tool) { state.activeToolId = null; render(); return; }

      window.FHUICalculator.render(els.mainView, tool, {
        onBack: () => { state.activeToolId = null; render(); },
        onCopy: async (text) => {
          try { await navigator.clipboard.writeText(text); showToast('Summary copied'); }
          catch (e) { showToast('Copy not supported here'); }
        },
        onNotify: showToast,
        onOpenTool: (id) => openTool(id),
        initialValues: state.initialValues,
        onOpenGoals: () => { state.activeToolId = null; state.page = 'goals'; state.tab = 'money'; render(); },
        onOpenCompare: () => { state.activeToolId = null; state.page = 'compare'; render(); },
        onOpenArticle: (id) => { state.activeToolId = null; state.articleId = id; state.page = 'learn-article'; state.tab = 'more'; render(); },
        onSavePlan: savePlan,
        isFavourite: window.FHStore.isFavourite(tool.id),
        onToggleFavourite: (id) => {
          const now = window.FHStore.toggleFavourite(id);
          showToast(now ? 'Added to favourites' : 'Removed from favourites');
          return now;
        }
      });
    }

    let lastNavKey = '';

    // ---------- Android back button (history-based) ----------
    const navHistory = [];
    let navSnapshot = null;
    let suppressPush = false;

    function snap() {
      return {
        tab: state.tab, page: state.page, activeToolId: state.activeToolId,
        articleId: state.articleId, learnCatId: state.learnCatId,
        rateSetId: state.rateSetId, guideId: state.guideId,
        editInstrumentId: state.editInstrumentId
      };
    }

    function pushNav() {
      const s = snap();
      if (navSnapshot && JSON.stringify(navSnapshot) === JSON.stringify(s)) return;
      if (navSnapshot) {
        navHistory.push(navSnapshot);
        try { history.pushState({ hisu: navHistory.length }, ''); } catch (e) {}
      }
      navSnapshot = s;
    }

    function goBackInApp() {
      if (!navHistory.length) return false;
      const prev = navHistory.pop();
      suppressPush = true;
      Object.assign(state, prev);
      navSnapshot = prev;
      render();
      suppressPush = false;
      return true;
    }

    window.addEventListener('popstate', () => {
      if (goBackInApp()) {
        // app ke andar hi rahe — browser ko wapas push karo
        try { history.pushState({ hisu: navHistory.length }, ''); } catch (e) {}
      }
    });

    function render() {
      renderScreen();
      mountOffers();
    }

    // home, tools, bills, learn, portfolio, goals par offer slot
    function mountOffers() {
      try {
        if (!false && window.FHUIOffer || !window.FHOffers) return;
        if (!window.FHOffers.enabled()) return;
        const map = {
          'money|': 'home',
          'money|holdings': 'portfolio',
          'money|goals': 'goals',
          'bills|': 'bills',
          'more|': 'learn',
          'tools|': 'tools'
        };
        const key = state.tab + '|' + (state.page || '');
        const surface = map[key];
        if (!surface) return;
        const slot = document.createElement('div');
        slot.className = 'offer-slot-page';
        els.mainView.appendChild(slot);
    /* offer removed */
      } catch (e) {}
    }

    function renderScreen() {
      const navKey = [state.tab, state.page, state.activeToolId, state.articleId, state.learnCatId].join('|');
      const navChanged = navKey !== lastNavKey;
      lastNavKey = navKey;
      if (navChanged) {
        if (!suppressPush) pushNav();
        window.scrollTo(0, 0);
        document.documentElement.scrollTop = 0;
        document.body.scrollTop = 0;
      }

      updateNavActive();

      if (state.activeToolId) {
        renderTool();
        state.initialValues = null;   // ek hi baar apply ho
        return;
      }

      if (state.page === 'notices') {
        window.FHUINotice.page(els.mainView, {
          onBack: () => { state.page = null; render(); }
        });
        return;
      }

      if (state.searchOpen && state.searchQuery.trim()) {
        window.FHUISearch.render(els.mainView, {
          query: state.searchQuery,
          onOpenTool: (id) => { setSearchOpen(false); openTool(id); },
          onOpenArticle: (id) => { setSearchOpen(false); state.articleId = id; state.page = 'learn-article'; render(); },
          onOpenPick: (id) => { setSearchOpen(false); state.articlePickId = id; state.page = 'article-page'; render(); },
          onOpenPage: (pg) => {
            setSearchOpen(false);
            state.searchQuery = '';
            els.searchInput.value = '';
            if (pg === 'learn') { state.tab = 'more'; state.page = null; }
            else if (pg === 'holdings' || pg === 'goals' || pg === 'loans' || pg === 'networth' || pg === 'reminders' || pg === 'data' || pg === 'favourites' || pg === 'reading' || pg === 'numbers-form') {
              state.tab = 'money';
              state.page = pg;
            } else {
              state.page = pg;
            }
            render();
          }
        });
        return;
      }

      if (state.page === 'bill-form') {
        window.FHUIBills.form(els.mainView, {
          id: state.editBillId,
          onSave: () => { showToast('Bill saved'); state.page = null; state.editBillId = null; state.tab = 'bills'; render(); },
          onCancel: () => { state.page = null; state.editBillId = null; state.tab = 'bills'; render(); },
          onNotify: showToast
        });
        return;
      }

      if (state.page === 'onboarding') {
        window.FHUIOnboard.render(els.mainView, {
          onDone: (tab) => {
            state.page = null;
            state.tab = tab || 'money';
            render();
          },
          onSkip: () => {
            state.page = null;
            state.tab = 'money';
            render();
          }
        });
        return;
      }

      if (state.page === 'reminders') {
        window.FHUIReminders.render(els.mainView, {
          onBack: () => { state.page = null; state.tab = 'money'; render(); }
        });
        return;
      }

      if (state.page === 'profile-edit') {
        window.FHUIProfileEdit.render(els.mainView, {
          onBack: () => { state.page = 'about-you'; render(); },
          onNotify: showToast
        });
        return;
      }

      if (state.page === 'quiz-hub') {
        window.FHUIQuizHub.render(els.mainView, {
          onBack: () => { state.page = 'about-you'; render(); },
          onOpenArticle: (id, focus) => { state.articleId = id; state.focusQuiz = !!focus; state.page = 'learn-article'; state.tab = 'more'; render(); }
        });
        return;
      }

      if (state.page === 'badges') {
        window.FHUIAboutYou.badges(els.mainView, {
          onBack: () => { state.page = 'about-you'; render(); }
        });
        return;
      }

      if (state.page === 'about-you') {
        window.FHUIAboutYou.render(els.mainView, {
          onBack: () => { state.page = null; render(); },
          onNotify: showToast,
          onEditProfile: () => { state.page = 'profile-edit'; render(); },
          onStartQuiz: () => { state.page = 'quiz-hub'; render(); },
          onSavedArticles: () => { state.page = 'reading'; render(); },
          onOpenSettings: () => { state.page = 'settings'; render(); },
          onOpenLearning: () => { state.page = null; state.tab = 'more'; render(); },
          onOpenFavourites: () => { state.page = 'favourites'; state.tab = 'tools'; render(); },
          onOpenPrivacy: () => { state.page = 'about'; render(); },
          onOpenBadges: () => { state.page = 'badges'; render(); },
          onNotify: showToast,
          onOpenCategory: (id) => { state.page = 'learn-cat'; state.learnCatId = id; state.tab = 'more'; render(); },
          onOpenArticle: (id) => { state.articleId = id; state.focusQuiz = true; state.page = 'learn-article'; state.tab = 'more'; render(); }
        });
        return;
      }

      if (state.page === 'loans') {
        window.FHUILoans.render(els.mainView, {
          onBack: () => { state.page = null; state.tab = 'money'; render(); },
          onAdd: () => { state.loanReturn = 'loans'; state.editLiabilityId = null; state.page = 'loan-form'; render(); },
          onEdit: (id) => { state.loanReturn = 'loans'; state.editLiabilityId = id; state.page = 'loan-form'; render(); },
          onDelete: (id) => { window.FHStore.deleteLiability(id); render(); },
          onCorrect: async (id) => {
            const loan = window.FHStore.getLiability(id);
            if (!loan) return;
            const cur = window.FHLoans.schedule(loan).outstanding;
            const entered = window.FHDialog ? await window.FHDialog.prompt('Enter the outstanding balance from your bank app (Rs)', Math.round(cur)) : window.prompt('Enter the outstanding balance from your bank app', Math.round(cur));
            if (entered === null) return;
            const val = Number(String(entered).replace(/[^0-9.]/g, ''));
            if (!val || val <= 0) { showToast('Enter a valid amount'); return; }
            window.FHStore.saveLiability(Object.assign({}, loan, {
              balanceOverride: val,
              balanceUpdatedOn: new Date().toISOString().slice(0, 10)
            }));
            showToast('Balance updated');
            render();
          },
          onNotify: showToast
        });
        return;
      }

      if (state.page === 'loan-form') {
        window.FHUILoans.form(els.mainView, {
          id: state.editLiabilityId,
          onSave: () => { showToast('Loan saved'); state.page = state.loanReturn; state.editLiabilityId = null; state.tab = 'money'; render(); },
          onCancel: () => { state.page = state.loanReturn; state.editLiabilityId = null; state.tab = 'money'; render(); },
          onNotify: showToast
        });
        return;
      }

      if (state.page === 'networth') {
        window.FHUINetWorth.render(els.mainView, {
          onBack: () => { state.page = null; state.tab = 'money'; render(); },
          onAddLiability: () => { state.editLiabilityId = null; state.page = 'liability-form'; render(); },
          onEditLiability: (id) => { state.editLiabilityId = id; state.page = 'liability-form'; render(); },
          onNotify: showToast
        });
        return;
      }

      if (state.page === 'liability-form') {
        window.FHUINetWorth.form(els.mainView, {
          id: state.editLiabilityId,
          onSave: () => { showToast('Loan saved'); state.page = 'numbers-form'; state.editLiabilityId = null; state.tab = 'money'; render(); },
          onCancel: () => { state.page = 'numbers-form'; state.editLiabilityId = null; state.tab = 'money'; render(); },
          onNotify: showToast
        });
        return;
      }

      if (state.page === 'goals') {
        window.FHUIGoals.render(els.mainView, {
          onBack: () => { state.page = null; state.tab = 'money'; render(); },
          onAddGoal: () => { state.editGoalId = null; state.page = 'goal-form'; render(); },
          onEditGoal: (id) => { state.editGoalId = id; state.page = 'goal-form'; render(); },
          onOpenPlan: (plan) => openTool(plan.type, plan.inputs),
          onNotify: showToast
        });
        return;
      }

      if (state.page === 'goal-form') {
        window.FHUIGoals.form(els.mainView, {
          id: state.editGoalId,
          onSave: (goal, msg) => {
            showToast(msg || 'Goal saved');
            state.page = 'goals';
            state.editGoalId = null;
            state.tab = 'money';
            render();
          },
          onCancel: () => {
            state.page = 'goals';
            state.editGoalId = null;
            state.tab = 'money';
            render();
          },
          onNotify: showToast
        });
        return;
      }

      if (state.page === 'data') {
        window.FHUIMoney.data(els.mainView, {
          onBack: () => { state.page = null; state.tab = 'money'; render(); },
          onNotify: showToast,
          onClearData: () => render()
        });
        return;
      }

      if (state.page === 'holdings') {
        window.FHUIProfolio.render(els.mainView, {
          onBack: () => { state.page = null; state.tab = 'money'; render(); },
          onAddHolding: () => { state.formReturn = 'holdings'; state.editInstrumentId = null; state.page = 'instrument-form'; render(); },
          onEditHolding: (id) => { state.formReturn = 'holdings'; state.editInstrumentId = id; state.page = 'instrument-form'; render(); },
          onNotify: showToast
        });
        return;
      }

      if (state.page === 'plans') {
        window.FHUIMoney.plans(els.mainView, {
          onBack: () => { state.page = null; state.tab = 'money'; render(); },
          onOpenPlan: (plan) => openTool(plan.type, plan.inputs),
          onNotify: showToast
        });
        return;
      }

      if (state.page === 'articles') {
        window.FHUIArticles.list(els.mainView, {
          onBack: () => { state.page = null; state.tab = 'money'; render(); },
          onOpen: (id) => { state.articlePickId = id; state.page = 'article-page'; render(); }
        });
        return;
      }

      if (state.page === 'article-page') {
        window.FHUIArticles.page(els.mainView, {
          id: state.articlePickId,
          onBack: () => { state.page = 'articles'; render(); },
          onOpen: (id) => { state.articlePickId = id; render(); },
          onNotify: showToast
        });
        return;
      }

      if (state.page === 'mymoney') {
        window.FHUIMoney.mymoney(els.mainView, {
          onBack: () => { state.page = null; state.tab = 'money'; render(); },
          onOpenHoldings: () => { state.page = 'holdings'; render(); },
          onEditNumbers: () => { state.page = 'numbers-form'; render(); },
          onOpenGoals: () => { state.page = 'goals'; render(); },
          onOpenLoans: () => { state.page = 'loans'; render(); },
          onOpenNetWorth: () => { state.page = 'networth'; render(); }
        });
        return;
      }

      if (state.page === 'rates') {
        window.FHUIRates.render(els.mainView, {
          setId: state.rateSetId || 'credit-cards',
          onBack: () => { state.page = null; state.tab = 'money'; render(); }
        });
        return;
      }

      if (state.page === 'compare') {
        window.FHUICompare.render(els.mainView, {
          onBack: () => { state.page = null; render(); },
          onNotify: showToast
        });
        return;
      }

      if (state.page === 'gov-rates') {
        window.FHUIGovRates.render(els.mainView, {
          onBack: () => { state.page = null; state.tab = 'more'; render(); }
        });
        return;
      }

      if (state.page === 'bank-rates') {
        window.FHUIRatesBoard.render(els.mainView, { onNotify: showToast });
        return;
      }

      if (state.page === 'bank-rates-old') {
        window.FHUIBankRates.render(els.mainView, {
          onBack: () => { state.page = null; state.tab = 'tools'; render(); },
          onNotify: showToast
        });
        return;
      }

      if (state.page === 'reading') {
        window.FHUIMoney.reading(els.mainView, {
          onBack: () => { state.page = 'about-you'; render(); },
          onOpenArticle: (id) => { state.articleId = id; state.learnCatId = null; state.page = 'learn-article'; render(); },
          onOpenPick: (id) => { state.articlePickId = id; state.page = 'article-page'; render(); }
        });
        return;
      }

      if (state.page === 'numbers-form') {
        window.FHUINumbersForm.render(els.mainView, {
          onSave: () => { state.page = null; state.tab = 'money'; render(); },
          onCancel: () => { state.page = null; state.tab = 'money'; render(); },
          onNotify: showToast
        });
        return;
      }

      if (state.page === 'instrument-form') {
        const editing = state.editInstrumentId
          ? window.FHStore.instruments().filter((h) => h.id === state.editInstrumentId)[0]
          : null;
        window.FHUIInstrumentForm.render(els.mainView, {
          existing: editing || null,
          type: state.formType || null,
          onSave: () => {
            showToast(editing ? 'Holding updated' : 'Holding added');
            state.page = state.formReturn === 'holdings' ? 'holdings' : null;
            state.editInstrumentId = null;
            state.formType = null;
            state.tab = 'money';
            render();
          },
          onCancel: () => {
            state.page = state.formReturn === 'holdings' ? 'holdings' : null;
            state.editInstrumentId = null;
            state.formType = null;
            state.tab = 'money';
            render();
          },
          onNotify: showToast
        });
        return;
      }

      if (state.page === 'learn') {
        state.page = null; state.tab = 'more'; render(); return;
      }

      if (state.page === 'learn-article') {
        window.FHUILearn.article(els.mainView, state.articleId, {
          onBack: () => {
            if (state.learnCatId) { state.page = 'learn-cat'; }
            else { state.page = null; state.tab = 'more'; }
            render();
          },
          onOpenArticle: (id) => { state.articleId = id; render(); },
          onOpenTool: openTool,
          onNotify: showToast,
          focusQuiz: !!state.focusQuiz
        });
        state.focusQuiz = false;
        return;
      }

      if (state.page === 'learn-dates') {
        window.FHUILearn.dates(els.mainView, {
          onBack: () => { state.page = null; state.tab = 'more'; render(); }
        });
        return;
      }

      if (state.page === 'learn-rates') {
        window.FHUILearn.rates(els.mainView, {
          onBack: () => { state.page = null; state.tab = 'more'; render(); }
        });
        return;
      }

      if (state.page === 'learn-path') {
        window.FHUILearn.path(els.mainView, state.pathId, {
          onBack: () => { state.page = null; state.tab = 'more'; render(); },
          onOpenArticle: (id) => { state.articleId = id; state.page = 'learn-article'; render(); }
        });
        return;
      }

      if (state.page === 'learn-cat') {
        window.FHUILearn.category(els.mainView, state.learnCatId, {
          onBack: () => { state.page = null; state.tab = 'more'; state.learnCatId = null; render(); },
          onOpenArticle: (id) => { state.articleId = id; state.page = 'learn-article'; render(); },
          onOpenTool: openTool
        });
        return;
      }

      if (state.page === 'glossary') {
        window.FHUIGlossary.render(els.mainView, {
          onBack: () => { state.page = null; state.tab = 'more'; render(); }
        });
        return;
      }

      if (state.page === 'settings') {
        window.FHUISettings.render(els.mainView, {
          onBack: () => { state.page = 'about-you'; render(); },
          onNotify: showToast
        });
        return;
      }

      if (state.page === 'about') {
        window.FHUIAbout.render(els.mainView, {
          onBack: () => { state.page = 'about-you'; render(); }
        });
        return;
      }

      if (state.page === 'favourites') {
        window.FHUIFavourites.render(els.mainView, {
          onOpenTool: (id) => openTool(id),
          onBack: () => { state.page = 'about-you'; render(); }
        });
        return;
      }

      if (state.tab === 'money') {
        window.FHUIMoney.render(els.mainView, {
          onOpenTool: openTool,
          onOpenPlan: (plan) => openTool(plan.type, plan.inputs),
          onNotify: showToast,
          onAddHolding: () => { state.formReturn = 'money'; state.editInstrumentId = null; state.page = 'instrument-form'; render(); },
          onEditHolding: (id) => { state.formReturn = 'money'; state.editInstrumentId = id; state.page = 'instrument-form'; render(); },
          onDeleteHolding: (id) => { window.FHStore.deleteInstrument(id); render(); },
          onOpenHoldings: () => { state.page = 'holdings'; render(); },
          onOpenPlans: () => { state.page = 'plans'; render(); },
          onOpenReading: () => { state.page = 'reading'; render(); },
          onOpenFavourites: () => { state.page = 'favourites'; render(); },
          onOpenGoals: () => { state.page = 'goals'; render(); },
          onOpenNetWorth: () => { state.page = 'networth'; render(); },
          onOpenData: () => { state.page = 'data'; render(); },
          onOpenLoans: () => { state.page = 'loans'; render(); },
          onOpenReminders: () => { state.page = 'reminders'; render(); },
          onOpenAboutYou: () => { state.page = 'about-you'; render(); },
          onGoTab: (tab) => { state.page = null; state.tab = tab; render(); },
          onOpenBankRates: () => { state.activeToolId = null; state.page = 'bank-rates'; render(); },
          onOpenMyMoney: () => { state.activeToolId = null; state.page = 'mymoney'; render(); },
          onOpenPicks: () => { state.activeToolId = null; state.page = 'articles'; render(); },
          onOpenPick: (id) => { state.activeToolId = null; state.articlePickId = id; state.page = 'article-page'; render(); },
          onOpenRates: (id) => { state.activeToolId = null; state.rateSetId = id; state.page = 'rates'; render(); },
          onOpenToolsSheet: () => { if (window.FHUIToolsSheet) window.FHUIToolsSheet.open(openTool); },
          onEditNumbers: () => { state.page = 'numbers-form'; render(); },
          onOpenArticle: (id) => { state.articleId = id; state.learnCatId = null; state.page = 'learn-article'; render(); },
          onClearData: () => { render(); }
        });
        return;
      }

      if (state.tab === 'rates') {
        window.FHUIRatesBoard.render(els.mainView, { onNotify: showToast, onOpenBankRates: () => { state.activeToolId = null; state.page = 'bank-rates'; render(); } });
        return;
      }

      if (state.tab === 'bills') {
        window.FHUIBills.render(els.mainView, {
          onBack: () => { state.page = null; state.tab = 'money'; render(); },
          onAdd: () => { state.editBillId = null; state.page = 'bill-form'; render(); },
          onEdit: (id) => { state.editBillId = id; state.page = 'bill-form'; render(); },
          onNotify: showToast
        });
        return;
      }

      if (state.tab === 'tools') {
        window.FHUIToolsTab.render(els.mainView, {
          onOpenTool: openTool,
          onOpenCompare: () => { state.page = 'compare'; render(); }
        });
        return;
      }

      if (state.tab === 'tax') {
        window.FHUICompare.render(els.mainView, { onNotify: showToast });
        return;
      }

      if (state.tab === 'more') {
        window.FHUILearn.tab(els.mainView, {
          onBack: () => { state.page = null; state.tab = state.learnReturn || 'money'; render(); },
          onOpenCategory: (id) => { state.learnCatId = id; state.page = 'learn-cat'; render(); },
          onOpenTool: openTool,
          onOpenGlossary: () => { state.page = 'glossary'; render(); },
          onOpenGovRates: () => { state.page = 'gov-rates'; render(); },
          onOpenBankRates: () => { state.page = 'bank-rates'; render(); },
          onOpenDates: () => { state.page = 'learn-dates'; render(); },
          onOpenRates: () => { state.page = 'learn-rates'; render(); },
          onOpenArticle: (id) => { state.articleId = id; state.page = 'learn-article'; render(); },
          onOpenPath: (id) => { state.pathId = id; state.page = 'learn-path'; render(); }
        });
        return;
      }

      window.FHUIHome.render(els.mainView, {
        tools: window.FHRegistry,
        filterQuery: state.searchQuery,
        onOpenTool: openTool,
        onOpenCompare: () => { state.page = 'compare'; render(); },
        onOpenBankRates: () => { state.activeToolId = null; state.page = 'bank-rates'; render(); },
        onOpenToolsSheet: () => { if (window.FHUIToolsSheet) window.FHUIToolsSheet.open(openTool); }
      });
    }

    const aboutBtn = document.getElementById('aboutYouBtn');
    if (aboutBtn) aboutBtn.addEventListener('click', () => {
      state.page = 'about-you';
      state.activeToolId = null;
      render();
    });


    if (window.FHBadgeToast) { setTimeout(() => { try { window.FHBadgeToast.init(); } catch (e) {} }, 1200); }

    if (window.FHUIToolsSheet) {
      window.FHUIToolsSheet.init();

      const cmpBtn = document.getElementById('sheetCompare');
      if (cmpBtn) cmpBtn.addEventListener('click', () => {
        if (window.FHUIToolsSheet) window.FHUIToolsSheet.close();
        state.page = 'compare'; state.activeToolId = null;
        render();
      });
    }

    if (window.FHUINotice) {
      window.FHUINotice.refreshDot();
      window.FHUINotice.renderBell({
        onOpenNotice: (n) => {
          state.activeToolId = null;   // tool ke andar se bell kholne par tool band ho
          if (n.link === 'rates') { state.page = 'learn-rates'; state.tab = 'more'; }
          else if (n.link === 'learn-dates') { state.page = 'learn-dates'; state.tab = 'more'; }
          else { state.page = 'notices'; }
          render();
        },
        onSeeAll: () => { state.activeToolId = null; state.page = 'notices'; render(); },
        onOpenReminders: () => { state.activeToolId = null; state.page = 'reminders'; state.tab = 'money'; render(); }
      });
    }

    if (els.menuBtn) els.menuBtn.addEventListener('click', () => { state.page = 'about-you'; state.activeToolId = null; render(); });
    if (els.closeDrawerBtn) els.closeDrawerBtn.addEventListener('click', () => setDrawer(false));
    if (els.backdrop) els.backdrop.addEventListener('click', () => setDrawer(false));

    if (els.searchToggleBtn) els.searchToggleBtn.addEventListener('click', () => setSearchOpen(!state.searchOpen, true));
    if (els.searchInput) els.searchInput.addEventListener('input', () => {
      state.searchQuery = els.searchInput.value;
      state.activeToolId = null;
      state.page = null;
      state.tab = 'tools';
      render();
      return;
      // eslint-disable-next-line no-unreachable
      state.tab = 'tools';
      render();
    });

    const navRates = document.getElementById('navRatesBtn');
    if (navRates) navRates.addEventListener('click', () => {
      state.tab = 'rates'; state.page = null; state.activeToolId = null;
      setSearchOpen(false); state.searchQuery = ''; if (els.searchInput) els.searchInput.value = '';
      render();
    });

    if (els.navTools) els.navTools.addEventListener('click', () => {
      state.tab = 'tools'; state.page = null; state.activeToolId = null;
      setSearchOpen(false); state.searchQuery = ''; if (els.searchInput) els.searchInput.value = '';
      render();
    });
    if (els.navMoney) els.navMoney.addEventListener('click', () => {
      state.tab = 'money'; state.page = null; state.activeToolId = null;
      setSearchOpen(false); render();
    });
    if (els.navBills) els.navBills.addEventListener('click', () => {
      state.tab = 'bills'; state.page = null; state.activeToolId = null;
      setSearchOpen(false); render();
    });
    if (els.navMore) els.navMore.addEventListener('click', () => {
      state.tab = 'more'; state.page = null; state.activeToolId = null;
      setSearchOpen(false); render();
    });

    // pehli baar app khula hai?
    try {
      if (window.FHStore && !window.FHStore.onboarded()) {
        state.page = 'onboarding';
        state.tab = 'money';
      }
    } catch (e) {}

    window.addEventListener('popstate', () => {
      if (state.activeToolId) { state.activeToolId = null; render(); }
      else if (state.page) { state.page = null; render(); }
    });

    const isNativeApp = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());

    // Android ka hardware back — app band karne ke bajaye andar wapas
    if (isNativeApp) {
      try {
        const AppP = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
        if (AppP && AppP.addListener) {
          AppP.addListener('backButton', () => {
            if (state.activeToolId) { state.activeToolId = null; render(); return; }
            if (state.page) { state.page = null; render(); return; }
            if (state.tab && state.tab !== 'money') { state.tab = 'money'; render(); return; }
            if (AppP.exitApp) AppP.exitApp();
          });
        }
      } catch (e) {}
    }

    // Service worker sirf browser/PWA build ke liye hai. APK (Capacitor) me
    // files already phone ke andar bundled hain, to SW ka koi fayda nahi —
    // ulta purani cached copy chalti rehti hai aur naya code lagta hi nahi.
    if ('serviceWorker' in navigator && !isNativeApp) {
      window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
    }

    render();
  }

  // splash kabhi atka na rahe
  setTimeout(function () {
    const s = document.getElementById('appSplash');
    if (s && !s.classList.contains('hide')) s.classList.add('hide');
  }, 5000);

  async function boot() {
    // remote content (data/*.json) — fail ho to bundled hi chalta hai
    if (window.FHContentSync) {
      try {
        const rep = await window.FHContentSync.sync();
        window.FH_CONTENT_REPORT = rep;
      } catch (e) {}
    }
    await loadCalcScripts(window.FHCalcFiles);

    // offers render se pehle load karo, warna pehle screen par slot khaali rehta hai
    if (window.FHOffers) {
      try { await window.FHOffers.refresh(); } catch (e) {}
    }

    initApp();

    // phone notifications (native only, user ne on kiya ho)
    if (window.FHNotify) {
      try { await window.FHNotify.autoInit(); } catch (e) {}
      // app wapas foreground me aaye to reminders dobara set karo
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          try { window.FHNotify.schedule(); } catch (e) {}
        }
      });
    }
  }

  boot();
})();
