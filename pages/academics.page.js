import {
  state,
  connectorConfig,
  ROOT_MANAGEMENT_ID,
  runSqlMutation,
  syncAllSqlTables,
  seedCleanSqlDatabase,
  isFullAccess,
  isRegistrar,
  canAccessPage,
  canAccessSubPage,
  getDefaultSubPage,
  renderAccessDeniedCard,
  getNextId,
  escapeHtml,
  showToast,
  openModal,
  renderApp
} from '../core/app-core.js';

// PostgreSQL Table Column Definitions (with Primary Key & Foreign Key metadata)
const POSTGRES_TABLE_SCHEMAS = {
  tblEmpJobPosition: {
    relationInfo: 'PK: lngEmpPositionID • Lookup table for staff roles',
    columns: [
      { key: 'lngEmpPositionID', label: 'lngEmpPositionID', badge: 'PK' },
      { key: 'strEmpPosition', label: 'strEmpPosition' }
    ]
  },
  tblEmployees: {
    relationInfo: 'PK: lngEmpID • FK: lngEmpPositionID → tblEmpJobPosition',
    columns: [
      { key: 'lngEmpID', label: 'lngEmpID', badge: 'PK' },
      { key: 'strEmpLoginCode', label: 'strEmpLoginCode' },
      { key: 'strEmpName', label: 'strEmpName' },
      { key: 'lngEmpPositionID', label: 'lngEmpPositionID', badge: 'FK' },
      { key: 'strAccess', label: 'strAccess' },
      { key: 'strAssignedBlock', label: 'strAssignedBlock' },
      { key: 'strEmpPassword', label: 'strEmpPassword' }
    ]
  },
  tblStudentInformation: {
    relationInfo: 'PK: lngStudentID • Master pupil enrollment & section table',
    columns: [
      { key: 'lngStudentID', label: 'lngStudentID', badge: 'PK' },
      { key: 'strTitle', label: 'strTitle' },
      { key: 'strFirstName', label: 'strFirstName' },
      { key: 'strLastName', label: 'strLastName' },
      { key: 'strGradeLevel', label: 'strGradeLevel' },
      { key: 'strAssignedBlock', label: 'strAssignedBlock' },
      { key: 'strStudentType', label: 'strStudentType' },
      { key: 'strEnrollmentStatus', label: 'strEnrollmentStatus', type: 'status' },
      { key: 'strOfficialReceiptNo', label: 'strOfficialReceiptNo' },
      { key: 'dtmDOB', label: 'dtmDOB' },
      { key: 'dtmEnrolled', label: 'dtmEnrolled' },
      { key: 'strTelephone', label: 'strTelephone' },
      { key: 'strAltTelephone', label: 'strAltTelephone' },
      { key: 'hypEmailAddress', label: 'hypEmailAddress' },
      { key: 'strAddress1', label: 'strAddress1' },
      { key: 'strAddress2', label: 'strAddress2' },
      { key: 'strCity', label: 'strCity' },
      { key: 'strCounty', label: 'strCounty' },
      { key: 'strPostCode', label: 'strPostCode' },
      { key: 'strCountry', label: 'strCountry' },
      { key: 'dtmLastChanged', label: 'dtmLastChanged' },
      { key: 'strUpdatedBy', label: 'strUpdatedBy' }
    ]
  },
  tblCourseList: {
    relationInfo: 'PK: lngCourseID • Elementary subject & tuition catalog',
    columns: [
      { key: 'lngCourseID', label: 'lngCourseID', badge: 'PK' },
      { key: 'strCourseDescription', label: 'strCourseDescription' },
      { key: 'curCourseCost', label: 'curCourseCost', type: 'currency' },
      { key: 'intCourseDurationYears', label: 'intCourseDurationYears' },
      { key: 'memNotes', label: 'memNotes' }
    ]
  },
  tblLINKStudent_Course: {
    relationInfo: 'PK: strLinkID • FKs: lngStudentID, lngCourseID, lngAppointedTutorID',
    columns: [
      { key: 'strLinkID', label: 'strLinkID', badge: 'PK' },
      { key: 'lngStudentID', label: 'lngStudentID', badge: 'FK' },
      { key: 'lngCourseID', label: 'lngCourseID', badge: 'FK' },
      { key: 'lngAppointedTutorID', label: 'lngAppointedTutorID', badge: 'FK' },
      { key: 'dteCourseStartDate', label: 'dteCourseStartDate' },
      { key: 'ysnCourseComplete', label: 'ysnCourseComplete', type: 'boolean' }
    ]
  },
  tblContactType: {
    relationInfo: 'PK: lngContactTypeID • Lookup table for communication categories',
    columns: [
      { key: 'lngContactTypeID', label: 'lngContactTypeID', badge: 'PK' },
      { key: 'strContactType', label: 'strContactType' }
    ]
  },
  tblContacts: {
    relationInfo: 'PK: lngContactID • FKs: lngStudentID, lngContactTypeID, lngEmployeeID',
    columns: [
      { key: 'lngContactID', label: 'lngContactID', badge: 'PK' },
      { key: 'lngStudentID', label: 'lngStudentID', badge: 'FK' },
      { key: 'lngContactTypeID', label: 'lngContactTypeID', badge: 'FK' },
      { key: 'lngEmployeeID', label: 'lngEmployeeID', badge: 'FK' },
      { key: 'dteContactDate', label: 'dteContactDate' },
      { key: 'memContactDetails', label: 'memContactDetails' }
    ]
  }
};

// All 10 Project Files Registry
const PROJECT_FILES_REGISTRY = [
  {
    key: 'IndexHtml',
    file: 'index.html',
    title: 'index.html — Root Entry Point & ES Module Router',
    desc: 'Loads Tailwind CSS, Lucide icons, modal/toast containers, and wires all 10 separated modules.'
  },
  {
    key: 'AppCore',
    file: 'core/app-core.js',
    title: 'core/app-core.js — Firebase SQL Connect, State & RBAC Engine',
    desc: 'Initializes PostgreSQL Data Connect, seeds root Management, and enforces role permissions.'
  },
  {
    key: 'AppShell',
    file: 'components/app-shell.js',
    title: 'components/app-shell.js — Persistent Sidebar & Layout Shell',
    desc: 'Renders the responsive sidebar navigation, active user role badge, and top header bar.'
  },
  {
    key: 'LoginPage',
    file: 'pages/login.page.js',
    title: 'pages/login.page.js — Closed Institutional Login Portal',
    desc: 'Authenticates staff credentials against PostgreSQL tblEmployees with self-registration disabled.'
  },
  {
    key: 'DashboardPage',
    file: 'pages/dashboard.page.js',
    title: 'pages/dashboard.page.js — Executive Home & Analytics Dashboard',
    desc: 'Displays live PostgreSQL enrollment metrics, grade progress bars, and recent contact logs.'
  },
  {
    key: 'RegistrationPage',
    file: 'pages/registration.page.js',
    title: 'pages/registration.page.js — Enrollment, Verification & Cashier OR',
    desc: 'Manages New/Old student enrollment, document verification, and Cashier Official Receipt clearance.'
  },
  {
    key: 'StudentsPage',
    file: 'pages/students.page.js',
    title: 'pages/students.page.js — 12-Block Student Roster (Registrar/Admin)',
    desc: 'Organizes pupils across all 12 elementary blocks with filters, profile edits, and subject linking.'
  },
  {
    key: 'StaffPage',
    file: 'pages/staff.page.js',
    title: 'pages/staff.page.js — Staff Directory & RBAC Provisioning',
    desc: 'Manages PostgreSQL tblEmployees, job positions, and root admin protections.'
  },
  {
    key: 'TutorPage',
    file: 'pages/tutor.page.js',
    title: 'pages/tutor.page.js — Section-Isolated Faculty Portal',
    desc: 'Restricts faculty strictly to their assigned homeroom block and appointed pupils.'
  },
  {
    key: 'AcademicsPage',
    file: 'pages/academics.page.js',
    title: 'pages/academics.page.js — Subjects, SQL Tables & 10-File Explorer',
    desc: 'Manages PostgreSQL tblCourseList, relational table inspection, and all 10 project files.'
  }
];

// =========================================================================
// MODULE 8: pages/academics.page.js — Subject Catalog, SQL Tables & Modules
// =========================================================================
export const AcademicsPage = {
  _fileCache: {},
  _loadingKey: null,

  render() {
    if (!canAccessPage('academics')) {
      return renderAccessDeniedCard(
        'Academics & SQL Schema Restricted',
        'You do not have permission to view the curriculum or PostgreSQL schema.'
      );
    }

    const sub = getDefaultSubPage('academics');
    const tabs = [
      { id: 'courses', label: '6.1 Elementary Subject Catalog', icon: 'book-open' },
      { id: 'schema', label: '6.2 PostgreSQL 7-Table Schema & Rows', icon: 'database' },
      { id: 'modules', label: '6.3 All 10 Project Files Explorer', icon: 'code-2' }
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
          <p class="text-xs text-slate-500 mb-5">Inserts a new SQL row into PostgreSQL table <code class="bg-slate-100 px-1 rounded">tblCourseList</code>.</p>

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

  formatTableCell(row, col) {
    const raw = row[col.key];
    if (col.type === 'currency') {
      return `<span class="font-semibold text-slate-700">₱${Number(raw || 0).toLocaleString()}</span>`;
    }
    if (col.type === 'boolean') {
      return raw
        ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-[#1E847F]">TRUE</span>`
        : `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">FALSE</span>`;
    }
    if (col.type === 'status') {
      const val = String(raw || 'Pending');
      let cls = 'bg-amber-100 text-amber-800';
      if (val === 'Verified - Awaiting Cashier OR') cls = 'bg-blue-100 text-[#054A91]';
      if (val === 'Officially Enrolled') cls = 'bg-emerald-100 text-[#1E847F]';
      return `<span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap ${cls}">${escapeHtml(val)}</span>`;
    }
    if (raw === null || raw === undefined || raw === '') {
      return `<span class="text-slate-300">—</span>`;
    }
    if (col.badge === 'PK') {
      return `<span class="font-mono font-bold text-[#054A91]">${escapeHtml(String(raw))}</span>`;
    }
    if (col.badge === 'FK') {
      return `<span class="font-mono font-semibold text-[#1E847F]">${escapeHtml(String(raw))}</span>`;
    }
    return `<span class="text-slate-700">${escapeHtml(String(raw))}</span>`;
  },

  renderRelationalSchema() {
    if (!isFullAccess()) {
      return renderAccessDeniedCard('Management Exclusive', 'Only Management can inspect raw PostgreSQL tables.');
    }

    const tableNames = Object.keys(state.db);
    const activeTable = state.activeSchemaTab;
    const activeRows = state.db[activeTable] || [];
    const schemaDef = POSTGRES_TABLE_SCHEMAS[activeTable] || {
      relationInfo: 'PostgreSQL Relational Table',
      columns: activeRows.length > 0 ? Object.keys(activeRows[0]).map(k => ({ key: k, label: k })) : []
    };

    return `
      <div class="space-y-6">
        <div class="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 class="text-lg font-extrabold text-[#054A91]">7-Table PostgreSQL Relational Schema (Firebase SQL Connect)</h2>
            <p class="text-xs text-slate-500 mt-1">
              Service: <code class="bg-slate-100 px-2 py-0.5 rounded text-[#054A91]">${connectorConfig.service}</code> • Connector: <code class="bg-slate-100 px-2 py-0.5 rounded text-[#054A91]">${connectorConfig.connector}</code>
            </p>
          </div>
          <button
            onclick="AcademicsPage.openPurgeModal()"
            class="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm flex items-center gap-2 self-start cursor-pointer"
          >
            <i data-lucide="trash-2" class="w-4 h-4"></i>
            <span>Purge All SQL Data (Keep Management Account Only)</span>
          </button>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          ${tableNames.map(tbl => {
            const isSelected = activeTable === tbl;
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
                  ${state.db[tbl].length} <span class="text-xs font-normal ${isSelected ? 'text-blue-100' : 'text-slate-400'}">SQL rows</span>
                </div>
              </button>
            `;
          }).join('')}
        </div>

        <!-- Structured PostgreSQL Relational Data Table -->
        <div class="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
          <div class="p-5 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50/70">
            <div>
              <div class="flex items-center gap-2">
                <i data-lucide="table" class="w-4 h-4 text-[#054A91]"></i>
                <h3 class="font-mono text-sm font-extrabold text-[#054A91]">${activeTable}</h3>
              </div>
              <p class="text-xs text-slate-500 mt-0.5">${schemaDef.relationInfo}</p>
            </div>
            <span class="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[#1E847F] text-xs font-bold self-start sm:self-auto">
              ${activeRows.length} SQL row(s)
            </span>
          </div>

          <div class="overflow-x-auto max-h-[28rem]">
            <table class="w-full text-left border-collapse text-xs">
              <thead class="sticky top-0 z-10 bg-slate-100 border-b border-slate-200 text-slate-600">
                <tr>
                  ${schemaDef.columns.map(col => `
                    <th class="py-3 px-4 font-mono font-bold whitespace-nowrap">
                      <div class="inline-flex items-center gap-1.5">
                        <span>${col.label}</span>
                        ${col.badge === 'PK' ? `<span class="px-1.5 py-0.2 rounded bg-[#054A91] text-white text-[9px] font-sans font-extrabold">PK</span>` : ''}
                        ${col.badge === 'FK' ? `<span class="px-1.5 py-0.2 rounded bg-[#2A9D8F] text-white text-[9px] font-sans font-extrabold">FK</span>` : ''}
                      </div>
                    </th>
                  `).join('')}
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                ${activeRows.length === 0 ? `
                  <tr>
                    <td colspan="${schemaDef.columns.length || 1}" class="py-12 px-4 text-center text-slate-400 text-xs">
                      No rows inserted into <code class="bg-slate-100 px-1.5 py-0.5 rounded font-mono text-slate-600">${activeTable}</code> yet.
                    </td>
                  </tr>
                ` : activeRows.map(row => `
                  <tr class="hover:bg-blue-50/40 transition">
                    ${schemaDef.columns.map(col => `
                      <td class="py-3 px-4 whitespace-nowrap">
                        ${this.formatTableCell(row, col)}
                      </td>
                    `).join('')}
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  },

  async ensureModuleFileLoaded(mod) {
    if (this._fileCache[mod.key] || this._loadingKey === mod.key) return;
    this._loadingKey = mod.key;
    try {
      const resp = await fetch(`./${mod.file}`);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      this._fileCache[mod.key] = await resp.text();
    } catch (err) {
      this._fileCache[mod.key] = `// Unable to fetch ./${mod.file} (${err.message})\n// Ensure the site is served via HTTP/HTTPS (Live Server, npx serve, or GitHub Pages).`;
    } finally {
      this._loadingKey = null;
      if (state.currentPage === 'academics' && state.subPages.academics === 'modules') {
        renderApp();
      }
    }
  },

  renderModulesExplorer() {
    if (!isFullAccess()) {
      return renderAccessDeniedCard('Management Exclusive', 'Only Management can access the All 10 Project Files Explorer.');
    }

    const activeMod = PROJECT_FILES_REGISTRY.find(m => m.key === state.selectedModuleKey) || PROJECT_FILES_REGISTRY[0];
    const cachedCode = this._fileCache[activeMod.key];

    if (!cachedCode) {
      this.ensureModuleFileLoaded(activeMod);
    }

    const displayCode = cachedCode || `Loading source code from ./${activeMod.file}...`;

    return `
      <div class="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div class="bg-white p-4 rounded-3xl border border-slate-200 shadow-xs space-y-1.5">
          <div class="px-2 pb-2 flex items-center justify-between">
            <span class="text-xs font-extrabold uppercase tracking-wider text-slate-500">All 10 Project Files</span>
            <span class="px-2 py-0.5 rounded-full bg-blue-50 text-[#054A91] text-[10px] font-bold">${PROJECT_FILES_REGISTRY.length} Files</span>
          </div>
          ${PROJECT_FILES_REGISTRY.map((m, idx) => `
            <button
              onclick="AcademicsPage.selectModule('${m.key}')"
              class="w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                activeMod.key === m.key ? 'bg-[#054A91] text-white' : 'text-slate-600 hover:bg-slate-100'
              }"
            >
              <div class="font-bold flex items-center justify-between gap-2">
                <span>${idx + 1}. ${m.key}</span>
              </div>
              <div class="text-[10px] opacity-75 font-mono truncate">${m.file}</div>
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
              Copy File Code
            </button>
          </div>
          <textarea id="module-code-buffer" class="sr-only" readonly>${escapeHtml(displayCode)}</textarea>
          <pre class="text-xs font-mono overflow-x-auto max-h-[30rem] leading-relaxed text-emerald-100">${escapeHtml(displayCode)}</pre>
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
    showToast('File source code copied to clipboard!', 'success');
  },

  async handleAddCourse(form) {
    if (!isFullAccess() && !isRegistrar()) return;
    try {
      const fd = new FormData(form);
      const nextId = getNextId(state.db.tblCourseList, 'lngCourseID', 101);
      await runSqlMutation('UpsertCourseList', {
        lngCourseID: nextId,
        strCourseDescription: String(fd.get('strCourseDescription')).trim(),
        curCourseCost: Number(fd.get('curCourseCost')) || 0,
        intCourseDurationYears: Number(fd.get('intCourseDurationYears')) || 1,
        memNotes: String(fd.get('memNotes') || '').trim()
      });
      await syncAllSqlTables();
      form.reset();
      showToast('Subject inserted into PostgreSQL tblCourseList!', 'success');
    } catch (err) {
      showToast(`Error adding subject: ${err.message}`, 'error');
    }
  },

  async deleteCourse(courseId) {
    if (!isFullAccess() && !isRegistrar()) return;
    try {
      await runSqlMutation('DeleteCourseList', { lngCourseID: Number(courseId) });
      await syncAllSqlTables();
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
        <h3 class="text-lg font-extrabold text-slate-800">Purge All PostgreSQL Records?</h3>
        <p class="text-xs text-slate-500 mt-2 max-w-md mx-auto leading-relaxed">
          This will delete all rows in child tables first (respecting foreign key order: <code class="bg-slate-100 px-1 rounded">tblContacts</code>, <code class="bg-slate-100 px-1 rounded">tblLINKStudent_Course</code>, <code class="bg-slate-100 px-1 rounded">tblStudentInformation</code>, <code class="bg-slate-100 px-1 rounded">tblCourseList</code>, and non-Management rows in <code class="bg-slate-100 px-1 rounded">tblEmployees</code>).
        </p>
        <div class="flex justify-center gap-3 mt-6">
          <button onclick="closeModal()" class="px-5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer">Cancel</button>
          <button onclick="AcademicsPage.executePurgeAllData()" class="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer">Yes, Purge All SQL Data</button>
        </div>
      </div>
    `);
  },

  async executePurgeAllData() {
    if (!isFullAccess()) return;
    try {
      // Delete child rows first to honor PostgreSQL Foreign Key constraints
      for (const c of state.db.tblContacts) {
        await runSqlMutation('DeleteContact', { lngContactID: Number(c.lngContactID) });
      }
      for (const l of state.db.tblLINKStudent_Course) {
        await runSqlMutation('DeleteLinkStudentCourse', { strLinkID: l.strLinkID });
      }
      for (const s of state.db.tblStudentInformation) {
        await runSqlMutation('DeleteStudentInformation', { lngStudentID: Number(s.lngStudentID) });
      }
      for (const crs of state.db.tblCourseList) {
        await runSqlMutation('DeleteCourseList', { lngCourseID: Number(crs.lngCourseID) });
      }
      for (const emp of state.db.tblEmployees) {
        if (Number(emp.lngEmpID) !== ROOT_MANAGEMENT_ID) {
          await runSqlMutation('DeleteEmployee', { lngEmpID: Number(emp.lngEmpID) });
        }
      }
      await seedCleanSqlDatabase();
      closeModal();
      showToast('All SQL records purged. Reset to Management account only.', 'success');
    } catch (err) {
      showToast(`Purge error: ${err.message}`, 'error');
    }
  }
};