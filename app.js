(function () {
  'use strict';

  const DATA = window.TRANSFORM8_DATA;
  const MEDIA = window.MEDIA_MANIFEST || {};
  const STORAGE_KEY = 'relicgym_state_v2';
  const LEGACY_STORAGE_KEY = 'transform8_bn_state_v1';

  const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  function toBn(val) {
    return String(val).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
  }

  function todayISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function formatDateBn(iso) {
    if (!iso) return '-';
    const [y, m, d] = iso.split('-');
    if (!y || !m || !d) return iso;
    const months = ['জানু', 'ফেব্রু', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে'];
    return `${toBn(Number(d))} ${months[Number(m) - 1] || m} ${toBn(y)}`;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function createDefaultState() {
    return {
      theme: 'dark',
      startDate: DATA.appInfo.defaultStartDate,
      weekOverride: 'auto',
      profile: deepClone(DATA.defaultProfile),
      weeklySplit: deepClone(DATA.defaultWeeklySplit),
      bodyPartWorkouts: deepClone(DATA.defaultBodyPartWorkouts),
      meals: deepClone(DATA.defaultMeals),
      mealChecks: {}, // legacy { 'YYYY-MM-DD': ['meal-1', ...] }
      mealItemChecks: {}, // { 'YYYY-MM-DD': ['m1-1', 'm1-2', ...] }
      workoutLogs: deepClone(DATA.sampleData.workoutLogs),
      measurements: deepClone(DATA.sampleData.measurements),
      retest: {
        pushups60: { w1: '', w8: '' },
        squats60: { w1: '', w8: '' },
        plankMax: { w1: '', w8: '' },
        row8rm: { w1: '', w8: '' }
      },
      prMeta: {},
      favorites: [],
      renamedMedia: {},
      warmupDone: [],
      cooldownDone: [],
      videoMuted: false,
      videoSpeed: 1,
      cloudMediaBaseUrl: ''
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const merged = { ...createDefaultState(), ...parsed };
        // Upgrade combined meal items to new separated per-unit items if missing perQty
        if (Array.isArray(merged.meals) && merged.meals.length && merged.meals[0].items && merged.meals[0].items[0] && merged.meals[0].items[0].perQty === undefined) {
          merged.meals = deepClone(DATA.defaultMeals);
        }
        return merged;
      }
      // Migrate saved favorites, renamedMedia, measurements from v1 if present
      const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
      const base = createDefaultState();
      if (legacyRaw) {
        const leg = JSON.parse(legacyRaw);
        if (leg.theme) base.theme = leg.theme;
        if (leg.startDate) base.startDate = leg.startDate;
        if (Array.isArray(leg.favorites)) base.favorites = leg.favorites;
        if (leg.renamedMedia) base.renamedMedia = leg.renamedMedia;
        if (Array.isArray(leg.measurements) && leg.measurements.length) base.measurements = leg.measurements;
        if (leg.retest) base.retest = leg.retest;
      }
      return base;
    } catch (e) {
      return createDefaultState();
    }
  }

  let state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      showToast('স্টোরেজে সেভ করতে সমস্যা হয়েছে');
    }
  }

  // UI transient state
  let activeTab = 'dashboard';
  let activeBodyPart = 'Back';
  let activeWorkoutWeek = 1;
  let activeProgressSub = 'measure';
  let mediaFilterPart = 'ALL';
  let mediaFilterType = 'ALL';
  let mediaSearch = '';
  let mediaFavoritesOnly = false;
  let mediaUnrenamedOnly = false;
  let mediaPageLimit = 30;
  let pickerContext = null; // { mode: 'add' | 'swap', part: 'Back', exId?: '...' }
  let pickerPart = 'ALL';
  let pickerType = 'ALL';
  let pickerSearch = '';
  let pickerLimit = 36;
  let currentModalMedia = null;
  let editingMealItems = [];
  let foodPickerTargetMealId = null;
  let foodPickerCat = 'ALL';
  let foodPickerSearch = '';
  const localFolderBlobMap = {}; // { [pathOrFilename]: objectURL }
  const localFileHandleMap = {}; // { [pathOrFilename]: FileSystemFileHandle }
  let savedDirHandle = null;
  let localFolderFileCount = 0;

  // Timer state
  let timerInterval = null;
  let timerRemaining = 0;
  let timerPaused = false;

  // Helpers
  function getCalculatedWeek() {
    if (state.weekOverride && state.weekOverride !== 'auto') {
      return Math.min(8, Math.max(1, Number(state.weekOverride)));
    }
    const start = new Date(state.startDate + 'T00:00:00');
    const now = new Date();
    const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diffDays = Math.floor((todayMidnight - start) / 86400000);
    return Math.min(8, Math.max(1, Math.floor(diffDays / 7) + 1));
  }

  function getPhaseForWeek(weekNum) {
    return DATA.phases.find((p) => p.weeks.includes(Number(weekNum))) || DATA.phases[0];
  }

  function getTodaySplit() {
    const jsDay = new Date().getDay();
    return state.weeklySplit.find((s) => s.jsDay === jsDay) || state.weeklySplit[0];
  }

  function getSplitOption(partId) {
    return DATA.splitOptions.find((o) => o.id === partId) || { id: partId, label: partId, icon: '🏋️', desc: '' };
  }

  function getAllRoutineExercises() {
    const out = [];
    Object.entries(state.bodyPartWorkouts || {}).forEach(([part, list]) => {
      (list || []).forEach((ex) => out.push({ ...ex, bodyPart: part }));
    });
    return out;
  }

  function getMediaDisplayName(item) {
    return (state.renamedMedia && state.renamedMedia[item.path]) || item.name;
  }

  function getMediaDisplayNameByPath(path, fallback) {
    if (state.renamedMedia && state.renamedMedia[path]) return state.renamedMedia[path];
    return fallback || path.split('/').pop().replace(/\.[^.]+$/, '');
  }

  function resolveMediaSrc(path) {
    if (!path) return '';
    if (localFolderBlobMap[path]) return localFolderBlobMap[path];
    const lower = path.toLowerCase();
    if (localFolderBlobMap[lower]) return localFolderBlobMap[lower];
    const fileOnly = path.split('/').pop().toLowerCase();
    if (localFolderBlobMap[fileOnly]) return localFolderBlobMap[fileOnly];
    if (state.cloudMediaBaseUrl) {
      const base = state.cloudMediaBaseUrl.replace(/\/+$/, '');
      return `${base}/${encodeURI(path)}`;
    }
    return encodeURI(path);
  }

  async function resolveMediaSrcAsync(path) {
    const sync = resolveMediaSrc(path);
    const handle = localFileHandleMap[path] || localFileHandleMap[path.toLowerCase()] || localFileHandleMap[path.split('/').pop().toLowerCase()];
    if (handle && !localFolderBlobMap[path]) {
      try {
        const file = await handle.getFile();
        const url = URL.createObjectURL(file);
        localFolderBlobMap[path] = url;
        localFolderBlobMap[path.toLowerCase()] = url;
        localFolderBlobMap[file.name.toLowerCase()] = url;
        return url;
      } catch (e) {}
    }
    return sync;
  }

  // IndexedDB persistence for FileSystemDirectoryHandle (zero-upload local folder)
  function openHandleDB() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) return reject(new Error('No IDB'));
      const req = indexedDB.open('RelicGymLocalDB', 1);
      req.onupgradeneeded = () => {
        req.result.createObjectStore('handles');
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function saveDirHandleToIDB(handle) {
    try {
      const db = await openHandleDB();
      const tx = db.transaction('handles', 'readwrite');
      tx.objectStore('handles').put(handle, 'mediaRoot');
    } catch (e) {}
  }

  async function loadDirHandleFromIDB() {
    try {
      const db = await openHandleDB();
      return await new Promise((resolve) => {
        const tx = db.transaction('handles', 'readonly');
        const req = tx.objectStore('handles').get('mediaRoot');
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
    } catch (e) {
      return null;
    }
  }

  async function scanDirectoryHandle(rootHandle) {
    const validExts = ['.mp4', '.gif', '.png', '.jpg', '.jpeg', '.webp'];
    const knownParts = new Set(['Back', 'Legs', 'Chest', 'Arms', 'Shoulders', 'Abs', 'Uncertain']);
    const dynamicManifest = { Chest: [], Shoulders: [], Arms: [], Back: [], Legs: [], Abs: [], Uncertain: [] };

    Object.keys(localFileHandleMap).forEach((k) => delete localFileHandleMap[k]);
    Object.values(localFolderBlobMap).forEach((u) => {
      try { URL.revokeObjectURL(u); } catch (e) {}
    });
    Object.keys(localFolderBlobMap).forEach((k) => delete localFolderBlobMap[k]);

    let loaded = 0;

    async function walk(dirHandle, currentPart) {
      for await (const entry of dirHandle.values()) {
        if (entry.kind === 'directory') {
          const matched = Array.from(knownParts).find((kp) => kp.toLowerCase() === entry.name.toLowerCase());
          await walk(entry, matched || currentPart);
        } else if (entry.kind === 'file') {
          const lower = entry.name.toLowerCase();
          const extMatch = validExts.find((ext) => lower.endsWith(ext));
          if (!extMatch) continue;
          const bp = currentPart || 'Uncertain';
          const normPath = `Organized by Body Part/${bp}/${entry.name}`;
          localFileHandleMap[normPath] = entry;
          localFileHandleMap[normPath.toLowerCase()] = entry;
          localFileHandleMap[entry.name.toLowerCase()] = entry;

          const mtype = extMatch === '.mp4' ? 'video' : extMatch === '.gif' ? 'gif' : 'image';
          const cleanName = entry.name.replace(/\.[^.]+$/, '');
          dynamicManifest[bp].push({
            name: cleanName,
            file: entry.name,
            path: normPath,
            type: mtype,
            numbered: /Exercise \d+$/i.test(cleanName)
          });
          loaded += 1;
        }
      }
    }

    await walk(rootHandle, null);

    if (loaded > 0) {
      // Merge with existing GitHub-hosted GIFs so GIFs remain available even if local folder has only MP4s
      Object.keys(dynamicManifest).forEach((bp) => {
        if (dynamicManifest[bp].length > 0) {
          const existing = Array.isArray(MEDIA[bp]) ? MEDIA[bp] : [];
          const byPath = new Map();
          existing.forEach((it) => byPath.set(it.path.toLowerCase(), it));
          dynamicManifest[bp].forEach((it) => byPath.set(it.path.toLowerCase(), it));
          MEDIA[bp] = Array.from(byPath.values()).sort((a, b) => a.name.localeCompare(b.name));
        }
      });
      localFolderFileCount = loaded;
      savedDirHandle = rootHandle;
      await saveDirHandleToIDB(rootHandle);
      const globalBar = document.getElementById('globalFolderReconnectBar');
      if (globalBar) globalBar.classList.add('hidden');
      mediaPageLimit = 30;
      renderVideosTab();
      if (activeTab === 'workout') renderWorkoutTab();
      showToast(`লোকাল ফোল্ডার থেকে ${toBn(loaded)}টি ফাইল সরাসরি যুক্ত হয়েছে`);
    } else {
      showToast('ফোল্ডারে কোনো MP4 বা GIF ফাইল পাওয়া যায়নি');
    }
  }

  function calcItemMacros(it) {
    if (!it) return { kcal: 0, protein: 0, carbs: 0, fat: 0 };
    if (it.perQty !== undefined && it.perKcal !== undefined) {
      const qty = Math.max(0, parseFloat(it.qty) || 0);
      const factor = qty / (parseFloat(it.perQty) || 1);
      return {
        kcal: (parseFloat(it.perKcal) || 0) * factor,
        protein: (parseFloat(it.perProtein) || 0) * factor,
        carbs: (parseFloat(it.perCarbs) || 0) * factor,
        fat: (parseFloat(it.perFat) || 0) * factor
      };
    }
    return {
      kcal: Number(it.kcal) || 0,
      protein: Number(it.protein) || 0,
      carbs: Number(it.carbs) || 0,
      fat: Number(it.fat) || 0
    };
  }

  function formatSecBn(seconds) {
    if (!isFinite(seconds) || seconds < 0) return '০:০০';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${toBn(m)}:${toBn(String(s).padStart(2, '0'))}`;
  }

  function getTodayCheckedItemSet() {
    const today = todayISO();
    if (!state.mealItemChecks) state.mealItemChecks = {};
    const itemList = state.mealItemChecks[today];
    if (Array.isArray(itemList)) return new Set(itemList);
    const legacyMeals = (state.mealChecks && state.mealChecks[today]) || [];
    const set = new Set();
    state.meals.forEach((m) => {
      if (legacyMeals.includes(m.id)) {
        (m.items || []).forEach((it) => set.add(it.id));
      }
    });
    return set;
  }

  function setTodayCheckedItemSet(set) {
    const today = todayISO();
    if (!state.mealItemChecks) state.mealItemChecks = {};
    state.mealItemChecks[today] = Array.from(set);
  }

  function getCheckedMealStats() {
    const checked = getTodayCheckedItemSet();
    let totalItems = 0, doneItems = 0, kcal = 0, protein = 0, carbs = 0, fat = 0;
    (state.meals || []).forEach((m) => {
      (m.items || []).forEach((it) => {
        totalItems += 1;
        if (checked.has(it.id)) {
          doneItems += 1;
          const mVals = calcItemMacros(it);
          kcal += mVals.kcal;
          protein += mVals.protein;
          carbs += mVals.carbs;
          fat += mVals.fat;
        }
      });
    });
    return {
      totalItems,
      doneItems,
      kcal: Math.round(kcal),
      protein: Math.round(protein),
      carbs: Math.round(carbs),
      fat: Math.round(fat)
    };
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.add('hidden'), 2600);
  }

  // Nutrition & Auto-Generator math (Mifflin-St Jeor)
  function computeProfileTargets(prof) {
    const w = parseFloat(prof.weight) || 75;
    const h = parseFloat(prof.height) || 173;
    const a = parseFloat(prof.age) || 25;
    const act = parseFloat(prof.activity) || 1.55;
    const base = 10 * w + 6.25 * h - 5 * a + (prof.gender === 'female' ? -161 : 5);
    const tdee = Math.round(base * act);
    let targetKcal = tdee;
    if (prof.goal === 'bulk') targetKcal = tdee + 300;
    else if (prof.goal === 'cut') targetKcal = Math.max(1300, tdee - 450);

    const proteinG = Math.round(w * (prof.goal === 'cut' ? 2.2 : 2.0));
    const fatG = Math.round((targetKcal * 0.25) / 9);
    const carbsG = Math.max(60, Math.round((targetKcal - proteinG * 4 - fatG * 9) / 4));
    const waterL = (w * 0.045).toFixed(1);

    return { bmr: Math.round(base), tdee, targetKcal, proteinG, carbsG, fatG, waterL };
  }

  function getMealTotals(meals) {
    let kcal = 0, protein = 0, carbs = 0, fat = 0;
    (meals || []).forEach((m) => {
      (m.items || []).forEach((it) => {
        const mv = calcItemMacros(it);
        kcal += mv.kcal;
        protein += mv.protein;
        carbs += mv.carbs;
        fat += mv.fat;
      });
    });
    return {
      kcal: Math.round(kcal),
      protein: Math.round(protein),
      carbs: Math.round(carbs),
      fat: Math.round(fat)
    };
  }

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    const btn = document.getElementById('themeToggleBtn');
    btn.innerHTML = state.theme === 'dark' ? '<i class="fa-solid fa-moon"></i>' : '<i class="fa-solid fa-sun"></i>';
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', state.theme === 'dark' ? '#090B10' : '#F4F3EE');
  }

  function updateHeader() {
    const week = getCalculatedWeek();
    const phase = getPhaseForWeek(week);
    document.getElementById('headerPhaseSub').textContent =
      `সপ্তাহ ${toBn(week)} · ফেজ ${toBn(phase.id)} · ${DATA.appInfo.company}`;
  }

  // Navigation
  function switchTab(tabName) {
    activeTab = tabName;
    document.querySelectorAll('.tab-view').forEach((s) => s.classList.remove('active'));
    document.getElementById(`tab-${tabName}`).classList.add('active');
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (tabName === 'dashboard') renderDashboard();
    if (tabName === 'workout') renderWorkoutTab();
    if (tabName === 'meals') renderMealsTab();
    if (tabName === 'videos') renderVideosTab();
    if (tabName === 'progress') renderProgressTab();
  }

  // ==================== TAB 1: DASHBOARD ====================
  function renderDashboard() {
    updateHeader();
    const currentWeek = getCalculatedWeek();
    const phase = getPhaseForWeek(currentWeek);
    const todaySplit = getTodaySplit();
    const splitOpt = getSplitOption(todaySplit.part);

    document.getElementById('dashPhaseBadge').textContent = `${phase.code} · ${phase.name}`;
    document.getElementById('dashTodayBadge').textContent = `আজ · ${todaySplit.bnDay}`;

    if (todaySplit.part === 'Rest') {
      document.getElementById('dashTodayTitle').innerHTML = `${todaySplit.bnDay} · রেস্ট ডে <i class="fa-solid fa-bed" style="font-size:17px;opacity:0.8"></i>`;
      document.getElementById('dashTodayDesc').textContent = 'আজ সম্পূর্ণ বিশ্রাম, হালকা হাঁটা ও স্ট্রেচিং করুন যাতে মাসল রিকভার হয়।';
      document.getElementById('dashStartWorkoutBtn').innerHTML = 'রুটিন দেখুন <i class="fa-solid fa-arrow-right"></i>';
      document.getElementById('dashStartWorkoutBtn').dataset.part = 'Back';
    } else {
      const exCount = (state.bodyPartWorkouts[todaySplit.part] || []).length;
      document.getElementById('dashTodayTitle').innerHTML = `<i class="${splitOpt.icon}" style="margin-right:6px;color:var(--accent)"></i>${escapeHtml(splitOpt.label)}`;
      document.getElementById('dashTodayDesc').textContent =
        `${toBn(exCount)}টি এক্সারসাইজ · ${splitOpt.desc} · সপ্তাহ ${toBn(currentWeek)} (${phase.rpe})`;
      document.getElementById('dashStartWorkoutBtn').innerHTML = `আজকের ${escapeHtml(splitOpt.id)} ওয়ার্কআউট <i class="fa-solid fa-arrow-right"></i>`;
      document.getElementById('dashStartWorkoutBtn').dataset.part = todaySplit.part;
    }

    // Meal summary pill on Hero (live checked food items + calories)
    const mealStats = getCheckedMealStats();
    const mealTotals = getMealTotals(state.meals);
    document.getElementById('dashMealCountPill').textContent =
      `${toBn(mealStats.doneItems)}/${toBn(mealStats.totalItems)} · ${toBn(mealStats.kcal)} kcal`;

    document.getElementById('programStartDate').value = state.startDate;
    document.getElementById('dashWeekOverride').value = state.weekOverride || 'auto';

    // KPIs
    const completedLogs = state.workoutLogs.filter((l) => l.completed);
    document.getElementById('kpiCurrentWeek').textContent = `সপ্তাহ ${toBn(currentWeek)}`;
    document.getElementById('kpiTotalCompleted').textContent = toBn(completedLogs.length);
    document.getElementById('kpiTargetKcal').textContent = `${toBn(mealStats.kcal)} / ${toBn(mealTotals.kcal)}`;
    document.getElementById('kpiTargetProtein').textContent = `প্রোটিন: ${toBn(mealStats.protein)} / ${toBn(mealTotals.protein)} গ্রাম`;

    const sortedMeas = [...state.measurements]
      .filter((m) => m.weight !== '' && !isNaN(Number(m.weight)))
      .sort((a, b) => a.date.localeCompare(b.date));

    if (sortedMeas.length > 0) {
      const firstW = Number(sortedMeas[0].weight);
      const lastW = Number(sortedMeas[sortedMeas.length - 1].weight);
      const diff = lastW - firstW;
      document.getElementById('kpiStartWeight').textContent = `${toBn(firstW.toFixed(1))} কেজি`;
      document.getElementById('kpiCurrentWeight').textContent = `${toBn(lastW.toFixed(1))} কেজি`;
      const diffEl = document.getElementById('kpiWeightChange');
      diffEl.textContent = `${diff > 0 ? '+' : ''}${toBn(diff.toFixed(1))} কেজি`;
      diffEl.style.color = diff <= 0 ? 'var(--lime)' : 'var(--accent)';
    } else {
      document.getElementById('kpiStartWeight').textContent = '-';
      document.getElementById('kpiCurrentWeight').textContent = '-';
      document.getElementById('kpiWeightChange').textContent = '-';
    }

    // Weekly Consistency Bar Chart
    const chartEl = document.getElementById('weeklyConsistencyChart');
    const counts = [];
    for (let w = 1; w <= 8; w++) {
      counts.push(completedLogs.filter((l) => Number(l.week) === w).length);
    }
    const maxVal = Math.max(20, ...counts);
    chartEl.innerHTML = counts
      .map((cnt, idx) => {
        const w = idx + 1;
        const pct = Math.round((cnt / maxVal) * 100);
        return `
          <div class="bar-col">
            <span class="bar-count">${toBn(cnt)}</span>
            <div class="bar-track">
              <div class="bar-fill ${w === currentWeek ? 'active-week' : ''}" style="height:${Math.max(4, pct)}%"></div>
            </div>
            <span class="bar-label">স-${toBn(w)}</span>
          </div>
        `;
      })
      .join('');

    // Retest Benchmarks
    const retestEl = document.getElementById('retestBenchmarksList');
    retestEl.innerHTML = DATA.retestBenchmarks
      .map((b) => {
        const vals = state.retest[b.id] || { w1: '', w8: '' };
        const n1 = parseFloat(vals.w1);
        const n8 = parseFloat(vals.w8);
        let diffStr = '–';
        let diffCls = '';
        if (!isNaN(n1) && !isNaN(n8)) {
          const d = n8 - n1;
          diffStr = `${d >= 0 ? '+' : ''}${toBn(Number.isInteger(d) ? d : d.toFixed(1))}`;
          diffCls = d >= 0 ? 'pos' : 'neg';
        }
        return `
          <div class="retest-item">
            <div class="retest-title">
              <span>${escapeHtml(b.label)}</span>
              <span class="pill dark">${escapeHtml(b.unit)}</span>
            </div>
            <div class="retest-inputs">
              <div>
                <label>সপ্তাহ ১ (বেসলাইন)</label>
                <input type="number" step="0.5" class="retest-input" data-bench="${b.id}" data-col="w1" value="${escapeHtml(vals.w1)}" placeholder="০" />
              </div>
              <div>
                <label>সপ্তাহ ৮ (রিটেস্ট)</label>
                <input type="number" step="0.5" class="retest-input" data-bench="${b.id}" data-col="w8" value="${escapeHtml(vals.w8)}" placeholder="০" />
              </div>
              <div class="retest-diff ${diffCls}">${diffStr}</div>
            </div>
          </div>
        `;
      })
      .join('');
  }

  // ==================== TAB 2: BODY-PART ORGANIZED WORKOUTS ====================
  function renderWorkoutTab() {
    const todayJsDay = new Date().getDay();

    // 1. Weekly Split Strip (শনি - শুক্র)
    const splitEl = document.getElementById('weeklySplitStrip');
    splitEl.innerHTML = state.weeklySplit
      .map((s) => {
        const opt = getSplitOption(s.part);
        const isSelected = s.part === activeBodyPart;
        const isToday = s.jsDay === todayJsDay;
        return `
          <button type="button" class="split-day-chip ${isSelected ? 'active' : ''} ${isToday ? 'is-today' : ''}" data-select-split-part="${s.part}">
            <small>${s.shortDay}${isToday ? ' (আজ)' : ''}</small>
            <strong><i class="${opt.icon}" style="font-size:11px;margin-right:3px"></i>${s.part === 'Rest' ? 'রেস্ট' : s.part}</strong>
          </button>
        `;
      })
      .join('');

    // 2. Direct Body-Part Tabs (matching Organized by Body Part subfolders)
    const bodyTabsEl = document.getElementById('bodyPartWorkoutTabs');
    const folderParts = ['Back', 'Legs', 'Chest', 'Arms', 'Shoulders', 'Abs'];
    bodyTabsEl.innerHTML = folderParts
      .map((p) => {
        const opt = getSplitOption(p);
        const count = (state.bodyPartWorkouts[p] || []).length;
        return `
          <button type="button" class="bp-chip ${activeBodyPart === p ? 'active' : ''}" data-select-part="${p}">
            <i class="${opt.icon}"></i>
            <span>${opt.label.split(' (')[0]}</span>
            <span class="count">(${toBn(count)})</span>
          </button>
        `;
      })
      .join('');

    // Week Select
    const weekSel = document.getElementById('workoutWeekSelect');
    if (!weekSel.options.length) {
      for (let w = 1; w <= 8; w++) {
        const p = getPhaseForWeek(w);
        const opt = document.createElement('option');
        opt.value = String(w);
        opt.textContent = `সপ্তাহ ${toBn(w)} · ${p.code} (${p.name})`;
        weekSel.appendChild(opt);
      }
      activeWorkoutWeek = getCalculatedWeek();
    }
    weekSel.value = String(activeWorkoutWeek);

    document.getElementById('addExerciseToPartBtn').classList.toggle('hidden', activeBodyPart === 'Rest');

    const phase = getPhaseForWeek(activeWorkoutWeek);
    const splitOpt = getSplitOption(activeBodyPart);
    document.getElementById('workoutPhaseBanner').innerHTML = `
      <strong><i class="${splitOpt.icon}" style="margin-right:5px"></i>${escapeHtml(splitOpt.label)} — ${phase.code} (${phase.name})</strong>
      <span>${splitOpt.desc} · ${phase.rpe} · ${phase.note}</span>
    `;

    renderChecklist('warmupChecklist', DATA.warmup, state.warmupDone, 'warmupProgressPill', 'wu');
    renderChecklist('cooldownChecklist', DATA.cooldown, state.cooldownDone, 'cooldownProgressPill', 'cd');

    const exListEl = document.getElementById('workoutExercisesList');
    if (activeBodyPart === 'Rest') {
      exListEl.innerHTML = `
        <div class="card">
          <h3 class="card-title"><i class="fa-solid fa-bed" style="margin-right:6px;color:var(--accent)"></i>আজ রেস্ট ডে (বিশ্রাম ও রিকভারি)</h3>
          <p class="hint-text">মাসল গ্রোথ বিশ্রামের সময়েই হয়। আজ ২০–৩০ মিনিট হালকা হাঁটা, পানি পান (৩–৪ লিটার) ও স্ট্রেচিং করুন। চাইলে উপরের যেকোনো বডি-পার্ট ট্যাবে ক্লিক করে এক্সারসাইজ দেখতে পারেন।</p>
        </div>
      `;
      renderWorkoutLogHistory();
      return;
    }

    const exercises = state.bodyPartWorkouts[activeBodyPart] || [];
    const today = todayISO();

    if (exercises.length === 0) {
      exListEl.innerHTML = `
        <div class="card">
          <p class="hint-text">এই বডি পার্টে এখনো কোনো এক্সারসাইজ নেই। উপরের “+ এক্সারসাইজ যোগ” বাটনে ক্লিক করে আপনার ফোল্ডার থেকে এক্সারসাইজ যোগ করুন।</p>
        </div>
      `;
    } else {
      exListEl.innerHTML = exercises
        .map((ex, idx) => {
          const mediaPath = ex.media || '';
          const displayTitle = getMediaDisplayNameByPath(mediaPath, ex.name);
          const loggedToday = state.workoutLogs.some(
            (l) => l.date === today && l.day === activeBodyPart && l.exercise === ex.name && l.completed
          );
          const lastLog = [...state.workoutLogs]
            .filter((l) => l.exercise === ex.name)
            .sort((a, b) => b.date.localeCompare(a.date))[0];

          const isVideo = mediaPath.toLowerCase().endsWith('.mp4');
          const thumbHtml = isVideo
            ? `<div class="ex-thumb-wrap is-video" data-open-ex="${ex.id}">
                 <i class="fa-solid fa-film" style="color:#fff;font-size:24px;opacity:0.85"></i>
                 <span class="ex-play-badge"><i class="fa-solid fa-play"></i></span>
               </div>`
            : `<div class="ex-thumb-wrap" data-open-ex="${ex.id}">
                 <img class="ex-thumb" src="${resolveMediaSrc(mediaPath)}" alt="${escapeHtml(ex.name)}" loading="lazy" />
                 <span class="ex-play-badge"><i class="fa-solid fa-play"></i></span>
               </div>`;

          return `
            <div class="ex-card ${loggedToday ? 'done-today' : ''}">
              <div class="ex-top">
                ${thumbHtml}
                <div class="ex-info">
                  <div class="ex-header-line">
                    <div class="ex-badges">
                      <span class="ex-kicker">#${toBn(idx + 1)} · ${escapeHtml(ex.subGroup || activeBodyPart)}</span>
                      ${loggedToday ? '<span class="pill lime"><i class="fa-solid fa-check"></i> সম্পন্ন</span>' : ''}
                    </div>
                    <button type="button" class="ex-edit-icon" data-edit-ex="${ex.id}" title="এডিট"><i class="fa-solid fa-pen"></i></button>
                  </div>
                  <h3 class="ex-title">${escapeHtml(ex.name)}</h3>
                  <div class="ex-sub">${escapeHtml(ex.bnName || displayTitle)}</div>
                  <div class="ex-targets">
                    <span><i class="fa-solid fa-layer-group"></i> <strong>${toBn(ex.sets)} সেট × ${escapeHtml(ex.reps)}</strong></span>
                    <span><i class="fa-regular fa-clock"></i> <strong>${toBn(ex.rest)} সেঃ</strong></span>
                    ${lastLog ? `<span><i class="fa-solid fa-clock-rotate-left"></i> <strong>${toBn(lastLog.weight)} কেজি × ${toBn(lastLog.reps)}</strong></span>` : ''}
                  </div>
                </div>
              </div>
              ${ex.cues ? `<p class="ex-cues">${escapeHtml(ex.cues)}</p>` : ''}
              <div class="ex-actions">
                <button type="button" class="ex-action-soft" data-open-ex="${ex.id}"><i class="fa-solid fa-play"></i> দেখুন</button>
                <button type="button" class="ex-action-soft" data-rest-sec="${ex.rest}" data-rest-name="${escapeHtml(ex.name)}"><i class="fa-regular fa-clock"></i> ${toBn(ex.rest)}সেঃ</button>
                <button type="button" class="btn primary btn-log" data-log-ex="${escapeHtml(ex.name)}" data-log-target="${toBn(ex.sets)} x ${escapeHtml(ex.reps)}"><i class="fa-solid fa-check"></i> সেট লগ</button>
              </div>
            </div>
          `;
        })
        .join('');
    }

    renderWorkoutLogHistory();
  }

  function renderChecklist(containerId, items, doneArr, pillId, prefix) {
    const el = document.getElementById(containerId);
    const doneCount = items.filter((i) => doneArr.includes(i.id)).length;
    document.getElementById(pillId).textContent = `${toBn(doneCount)}/${toBn(items.length)}`;
    el.innerHTML = items
      .map((item) => {
        const checked = doneArr.includes(item.id);
        return `
          <div class="check-item ${checked ? 'checked' : ''}">
            <label class="check-left">
              <input type="checkbox" data-check-type="${prefix}" data-check-id="${item.id}" ${checked ? 'checked' : ''} />
              <div>
                <div class="check-name"><strong>${escapeHtml(item.name)}</strong> (${escapeHtml(item.bnName)})</div>
                <div style="font-size:11.5px;color:var(--text-muted)">${escapeHtml(item.duration)}</div>
              </div>
            </label>
            <button type="button" class="mini-btn" data-rest-sec="${item.seconds}" data-rest-name="${escapeHtml(item.bnName)}"><i class="fa-regular fa-clock"></i> ${toBn(item.seconds)}সেঃ</button>
          </div>
        `;
      })
      .join('');
  }

  function renderWorkoutLogHistory() {
    const fWeekSel = document.getElementById('logFilterWeek');
    if (fWeekSel.options.length === 1) {
      for (let w = 1; w <= 8; w++) {
        const opt = document.createElement('option');
        opt.value = String(w);
        opt.textContent = `সপ্তাহ ${toBn(w)}`;
        fWeekSel.appendChild(opt);
      }
    }
    const fWeek = fWeekSel.value;
    const fDay = document.getElementById('logFilterDay').value;

    const hasSamples = state.workoutLogs.some((l) => l.isSample);
    document.getElementById('clearSampleLogsBtn').classList.toggle('hidden', !hasSamples);

    const filtered = [...state.workoutLogs]
      .filter((l) => (fWeek === 'ALL' || String(l.week) === fWeek) && (fDay === 'ALL' || l.day === fDay))
      .sort((a, b) => b.date.localeCompare(a.date));

    const listEl = document.getElementById('workoutLogList');
    if (filtered.length === 0) {
      listEl.innerHTML = '<p class="hint-text">কোনো ওয়ার্কআউট লগ পাওয়া যায়নি। উপরের “সেট লগ” বাটনে চাপ দিয়ে লগ শুরু করুন!</p>';
      return;
    }

    listEl.innerHTML = filtered
      .map(
        (l) => `
        <div class="log-item">
          <div class="log-main">
            <strong>${escapeHtml(l.exercise)} ${l.completed ? '<i class="fa-solid fa-circle-check" style="color:var(--lime)"></i>' : '<i class="fa-regular fa-clock" style="color:var(--text-muted)"></i>'}</strong>
            <div class="log-meta">
              ${formatDateBn(l.date)} · সপ্তাহ ${toBn(l.week)} · ${escapeHtml(l.day)} · 
              <strong>${toBn(l.weight)} কেজি × ${toBn(l.reps)} রেপস</strong> · RPE ${toBn(l.rpe)}
            </div>
            ${l.notes ? `<div class="log-meta">${escapeHtml(l.notes)}</div>` : ''}
          </div>
          <div class="log-actions">
            <button type="button" class="mini-btn" data-edit-log="${l.id}" title="এডিট"><i class="fa-solid fa-pen"></i></button>
            <button type="button" class="mini-btn danger" data-del-log="${l.id}" title="মুছুন"><i class="fa-solid fa-trash"></i></button>
          </div>
        </div>
      `
      )
      .join('');
  }

  // ==================== TAB 3: MEALS & AUTO-GENERATOR ====================
  function renderMealsTab() {
    const prof = state.profile || DATA.defaultProfile;
    document.getElementById('profWeight').value = prof.weight;
    document.getElementById('profHeight').value = prof.height;
    document.getElementById('profAge').value = prof.age;
    document.getElementById('profGender').value = prof.gender;
    document.getElementById('profActivity').value = String(prof.activity);
    document.getElementById('profGoal').value = prof.goal;

    const targets = computeProfileTargets(prof);
    const planTotals = getMealTotals(state.meals);

    document.getElementById('profileTargetPill').textContent = `${toBn(targets.targetKcal)} kcal লক্ষ্য`;
    document.getElementById('macroSummaryStrip').innerHTML = `
      <div class="macro-pill-box"><small>দৈনিক লক্ষ্য</small><strong>${toBn(targets.targetKcal)} kcal</strong></div>
      <div class="macro-pill-box"><small>প্রোটিন</small><strong>${toBn(targets.proteinG)}g</strong></div>
      <div class="macro-pill-box"><small>কার্বোহাইড্রেট</small><strong>${toBn(targets.carbsG)}g</strong></div>
      <div class="macro-pill-box"><small>পানি ও ফ্যাট</small><strong>${toBn(targets.waterL)}L · ${toBn(targets.fatG)}g</strong></div>
    `;

    // Today's Meal Progress (Individual Checkable Items + Auto Protein/Calorie Tracking)
    const checkedSet = getTodayCheckedItemSet();
    const eatenStats = getCheckedMealStats();
    const pct = eatenStats.totalItems ? Math.round((eatenStats.doneItems / eatenStats.totalItems) * 100) : 0;

    document.getElementById('todayMealStatsSub').textContent =
      `সম্পন্ন: ${toBn(eatenStats.doneItems)}/${toBn(eatenStats.totalItems)} আইটেম (${toBn(pct)}%)`;
    document.getElementById('todayMealProgressBar').style.width = `${pct}%`;

    const macroStrip = document.getElementById('todayMealMacroStrip');
    if (macroStrip) {
      macroStrip.innerHTML = `
        <div class="macro-pill-box"><small>চেকড ক্যালোরি</small><strong>${toBn(eatenStats.kcal)} / ${toBn(planTotals.kcal)}</strong></div>
        <div class="macro-pill-box"><small>চেকড প্রোটিন</small><strong>${toBn(eatenStats.protein)} / ${toBn(planTotals.protein)}g</strong></div>
        <div class="macro-pill-box"><small>কার্বস</small><strong>${toBn(eatenStats.carbs)} / ${toBn(planTotals.carbs)}g</strong></div>
        <div class="macro-pill-box"><small>ফ্যাট</small><strong>${toBn(eatenStats.fat)} / ${toBn(planTotals.fat)}g</strong></div>
      `;
    }

    const container = document.getElementById('mealsContainer');
    container.innerHTML = state.meals
      .map((meal) => {
        const items = meal.items || [];
        const mTot = getMealTotals([meal]);
        const checkedItemsInMeal = items.filter((it) => checkedSet.has(it.id));
        const mCheckedTot = getMealTotals([{ items: checkedItemsInMeal }]);
        const allDone = items.length > 0 && checkedItemsInMeal.length === items.length;

        return `
          <div class="meal-card ${allDone ? 'eaten' : ''}" data-meal-card="${meal.id}">
            <div class="meal-head">
              <label class="meal-check-label">
                <input type="checkbox" data-meal-all-check="${meal.id}" ${allDone ? 'checked' : ''} />
                <div>
                  <strong style="font-size:15px;display:block">${escapeHtml(meal.title)}</strong>
                  <span class="meal-head-summary" style="font-size:11.5px;color:var(--text-muted)">
                    ${escapeHtml(meal.time || '')} · চেক: ${toBn(checkedItemsInMeal.length)}/${toBn(items.length)} · 
                    <strong style="color:var(--lime)">${toBn(mCheckedTot.kcal)}</strong>/${toBn(mTot.kcal)} kcal · 
                    P <strong style="color:var(--lime)">${toBn(mCheckedTot.protein)}</strong>/${toBn(mTot.protein)}g
                  </span>
                </div>
              </label>
              <button type="button" class="mini-btn" data-edit-meal="${meal.id}" title="মিল এডিট"><i class="fa-solid fa-pen"></i></button>
            </div>
            <ul class="meal-items-list">
              ${items
                .map((it) => {
                  const isItemDone = checkedSet.has(it.id);
                  const mv = calcItemMacros(it);
                  const curQty = it.qty !== undefined ? it.qty : 1;
                  return `
                    <li class="meal-food-row ${isItemDone ? 'checked' : ''}" data-item-row="${meal.id}:${it.id}">
                      <label class="meal-food-left">
                        <input type="checkbox" data-meal-item-check="${it.id}" ${isItemDone ? 'checked' : ''} />
                        <span class="meal-food-info">
                          <span class="meal-food-name">${escapeHtml(it.name)}</span>
                          <span class="meal-food-macro">${toBn(Math.round(mv.kcal))} kcal · P ${toBn(mv.protein.toFixed(1))}g · C ${toBn(Math.round(mv.carbs))}g · F ${toBn(Math.round(mv.fat))}g</span>
                        </span>
                      </label>
                      <div class="meal-food-right">
                        <div class="meal-qty-box">
                          <input type="number" step="any" min="0" class="meal-qty-input" data-meal-qty="${meal.id}:${it.id}" value="${escapeHtml(curQty)}" aria-label="পরিমাণ" />
                          <span class="meal-unit-tag">${escapeHtml(it.unit || 'pc')}</span>
                        </div>
                        <button type="button" class="meal-del-item-btn" data-meal-item-del="${meal.id}:${it.id}" title="বাদ দিন"><i class="fa-solid fa-xmark"></i></button>
                      </div>
                    </li>
                  `;
                })
                .join('')}
            </ul>
            <div class="meal-add-row">
              <button type="button" class="mini-btn" data-meal-add-food="${meal.id}"><i class="fa-solid fa-plus"></i> খাবার যোগ</button>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function updateMealSummaryLive() {
    const planTotals = getMealTotals(state.meals);
    const eatenStats = getCheckedMealStats();
    const checkedSet = getTodayCheckedItemSet();
    const pct = eatenStats.totalItems ? Math.round((eatenStats.doneItems / eatenStats.totalItems) * 100) : 0;

    document.getElementById('todayMealStatsSub').textContent =
      `সম্পন্ন: ${toBn(eatenStats.doneItems)}/${toBn(eatenStats.totalItems)} আইটেম (${toBn(pct)}%)`;
    document.getElementById('todayMealProgressBar').style.width = `${pct}%`;

    const macroStrip = document.getElementById('todayMealMacroStrip');
    if (macroStrip) {
      macroStrip.innerHTML = `
        <div class="macro-pill-box"><small>চেকড ক্যালোরি</small><strong>${toBn(eatenStats.kcal)} / ${toBn(planTotals.kcal)}</strong></div>
        <div class="macro-pill-box"><small>চেকড প্রোটিন</small><strong>${toBn(eatenStats.protein)} / ${toBn(planTotals.protein)}g</strong></div>
        <div class="macro-pill-box"><small>কার্বস</small><strong>${toBn(eatenStats.carbs)} / ${toBn(planTotals.carbs)}g</strong></div>
        <div class="macro-pill-box"><small>ফ্যাট</small><strong>${toBn(eatenStats.fat)} / ${toBn(planTotals.fat)}g</strong></div>
      `;
    }

    state.meals.forEach((meal) => {
      const card = document.querySelector(`[data-meal-card="${meal.id}"]`);
      if (!card) return;
      const items = meal.items || [];
      const mTot = getMealTotals([meal]);
      const checkedItemsInMeal = items.filter((it) => checkedSet.has(it.id));
      const mCheckedTot = getMealTotals([{ items: checkedItemsInMeal }]);
      const sumEl = card.querySelector('.meal-head-summary');
      if (sumEl) {
        sumEl.innerHTML = `${escapeHtml(meal.time || '')} · চেক: ${toBn(checkedItemsInMeal.length)}/${toBn(items.length)} · <strong style="color:var(--lime)">${toBn(mCheckedTot.kcal)}</strong>/${toBn(mTot.kcal)} kcal · P <strong style="color:var(--lime)">${toBn(mCheckedTot.protein)}</strong>/${toBn(mTot.protein)}g`;
      }
    });
  }

  function autoGenerateFromProfile() {
    const prof = {
      weight: parseFloat(document.getElementById('profWeight').value) || 75,
      height: parseFloat(document.getElementById('profHeight').value) || 173,
      age: parseInt(document.getElementById('profAge').value, 10) || 25,
      gender: document.getElementById('profGender').value,
      activity: parseFloat(document.getElementById('profActivity').value) || 1.55,
      goal: document.getElementById('profGoal').value
    };
    state.profile = prof;

    const targets = computeProfileTargets(prof);
    const baseTotals = getMealTotals(DATA.defaultMeals);
    const ratio = Math.min(1.65, Math.max(0.55, targets.targetKcal / (baseTotals.kcal || 2950)));

    // Scale each separated food item cleanly by unit type
    state.meals = deepClone(DATA.defaultMeals).map((meal) => {
      meal.items = meal.items.map((it) => {
        if (!it.scalable) return it;
        const raw = it.qty * ratio;
        let scaledQty = raw;
        if (it.unit === 'g' || it.unit === 'ml') {
          scaledQty = Math.max(10, Math.round(raw / 5) * 5);
        } else {
          scaledQty = Math.max(1, Math.round(raw));
        }
        return { ...it, qty: scaledQty };
      });
      return meal;
    });

    const setsAdj = prof.goal === 'cut' ? 3 : prof.activity >= 1.7 ? 4 : 4;
    Object.keys(state.bodyPartWorkouts).forEach((part) => {
      state.bodyPartWorkouts[part] = state.bodyPartWorkouts[part].map((ex, idx) => ({
        ...ex,
        sets: idx < 2 ? setsAdj : Math.max(3, setsAdj - 1),
        reps: prof.goal === 'cut' ? '12-15' : ex.reps
      }));
    });

    saveState();
    renderMealsTab();
    showToast(`${toBn(targets.targetKcal)} kcal অনুযায়ী মিল ও ওয়ার্কআউট অটো-জেনারেট হয়েছে`);
  }

  // ==================== TAB 4: BODY PART VIDEO / GIF REELS LIBRARY ====================
  function getFlattenedMedia() {
    const parts = mediaFilterPart === 'ALL' ? Object.keys(MEDIA) : [mediaFilterPart];
    const results = [];
    parts.forEach((bp) => {
      const items = MEDIA[bp] || [];
      items.forEach((item) => {
        const displayName = getMediaDisplayName(item);
        const isRenamed = Boolean(state.renamedMedia && state.renamedMedia[item.path]);
        if (mediaFilterType !== 'ALL' && item.type !== mediaFilterType) return;
        if (mediaFavoritesOnly && !state.favorites.includes(item.path)) return;
        if (mediaUnrenamedOnly && (!item.numbered || isRenamed)) return;
        if (mediaSearch) {
          const q = mediaSearch.toLowerCase();
          if (
            !displayName.toLowerCase().includes(q) &&
            !item.name.toLowerCase().includes(q) &&
            !bp.toLowerCase().includes(q)
          ) {
            return;
          }
        }
        results.push({ ...item, displayName, isRenamed, bodyPart: bp });
      });
    });
    return results;
  }

  function renderVideosTab() {
    const chipsEl = document.getElementById('bodyPartChips');
    const totalCount = Object.values(MEDIA).reduce((acc, arr) => acc + arr.length, 0);
    chipsEl.innerHTML = DATA.bodyPartMeta
      .map((bp) => {
        const count = bp.id === 'ALL' ? totalCount : (MEDIA[bp.id] || []).length;
        return `
          <button type="button" class="bp-chip ${mediaFilterPart === bp.id ? 'active' : ''}" data-bp="${bp.id}">
            <i class="${bp.icon}"></i>
            <span>${bp.label.split(' (')[0]}</span>
            <span class="count">(${toBn(count)})</span>
          </button>
        `;
      })
      .join('');

    const savedBadge = document.getElementById('savedCountBadge');
    if (savedBadge) savedBadge.textContent = toBn(state.favorites.length);

    const renameCount = Object.keys(state.renamedMedia || {}).length;
    const renameBtn = document.getElementById('exportRenameScriptBtn');
    if (renameBtn) renameBtn.classList.toggle('hidden', renameCount === 0);

    const items = getFlattenedMedia();
    document.getElementById('mediaLibraryCountSub').textContent =
      `মোট ${toBn(items.length)}টি${renameCount ? ` · রিনেম করা: ${toBn(renameCount)}টি` : ` (বডি পার্ট অনুযায়ী ${toBn(totalCount)}টি)`}`;

    const folderBanner = document.getElementById('localFolderStatusBanner');
    if (folderBanner) {
      if (localFolderFileCount > 0) {
        folderBanner.innerHTML = `<span><i class="fa-solid fa-folder-open"></i> সরাসরি ডিভাইস থেকে ${toBn(localFolderFileCount)}টি ফাইল যুক্ত (আপলোড ছাড়াই)</span>`;
        folderBanner.classList.remove('hidden');
      } else if (savedDirHandle) {
        folderBanner.innerHTML = `<span><i class="fa-solid fa-folder"></i> আগের সিলেক্ট করা ফোল্ডার পাওয়া গেছে</span><button type="button" class="mini-btn" id="reconnectFolderBtn">পুনঃসংযোগ</button>`;
        folderBanner.classList.remove('hidden');
      } else {
        folderBanner.classList.add('hidden');
      }
    }

    const visible = items.slice(0, mediaPageLimit);
    const gridEl = document.getElementById('mediaGrid');

    if (visible.length === 0) {
      gridEl.innerHTML = '<div class="card" style="grid-column:span 2"><p class="hint-text">কোনো ভিডিও বা GIF পাওয়া যায়নি। সার্চ বা ফিল্টার পরিবর্তন করে দেখুন।</p></div>';
      document.getElementById('mediaLoadMoreWrap').classList.add('hidden');
      return;
    }

    const partLabelMap = Object.fromEntries(DATA.bodyPartMeta.map((b) => [b.id, b.label]));

    gridEl.innerHTML = visible
      .map((item) => {
        const isFav = state.favorites.includes(item.path);
        const hasLazyHandle = Boolean(localFileHandleMap[item.path] || localFileHandleMap[item.path.toLowerCase()]);
        const mediaSrc = resolveMediaSrc(item.path);
        const thumb =
          item.type === 'video'
            ? `<video class="video-thumb-preview" data-raw-path="${escapeHtml(item.path)}" data-video-src="${hasLazyHandle ? '' : mediaSrc + '#t=0.4'}" muted playsinline preload="none"></video>
               <div class="video-overlay-play"><div class="play-circle"><i class="fa-solid fa-play"></i></div></div>`
            : `<img class="lazy-local-img" data-raw-path="${escapeHtml(item.path)}" src="${hasLazyHandle ? '' : mediaSrc}" alt="${escapeHtml(item.displayName)}" loading="lazy" />`;
        return `
          <div class="media-card ${item.type === 'video' ? 'is-video' : ''}" data-play-path="${escapeHtml(item.path)}" data-play-part="${item.bodyPart}" data-play-name="${escapeHtml(item.displayName)}" data-play-orig="${escapeHtml(item.name)}" data-play-type="${item.type}">
            <div class="media-thumb-box ${item.type === 'video' ? 'video-box' : ''}">
              ${thumb}
              <span class="media-type-badge">${item.type === 'video' ? 'রিলস' : 'GIF'}</span>
              ${item.isRenamed ? '<span class="media-renamed-badge"><i class="fa-solid fa-check"></i> রিনেমড</span>' : ''}
              <button type="button" class="media-fav-badge" data-fav-path="${escapeHtml(item.path)}" title="সেভ করুন"><i class="${isFav ? 'fa-solid fa-bookmark' : 'fa-regular fa-bookmark'}"></i></button>
            </div>
            <div class="media-card-body">
              <div class="media-card-name">${escapeHtml(item.displayName)}</div>
              <div class="media-card-part">${escapeHtml(partLabelMap[item.bodyPart] || item.bodyPart)}</div>
            </div>
          </div>
        `;
      })
      .join('');

    observeVideoThumbnails();

    const loadWrap = document.getElementById('mediaLoadMoreWrap');
    if (items.length > mediaPageLimit) {
      loadWrap.classList.remove('hidden');
      document.getElementById('mediaLoadMoreBtn').textContent = `আরও দেখুন (${toBn(items.length - mediaPageLimit)}টি বাকি)`;
    } else {
      loadWrap.classList.add('hidden');
    }
  }

  let videoThumbObserver = null;
  function observeVideoThumbnails() {
    const targets = document.querySelectorAll('video.video-thumb-preview, img.lazy-local-img');
    if (!targets.length) return;
    if (videoThumbObserver) videoThumbObserver.disconnect();
    videoThumbObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach(async (entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          const rawPath = el.dataset.rawPath;
          if (el.tagName === 'VIDEO') {
            if (!el.getAttribute('src')) {
              const url = rawPath ? await resolveMediaSrcAsync(rawPath) : el.dataset.videoSrc;
              if (url) {
                el.preload = 'metadata';
                el.src = url + '#t=0.4';
              }
            }
          } else if (el.tagName === 'IMG' && rawPath && !el.getAttribute('src')) {
            el.src = await resolveMediaSrcAsync(rawPath);
          }
          videoThumbObserver.unobserve(el);
        });
      },
      { rootMargin: '150px' }
    );
    targets.forEach((el) => videoThumbObserver.observe(el));
  }

  // ==================== TAB 5: PROGRESS (MEASUREMENTS, PRs, GUIDE) ====================
  function renderProgressTab() {
    document.querySelectorAll('[data-psub]').forEach((b) => {
      b.classList.toggle('active', b.dataset.psub === activeProgressSub);
    });
    document.getElementById('subViewMeasure').classList.toggle('hidden', activeProgressSub !== 'measure');
    document.getElementById('subViewPR').classList.toggle('hidden', activeProgressSub !== 'pr');
    document.getElementById('subViewGuide').classList.toggle('hidden', activeProgressSub !== 'guide');

    const dateInput = document.getElementById('bmDate');
    if (!dateInput.value) dateInput.value = todayISO();

    if (activeProgressSub === 'measure') renderMeasurements();
    if (activeProgressSub === 'pr') renderPersonalRecords();
    if (activeProgressSub === 'guide') renderGuideSubView();
  }

  function renderMeasurements() {
    const sorted = [...state.measurements].sort((a, b) => a.date.localeCompare(b.date));
    const metric = document.getElementById('trendMetricSelect').value;
    const chartWrap = document.getElementById('measurementChartContainer');

    const pts = sorted
      .map((m) => ({ date: m.date, val: parseFloat(m[metric]) }))
      .filter((p) => !isNaN(p.val));

    if (pts.length === 0) {
      chartWrap.innerHTML = '<p class="hint-text">এই মাপের জন্য এখনো পর্যাপ্ত ডেটা নেই।</p>';
    } else if (pts.length === 1) {
      chartWrap.innerHTML = `<p class="hint-text">বর্তমান মান: <strong>${toBn(pts[0].val)}</strong> (${formatDateBn(pts[0].date)}) — ট্রেন্ড লাইন দেখতে কমপক্ষে ২টি এন্ট্রি যোগ করুন।</p>`;
    } else {
      const vals = pts.map((p) => p.val);
      const minV = Math.min(...vals);
      const maxV = Math.max(...vals);
      const range = maxV - minV || 1;
      const w = 340, h = 150, padX = 24, padY = 20;
      const coords = pts.map((p, i) => ({
        x: padX + (i / (pts.length - 1)) * (w - padX * 2),
        y: h - padY - ((p.val - minV) / range) * (h - padY * 2),
        val: p.val
      }));
      const poly = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
      chartWrap.innerHTML = `
        <svg viewBox="0 0 ${w} ${h}" class="line-chart-svg">
          <polyline fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${poly}" />
          ${coords
            .map(
              (c) => `
              <circle cx="${c.x}" cy="${c.y}" r="4.5" fill="var(--lime)" stroke="var(--bg)" stroke-width="2" />
              <text x="${c.x}" y="${c.y - 9}" text-anchor="middle" fill="var(--text)" font-size="10" font-weight="700">${toBn(c.val)}</text>
            `
            )
            .join('')}
        </svg>
      `;
    }

    const histEl = document.getElementById('measurementHistoryList');
    const rev = [...sorted].reverse();
    if (rev.length === 0) {
      histEl.innerHTML = '<p class="hint-text">কোনো মাপজোখ নেই।</p>';
      return;
    }
    const baseline = sorted[0];
    histEl.innerHTML = rev
      .map((m) => {
        const diffW = baseline && m.id !== baseline.id && m.weight && baseline.weight
          ? (Number(m.weight) - Number(baseline.weight)).toFixed(1)
          : null;
        return `
          <div class="log-item">
            <div class="log-main">
              <strong>${formatDateBn(m.date)} — ${toBn(m.weight)} কেজি ${diffW !== null ? `(${Number(diffW) > 0 ? '+' : ''}${toBn(diffW)} কেজি)` : ''}</strong>
              <div class="log-meta">
                কোমর: ${m.waist ? toBn(m.waist) + ' সেমি' : '-'} · বুক: ${m.chest ? toBn(m.chest) + ' সেমি' : '-'} · বাহু: ${m.arms ? toBn(m.arms) + ' সেমি' : '-'} · নিতম্ব: ${m.hips ? toBn(m.hips) + ' সেমি' : '-'}
                ${m.bodyFat ? ` · ফ্যাট: ${toBn(m.bodyFat)}%` : ''}
              </div>
              ${m.notes ? `<div class="log-meta">${escapeHtml(m.notes)}</div>` : ''}
            </div>
            <button type="button" class="mini-btn danger" data-del-bm="${m.id}" title="মুছুন"><i class="fa-solid fa-trash"></i></button>
          </div>
        `;
      })
      .join('');
  }

  function renderPersonalRecords() {
    const listEl = document.getElementById('personalRecordsList');
    const exercises = getAllRoutineExercises();
    // Also include any logged exercise names not in current routine
    const seen = new Set(exercises.map((e) => e.name));
    state.workoutLogs.forEach((l) => {
      if (l.exercise && !seen.has(l.exercise)) {
        seen.add(l.exercise);
        exercises.push({ name: l.exercise, bnName: l.day || '', bodyPart: l.day || '' });
      }
    });

    listEl.innerHTML = exercises
      .map((ex) => {
        const matching = state.workoutLogs.filter((l) => l.exercise === ex.name && l.weight !== '' && !isNaN(Number(l.weight)));
        let bestWeight = null;
        let bestEntry = null;
        matching.forEach((l) => {
          const w = Number(l.weight);
          if (bestWeight === null || w > bestWeight) {
            bestWeight = w;
            bestEntry = l;
          }
        });
        return `
          <div class="pr-item">
            <div>
              <strong>${escapeHtml(ex.name)}</strong>
              <div class="log-meta">${escapeHtml(ex.bodyPart)} ${ex.bnName ? '· ' + escapeHtml(ex.bnName) : ''}</div>
              <div class="log-meta">
                ${bestEntry ? `রেপস: ${toBn(bestEntry.reps)} · তারিখ: ${formatDateBn(bestEntry.date)}` : 'এখনো লগ হয়নি'}
              </div>
            </div>
            <div class="pr-weight">${bestWeight !== null ? `${toBn(bestWeight)} কেজি` : '–'}</div>
          </div>
        `;
      })
      .join('');
  }

  function renderGuideSubView() {
    document.getElementById('phasesGuideList').innerHTML = DATA.phases
      .map(
        (p) => `
        <div class="guide-box" style="border-left-color:${p.color}">
          <h4>${p.code} · ${p.name} (${p.weeksLabel}) — ${p.setsLabel} × ${p.reps} · বিশ্রাম ${p.restLabel}</h4>
          <p>${p.rpe}। ${p.description}</p>
        </div>
      `
      )
      .join('');

    document.getElementById('rpeScaleList').innerHTML =
      '<div class="guide-stack" style="margin-top:10px">' +
      DATA.rpeScale.map((r) => `<div class="guide-box"><h4>RPE ${toBn(r.score)} — ${r.title}</h4><p>${r.desc}</p></div>`).join('') +
      '</div>';

    document.getElementById('progressionRulesList').innerHTML =
      '<div class="guide-stack" style="margin-top:10px">' +
      DATA.progressionRules.map((r) => `<div class="guide-box"><h4>${r.num}. ${r.title}</h4><p>${r.desc}</p></div>`).join('') +
      '</div>';

    const cloudInput = document.getElementById('cloudMediaBaseInput');
    if (cloudInput) cloudInput.value = state.cloudMediaBaseUrl || '';
  }

  // ==================== MODALS ====================
  function showModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(id) {
    if (id === 'mediaModal') {
      closeMediaModal();
      return;
    }
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
    if (!document.querySelector('.modal-backdrop:not(.hidden)')) {
      document.body.style.overflow = '';
    }
  }

  function closeAllModals() {
    closeMediaModal();
    ['logModal', 'pickerModal', 'splitModal', 'exEditModal', 'mealEditModal', 'foodPickerModal', 'timerModal'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.classList.add('hidden');
    });
    document.body.style.overflow = '';
  }

  async function openMediaModal({ path, title, origName, bodyPartLabel, type, cues, exId }) {
    const fallbackName = path.split('/').pop().replace(/\.[^.]+$/, '');
    const resolvedOrig = origName || fallbackName;
    const renamed = state.renamedMedia && state.renamedMedia[path];
    const displayTitle = renamed || title || resolvedOrig;

    currentModalMedia = { path, exId, origName: resolvedOrig };
    document.getElementById('modalMediaPart').textContent = bodyPartLabel || 'এক্সারসাইজ';
    document.getElementById('modalMediaTitle').textContent = displayTitle;

    const origEl = document.getElementById('modalOrigName');
    if (renamed && renamed !== resolvedOrig) {
      origEl.textContent = `আসল ফাইল: ${resolvedOrig}`;
      origEl.classList.remove('hidden');
    } else {
      origEl.classList.add('hidden');
    }

    const sheet = document.getElementById('mediaModalSheet');
    const stage = document.getElementById('modalMediaStage');
    const timelineRow = document.getElementById('reelTimelineRow');
    const seekInput = document.getElementById('reelSeekInput');
    const isVideo = type === 'video' || path.toLowerCase().endsWith('.mp4');
    const mediaSrc = await resolveMediaSrcAsync(path);

    sheet.classList.toggle('gif-mode', !isVideo);
    document.getElementById('reelPlayIndicator').classList.add('hidden');

    if (isVideo) {
      stage.innerHTML = `<video id="activeModalVideo" src="${mediaSrc}" autoplay loop playsinline></video>`;
      const vid = document.getElementById('activeModalVideo');
      vid.muted = Boolean(state.videoMuted);
      vid.playbackRate = Number(state.videoSpeed) || 1;
      document.getElementById('modalMuteBtn').classList.remove('hidden');
      document.getElementById('modalSpeedBtn').classList.remove('hidden');
      if (timelineRow) timelineRow.classList.remove('hidden');
      if (seekInput) seekInput.value = 0;
      document.getElementById('reelTimeCurrent').textContent = '০:০০';
      document.getElementById('reelTimeDuration').textContent = '০:০০';

      vid.addEventListener('loadedmetadata', () => {
        document.getElementById('reelTimeDuration').textContent = formatSecBn(vid.duration);
      });
      vid.addEventListener('timeupdate', () => {
        if (!vid.duration) return;
        document.getElementById('reelTimeCurrent').textContent = formatSecBn(vid.currentTime);
        document.getElementById('reelTimeDuration').textContent = formatSecBn(vid.duration);
        if (seekInput && !seekInput._dragging) {
          seekInput.value = ((vid.currentTime / vid.duration) * 100).toFixed(1);
        }
      });
    } else {
      stage.innerHTML = `<img src="${mediaSrc}" alt="${escapeHtml(displayTitle)}" />`;
      document.getElementById('modalMuteBtn').classList.add('hidden');
      document.getElementById('modalSpeedBtn').classList.add('hidden');
      if (timelineRow) timelineRow.classList.add('hidden');
    }

    document.getElementById('modalMuteIcon').innerHTML = state.videoMuted ? '<i class="fa-solid fa-volume-xmark"></i>' : '<i class="fa-solid fa-volume-high"></i>';
    document.getElementById('modalSpeedLabel').textContent = `${state.videoSpeed || 1}x`;
    document.getElementById('modalPrevMediaBtn').classList.toggle('hidden', Boolean(exId));
    document.getElementById('modalNextMediaBtn').classList.toggle('hidden', Boolean(exId));

    const cuesEl = document.getElementById('modalMediaCues');
    if (cues) {
      cuesEl.textContent = cues;
      cuesEl.classList.remove('hidden');
    } else {
      cuesEl.classList.add('hidden');
    }

    const favBtn = document.getElementById('modalFavBtn');
    const isFav = state.favorites.includes(path);
    favBtn.classList.toggle('active', isFav);
    document.getElementById('modalFavIcon').innerHTML = isFav ? '<i class="fa-solid fa-bookmark"></i>' : '<i class="fa-regular fa-bookmark"></i>';
    document.getElementById('modalFavLabel').textContent = isFav ? 'সেভড' : 'সেভ';

    document.getElementById('modalChangeMediaBtn').classList.toggle('hidden', !exId);
    document.getElementById('reelRenameForm').classList.add('hidden');
    document.getElementById('reelRenameInput').value = renamed || '';

    showModal('mediaModal');
  }

  function closeMediaModal() {
    const vid = document.getElementById('activeModalVideo');
    if (vid) {
      try {
        vid.pause();
        vid.removeAttribute('src');
        vid.load();
      } catch (e) {}
    }
    const stage = document.getElementById('modalMediaStage');
    if (stage) stage.innerHTML = '';
    const sheet = document.getElementById('mediaModalSheet');
    if (sheet) sheet.classList.remove('gif-mode');
    const rf = document.getElementById('reelRenameForm');
    if (rf) rf.classList.add('hidden');
    const modal = document.getElementById('mediaModal');
    if (modal) modal.classList.add('hidden');
    if (!document.querySelector('.modal-backdrop:not(.hidden)')) {
      document.body.style.overflow = '';
    }
  }

  function stepModalMedia(delta) {
    if (!currentModalMedia) return;
    const list = getFlattenedMedia();
    if (!list.length) return;
    const idx = list.findIndex((item) => item.path === currentModalMedia.path);
    const nextIdx = idx === -1 ? 0 : (idx + delta + list.length) % list.length;
    const next = list[nextIdx];
    const partMeta = DATA.bodyPartMeta.find((b) => b.id === next.bodyPart);
    openMediaModal({
      path: next.path,
      title: next.displayName,
      origName: next.name,
      bodyPartLabel: partMeta ? partMeta.label : next.bodyPart,
      type: next.type
    });
  }

  function saveCurrentVideoRename(goNext = false) {
    if (!currentModalMedia) return;
    const input = document.getElementById('reelRenameInput');
    const newName = input.value.trim();
    if (!state.renamedMedia) state.renamedMedia = {};

    if (newName) {
      state.renamedMedia[currentModalMedia.path] = newName;
      document.getElementById('modalMediaTitle').textContent = newName;
      const origEl = document.getElementById('modalOrigName');
      origEl.textContent = `আসল ফাইল: ${currentModalMedia.origName}`;
      origEl.classList.remove('hidden');
      showToast(`✅ সেভ হয়েছে: ${newName}`);
    } else {
      delete state.renamedMedia[currentModalMedia.path];
      document.getElementById('modalMediaTitle').textContent = currentModalMedia.origName;
      document.getElementById('modalOrigName').classList.add('hidden');
      showToast('আসল নাম ফিরিয়ে আনা হয়েছে');
    }
    saveState();
    if (activeTab === 'videos') renderVideosTab();
    if (activeTab === 'workout') renderWorkoutTab();
    document.getElementById('reelRenameForm').classList.add('hidden');

    if (goNext && !currentModalMedia.exId) {
      stepModalMedia(1);
    }
  }

  function exportRenameScript() {
    const entries = Object.entries(state.renamedMedia || {});
    if (!entries.length) {
      showToast('এখনো কোনো ভিডিও রিনেম করা হয়নি');
      return;
    }
    const lines = [
      '# RelicGym Trainer — Video Rename Script (by relicsoftware.com)',
      '$ErrorActionPreference = "Stop"',
      ''
    ];
    entries.forEach(([relPath, newName]) => {
      const safeName = newName.replace(/[\\/:*?"<>|]/g, '-').trim();
      const parts = relPath.split('/');
      const ext = (parts[parts.length - 1].match(/\.[^.]+$/) || ['.mp4'])[0];
      const winPath = relPath.replace(/\//g, '\\');
      lines.push(`if (Test-Path "${winPath}") { Rename-Item -LiteralPath "${winPath}" -NewName "${safeName}${ext}" -ErrorAction SilentlyContinue }`);
    });
    downloadFile(`rename-relicgym-videos-${todayISO()}.ps1`, lines.join('\r\n'), 'text/plain;charset=utf-8;');
    showToast('💾 রিনেম স্ক্রিপ্ট (.ps1) ডাউনলোড হয়েছে');
  }

  function openLogModal(opts = {}) {
    const weekSel = document.getElementById('wlWeek');
    if (!weekSel.options.length) {
      for (let w = 1; w <= 8; w++) {
        const opt = document.createElement('option');
        opt.value = String(w);
        opt.textContent = `সপ্তাহ ${toBn(w)}`;
        weekSel.appendChild(opt);
      }
    }

    const dl = document.getElementById('wlExerciseDatalist');
    dl.innerHTML = getAllRoutineExercises()
      .map((ex) => `<option value="${escapeHtml(ex.name)}"></option>`)
      .join('');

    if (opts.editLog) {
      const l = opts.editLog;
      document.getElementById('wlEditId').value = l.id;
      document.getElementById('wlDate').value = l.date;
      weekSel.value = String(l.week);
      document.getElementById('wlDay').value = l.day;
      document.getElementById('wlExercise').value = l.exercise;
      document.getElementById('wlWeight').value = l.weight;
      document.getElementById('wlReps').value = l.reps;
      document.getElementById('wlRpe').value = String(l.rpe);
      document.getElementById('wlCompleted').value = l.completed ? 'Y' : 'N';
      document.getElementById('wlNotes').value = l.notes || '';
      document.getElementById('logModalTitle').textContent = 'লগ এডিট করুন';
      document.getElementById('logModalTargetBadge').textContent = `টার্গেট: ${l.target || '4 x 10-12'}`;
    } else {
      document.getElementById('wlEditId').value = '';
      document.getElementById('wlDate').value = todayISO();
      weekSel.value = String(activeWorkoutWeek || getCalculatedWeek());
      const part = opts.part && opts.part !== 'Rest' ? opts.part : 'Back';
      document.getElementById('wlDay').value = part;
      const exName = opts.exercise || ((state.bodyPartWorkouts[part] || [])[0] || {}).name || '';
      document.getElementById('wlExercise').value = exName;
      const last = [...state.workoutLogs].filter((l) => l.exercise === exName).sort((a, b) => b.date.localeCompare(a.date))[0];
      document.getElementById('wlWeight').value = last ? last.weight : 0;
      document.getElementById('wlReps').value = last ? last.reps : '';
      document.getElementById('wlRpe').value = '7';
      document.getElementById('wlCompleted').value = 'Y';
      document.getElementById('wlNotes').value = '';
      document.getElementById('logModalTitle').textContent = exName || 'সেট লগ করুন';
      document.getElementById('logModalTargetBadge').textContent = `টার্গেট: ${opts.target || '4 x 10-12'}`;
    }
    showModal('logModal');
  }

  function openPickerModal(context) {
    pickerContext = context;
    pickerPart = context.part || 'ALL';
    pickerType = 'ALL';
    pickerSearch = '';
    pickerLimit = 36;
    document.getElementById('pickerSearchInput').value = '';
    document.querySelectorAll('[data-pick-type]').forEach((b) => {
      b.classList.toggle('active', b.dataset.pickType === 'ALL');
    });
    document.getElementById('pickerModalSub').textContent = context.mode === 'add' ? `${context.part} ফোল্ডার থেকে যোগ করুন` : 'নতুন ভিডিও / GIF পছন্দ করুন';
    document.getElementById('pickerModalTitle').textContent = context.mode === 'add' ? `${context.part}-এ এক্সারসাইজ যোগ` : 'ভিডিও / GIF বদলান';
    renderPickerModal();
    showModal('pickerModal');
  }

  function renderPickerModal() {
    document.getElementById('pickerPartChips').innerHTML = DATA.bodyPartMeta
      .map(
        (bp) => `<button type="button" class="bp-chip ${pickerPart === bp.id ? 'active' : ''}" data-pick-bp="${bp.id}"><i class="${bp.icon}"></i> ${bp.label.split(' (')[0]}</button>`
      )
      .join('');

    const parts = pickerPart === 'ALL' ? Object.keys(MEDIA) : [pickerPart];
    const q = pickerSearch.toLowerCase();
    const list = [];
    parts.forEach((bp) => {
      (MEDIA[bp] || []).forEach((item) => {
        if (pickerType !== 'ALL' && item.type !== pickerType) return;
        const dName = getMediaDisplayName(item);
        if (!q || dName.toLowerCase().includes(q) || item.name.toLowerCase().includes(q)) {
          list.push({ ...item, displayName: dName, bp });
        }
      });
    });

    const visible = list.slice(0, pickerLimit);
    const gridEl = document.getElementById('pickerGrid');
    if (!visible.length) {
      gridEl.innerHTML = '<p class="hint-text" style="grid-column:span 2">কোনো ভিডিও বা GIF পাওয়া যায়নি।</p>';
      document.getElementById('pickerLoadMoreWrap').classList.add('hidden');
      return;
    }

    gridEl.innerHTML = visible
      .map((item) => {
        const hasLazyHandle = Boolean(localFileHandleMap[item.path] || localFileHandleMap[item.path.toLowerCase()]);
        const mediaSrc = resolveMediaSrc(item.path);
        const thumb =
          item.type === 'video'
            ? `<video class="video-thumb-preview" data-raw-path="${escapeHtml(item.path)}" data-video-src="${hasLazyHandle ? '' : mediaSrc + '#t=0.4'}" muted playsinline preload="none"></video>
               <div class="video-overlay-play"><div class="play-circle" style="width:36px;height:36px;font-size:13px"><i class="fa-solid fa-play"></i></div></div>`
            : `<img class="lazy-local-img" data-raw-path="${escapeHtml(item.path)}" src="${hasLazyHandle ? '' : mediaSrc}" alt="${escapeHtml(item.displayName)}" loading="lazy" />`;
        return `
          <div class="media-card ${item.type === 'video' ? 'is-video' : ''}" data-select-media="${escapeHtml(item.path)}" data-select-name="${escapeHtml(item.displayName)}">
            <div class="media-thumb-box ${item.type === 'video' ? 'video-box' : ''}">
              ${thumb}
              <span class="media-type-badge">${item.type === 'video' ? 'রিলস' : 'GIF'}</span>
              <button type="button" class="media-fav-badge" data-preview-pick="${escapeHtml(item.path)}" data-preview-name="${escapeHtml(item.displayName)}" data-preview-part="${item.bp}" data-preview-type="${item.type}" title="প্রিভিউ দেখুন"><i class="fa-solid fa-expand"></i></button>
            </div>
            <div class="media-card-body">
              <div class="media-card-name">${escapeHtml(item.displayName)}</div>
            </div>
          </div>
        `;
      })
      .join('');

    observeVideoThumbnails();

    const loadWrap = document.getElementById('pickerLoadMoreWrap');
    if (list.length > pickerLimit) {
      loadWrap.classList.remove('hidden');
      document.getElementById('pickerLoadMoreBtn').textContent = `আরও দেখুন (${toBn(list.length - pickerLimit)}টি বাকি)`;
    } else {
      loadWrap.classList.add('hidden');
    }
  }

  function openSplitEditorModal() {
    const el = document.getElementById('splitEditorList');
    el.innerHTML = state.weeklySplit
      .map((s) => `
        <div class="split-editor-row">
          <strong>${s.bnDay}</strong>
          <select class="input-sm" data-split-jsday="${s.jsDay}">
            ${DATA.splitOptions
              .map((opt) => `<option value="${opt.id}" ${s.part === opt.id ? 'selected' : ''}>${opt.label}</option>`)
              .join('')}
          </select>
        </div>
      `)
      .join('');
    showModal('splitModal');
  }

  function openExerciseEditModal(part, exId) {
    const ex = (state.bodyPartWorkouts[part] || []).find((x) => x.id === exId);
    if (!ex) return;
    document.getElementById('eePart').value = part;
    document.getElementById('eeId').value = ex.id;
    document.getElementById('eeName').value = ex.name;
    document.getElementById('eeSubGroup').value = ex.subGroup || '';
    document.getElementById('eeSets').value = ex.sets || 3;
    document.getElementById('eeReps').value = ex.reps || '10-12';
    document.getElementById('eeRest').value = ex.rest || 60;
    document.getElementById('eeCues').value = ex.cues || '';
    document.getElementById('exEditModalTitle').textContent = ex.name;
    showModal('exEditModal');
  }

  function openMealEditModal(mealId) {
    const meal = state.meals.find((m) => m.id === mealId);
    if (!meal) return;
    document.getElementById('meId').value = meal.id;
    document.getElementById('meTitle').value = meal.title;
    document.getElementById('meTime').value = meal.time || '';
    document.getElementById('mealEditModalTitle').textContent = meal.title;
    editingMealItems = deepClone(meal.items || []);
    renderMealEditItems();
    showModal('mealEditModal');
  }

  function renderMealEditItems() {
    const listEl = document.getElementById('meItemsList');
    listEl.innerHTML = editingMealItems
      .map((it, idx) => {
        const mv = calcItemMacros(it);
        return `
        <div class="meal-item-edit-row" data-me-idx="${idx}">
          <input type="text" class="me-name" value="${escapeHtml(it.name)}" placeholder="খাবারের নাম" />
          <input type="number" step="any" class="me-qty" value="${it.qty !== undefined ? it.qty : 1}" placeholder="পরিমাণ" title="পরিমাণ" />
          <input type="number" class="me-kcal" value="${Math.round(mv.kcal)}" placeholder="kcal" title="ক্যালোরি" />
          <input type="number" step="0.5" class="me-pro" value="${Math.round(mv.protein)}" placeholder="P(g)" title="প্রোটিন (গ্রাম)" />
          <button type="button" class="mini-btn danger" data-me-del="${idx}"><i class="fa-solid fa-xmark"></i></button>
        </div>
      `;
      })
      .join('');
  }

  function openFoodPickerModal(mealId) {
    foodPickerTargetMealId = mealId; // 'EXTRA' or meal id
    foodPickerCat = 'ALL';
    foodPickerSearch = '';
    document.getElementById('foodSearchInput').value = '';
    const mealObj = state.meals.find((m) => m.id === mealId);
    document.getElementById('foodPickerTitle').textContent = mealObj
      ? `${mealObj.title} — খাবার যোগ`
      : 'রুটিনের বাইরের / অতিরিক্ত খাবার যোগ';
    renderFoodPicker();
    showModal('foodPickerModal');
  }

  function renderFoodPicker() {
    const db = DATA.foodDatabase || [];
    const cats = ['ALL', ...Array.from(new Set(db.map((f) => f.cat)))];
    document.getElementById('foodCatChips').innerHTML = cats
      .map((c) => `<button type="button" class="bp-chip ${foodPickerCat === c ? 'active' : ''}" data-food-cat="${escapeHtml(c)}">${c === 'ALL' ? 'সব খাবার' : escapeHtml(c)}</button>`)
      .join('');

    const q = foodPickerSearch.toLowerCase();
    const filtered = db.filter((f) => {
      if (foodPickerCat !== 'ALL' && f.cat !== foodPickerCat) return false;
      if (q && !f.name.toLowerCase().includes(q) && !f.cat.toLowerCase().includes(q)) return false;
      return true;
    });

    const listEl = document.getElementById('foodPickerList');
    if (!filtered.length) {
      listEl.innerHTML = '<p class="hint-text">কোনো খাবার পাওয়া যায়নি। নিচে “নিজে খাবার ও ক্যালোরি লিখুন” থেকে যোগ করতে পারেন।</p>';
      return;
    }

    listEl.innerHTML = filtered
      .map((f) => {
        const factor = f.defaultQty / f.perQty;
        const k = Math.round(f.perKcal * factor);
        const p = (f.perProtein * factor).toFixed(1);
        const c = Math.round(f.perCarbs * factor);
        return `
          <button type="button" class="food-pick-item" data-pick-food="${f.id}">
            <div>
              <strong style="font-size:13.5px;display:block">${escapeHtml(f.name)}</strong>
              <small style="color:var(--text-muted)">${toBn(f.defaultQty)} ${escapeHtml(f.unit)} · ${toBn(k)} kcal · P ${toBn(p)}g · C ${toBn(c)}g</small>
            </div>
            <span class="pill lime"><i class="fa-solid fa-plus"></i></span>
          </button>
        `;
      })
      .join('');
  }

  function addFoodItemToTarget(itemObj) {
    let targetMeal = state.meals.find((m) => m.id === foodPickerTargetMealId);
    if (!targetMeal) {
      targetMeal = state.meals.find((m) => m.id === 'meal-extra');
      if (!targetMeal) {
        targetMeal = {
          id: 'meal-extra',
          title: 'অতিরিক্ত / রুটিনের বাইরের খাবার',
          time: 'যেকোনো সময়',
          items: []
        };
        state.meals.push(targetMeal);
      }
    }
    const newItem = { ...itemObj, id: `mi-${Date.now()}-${Math.floor(Math.random() * 1000)}` };
    targetMeal.items.push(newItem);
    // Auto-check newly added out-of-routine food
    const set = getTodayCheckedItemSet();
    set.add(newItem.id);
    setTodayCheckedItemSet(set);
    saveState();
    closeModal('foodPickerModal');
    renderMealsTab();
    showToast(`${newItem.name} যোগ ও চেক করা হয়েছে`);
  }

  // ==================== REST TIMER ====================
  function playBeep() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      [0, 0.22, 0.44].forEach((delay) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = 880;
        gain.gain.setValueAtTime(0.18, ctx.currentTime + delay);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + delay);
        osc.stop(ctx.currentTime + delay + 0.19);
      });
    } catch (e) {}
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
  }

  function updateTimerDisplay() {
    const m = Math.floor(timerRemaining / 60);
    const s = timerRemaining % 60;
    document.getElementById('restTimerDisplay').textContent = `${toBn(String(m).padStart(2, '0'))}:${toBn(String(s).padStart(2, '0'))}`;
  }

  function startTimer(seconds, label) {
    clearInterval(timerInterval);
    timerRemaining = Number(seconds) || 60;
    timerPaused = false;
    document.getElementById('restTimerLabel').textContent = label ? `বিশ্রাম: ${label}` : 'বিশ্রাম চলছে';
    document.getElementById('timerToggleBtn').textContent = 'থামান';
    document.getElementById('restTimerBar').classList.remove('hidden');
    updateTimerDisplay();

    timerInterval = setInterval(() => {
      if (timerPaused) return;
      timerRemaining -= 1;
      if (timerRemaining <= 0) {
        clearInterval(timerInterval);
        timerRemaining = 0;
        updateTimerDisplay();
        playBeep();
        showToast('⏰ বিশ্রাম শেষ! পরের সেট শুরু করুন');
        setTimeout(() => document.getElementById('restTimerBar').classList.add('hidden'), 2200);
        return;
      }
      updateTimerDisplay();
    }, 1000);
  }

  // ==================== EXPORT / IMPORT ====================
  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function exportCSV() {
    const rows = [['Date', 'Week', 'BodyPart', 'Exercise', 'Target', 'Weight (kg)', 'Reps', 'RPE', 'Completed', 'Notes']];
    state.workoutLogs.forEach((l) => {
      rows.push([
        l.date,
        l.week,
        l.day,
        `"${(l.exercise || '').replace(/"/g, '""')}"`,
        l.target,
        l.weight,
        l.reps,
        l.rpe,
        l.completed ? 'Y' : 'N',
        `"${(l.notes || '').replace(/"/g, '""')}"`
      ]);
    });
    const csv = '\uFEFF' + rows.map((r) => r.join(',')).join('\n');
    downloadFile(`RelicGym-Workout-Log-${todayISO()}.csv`, csv, 'text/csv;charset=utf-8;');
    showToast('📊 CSV ফাইল ডাউনলোড হয়েছে');
  }

  // ==================== EVENT LISTENERS ====================
  function bindEvents() {
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    document.getElementById('themeToggleBtn').addEventListener('click', () => {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      saveState();
      applyTheme();
    });

    // Global reliable modal close
    document.addEventListener('click', (e) => {
      const closeBtn = e.target.closest('[data-close-modal]');
      if (closeBtn) {
        e.preventDefault();
        e.stopPropagation();
        closeModal(closeBtn.dataset.closeModal);
        return;
      }
      if (e.target.classList && e.target.classList.contains('modal-backdrop')) {
        closeModal(e.target.id);
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeAllModals();
    });

    // Quick Timer
    document.getElementById('openQuickTimerBtn').addEventListener('click', () => showModal('timerModal'));
    document.querySelectorAll('.preset-time').forEach((b) => {
      b.addEventListener('click', () => {
        startTimer(Number(b.dataset.sec), 'কাস্টম টাইমার');
        closeModal('timerModal');
      });
    });
    document.getElementById('timerAdd15Btn').addEventListener('click', () => {
      timerRemaining += 15;
      updateTimerDisplay();
    });
    document.getElementById('timerToggleBtn').addEventListener('click', () => {
      timerPaused = !timerPaused;
      document.getElementById('timerToggleBtn').textContent = timerPaused ? 'চালান' : 'থামান';
    });
    document.getElementById('timerStopBtn').addEventListener('click', () => {
      clearInterval(timerInterval);
      document.getElementById('restTimerBar').classList.add('hidden');
    });

    // Dashboard
    document.getElementById('dashStartWorkoutBtn').addEventListener('click', (e) => {
      activeBodyPart = e.currentTarget.dataset.part || 'Back';
      activeWorkoutWeek = getCalculatedWeek();
      switchTab('workout');
    });
    document.getElementById('dashGoMealsBtn').addEventListener('click', () => switchTab('meals'));
    document.getElementById('programStartDate').addEventListener('change', (e) => {
      state.startDate = e.target.value || DATA.appInfo.defaultStartDate;
      saveState();
      renderDashboard();
      showToast('প্রোগ্রাম শুরুর তারিখ আপডেট হয়েছে');
    });
    document.getElementById('dashWeekOverride').addEventListener('change', (e) => {
      state.weekOverride = e.target.value;
      saveState();
      renderDashboard();
    });
    document.getElementById('retestBenchmarksList').addEventListener('input', (e) => {
      if (!e.target.classList.contains('retest-input')) return;
      const { bench, col } = e.target.dataset;
      if (!state.retest[bench]) state.retest[bench] = { w1: '', w8: '' };
      state.retest[bench][col] = e.target.value;
      saveState();
      const n1 = parseFloat(state.retest[bench].w1);
      const n8 = parseFloat(state.retest[bench].w8);
      const diffEl = e.target.closest('.retest-inputs').querySelector('.retest-diff');
      if (!isNaN(n1) && !isNaN(n8)) {
        const d = n8 - n1;
        diffEl.textContent = `${d >= 0 ? '+' : ''}${toBn(Number.isInteger(d) ? d : d.toFixed(1))}`;
        diffEl.className = `retest-diff ${d >= 0 ? 'pos' : 'neg'}`;
      } else {
        diffEl.textContent = '–';
        diffEl.className = 'retest-diff';
      }
    });

    // Workout Tab
    document.getElementById('weeklySplitStrip').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-select-split-part]');
      if (!btn) return;
      activeBodyPart = btn.dataset.selectSplitPart;
      renderWorkoutTab();
    });
    document.getElementById('bodyPartWorkoutTabs').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-select-part]');
      if (!btn) return;
      activeBodyPart = btn.dataset.selectPart;
      renderWorkoutTab();
    });
    document.getElementById('workoutWeekSelect').addEventListener('change', (e) => {
      activeWorkoutWeek = Number(e.target.value);
      renderWorkoutTab();
    });
    document.getElementById('openSplitEditorBtn').addEventListener('click', openSplitEditorModal);
    document.getElementById('splitEditorList').addEventListener('change', (e) => {
      const sel = e.target.closest('[data-split-jsday]');
      if (!sel) return;
      const jsDay = Number(sel.dataset.splitJsday);
      const item = state.weeklySplit.find((s) => s.jsDay === jsDay);
      if (item) item.part = sel.value;
      saveState();
      renderWorkoutTab();
      showToast('সাপ্তাহিক রুটিন আপডেট হয়েছে');
    });
    document.getElementById('resetSplitDefaultBtn').addEventListener('click', () => {
      state.weeklySplit = deepClone(DATA.defaultWeeklySplit);
      saveState();
      openSplitEditorModal();
      renderWorkoutTab();
      showToast('↺ ট্রেইনারের অরিজিনাল রুটিন ফিরিয়ে আনা হয়েছে');
    });

    document.getElementById('addExerciseToPartBtn').addEventListener('click', () => {
      if (activeBodyPart === 'Rest') return;
      openPickerModal({ mode: 'add', part: activeBodyPart });
    });

    document.getElementById('tab-workout').addEventListener('click', (e) => {
      const openEx = e.target.closest('[data-open-ex]');
      if (openEx) {
        const ex = (state.bodyPartWorkouts[activeBodyPart] || []).find((x) => x.id === openEx.dataset.openEx);
        if (ex) {
          openMediaModal({
            path: ex.media,
            title: ex.name,
            bodyPartLabel: activeBodyPart,
            type: ex.media.toLowerCase().endsWith('.mp4') ? 'video' : 'gif',
            cues: ex.cues,
            exId: ex.id
          });
        }
        return;
      }

      const editEx = e.target.closest('[data-edit-ex]');
      if (editEx) {
        openExerciseEditModal(activeBodyPart, editEx.dataset.editEx);
        return;
      }

      const restBtn = e.target.closest('[data-rest-sec]');
      if (restBtn) {
        startTimer(Number(restBtn.dataset.restSec), restBtn.dataset.restName);
        return;
      }

      const logBtn = e.target.closest('[data-log-ex]');
      if (logBtn) {
        openLogModal({ part: activeBodyPart, exercise: logBtn.dataset.logEx, target: logBtn.dataset.logTarget });
        return;
      }

      const editLogBtn = e.target.closest('[data-edit-log]');
      if (editLogBtn) {
        const found = state.workoutLogs.find((l) => l.id === editLogBtn.dataset.editLog);
        if (found) openLogModal({ editLog: found });
        return;
      }

      const delLogBtn = e.target.closest('[data-del-log]');
      if (delLogBtn) {
        state.workoutLogs = state.workoutLogs.filter((l) => l.id !== delLogBtn.dataset.delLog);
        saveState();
        renderWorkoutTab();
        showToast('লগ মুছে ফেলা হয়েছে');
      }
    });

    document.getElementById('tab-workout').addEventListener('change', (e) => {
      const cb = e.target.closest('[data-check-id]');
      if (!cb) return;
      const arrKey = cb.dataset.checkType === 'wu' ? 'warmupDone' : 'cooldownDone';
      if (cb.checked) {
        if (!state[arrKey].includes(cb.dataset.checkId)) state[arrKey].push(cb.dataset.checkId);
      } else {
        state[arrKey] = state[arrKey].filter((id) => id !== cb.dataset.checkId);
      }
      saveState();
      renderWorkoutTab();
    });

    document.getElementById('openManualLogBtn').addEventListener('click', () => openLogModal({ part: activeBodyPart }));
    document.getElementById('logFilterWeek').addEventListener('change', renderWorkoutLogHistory);
    document.getElementById('logFilterDay').addEventListener('change', renderWorkoutLogHistory);
    document.getElementById('clearSampleLogsBtn').addEventListener('click', () => {
      state.workoutLogs = state.workoutLogs.filter((l) => !l.isSample);
      state.measurements = state.measurements.filter((m) => !m.isSample);
      saveState();
      renderWorkoutTab();
      showToast('নমুনা এন্ট্রি মুছে ফেলা হয়েছে');
    });

    // Exercise Edit Form
    document.getElementById('exEditForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const part = document.getElementById('eePart').value;
      const id = document.getElementById('eeId').value;
      const ex = (state.bodyPartWorkouts[part] || []).find((x) => x.id === id);
      if (ex) {
        ex.name = document.getElementById('eeName').value.trim();
        ex.subGroup = document.getElementById('eeSubGroup').value.trim();
        ex.sets = parseInt(document.getElementById('eeSets').value, 10) || 3;
        ex.reps = document.getElementById('eeReps').value.trim() || '10-12';
        ex.rest = parseInt(document.getElementById('eeRest').value, 10) || 60;
        ex.cues = document.getElementById('eeCues').value.trim();
        saveState();
        closeModal('exEditModal');
        renderWorkoutTab();
        showToast('✅ এক্সারসাইজ আপডেট হয়েছে');
      }
    });
    document.getElementById('eeDeleteBtn').addEventListener('click', () => {
      const part = document.getElementById('eePart').value;
      const id = document.getElementById('eeId').value;
      state.bodyPartWorkouts[part] = (state.bodyPartWorkouts[part] || []).filter((x) => x.id !== id);
      saveState();
      closeModal('exEditModal');
      renderWorkoutTab();
      showToast('🗑️ এক্সারসাইজ রুটিন থেকে বাদ দেওয়া হয়েছে');
    });

    // Workout Log Form
    document.getElementById('workoutLogForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const editId = document.getElementById('wlEditId').value;
      const week = Number(document.getElementById('wlWeek').value);
      const entry = {
        id: editId || `wl-${Date.now()}`,
        date: document.getElementById('wlDate').value,
        week,
        day: document.getElementById('wlDay').value,
        exercise: document.getElementById('wlExercise').value.trim(),
        target: document.getElementById('logModalTargetBadge').textContent.replace('টার্গেট: ', ''),
        weight: parseFloat(document.getElementById('wlWeight').value) || 0,
        reps: parseInt(document.getElementById('wlReps').value, 10) || 0,
        rpe: parseInt(document.getElementById('wlRpe').value, 10) || 7,
        completed: document.getElementById('wlCompleted').value === 'Y',
        notes: document.getElementById('wlNotes').value.trim(),
        isSample: false
      };

      if (editId) {
        const idx = state.workoutLogs.findIndex((l) => l.id === editId);
        if (idx >= 0) state.workoutLogs[idx] = entry;
      } else {
        state.workoutLogs.push(entry);
      }
      saveState();
      closeModal('logModal');
      renderWorkoutTab();
      showToast('✅ ওয়ার্কআউট লগ সেভ হয়েছে!');
    });

    // Meals Tab & Auto-Generator
    document.getElementById('profileGeneratorForm').addEventListener('submit', (e) => {
      e.preventDefault();
      autoGenerateFromProfile();
    });
    document.getElementById('resetMealsDefaultBtn').addEventListener('click', () => {
      state.meals = deepClone(DATA.defaultMeals);
      saveState();
      renderMealsTab();
      showToast('↺ ট্রেইনারের অরিজিনাল ৭-মিল প্ল্যান সেট হয়েছে');
    });
    document.getElementById('addExtraFoodBtn').addEventListener('click', () => openFoodPickerModal('EXTRA'));
    document.getElementById('addCustomMealBtn').addEventListener('click', () => {
      const newMeal = {
        id: `meal-${Date.now()}`,
        title: `Meal ${toBn(state.meals.length + 1)} – কাস্টম মিল`,
        time: 'সময় নির্ধারণ করুন',
        items: [{ id: `mi-${Date.now()}`, name: 'নতুন খাবার', qty: 1, unit: 'pc', perQty: 1, perKcal: 200, perProtein: 15, perCarbs: 20, perFat: 5, scalable: false }]
      };
      state.meals.push(newMeal);
      saveState();
      renderMealsTab();
      openMealEditModal(newMeal.id);
    });
    document.getElementById('mealsContainer').addEventListener('input', (e) => {
      const qtyInput = e.target.closest('[data-meal-qty]');
      if (!qtyInput) return;
      const [mealId, itemId] = qtyInput.dataset.mealQty.split(':');
      const meal = state.meals.find((m) => m.id === mealId);
      const it = meal && (meal.items || []).find((x) => x.id === itemId);
      if (!it) return;

      const newQty = Math.max(0, parseFloat(qtyInput.value) || 0);
      if (it.perQty === undefined) {
        // Legacy item fallback
        const oldQty = parseFloat(it.qty) || 1;
        it.perQty = oldQty;
        it.perKcal = it.kcal || 0;
        it.perProtein = it.protein || 0;
        it.perCarbs = it.carbs || 0;
        it.perFat = it.fat || 0;
      }
      it.qty = newQty;
      saveState();

      const row = qtyInput.closest('.meal-food-row');
      const macroEl = row && row.querySelector('.meal-food-macro');
      if (macroEl) {
        const mv = calcItemMacros(it);
        macroEl.textContent = `${toBn(Math.round(mv.kcal))} kcal · P ${toBn(mv.protein.toFixed(1))}g · C ${toBn(Math.round(mv.carbs))}g · F ${toBn(Math.round(mv.fat))}g`;
      }
      updateMealSummaryLive();
    });
    document.getElementById('mealsContainer').addEventListener('change', (e) => {
      const itemCb = e.target.closest('[data-meal-item-check]');
      if (itemCb) {
        const set = getTodayCheckedItemSet();
        if (itemCb.checked) set.add(itemCb.dataset.mealItemCheck);
        else set.delete(itemCb.dataset.mealItemCheck);
        setTodayCheckedItemSet(set);
        saveState();
        renderMealsTab();
        return;
      }

      const allCb = e.target.closest('[data-meal-all-check]');
      if (allCb) {
        const meal = state.meals.find((m) => m.id === allCb.dataset.mealAllCheck);
        if (!meal) return;
        const set = getTodayCheckedItemSet();
        (meal.items || []).forEach((it) => {
          if (allCb.checked) set.add(it.id);
          else set.delete(it.id);
        });
        setTodayCheckedItemSet(set);
        saveState();
        renderMealsTab();
      }
    });
    document.getElementById('mealsContainer').addEventListener('click', (e) => {
      const editBtn = e.target.closest('[data-edit-meal]');
      if (editBtn) {
        openMealEditModal(editBtn.dataset.editMeal);
        return;
      }
      const addFoodBtn = e.target.closest('[data-meal-add-food]');
      if (addFoodBtn) {
        openFoodPickerModal(addFoodBtn.dataset.mealAddFood);
        return;
      }
      const delItemBtn = e.target.closest('[data-meal-item-del]');
      if (delItemBtn) {
        const [mealId, itemId] = delItemBtn.dataset.mealItemDel.split(':');
        const meal = state.meals.find((m) => m.id === mealId);
        if (meal) {
          meal.items = (meal.items || []).filter((x) => x.id !== itemId);
          saveState();
          renderMealsTab();
          showToast('আইটেম বাদ দেওয়া হয়েছে');
        }
      }
    });

    // Food Picker Modal (Bangladesh DB + Custom Food)
    document.getElementById('foodSearchInput').addEventListener('input', (e) => {
      foodPickerSearch = e.target.value.trim();
      renderFoodPicker();
    });
    document.getElementById('foodCatChips').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-food-cat]');
      if (!chip) return;
      foodPickerCat = chip.dataset.foodCat;
      renderFoodPicker();
    });
    document.getElementById('foodPickerList').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-pick-food]');
      if (!btn) return;
      const f = (DATA.foodDatabase || []).find((x) => x.id === btn.dataset.pickFood);
      if (!f) return;
      addFoodItemToTarget({
        name: f.name,
        qty: f.defaultQty,
        unit: f.unit,
        perQty: f.perQty,
        perKcal: f.perKcal,
        perProtein: f.perProtein,
        perCarbs: f.perCarbs,
        perFat: f.perFat,
        scalable: true
      });
    });
    document.getElementById('customFoodForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const qty = parseFloat(document.getElementById('cfQty').value) || 1;
      addFoodItemToTarget({
        name: document.getElementById('cfName').value.trim(),
        qty,
        unit: document.getElementById('cfUnit').value,
        perQty: qty,
        perKcal: parseFloat(document.getElementById('cfKcal').value) || 0,
        perProtein: parseFloat(document.getElementById('cfProtein').value) || 0,
        perCarbs: parseFloat(document.getElementById('cfCarbs').value) || 0,
        perFat: parseFloat(document.getElementById('cfFat').value) || 0,
        scalable: false
      });
      e.target.reset();
      document.getElementById('cfQty').value = 1;
    });

    // Meal Edit Modal
    document.getElementById('meAddItemBtn').addEventListener('click', () => {
      editingMealItems.push({ id: `mi-${Date.now()}`, name: 'নতুন খাবার', qty: 1, unit: 'pc', perQty: 1, perKcal: 150, perProtein: 10, perCarbs: 15, perFat: 4 });
      renderMealEditItems();
    });
    document.getElementById('meItemsList').addEventListener('click', (e) => {
      const del = e.target.closest('[data-me-del]');
      if (!del) return;
      editingMealItems.splice(Number(del.dataset.meDel), 1);
      renderMealEditItems();
    });
    document.getElementById('mealEditForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const id = document.getElementById('meId').value;
      const meal = state.meals.find((m) => m.id === id);
      if (!meal) return;
      meal.title = document.getElementById('meTitle').value.trim();
      meal.time = document.getElementById('meTime').value.trim();
      const rows = document.querySelectorAll('#meItemsList .meal-item-edit-row');
      meal.items = Array.from(rows).map((row, idx) => {
        const orig = editingMealItems[idx] || {};
        const q = Math.max(0.1, parseFloat(row.querySelector('.me-qty').value) || 1);
        const k = parseFloat(row.querySelector('.me-kcal').value) || 0;
        const p = parseFloat(row.querySelector('.me-pro').value) || 0;
        return {
          ...orig,
          id: orig.id || `mi-${Date.now()}-${idx}`,
          name: row.querySelector('.me-name').value.trim() || 'খাবার',
          qty: q,
          unit: orig.unit || 'pc',
          perQty: q,
          perKcal: k,
          perProtein: p,
          perCarbs: orig.perCarbs || 0,
          perFat: orig.perFat || 0
        };
      });
      saveState();
      closeModal('mealEditModal');
      renderMealsTab();
      showToast('মিল আপডেট হয়েছে');
    });
    document.getElementById('meDeleteBtn').addEventListener('click', () => {
      const id = document.getElementById('meId').value;
      state.meals = state.meals.filter((m) => m.id !== id);
      saveState();
      closeModal('mealEditModal');
      renderMealsTab();
      showToast('🗑️ মিল মুছে ফেলা হয়েছে');
    });

    // Media Library Events
    document.getElementById('mediaSearchInput').addEventListener('input', (e) => {
      mediaSearch = e.target.value.trim();
      mediaPageLimit = 30;
      renderVideosTab();
    });
    document.getElementById('bodyPartChips').addEventListener('click', (e) => {
      const chip = e.target.closest('.bp-chip');
      if (!chip) return;
      mediaFilterPart = chip.dataset.bp;
      mediaPageLimit = 30;
      renderVideosTab();
    });
    document.querySelectorAll('[data-mtype]').forEach((b) => {
      b.addEventListener('click', () => {
        document.querySelectorAll('[data-mtype]').forEach((x) => x.classList.remove('active'));
        b.classList.add('active');
        mediaFilterType = b.dataset.mtype;
        mediaPageLimit = 30;
        renderVideosTab();
      });
    });
    document.getElementById('filterFavoritesBtn').addEventListener('click', (e) => {
      mediaFavoritesOnly = !mediaFavoritesOnly;
      e.currentTarget.classList.toggle('active', mediaFavoritesOnly);
      mediaPageLimit = 30;
      renderVideosTab();
    });
    document.getElementById('filterUnrenamedBtn').addEventListener('click', (e) => {
      mediaUnrenamedOnly = !mediaUnrenamedOnly;
      e.currentTarget.classList.toggle('active', mediaUnrenamedOnly);
      mediaPageLimit = 30;
      renderVideosTab();
    });
    document.getElementById('exportRenameScriptBtn').addEventListener('click', exportRenameScript);
    document.getElementById('guideExportRenameBtn').addEventListener('click', exportRenameScript);
    document.getElementById('pickLocalFolderBtn').addEventListener('click', async () => {
      // Zero-upload direct folder playback via File System Access API (works on HTTPS / localhost without "Upload" prompt)
      if (typeof window.showDirectoryPicker === 'function' && location.protocol !== 'file:') {
        try {
          const dirHandle = await window.showDirectoryPicker({ mode: 'read' });
          await scanDirectoryHandle(dirHandle);
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }
      // Fallback for browsers without showDirectoryPicker
      document.getElementById('localFolderInput').click();
    });

    document.getElementById('tab-videos').addEventListener('click', async (e) => {
      const recBtn = e.target.closest('#reconnectFolderBtn');
      if (!recBtn || !savedDirHandle) return;
      try {
        const perm = await savedDirHandle.requestPermission({ mode: 'read' });
        if (perm === 'granted') {
          await scanDirectoryHandle(savedDirHandle);
        }
      } catch (err) {
        document.getElementById('pickLocalFolderBtn').click();
      }
    });
    document.getElementById('localFolderInput').addEventListener('change', (e) => {
      const files = Array.from(e.target.files || []);
      if (!files.length) return;
      const validExts = ['.mp4', '.gif', '.png', '.jpg', '.jpeg', '.webp'];
      const knownParts = new Set(['Back', 'Legs', 'Chest', 'Arms', 'Shoulders', 'Abs', 'Uncertain']);
      let loaded = 0;

      // Clear previous object URLs
      Object.values(localFolderBlobMap).forEach((u) => {
        try { URL.revokeObjectURL(u); } catch (err) {}
      });
      Object.keys(localFolderBlobMap).forEach((k) => delete localFolderBlobMap[k]);

      // Build folder-organized manifest from user's selected device directory
      const dynamicManifest = { Chest: [], Shoulders: [], Arms: [], Back: [], Legs: [], Abs: [], Uncertain: [] };

      files.forEach((file) => {
        const lowerName = file.name.toLowerCase();
        const extMatch = validExts.find((ext) => lowerName.endsWith(ext));
        if (!extMatch) return;

        const rel = (file.webkitRelativePath || file.name).replace(/\\/g, '/');
        const segs = rel.split('/');
        // Find matching body part folder name in path
        let bp = 'Uncertain';
        for (const s of segs) {
          const matched = Array.from(knownParts).find((kp) => kp.toLowerCase() === s.toLowerCase());
          if (matched) {
            bp = matched;
            break;
          }
        }

        const blobUrl = URL.createObjectURL(file);
        const normPath = `Organized by Body Part/${bp}/${file.name}`;
        localFolderBlobMap[normPath] = blobUrl;
        localFolderBlobMap[normPath.toLowerCase()] = blobUrl;
        localFolderBlobMap[file.name.toLowerCase()] = blobUrl;

        const mtype = extMatch === '.mp4' ? 'video' : extMatch === '.gif' ? 'gif' : 'image';
        const cleanName = file.name.replace(/\.[^.]+$/, '');
        dynamicManifest[bp].push({
          name: cleanName,
          file: file.name,
          path: normPath,
          type: mtype,
          numbered: /Exercise \d+$/i.test(cleanName)
        });
        loaded += 1;
      });

      if (loaded > 0) {
        Object.keys(dynamicManifest).forEach((bp) => {
          if (dynamicManifest[bp].length > 0) {
            MEDIA[bp] = dynamicManifest[bp].sort((a, b) => a.name.localeCompare(b.name));
          }
        });
        localFolderFileCount = loaded;
        mediaPageLimit = 30;
        renderVideosTab();
        if (activeTab === 'workout') renderWorkoutTab();
        showToast(`📁 ডিভাইস ফোল্ডার থেকে ${toBn(loaded)}টি ভিডিও/GIF লোড হয়েছে!`);
      } else {
        showToast('ফোল্ডারে কোনো MP4 বা GIF ফাইল পাওয়া যায়নি');
      }
    });

    document.getElementById('saveCloudBaseBtn').addEventListener('click', () => {
      const val = document.getElementById('cloudMediaBaseInput').value.trim();
      state.cloudMediaBaseUrl = val;
      saveState();
      if (activeTab === 'videos') renderVideosTab();
      showToast(val ? '☁️ ক্লাউড মিডিয়া URL সেভ হয়েছে' : 'ডিফল্ট লোকাল পাথ সেট হয়েছে');
    });

    // Reel Timeline Scrubber
    const seekEl = document.getElementById('reelSeekInput');
    if (seekEl) {
      seekEl.addEventListener('pointerdown', () => { seekEl._dragging = true; });
      seekEl.addEventListener('pointerup', () => { seekEl._dragging = false; });
      seekEl.addEventListener('input', () => {
        const vid = document.getElementById('activeModalVideo');
        if (!vid || !vid.duration) return;
        const pct = parseFloat(seekEl.value) || 0;
        vid.currentTime = (pct / 100) * vid.duration;
        document.getElementById('reelTimeCurrent').textContent = formatSecBn(vid.currentTime);
      });
    }
    document.getElementById('mediaLoadMoreBtn').addEventListener('click', () => {
      mediaPageLimit += 36;
      renderVideosTab();
    });
    document.getElementById('mediaGrid').addEventListener('click', (e) => {
      const favBtn = e.target.closest('[data-fav-path]');
      if (favBtn) {
        e.stopPropagation();
        const p = favBtn.dataset.favPath;
        if (state.favorites.includes(p)) {
          state.favorites = state.favorites.filter((x) => x !== p);
          showToast('সংরক্ষিত তালিকা থেকে সরানো হয়েছে');
        } else {
          state.favorites.push(p);
          showToast('🔖 সংরক্ষিত তালিকায় সেভ হয়েছে');
        }
        saveState();
        renderVideosTab();
        return;
      }
      const card = e.target.closest('.media-card');
      if (!card) return;
      const partMeta = DATA.bodyPartMeta.find((b) => b.id === card.dataset.playPart);
      openMediaModal({
        path: card.dataset.playPath,
        title: card.dataset.playName,
        origName: card.dataset.playOrig,
        bodyPartLabel: partMeta ? partMeta.label : card.dataset.playPart,
        type: card.dataset.playType
      });
    });

    // Reels Modal Controls
    document.getElementById('modalMediaStage').addEventListener('click', () => {
      const vid = document.getElementById('activeModalVideo');
      if (!vid) return;
      const ind = document.getElementById('reelPlayIndicator');
      if (vid.paused) {
        vid.play();
        ind.innerHTML = '<i class="fa-solid fa-play"></i>';
      } else {
        vid.pause();
        ind.innerHTML = '<i class="fa-solid fa-pause"></i>';
      }
      ind.classList.remove('hidden');
      clearTimeout(ind._t);
      ind._t = setTimeout(() => ind.classList.add('hidden'), 650);
    });

    let touchStartY = 0;
    document.getElementById('modalMediaStage').addEventListener('touchstart', (e) => {
      touchStartY = e.touches[0].clientY;
    }, { passive: true });
    document.getElementById('modalMediaStage').addEventListener('touchend', (e) => {
      if (!currentModalMedia || currentModalMedia.exId) return;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (dy < -65) stepModalMedia(1);
      else if (dy > 65) stepModalMedia(-1);
    }, { passive: true });

    document.getElementById('modalMuteBtn').addEventListener('click', () => {
      state.videoMuted = !state.videoMuted;
      saveState();
      const vid = document.getElementById('activeModalVideo');
      if (vid) vid.muted = state.videoMuted;
      document.getElementById('modalMuteIcon').innerHTML = state.videoMuted ? '<i class="fa-solid fa-volume-xmark"></i>' : '<i class="fa-solid fa-volume-high"></i>';
    });
    document.getElementById('modalSpeedBtn').addEventListener('click', () => {
      const speeds = [1, 0.5, 1.5];
      const nextSpeed = speeds[(speeds.indexOf(Number(state.videoSpeed) || 1) + 1) % speeds.length];
      state.videoSpeed = nextSpeed;
      saveState();
      const vid = document.getElementById('activeModalVideo');
      if (vid) vid.playbackRate = nextSpeed;
      document.getElementById('modalSpeedLabel').textContent = `${nextSpeed}x`;
    });
    document.getElementById('modalPrevMediaBtn').addEventListener('click', () => stepModalMedia(-1));
    document.getElementById('modalNextMediaBtn').addEventListener('click', () => stepModalMedia(1));
    document.getElementById('modalFavBtn').addEventListener('click', () => {
      if (!currentModalMedia) return;
      const p = currentModalMedia.path;
      const isNowSaved = !state.favorites.includes(p);
      if (isNowSaved) {
        state.favorites.push(p);
        showToast('🔖 সেভ হয়েছে!');
      } else {
        state.favorites = state.favorites.filter((x) => x !== p);
        showToast('সেভ তালিকা থেকে সরানো হয়েছে');
      }
      saveState();
      const favBtn = document.getElementById('modalFavBtn');
      favBtn.classList.toggle('active', isNowSaved);
      document.getElementById('modalFavIcon').innerHTML = isNowSaved ? '<i class="fa-solid fa-bookmark"></i>' : '<i class="fa-regular fa-bookmark"></i>';
      document.getElementById('modalFavLabel').textContent = isNowSaved ? 'সেভড' : 'সেভ';
      if (activeTab === 'videos') renderVideosTab();
    });
    document.getElementById('modalRenameToggleBtn').addEventListener('click', () => {
      const form = document.getElementById('reelRenameForm');
      const hidden = form.classList.toggle('hidden');
      if (!hidden) {
        const inp = document.getElementById('reelRenameInput');
        inp.focus();
        inp.select();
      }
    });
    document.getElementById('reelRenameForm').addEventListener('submit', (e) => {
      e.preventDefault();
      saveCurrentVideoRename(false);
    });
    document.getElementById('reelSaveNextBtn').addEventListener('click', () => saveCurrentVideoRename(true));
    document.getElementById('modalChangeMediaBtn').addEventListener('click', () => {
      if (!currentModalMedia || !currentModalMedia.exId) return;
      const exId = currentModalMedia.exId;
      closeMediaModal();
      openPickerModal({ mode: 'swap', part: activeBodyPart, exId });
    });

    // Picker Modal (Add Exercise or Swap Video)
    document.getElementById('pickerSearchInput').addEventListener('input', (e) => {
      pickerSearch = e.target.value.trim();
      pickerLimit = 36;
      renderPickerModal();
    });
    document.getElementById('pickerPartChips').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-pick-bp]');
      if (!btn) return;
      pickerPart = btn.dataset.pickBp;
      pickerLimit = 36;
      renderPickerModal();
    });
    document.querySelectorAll('[data-pick-type]').forEach((b) => {
      b.addEventListener('click', () => {
        document.querySelectorAll('[data-pick-type]').forEach((x) => x.classList.remove('active'));
        b.classList.add('active');
        pickerType = b.dataset.pickType;
        pickerLimit = 36;
        renderPickerModal();
      });
    });
    document.getElementById('pickerLoadMoreBtn').addEventListener('click', () => {
      pickerLimit += 36;
      renderPickerModal();
    });
    document.getElementById('pickerGrid').addEventListener('click', (e) => {
      const previewBtn = e.target.closest('[data-preview-pick]');
      if (previewBtn) {
        e.stopPropagation();
        openMediaModal({
          path: previewBtn.dataset.previewPick,
          title: previewBtn.dataset.previewName,
          bodyPartLabel: previewBtn.dataset.previewPart,
          type: previewBtn.dataset.previewType
        });
        return;
      }

      const card = e.target.closest('[data-select-media]');
      if (!card || !pickerContext) return;
      const path = card.dataset.selectMedia;
      const name = card.dataset.selectName;
      if (pickerContext.mode === 'add') {
        if (!state.bodyPartWorkouts[pickerContext.part]) state.bodyPartWorkouts[pickerContext.part] = [];
        state.bodyPartWorkouts[pickerContext.part].push({
          id: `${pickerContext.part.toLowerCase()}-${Date.now()}`,
          name,
          bnName: pickerContext.part,
          subGroup: pickerContext.part,
          sets: 3,
          reps: '10-12',
          rest: 60,
          media: path,
          cues: 'সঠিক ফর্ম বজায় রেখে নিয়ন্ত্রিতভাবে করুন।'
        });
        showToast(`${name} যোগ করা হয়েছে!`);
      } else {
        const ex = (state.bodyPartWorkouts[pickerContext.part] || []).find((x) => x.id === pickerContext.exId);
        if (ex) ex.media = path;
        showToast('এক্সারসাইজের ভিডিও আপডেট হয়েছে!');
      }
      saveState();
      closeModal('pickerModal');
      renderWorkoutTab();
    });

    // Progress Tab Sub-navigation
    document.querySelectorAll('[data-psub]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeProgressSub = btn.dataset.psub;
        renderProgressTab();
      });
    });

    document.getElementById('measurementForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const wVal = parseFloat(document.getElementById('bmWeight').value);
      const entry = {
        id: `bm-${Date.now()}`,
        date: document.getElementById('bmDate').value || todayISO(),
        weight: wVal,
        waist: document.getElementById('bmWaist').value ? parseFloat(document.getElementById('bmWaist').value) : '',
        chest: document.getElementById('bmChest').value ? parseFloat(document.getElementById('bmChest').value) : '',
        arms: document.getElementById('bmArms').value ? parseFloat(document.getElementById('bmArms').value) : '',
        hips: document.getElementById('bmHips').value ? parseFloat(document.getElementById('bmHips').value) : '',
        bodyFat: document.getElementById('bmBodyFat').value ? parseFloat(document.getElementById('bmBodyFat').value) : '',
        notes: document.getElementById('bmNotes').value.trim(),
        isSample: false
      };
      state.measurements.push(entry);
      if (!isNaN(wVal)) state.profile.weight = wVal;
      saveState();
      e.target.reset();
      document.getElementById('bmDate').value = todayISO();
      renderMeasurements();
      showToast('📏 মাপজোখ সেভ হয়েছে!');
    });

    document.getElementById('trendMetricSelect').addEventListener('change', renderMeasurements);
    document.getElementById('measurementHistoryList').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-del-bm]');
      if (!btn) return;
      state.measurements = state.measurements.filter((m) => m.id !== btn.dataset.delBm);
      saveState();
      renderMeasurements();
      showToast('এন্ট্রি মুছে ফেলা হয়েছে');
    });

    // Export / Import / Reset
    document.getElementById('exportJsonBtn').addEventListener('click', () => {
      downloadFile(`RelicGym-Backup-${todayISO()}.json`, JSON.stringify(state, null, 2), 'application/json');
      showToast('📥 JSON ব্যাকআপ ডাউনলোড হয়েছে');
    });
    document.getElementById('exportCsvBtn').addEventListener('click', exportCSV);
    document.getElementById('importJsonInput').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const imported = JSON.parse(reader.result);
          state = { ...createDefaultState(), ...imported };
          saveState();
          applyTheme();
          renderDashboard();
          showToast('✅ ব্যাকআপ রিস্টোর সফল হয়েছে!');
        } catch (err) {
          showToast('❌ সঠিক JSON ব্যাকআপ ফাইল নয়');
        }
      };
      reader.readAsText(file);
    });
    // Universal App Password Gate
    const LOCK_KEY = 'relicgym_unlocked_token_v1';
    function passToken(pwd) {
      let h = 2166136261;
      const s = 'relicgym:' + String(pwd || '');
      for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return 'rg_' + (h >>> 0).toString(16);
    }

    function checkAppLock() {
      const sec = DATA.security || {};
      if (!sec.enabled || !sec.passcode) return;
      const expected = passToken(sec.passcode);
      const ok = sessionStorage.getItem(LOCK_KEY) === expected || localStorage.getItem(LOCK_KEY) === expected;
      const overlay = document.getElementById('appLockOverlay');
      if (!overlay) return;
      overlay.classList.toggle('hidden', ok);
      if (!ok) {
        setTimeout(() => {
          const inp = document.getElementById('appLockInput');
          if (inp) inp.focus();
        }, 60);
      }
    }

    function lockAppNow() {
      sessionStorage.removeItem(LOCK_KEY);
      localStorage.removeItem(LOCK_KEY);
      const inp = document.getElementById('appLockInput');
      if (inp) inp.value = '';
      document.getElementById('appLockError').classList.add('hidden');
      checkAppLock();
    }

    document.getElementById('lockAppBtn').addEventListener('click', lockAppNow);
    document.getElementById('toggleLockEyeBtn').addEventListener('click', () => {
      const inp = document.getElementById('appLockInput');
      const eye = document.querySelector('#toggleLockEyeBtn i');
      if (!inp) return;
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      if (eye) eye.className = show ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye';
    });
    document.getElementById('appLockForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const sec = DATA.security || {};
      const entered = document.getElementById('appLockInput').value;
      const errEl = document.getElementById('appLockError');
      if (entered === String(sec.passcode || '')) {
        const tok = passToken(sec.passcode);
        sessionStorage.setItem(LOCK_KEY, tok);
        if (document.getElementById('appLockRemember').checked) {
          localStorage.setItem(LOCK_KEY, tok);
        } else {
          localStorage.removeItem(LOCK_KEY);
        }
        errEl.classList.add('hidden');
        document.getElementById('appLockOverlay').classList.add('hidden');
      } else {
        errEl.classList.remove('hidden');
      }
    });

    async function reconnectSavedFolder() {
      if (!savedDirHandle) {
        document.getElementById('pickLocalFolderBtn').click();
        return;
      }
      try {
        const perm = await savedDirHandle.requestPermission({ mode: 'read' });
        if (perm === 'granted') {
          await scanDirectoryHandle(savedDirHandle);
        }
      } catch (err) {
        document.getElementById('pickLocalFolderBtn').click();
      }
    }

    document.getElementById('globalReconnectBtn').addEventListener('click', reconnectSavedFolder);
    checkAppLock();

    document.getElementById('resetAllDataBtn').addEventListener('click', () => {
      if (!confirm('আপনি কি নিশ্চিতভাবে সব লগ ও কাস্টম রুটিন রিসেট করতে চান?')) return;
      state = createDefaultState();
      saveState();
      applyTheme();
      renderDashboard();
      showToast('সব ডেটা রিসেট হয়েছে');
    });
  }

  async function init() {
    applyTheme();
    const todaySplit = getTodaySplit();
    activeBodyPart = todaySplit.part || 'Back';
    bindEvents();
    renderDashboard();

    if (typeof window.showDirectoryPicker === 'function' && location.protocol !== 'file:') {
      savedDirHandle = await loadDirHandleFromIDB();
      if (savedDirHandle) {
        try {
          const perm = await savedDirHandle.queryPermission({ mode: 'read' });
          if (perm === 'granted') {
            await scanDirectoryHandle(savedDirHandle);
          } else {
            const bar = document.getElementById('globalFolderReconnectBar');
            if (bar) bar.classList.remove('hidden');
            if (activeTab === 'videos') renderVideosTab();
          }
        } catch (e) {}
      }
    }

    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => null);
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
