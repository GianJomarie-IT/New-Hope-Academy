import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth, signInAnonymously, signInWithCustomToken } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import {
  getFirestore,
  doc,
  setDoc,
  onSnapshot,
  collection,
  getDocs
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

// =========================================================================
// 1. BRAND LOGO SVG RENDERER (Matches New Hope Academy Official Logo)
// =========================================================================
export function getLogoSVG(size = 48, withText = false) {
  return `
    <div class="inline-flex items-center gap-3 select-none">
      <svg width="${size}" height="${size}" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" class="shrink-0">
        <defs>
          <linearGradient id="nhaRingGrad" x1="15" y1="25" x2="105" y2="95" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#41C37E" />
            <stop offset="50%" stop-color="#2A9D8F" />
            <stop offset="100%" stop-color="#1E847F" />
          </linearGradient>
          <linearGradient id="nhaBlueGrad" x1="30" y1="30" x2="85" y2="100" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#1BA1E2" />
            <stop offset="55%" stop-color="#054A91" />
            <stop offset="100%" stop-color="#033266" />
          </linearGradient>
          <linearGradient id="nhaStarGrad" x1="25" y1="8" x2="45" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#FBBF24" />
            <stop offset="100%" stop-color="#F59E0B" />
          </linearGradient>
        </defs>
        <!-- Emerald-Teal Circular Frame (Open at Top-Left for Star) -->
        <path d="M 48 22 A 42 42 0 1 1 24 44" stroke="url(#nhaRingGrad)" stroke-width="6.5" stroke-linecap="round" />
        <!-- Starburst Rays -->
        <line x1="35" y1="6" x2="35" y2="11" stroke="#F7A823" stroke-width="2.5" stroke-linecap="round" />
        <line x1="23" y1="11" x2="27" y2="14" stroke="#F7A823" stroke-width="2.5" stroke-linecap="round" />
        <line x1="47" y1="11" x2="43" y2="14" stroke="#F7A823" stroke-width="2.5" stroke-linecap="round" />
        <!-- 5-Point Golden Star -->
        <polygon points="35,13 38.2,20.2 46,21 40.1,26.2 41.8,33.8 35,29.8 28.2,33.8 29.9,26.2 24,21 31.8,20.2" fill="url(#nhaStarGrad)" />
        <!-- Graduation Mortarboard Cap -->
        <polygon points="56,33 75,27 89,37 70,43" fill="#1BA1E2" />
        <path d="M 62 39 L 62 45 C 66 48 76 48 80 45 L 80 39" fill="#054A91" />
        <line x1="86" y1="36" x2="86" y2="49" stroke="#054A91" stroke-width="2.2" stroke-linecap="round" />
        <circle cx="86" cy="50" r="2.2" fill="#054A91" />
        <!-- Student Head -->
        <circle cx="66" cy="52" r="8.5" fill="url(#nhaBlueGrad)" />
        <!-- Reaching Student Body & Dynamic Swooshes -->
        <path d="M 38 35 C 44 50, 56 60, 74 63 C 83 65, 89 72, 91 81 C 82 73, 72 70, 62 68 C 72 77, 81 86, 86 95 C 67 84, 51 69, 41 50 C 38 44, 37 39, 38 35 Z" fill="url(#nhaBlueGrad)" />
        <path d="M 41 58 C 48 72, 62 85, 84 98 C 66 96, 51 87, 43 72 C 41 67, 40 62, 41 58 Z" fill="#054A91" />
        <path d="M 45 76 C 52 87, 63 94, 78 99 C 62 100, 50 93, 45 82 Z" fill="#1E847F" />
      </svg>
      ${withText ? `
        <div class="leading-tight">
          <div class="font-extrabold tracking-tight text-[#054A91] text-base sm:text-lg">NEW HOPE</div>
          <div class="font-semibold tracking-[0.22em] text-[#2A9D8F] text-[10px] sm:text-xs">ACADEMY</div>
        </div>
      ` : ''}
    </div>
  `;
}

// =========================================================================
// 2. SCHOOL STRUCTURE CONSTANTS (12 Sections across Grades 1-6)
// =========================================================================
export const GRADE_LEVELS = ['Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6'];
export const SCHOOL_BLOCKS = [
  { grade: 'Grade 1', section: 'Hope', block: 'Grade 1 - Hope', capacity: 30 },
  { grade: 'Grade 1', section: 'Grace', block: 'Grade 1 - Grace', capacity: 30 },
  { grade: 'Grade 2', section: 'Faith', block: 'Grade 2 - Faith', capacity: 30 },
  { grade: 'Grade 2', section: 'Joy', block: 'Grade 2 - Joy', capacity: 30 },
  { grade: 'Grade 3', section: 'Peace', block: 'Grade 3 - Peace', capacity: 30 },
  { grade: 'Grade 3', section: 'Wisdom', block: 'Grade 3 - Wisdom', capacity: 30 },
  { grade: 'Grade 4', section: 'Valor', block: 'Grade 4 - Valor', capacity: 30 },
  { grade: 'Grade 4', section: 'Honor', block: 'Grade 4 - Honor', capacity: 30 },
  { grade: 'Grade 5', section: 'Truth', block: 'Grade 5 - Truth', capacity: 30 },
  { grade: 'Grade 5', section: 'Service', block: 'Grade 5 - Service', capacity: 30 },
  { grade: 'Grade 6', section: 'Excellence', block: 'Grade 6 - Excellence', capacity: 30 },
  { grade: 'Grade 6', section: 'Leadership', block: 'Grade 6 - Leadership', capacity: 30 }
];

// =========================================================================
// 3. CENTRALIZED APPLICATION STATE
// =========================================================================
export const state = {
  currentUser: null, // Active tblEmployees record
  currentPage: 'dashboard',
  subPages: {
    registration: 'new',    // 'new' | 'old' | 'pipeline'
    students: 'blocks',     // 'blocks' | 'detail'
    staff: 'directory',     // 'directory' | 'add'
    tutor: 'roster',        // 'roster' | 'logs'
    academics: 'courses'    // 'courses' | 'schema' | 'modules'
  },
  selectedBlockFilter: 'ALL',
  selectedStudentTypeFilter: 'ALL', // 'ALL' | 'New Student' | 'Old Student'
  studentSearch: '',
  selectedStudentId: null,
  staffSearch: '',
  adminPreviewBlock: 'Grade 1 - Hope',
  activeSchemaTab: 'tblStudentInformation',
  selectedModuleKey: 'LoginPage',
  sidebarOpen: false,
  loginError: '',
  isDbReady: false,
  firebaseUser: null,
  // Live Relational Tables synchronized with Firebase Firestore
  db: {
    tblEmpJobPosition: [],
    tblEmployees: [],
    tblStudentInformation: [],
    tblCourseList: [],
    tblLINKStudent_Course: [],
    tblContactType: [],
    tblContacts: []
  }
};

// =========================================================================
// 4. FIREBASE CONFIGURATION & RELATIONAL COLLECTION HELPERS
// =========================================================================
const firebaseConfig = {
  apiKey: "AIzaSyBxkCOUxL-aZVfrcn4enrxGX7Vh2BL3INs",
  authDomain: "new-hope-academy-vcm.firebaseapp.com",
  projectId: "new-hope-academy-vcm",
  storageBucket: "new-hope-academy-vcm.firebasestorage.app",
  messagingSenderId: "982473015411",
  appId: "1:982473015411:web:dec938157d89bd370bea06",
  measurementId: "G-KCE7GWY0VF"
};


let app = null;
let auth = null;
let db = null;

export function getActiveAppId() {
  if (typeof appId !== 'undefined' && appId) return String(appId);
  if (typeof __app_id !== 'undefined' && __app_id) return String(__app_id);
  if (firebaseConfig && firebaseConfig.projectId) return String(firebaseConfig.projectId);
  return 'new-hope-academy-db';
}

export function getTableCollection(tableName) {
  return collection(db, 'artifacts', getActiveAppId(), 'public', 'data', tableName);
}

export function getTableDoc(tableName, docId) {
  return doc(db, 'artifacts', getActiveAppId(), 'public', 'data', tableName, String(docId));
}

function showConnectionErrorScreen(message) {
  const root = document.getElementById('app');
  if (!root) return;
  root.innerHTML = `
    <div class="min-h-screen flex items-center justify-center p-6 bg-[#F4F8FB]">
      <div class="max-w-md w-full bg-white p-8 rounded-3xl border border-rose-200 shadow-xl text-center">
        <div class="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4 font-bold text-xl">!</div>
        <h2 class="text-lg font-extrabold text-slate-800">Database Connection Error</h2>
        <p class="text-xs text-rose-600 mt-2 font-mono break-words">${escapeHtml(message)}</p>
        <div class="text-left text-xs text-slate-600 mt-4 bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-1.5">
          <div class="font-bold text-slate-700">Quick Checklist:</div>
          <div>1. Make sure you created <strong>Cloud Firestore</strong> in your Firebase Console.</div>
          <div>2. Verify your <code class="bg-white px-1 rounded">firebaseConfig</code> in <code class="bg-white px-1 rounded">core/app-core.js</code>.</div>
          <div>3. Ensure Firestore Rules allow read/write access.</div>
        </div>
        <button onclick="location.reload()" class="mt-5 px-5 py-2.5 rounded-xl bg-[#054A91] text-white text-xs font-bold hover:bg-[#043b75] cursor-pointer">
          Retry Connection
        </button>
      </div>
    </div>
  `;
}

// =========================================================================
// 5. CLEAN-SLATE DATABASE INITIALIZATION (1 Full Access Account Only)
// =========================================================================
export async function seedCleanDatabase() {
  // 1. Structural Job Positions Lookup (tblEmpJobPosition)
  const posSnap = await getDocs(getTableCollection('tblEmpJobPosition'));
  if (posSnap.empty) {
    const positions = [
      { lngEmpPositionID: 1, strEmpPosition: 'Principal / Management' },
      { lngEmpPositionID: 2, strEmpPosition: 'School Registrar' },
      { lngEmpPositionID: 3, strEmpPosition: 'School Cashier' },
      { lngEmpPositionID: 4, strEmpPosition: 'Administrative Staff' },
      { lngEmpPositionID: 5, strEmpPosition: 'Homeroom Tutor / Faculty' }
    ];
    for (const p of positions) {
      await setDoc(getTableDoc('tblEmpJobPosition', p.lngEmpPositionID), p);
    }
  }

  // 2. Structural Contact Types Lookup (tblContactType)
  const ctSnap = await getDocs(getTableCollection('tblContactType'));
  if (ctSnap.empty) {
    const contactTypes = [
      { lngContactTypeID: 1, strContactType: 'Admission Inquiry' },
      { lngContactTypeID: 2, strContactType: 'Document Verification Notice' },
      { lngContactTypeID: 3, strContactType: 'Tuition & Official Receipt Clearance' },
      { lngContactTypeID: 4, strContactType: 'Parent-Teacher Consultation' },
      { lngContactTypeID: 5, strContactType: 'Academic Progress Update' }
    ];
    for (const ct of contactTypes) {
      await setDoc(getTableDoc('tblContactType', ct.lngContactTypeID), ct);
    }
  }

  // 3. Ensure Root Full Access Account "Management" (EMP-001) exists in tblEmployees
  const empSnap = await getDocs(getTableCollection('tblEmployees'));
  const hasRootManagement = empSnap.docs.some(d => Number(d.data().lngEmpID) === 1);
  if (empSnap.empty || !hasRootManagement) {
    await setDoc(getTableDoc('tblEmployees', 1), {
      lngEmpID: 1,
      strEmpLoginCode: 'EMP-001',
      strEmpName: 'Management',
      lngEmpPositionID: 1,
      strEmpPassword: 'admin123',
      strAccess: 'Full Access',
      strAssignedBlock: 'All Blocks'
    });
  }
}

function attachRealtimeListeners() {
  const tables = [
    { name: 'tblEmpJobPosition', sortKey: 'lngEmpPositionID' },
    { name: 'tblEmployees', sortKey: 'lngEmpID' },
    { name: 'tblStudentInformation', sortKey: 'lngStudentID' },
    { name: 'tblCourseList', sortKey: 'lngCourseID' },
    { name: 'tblLINKStudent_Course', sortKey: 'lngStudentID' },
    { name: 'tblContactType', sortKey: 'lngContactTypeID' },
    { name: 'tblContacts', sortKey: 'lngContactID' }
  ];

  let loadedCount = 0;

  tables.forEach(({ name, sortKey }) => {
    onSnapshot(
      getTableCollection(name),
      (snapshot) => {
        const rows = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        rows.sort((a, b) => {
          const valA = a[sortKey];
          const valB = b[sortKey];
          if (typeof valA === 'number' && typeof valB === 'number') return valA - valB;
          return String(valA || '').localeCompare(String(valB || ''));
        });
        state.db[name] = rows;

        // Keep active logged-in session synced with live DB updates
        if (name === 'tblEmployees' && state.currentUser) {
          const updatedSelf = rows.find(e => Number(e.lngEmpID) === Number(state.currentUser.lngEmpID));
          if (updatedSelf) {
            state.currentUser = updatedSelf;
          } else {
            state.currentUser = null;
          }
        }

        if (!state.isDbReady) {
          loadedCount++;
          if (loadedCount >= tables.length) {
            state.isDbReady = true;
          }
        }
        renderApp();
      },
      (error) => {
        console.error(`Firestore error on ${name}:`, error);
        if (!state.isDbReady) {
          showConnectionErrorScreen(`Firestore (${name}): ${error.message}`);
        } else {
          showToast(`Database sync error (${name}): ${error.message}`, 'error');
        }
      }
    );
  });
}

// =========================================================================
// 6. ROLE-BASED ACCESS CONTROL (RBAC) HELPERS & STRICT PERMISSION MATRIX
// =========================================================================
export const ROOT_MANAGEMENT_ID = 1; // EMP-001 Management cannot be demoted or deleted

export function isRootManagement(emp) {
  return emp && Number(emp.lngEmpID) === ROOT_MANAGEMENT_ID;
}

export function isFullAccess(user = state.currentUser) {
  if (!user) return false;
  return user.strAccess === 'Full Access' || user.strAccess === 'FULL_ADMIN';
}

export function isRegistrar(user = state.currentUser) {
  return user && user.strAccess === 'REGISTRAR_ONLY';
}

export function isCashier(user = state.currentUser) {
  return user && user.strAccess === 'CASHIER_ONLY';
}

export function isStrictTutor(user = state.currentUser) {
  return user && user.strAccess === 'TUTOR_STRICT';
}

export function canAccessPage(page) {
  const user = state.currentUser;
  if (!user) return false;
  if (isFullAccess(user)) return true;

  if (isRegistrar(user)) {
    return ['dashboard', 'registration', 'students', 'academics'].includes(page);
  }
  if (isCashier(user)) {
    return ['dashboard', 'registration'].includes(page);
  }
  if (isStrictTutor(user)) {
    return ['dashboard', 'tutor'].includes(page);
  }
  return false;
}

export function canAccessSubPage(page, subPage) {
  const user = state.currentUser;
  if (!user) return false;
  if (isFullAccess(user)) return true;

  if (page === 'registration') {
    if (isRegistrar(user)) return ['new', 'old', 'pipeline'].includes(subPage);
    if (isCashier(user)) return subPage === 'pipeline';
    return false;
  }
  if (page === 'students') {
    return isRegistrar(user) && ['blocks', 'detail'].includes(subPage);
  }
  if (page === 'staff') {
    return false;
  }
  if (page === 'tutor') {
    return isStrictTutor(user) && ['roster', 'logs'].includes(subPage);
  }
  if (page === 'academics') {
    return isRegistrar(user) && subPage === 'courses';
  }
  return false;
}

export function getDefaultSubPage(page) {
  const user = state.currentUser;
  if (!user || isFullAccess(user)) return state.subPages[page];
  if (page === 'registration' && isCashier(user)) return 'pipeline';
  if (page === 'academics' && isRegistrar(user)) return 'courses';
  return state.subPages[page];
}

export function renderAccessDeniedCard(title, description, fallbackPage = 'dashboard', fallbackLabel = 'Return to Dashboard') {
  return `
    <div class="max-w-lg mx-auto my-12 bg-white p-8 rounded-2xl border border-rose-200 shadow-lg text-center fade-in">
      <div class="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
        <i data-lucide="shield-alert" class="w-8 h-8"></i>
      </div>
      <h2 class="text-xl font-bold text-slate-800">${title}</h2>
      <p class="text-sm text-slate-500 mt-2 leading-relaxed">${description}</p>
      <button onclick="AppRouter.navigateTo('${fallbackPage}')" class="mt-6 px-5 py-2.5 rounded-xl bg-[#054A91] text-white font-semibold text-sm hover:bg-[#043b75] transition cursor-pointer">
        ${fallbackLabel}
      </button>
    </div>
  `;
}

export function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// =========================================================================
// 7. RELATIONAL LOOKUP & JOIN HELPERS
// =========================================================================
export function getPositionName(posId) {
  const pos = state.db.tblEmpJobPosition.find(p => Number(p.lngEmpPositionID) === Number(posId));
  return pos ? pos.strEmpPosition : 'Staff';
}

export function getEmployeeById(empId) {
  return state.db.tblEmployees.find(e => Number(e.lngEmpID) === Number(empId)) || null;
}

export function getStudentById(stuId) {
  return state.db.tblStudentInformation.find(s => Number(s.lngStudentID) === Number(stuId)) || null;
}

export function getCourseById(courseId) {
  return state.db.tblCourseList.find(c => Number(c.lngCourseID) === Number(courseId)) || null;
}

export function getContactTypeName(typeId) {
  const ct = state.db.tblContactType.find(t => Number(t.lngContactTypeID) === Number(typeId));
  return ct ? ct.strContactType : 'General Note';
}

export function getNextId(collectionArr, keyField, startAt = 1) {
  if (!collectionArr || collectionArr.length === 0) return startAt;
  const maxVal = collectionArr.reduce((max, item) => Math.max(max, Number(item[keyField]) || 0), 0);
  return Math.max(startAt, maxVal + 1);
}

export function todayISO() {
  return new Date().toISOString().split('T')[0];
}

// =========================================================================
// 8. UI NOTIFICATIONS & MODAL CONTROLLERS (Zero alert/confirm)
// =========================================================================
export function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const colors = {
    success: 'bg-[#2A9D8F] text-white border-[#1E847F]',
    error: 'bg-rose-600 text-white border-rose-700',
    warning: 'bg-[#F7A823] text-slate-900 border-amber-500',
    info: 'bg-[#054A91] text-white border-[#033266]'
  };
  const el = document.createElement('div');
  el.className = `pointer-events-auto px-4 py-3 rounded-xl shadow-lg border text-xs sm:text-sm font-medium flex items-center justify-between gap-3 fade-in ${colors[type] || colors.info}`;
  el.innerHTML = `
    <span>${message}</span>
    <button onclick="this.parentElement.remove()" class="opacity-80 hover:opacity-100 font-bold text-base leading-none">&times;</button>
  `;
  container.appendChild(el);
  setTimeout(() => {
    if (el.parentElement) el.remove();
  }, 4200);
}

export function openModal(htmlContent) {
  const overlay = document.getElementById('modal-overlay');
  const content = document.getElementById('modal-content');
  if (!overlay || !content) return;
  content.innerHTML = htmlContent;
  overlay.classList.remove('hidden');
  overlay.classList.add('flex');
  if (window.lucide) window.lucide.createIcons();
}

export function closeModal() {
  const overlay = document.getElementById('modal-overlay');
  if (!overlay) return;
  overlay.classList.add('hidden');
  overlay.classList.remove('flex');
}

// =========================================================================
// 9. ROUTER, RENDERER & BOOTSTRAP
// =========================================================================
const registeredPages = {};

export const AppRouter = {
  registerPages(pages) {
    Object.assign(registeredPages, pages);
  },

  navigateTo(page) {
    if (!canAccessPage(page)) {
      showToast('Access Denied for your assigned role.', 'error');
      return;
    }
    state.currentPage = page;
    state.sidebarOpen = false;
    renderApp();
  },

  setSubPage(page, subPage) {
    if (!canAccessPage(page) || !canAccessSubPage(page, subPage)) {
      showToast('Access Denied for this section.', 'error');
      return;
    }
    state.currentPage = page;
    state.subPages[page] = subPage;
    state.sidebarOpen = false;
    renderApp();
  },

  toggleSidebar() {
    state.sidebarOpen = !state.sidebarOpen;
    renderApp();
  },

  logout() {
    state.currentUser = null;
    state.currentPage = 'dashboard';
    state.sidebarOpen = false;
    renderApp();
    showToast('Signed out securely.', 'info');
  }
};

export function renderApp() {
  const root = document.getElementById('app');
  if (!root || !state.isDbReady) return;

  if (!state.currentUser) {
    root.innerHTML = registeredPages.LoginPage.render();
  } else {
    let pageContent = '';
    switch (state.currentPage) {
      case 'registration':
        pageContent = registeredPages.RegistrationPage.render();
        break;
      case 'students':
        pageContent = registeredPages.StudentsPage.render();
        break;
      case 'staff':
        pageContent = registeredPages.StaffPage.render();
        break;
      case 'tutor':
        pageContent = registeredPages.TutorPage.render();
        break;
      case 'academics':
        pageContent = registeredPages.AcademicsPage.render();
        break;
      case 'dashboard':
      default:
        pageContent = registeredPages.DashboardPage.render();
        break;
    }
    root.innerHTML = registeredPages.AppShell.render(pageContent);
  }

  if (window.lucide) {
    window.lucide.createIcons();
  }
}

export async function initFirebase() {
  try {
    if (!firebaseConfig) {
      throw new Error('Firebase configuration missing. Please paste your firebaseConfig in core/app-core.js.');
    }

    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);

    try {
      if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
        await signInWithCustomToken(auth, __initial_auth_token);
      } else {
        await signInAnonymously(auth);
      }
    } catch (authErr) {
      console.warn('Anonymous auth skipped or disabled; continuing with Firestore rules:', authErr.message);
    }

    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Firestore connection timed out (12s). Ensure Cloud Firestore is enabled in Firebase Console and your projectId is correct.')), 12000)
    );

    await Promise.race([seedCleanDatabase(), timeoutPromise]);
    attachRealtimeListeners();
  } catch (err) {
    console.error('Initialization error:', err);
    showConnectionErrorScreen(err.message);
  }
}