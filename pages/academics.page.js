import { setDoc, deleteDoc, getDocs } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";
import {
  state,
  ROOT_MANAGEMENT_ID,
  getActiveAppId,
  getTableCollection,
  getTableDoc,
  getNextId,
  seedCleanDatabase,
  isFullAccess,
  isRegistrar,
  canAccessPage,
  canAccessSubPage,
  getDefaultSubPage,
  renderAccessDeniedCard,
  escapeHtml,
  showToast,
  openModal,
  closeModal,
  renderApp
} from '../core/app-core.js';
import { AppShell } from '../components/app-shell.js';
import { LoginPage } from './login.page.js';
import { DashboardPage } from './dashboard.page.js';
import { RegistrationPage } from './registration.page.js';
import { StudentsPage } from './students.page.js';
import { StaffPage } from './staff.page.js';
import { TutorPage } from './tutor.page.js';

// =========================================================================
// MODULE 8: pages/academics.page.js — Subject Catalog, ER Schema & Modules
// =========================================================================
export const AcademicsPage = {
  render() {
    if (!canAccessPage('academics')) {
      return renderAccessDeniedCard(
        'Academics & Schema Restricted',
        'You do not have permission to view the curriculum or database schema.'
      );
    }

    const sub = getDefaultSubPage('academics');
    const tabs = [
      { id: 'courses', label: '6.1 Elementary Subject Catalog', icon: 'book-open' },
      { id: 'schema', label: '6.2 Relational ER Diagram & Live DB', icon: 'database' },
      { id: 'modules', label: '6.3 Separated Page Modules Explorer', icon: 'code-2' }
    ].filter(t => canAccessSubPage('academics', t.id));

    return `
      <div class="space-y-6 fade-in">
        <div class="bg-white p-2 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap gap-2">
          ${tabs.map(t => `
            <button
              onclick="AppRouter.setSubPage('academics', '${t.id}')"
              class="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition cursor-pointer ${
                sub === t.id ? 'bg-[#054A91] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
              }"
            >
              <i data-lucide="${t.icon}" class="w-4 h-4"></i>
              <span>${t.label}</span>
            </button>
          `).join('')}
        </div>

        ${sub === 'courses' ? this.renderCourseCatalog() : ''}
        ${sub === 'schema' ? this.renderRelationalSchema() : ''}
        ${sub === 'modules' ? this.renderModulesExplorer() : ''}
      </div>
    `;
  },

  renderCourseCatalog() {
    const courses = state.db.tblCourseList;
    return `
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div class="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
          <h3 class="text-base font-extrabold text-[#054A91] mb-1">Add Elementary Subject</h3>
          <p class="text-xs text-slate-500 mb-5">Inserts a new subject record into tblCourseList.</p>

          <form id="add-course-form" class="space-y-4">
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Subject / Course Description *</label>
              <input type="text" name="strCourseDescription" required placeholder="e.g., Grade 1 — Mathematics & Numeracy" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs" />
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Course Fee (₱) *</label>
                <input type="number" name="curCourseCost" required value="3500" min="0" step="50" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Duration (Years) *</label>
                <input type="number" name="intCourseDurationYears" required value="1" min="1" max="6" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs" />
              </div>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Curriculum Notes</label>
              <textarea name="memNotes" rows="2" placeholder="DepEd K-12 Elementary Curriculum alignment notes..." class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs"></textarea>
            </div>
            <button type="submit" class="w-full py-2.5 rounded-xl bg-[#054A91] text-white text-xs font-bold hover:bg-[#043b75] cursor-pointer">
              + Add Subject to Catalog
            </button>
          </form>
        </div>

        <div class="lg:col-span-2 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
          <div class="flex items-center justify-between mb-4">
            <div>
              <h3 class="text-base font-extrabold text-[#054A91]">Elementary Subject Catalog (tblCourseList)</h3>
              <p class="text-xs text-slate-500">Available subjects for student registration & tutor appointment</p>
            </div>
            <span class="px-3 py-1 rounded-full bg-blue-50 text-[#054A91] text-xs font-bold">${courses.length} Subjects</span>
          </div>

          ${courses.length === 0 ? `
            <div class="text-center py-12 text-slate-400 text-sm">
              No subjects added yet. Use the form on the left to add elementary subjects.
            </div>
          ` : `
            <div class="space-y-3">
              ${courses.map(c => `
                <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div class="flex items-center gap-2">
                      <span class="font-mono text-xs font-bold text-[#2A9D8F]">CRS-${c.lngCourseID}</span>
                      <span class="font-bold text-sm text-slate-800">${c.strCourseDescription}</span>
                    </div>
                    <p class="text-xs text-slate-500 mt-1">${c.memNotes || 'Standard Elementary Subject'}</p>
                  </div>
                  <div class="flex items-center gap-3 shrink-0">
                    <span class="font-bold text-xs text-[#054A91] bg-white px-3 py-1.5 rounded-xl border border-slate-200">
                      ₱${Number(c.curCourseCost || 0).toLocaleString()} • ${c.intCourseDurationYears || 1} yr
                    </span>
                    <button onclick="AcademicsPage.deleteCourse(${c.lngCourseID})" class="p-2 rounded-xl text-rose-600 hover:bg-rose-50 cursor-pointer" title="Delete Subject">
                      <i data-lucide="trash-2" class="w-4 h-4"></i>
                    </button>
                  </div>
                </div>
              `).join('')}
            </div>
          `}
        </div>
      </div>
    `;
  },

  renderRelationalSchema() {
    if (!isFullAccess()) {
      return renderAccessDeniedCard('Management Exclusive', 'Only Management can inspect raw database tables.');
    }

    const tableNames = Object.keys(state.db);
    const activeRows = state.db[state.activeSchemaTab] || [];

    return `
      <div class="space-y-6">
        <!-- ER Relationship Summary & Purge Tool -->
        <div class="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 class="text-lg font-extrabold text-[#054A91]">7-Table Relational Entity-Relationship Schema (Firestore)</h2>
            <p class="text-xs text-slate-500 mt-1">
              Collection path: <code class="bg-slate-100 px-2 py-0.5 rounded text-[#054A91]">/artifacts/${getActiveAppId()}/public/data/{tableName}</code>
            </p>
          </div>
          <button
            onclick="AcademicsPage.openPurgeModal()"
            class="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm flex items-center gap-2 self-start cursor-pointer"
          >
            <i data-lucide="trash-2" class="w-4 h-4"></i>
            <span>Purge All Data (Keep Management Account Only)</span>
          </button>
        </div>

        <!-- Visual 7-Table ER Cards -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          ${tableNames.map(tbl => {
            const isSelected = state.activeSchemaTab === tbl;
            return `
              <button
                onclick="AcademicsPage.setSchemaTab('${tbl}')"
                class="p-4 rounded-2xl border text-left transition cursor-pointer ${
                  isSelected
                    ? 'bg-[#054A91] text-white border-[#054A91] shadow-md'
                    : 'bg-white text-slate-800 border-slate-200 hover:border-[#1BA1E2]'
                }"
              >
                <div class="font-mono text-xs font-bold truncate">${tbl}</div>
                <div class="text-lg font-extrabold mt-1 ${isSelected ? 'text-[#F7A823]' : 'text-[#2A9D8F]'}">
                  ${state.db[tbl].length} <span class="text-xs font-normal ${isSelected ? 'text-blue-100' : 'text-slate-400'}">records</span>
                </div>
              </button>
            `;
          }).join('')}
        </div>

        <!-- Live JSON / Document Inspector -->
        <div class="bg-slate-900 text-slate-100 p-6 rounded-3xl shadow-lg overflow-hidden">
          <div class="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
            <span class="font-mono text-xs font-bold text-[#41C37E]">LIVE FIRESTORE COLLECTION: ${state.activeSchemaTab}</span>
            <span class="text-xs text-slate-400">${activeRows.length} document(s)</span>
          </div>
          <pre class="text-xs font-mono overflow-x-auto max-h-96 leading-relaxed text-blue-100">${escapeHtml(JSON.stringify(activeRows, null, 2))}</pre>
        </div>
      </div>
    `;
  },

  renderModulesExplorer() {
    if (!isFullAccess()) {
      return renderAccessDeniedCard('Management Exclusive', 'Only Management can access the Page Modules Explorer.');
    }

    const moduleRegistry = {
      LoginPage: {
        file: 'pages/login.page.js',
        title: 'LoginPage — Closed Institutional Login Portal',
        desc: 'Handles staff credential verification against tblEmployees with zero self-registration.',
        code: `const LoginPage = {\n  render: ${LoginPage.render.toString()},\n  handleSubmit: ${LoginPage.handleSubmit.toString()}\n};`
      },
      AppShell: {
        file: 'components/app-shell.js',
        title: 'AppShell — Persistent Navigation & Role Sidebar',
        desc: 'Renders the responsive sidebar, user role badge, and top navigation bar.',
        code: `const AppShell = {\n  render: ${AppShell.render.toString()}\n};`
      },
      DashboardPage: {
        file: 'pages/dashboard.page.js',
        title: 'DashboardPage — Executive KPIs & Analytics',
        desc: 'Displays live enrollment metrics, grade progress bars, and recent relational contact logs.',
        code: `const DashboardPage = {\n  render: ${DashboardPage.render.toString()}\n};`
      },
      RegistrationPage: {
        file: 'pages/registration.page.js',
        title: 'RegistrationPage — Admissions, Verification & Cashier OR',
        desc: 'Manages New/Old student enrollment, document verification, and Cashier Official Receipt issuance.',
        code: `const RegistrationPage = {\n  render: ${RegistrationPage.render.toString()}\n};`
      },
      StudentsPage: {
        file: 'pages/students.page.js',
        title: 'StudentsPage — 12-Block Student Roster (Registrar/Admin)',
        desc: 'Organizes all students across 12 elementary blocks with New/Old filters and profile editing.',
        code: `const StudentsPage = {\n  render: ${StudentsPage.render.toString()}\n};`
      },
      StaffPage: {
        file: 'pages/staff.page.js',
        title: 'StaffPage — Staff Directory & RBAC Provisioning',
        desc: 'Manages tblEmployees, job positions, and strict root admin protections.',
        code: `const StaffPage = {\n  render: ${StaffPage.render.toString()}\n};`
      },
      TutorPage: {
        file: 'pages/tutor.page.js',
        title: 'TutorPage — Strictly Isolated Faculty Block Portal',
        desc: 'Isolates faculty strictly to their assigned block and appointed pupils.',
        code: `const TutorPage = {\n  render: ${TutorPage.render.toString()}\n};`
      },
      AcademicsPage: {
        file: 'pages/academics.page.js',
        title: 'AcademicsPage — Subject Catalog, ER Schema & Module Explorer',
        desc: 'Manages tblCourseList, live Firestore collection inspection, and modular code viewing.',
        code: `const AcademicsPage = {\n  render: ${AcademicsPage.render.toString()}\n};`
      }
    };

    const modKeys = Object.keys(moduleRegistry);
    const activeMod = moduleRegistry[state.selectedModuleKey] || moduleRegistry.LoginPage;

    return `
      <div class="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div class="bg-white p-4 rounded-3xl border border-slate-200 shadow-xs space-y-1.5">
          <div class="px-2 pb-2 text-xs font-extrabold uppercase tracking-wider text-slate-500">Separated Page Modules</div>
          ${modKeys.map(k => `
            <button
              onclick="AcademicsPage.selectModule('${k}')"
              class="w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                state.selectedModuleKey === k ? 'bg-[#054A91] text-white' : 'text-slate-600 hover:bg-slate-100'
              }"
            >
              <div class="font-bold">${k}</div>
              <div class="text-[10px] opacity-75 font-mono">${moduleRegistry[k].file}</div>
            </button>
          `).join('')}
        </div>

        <div class="lg:col-span-3 bg-slate-900 text-slate-100 p-6 rounded-3xl shadow-lg">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4 mb-4">
            <div>
              <span class="text-[11px] font-mono text-[#41C37E]">${activeMod.file}</span>
              <h3 class="text-base font-bold text-white">${activeMod.title}</h3>
              <p class="text-xs text-slate-400 mt-0.5">${activeMod.desc}</p>
            </div>
            <button
              onclick="AcademicsPage.copyActiveModuleCode()"
              class="px-4 py-2 rounded-xl bg-[#2A9D8F] hover:bg-[#1E847F] text-white text-xs font-bold shrink-0 cursor-pointer"
            >
              Copy Module Code
            </button>
          </div>
          <textarea id="module-code-buffer" class="sr-only" readonly>${escapeHtml(activeMod.code)}</textarea>
          <pre class="text-xs font-mono overflow-x-auto max-h-[28rem] leading-relaxed text-emerald-100">${escapeHtml(activeMod.code)}</pre>
        </div>
      </div>
    `;
  },

  setSchemaTab(tbl) {
    state.activeSchemaTab = tbl;
    renderApp();
  },

  selectModule(key) {
    state.selectedModuleKey = key;
    renderApp();
  },

  copyActiveModuleCode() {
    const buffer = document.getElementById('module-code-buffer');
    if (!buffer) return;
    buffer.classList.remove('sr-only');
    buffer.select();
    document.execCommand('copy');
    buffer.classList.add('sr-only');
    showToast('Module code copied to clipboard!', 'success');
  },

  async handleAddCourse(form) {
    if (!isFullAccess() && !isRegistrar()) return;
    try {
      const fd = new FormData(form);
      const nextId = getNextId(state.db.tblCourseList, 'lngCourseID', 101);
      await setDoc(getTableDoc('tblCourseList', nextId), {
        lngCourseID: nextId,
        strCourseDescription: String(fd.get('strCourseDescription')).trim(),
        curCourseCost: Number(fd.get('curCourseCost')) || 0,
        intCourseDurationYears: Number(fd.get('intCourseDurationYears')) || 1,
        memNotes: String(fd.get('memNotes') || '').trim()
      });
      form.reset();
      showToast('Subject added to tblCourseList!', 'success');
    } catch (err) {
      showToast(`Error adding subject: ${err.message}`, 'error');
    }
  },

  async deleteCourse(courseId) {
    if (!isFullAccess() && !isRegistrar()) return;
    try {
      await deleteDoc(getTableDoc('tblCourseList', courseId));
      showToast('Subject removed from catalog.', 'info');
    } catch (err) {
      showToast(`Error deleting subject: ${err.message}`, 'error');
    }
  },

  openPurgeModal() {
    if (!isFullAccess()) return;
    openModal(`
      <div class="p-6 sm:p-8 text-center">
        <div class="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
          <i data-lucide="alert-triangle" class="w-8 h-8"></i>
        </div>
        <h3 class="text-lg font-extrabold text-slate-800">Purge All School Records?</h3>
        <p class="text-xs text-slate-500 mt-2 max-w-md mx-auto leading-relaxed">
          This will permanently delete all students, subjects, subject links, contact logs, and non-Management staff accounts. Only the root <strong>Management (EMP-001)</strong> account and lookup tables will remain.
        </p>
        <div class="flex justify-center gap-3 mt-6">
          <button onclick="closeModal()" class="px-5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer">Cancel</button>
          <button onclick="AcademicsPage.executePurgeAllData()" class="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer">Yes, Purge All Data</button>
        </div>
      </div>
    `);
  },

  async executePurgeAllData() {
    if (!isFullAccess()) return;
    try {
      const tablesToClear = ['tblStudentInformation', 'tblCourseList', 'tblLINKStudent_Course', 'tblContacts'];
      for (const tbl of tablesToClear) {
        const snap = await getDocs(getTableCollection(tbl));
        for (const d of snap.docs) {
          await deleteDoc(d.ref);
        }
      }
      const empSnap = await getDocs(getTableCollection('tblEmployees'));
      for (const d of empSnap.docs) {
        if (Number(d.data().lngEmpID) !== ROOT_MANAGEMENT_ID) {
          await deleteDoc(d.ref);
        }
      }
      await seedCleanDatabase();
      closeModal();
      showToast('All data purged. Database reset to Management account only.', 'success');
    } catch (err) {
      showToast(`Purge error: ${err.message}`, 'error');
    }
  }
};