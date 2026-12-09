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
    sqlTable: 'emp_job_position',
    mutation: 'UpsertEmpJobPosition',
    deleteMutation: 'DeleteEmpJobPosition',
    pk: 'lngEmpPositionID',
    relationInfo: 'PK: lngEmpPositionID • Lookup table for staff roles',
    columns: [
      { key: 'lngEmpPositionID', sql: 'lng_emp_position_id', label: 'lngEmpPositionID', badge: 'PK', type: 'INT', required: true },
      { key: 'strEmpPosition', sql: 'str_emp_position', label: 'strEmpPosition', type: 'VARCHAR', required: true }
    ]
  },
  tblEmployees: {
    sqlTable: 'employees',
    mutation: 'UpsertEmployee',
    deleteMutation: 'DeleteEmployee',
    pk: 'lngEmpID',
    relationInfo: 'PK: lngEmpID • FK: lngEmpPositionID → tblEmpJobPosition',
    columns: [
      { key: 'lngEmpID', sql: 'lng_emp_id', label: 'lngEmpID', badge: 'PK', type: 'INT', required: true },
      { key: 'strEmpLoginCode', sql: 'str_emp_login_code', label: 'strEmpLoginCode', type: 'VARCHAR', required: true },
      { key: 'strEmpName', sql: 'str_emp_name', label: 'strEmpName', type: 'VARCHAR', required: true },
      { key: 'lngEmpPositionID', sql: 'lng_emp_position_id', label: 'lngEmpPositionID', badge: 'FK', type: 'INT', required: true },
      { key: 'strAccess', sql: 'str_access', label: 'strAccess', type: 'VARCHAR', required: true },
      { key: 'strAssignedBlock', sql: 'str_assigned_block', label: 'strAssignedBlock', type: 'VARCHAR', required: true },
      { key: 'strEmpPassword', sql: 'str_emp_password', label: 'strEmpPassword', type: 'VARCHAR', required: true }
    ]
  },
  tblStudentInformation: {
    sqlTable: 'student_information',
    mutation: 'UpsertStudentInformation',
    deleteMutation: 'DeleteStudentInformation',
    pk: 'lngStudentID',
    relationInfo: 'PK: lngStudentID • Master pupil enrollment & section table',
    columns: [
      { key: 'lngStudentID', sql: 'lng_student_id', label: 'lngStudentID', badge: 'PK', type: 'INT', required: true },
      { key: 'strTitle', sql: 'str_title', label: 'strTitle', type: 'VARCHAR', required: false },
      { key: 'strFirstName', sql: 'str_first_name', label: 'strFirstName', type: 'VARCHAR', required: true },
      { key: 'strLastName', sql: 'str_last_name', label: 'strLastName', type: 'VARCHAR', required: true },
      { key: 'strGradeLevel', sql: 'str_grade_level', label: 'strGradeLevel', type: 'VARCHAR', required: false },
      { key: 'strAssignedBlock', sql: 'str_assigned_block', label: 'strAssignedBlock', type: 'VARCHAR', required: false },
      { key: 'strStudentType', sql: 'str_student_type', label: 'strStudentType', type: 'VARCHAR', required: false },
      { key: 'strEnrollmentStatus', sql: 'str_enrollment_status', label: 'strEnrollmentStatus', type: 'status', required: false },
      { key: 'strOfficialReceiptNo', sql: 'str_official_receipt_no', label: 'strOfficialReceiptNo', type: 'VARCHAR', required: false },
      { key: 'dtmDOB', sql: 'dtm_dob', label: 'dtmDOB', type: 'DATE', required: false },
      { key: 'dtmEnrolled', sql: 'dtm_enrolled', label: 'dtmEnrolled', type: 'DATE', required: false },
      { key: 'strTelephone', sql: 'str_telephone', label: 'strTelephone', type: 'VARCHAR', required: false },
      { key: 'strAltTelephone', sql: 'str_alt_telephone', label: 'strAltTelephone', type: 'VARCHAR', required: false },
      { key: 'hypEmailAddress', sql: 'hyp_email_address', label: 'hypEmailAddress', type: 'VARCHAR', required: false },
      { key: 'strAddress1', sql: 'str_address1', label: 'strAddress1', type: 'VARCHAR', required: false },
      { key: 'strAddress2', sql: 'str_address2', label: 'strAddress2', type: 'VARCHAR', required: false },
      { key: 'strCity', sql: 'str_city', label: 'strCity', type: 'VARCHAR', required: false },
      { key: 'strCounty', sql: 'str_county', label: 'strCounty', type: 'VARCHAR', required: false },
      { key: 'strPostCode', sql: 'str_post_code', label: 'strPostCode', type: 'VARCHAR', required: false },
      { key: 'strCountry', sql: 'str_country', label: 'strCountry', type: 'VARCHAR', required: false },
      { key: 'dtmLastChanged', sql: 'dtm_last_changed', label: 'dtmLastChanged', type: 'DATE', required: false },
      { key: 'strUpdatedBy', sql: 'str_updated_by', label: 'strUpdatedBy', type: 'VARCHAR', required: false }
    ]
  },
  tblCourseList: {
    sqlTable: 'course_list',
    mutation: 'UpsertCourseList',
    deleteMutation: 'DeleteCourseList',
    pk: 'lngCourseID',
    relationInfo: 'PK: lngCourseID • Elementary subject & tuition catalog',
    columns: [
      { key: 'lngCourseID', sql: 'lng_course_id', label: 'lngCourseID', badge: 'PK', type: 'INT', required: true },
      { key: 'strCourseDescription', sql: 'str_course_description', label: 'strCourseDescription', type: 'VARCHAR', required: true },
      { key: 'curCourseCost', sql: 'cur_course_cost', label: 'curCourseCost', type: 'currency', required: false },
      { key: 'intCourseDurationYears', sql: 'int_course_duration_years', label: 'intCourseDurationYears', type: 'INT', required: false },
      { key: 'memNotes', sql: 'mem_notes', label: 'memNotes', type: 'TEXT', required: false }
    ]
  },
  tblLINKStudent_Course: {
    sqlTable: 'link_student_course',
    mutation: 'UpsertLinkStudentCourse',
    deleteMutation: 'DeleteLinkStudentCourse',
    pk: 'strLinkID',
    relationInfo: 'PK: strLinkID • FKs: lngStudentID, lngCourseID, lngAppointedTutorID',
    columns: [
      { key: 'strLinkID', sql: 'str_link_id', label: 'strLinkID', badge: 'PK', type: 'VARCHAR', required: false },
      { key: 'lngStudentID', sql: 'lng_student_id', label: 'lngStudentID', badge: 'FK', type: 'INT', required: true },
      { key: 'lngCourseID', sql: 'lng_course_id', label: 'lngCourseID', badge: 'FK', type: 'INT', required: true },
      { key: 'lngAppointedTutorID', sql: 'lng_appointed_tutor_id', label: 'lngAppointedTutorID', badge: 'FK', type: 'INT', required: false },
      { key: 'dteCourseStartDate', sql: 'dte_course_start_date', label: 'dteCourseStartDate', type: 'DATE', required: false },
      { key: 'ysnCourseComplete', sql: 'ysn_course_complete', label: 'ysnCourseComplete', type: 'boolean', required: false }
    ]
  },
  tblContactType: {
    sqlTable: 'contact_type',
    mutation: 'UpsertContactType',
    deleteMutation: 'DeleteContactType',
    pk: 'lngContactTypeID',
    relationInfo: 'PK: lngContactTypeID • Lookup table for communication categories',
    columns: [
      { key: 'lngContactTypeID', sql: 'lng_contact_type_id', label: 'lngContactTypeID', badge: 'PK', type: 'INT', required: true },
      { key: 'strContactType', sql: 'str_contact_type', label: 'strContactType', type: 'VARCHAR', required: true }
    ]
  },
  tblContacts: {
    sqlTable: 'contacts',
    mutation: 'UpsertContact',
    deleteMutation: 'DeleteContact',
    pk: 'lngContactID',
    relationInfo: 'PK: lngContactID • FKs: lngStudentID, lngContactTypeID, lngEmployeeID',
    columns: [
      { key: 'lngContactID', sql: 'lng_contact_id', label: 'lngContactID', badge: 'PK', type: 'INT', required: true },
      { key: 'lngStudentID', sql: 'lng_student_id', label: 'lngStudentID', badge: 'FK', type: 'INT', required: true },
      { key: 'lngContactTypeID', sql: 'lng_contact_type_id', label: 'lngContactTypeID', badge: 'FK', type: 'INT', required: false },
      { key: 'lngEmployeeID', sql: 'lng_employee_id', label: 'lngEmployeeID', badge: 'FK', type: 'INT', required: false },
      { key: 'dteContactDate', sql: 'dte_contact_date', label: 'dteContactDate', type: 'DATE', required: false },
      { key: 'memContactDetails', sql: 'mem_contact_details', label: 'memContactDetails', type: 'TEXT', required: true }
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
    title: 'pages/academics.page.js — Subjects, SQL Tables, Files & SQL Console',
    desc: 'Manages PostgreSQL tblCourseList, relational table inspection, all 10 project files, and SQL Console.'
  }
];

// Ready-to-run PostgreSQL Templates for Section 6.4 SQL Console
const SQL_CONSOLE_TEMPLATES = [
  {
    label: 'SELECT All Subjects',
    sql: `SELECT lng_course_id, str_course_description, cur_course_cost, int_course_duration_years, mem_notes\nFROM course_list\nORDER BY lng_course_id;`
  },
  {
    label: 'SELECT All Students',
    sql: `SELECT lng_student_id, str_first_name, str_last_name, str_grade_level, str_assigned_block, str_enrollment_status\nFROM student_information\nORDER BY lng_student_id;`
  },
  {
    label: 'SELECT Relational JOIN',
    sql: `SELECT s.lng_student_id, s.str_first_name, s.str_last_name, s.str_assigned_block, c.str_course_description, e.str_emp_name\nFROM student_information s\nLEFT JOIN link_student_course l ON s.lng_student_id = l.lng_student_id\nLEFT JOIN course_list c ON l.lng_course_id = c.lng_course_id\nLEFT JOIN employees e ON l.lng_appointed_tutor_id = e.lng_emp_id;`
  },
  {
    label: 'INSERT Sample Subject',
    sql: `INSERT INTO course_list (lng_course_id, str_course_description, cur_course_cost, int_course_duration_years, mem_notes)\nVALUES (101, 'Grade 1 — Mathematics & Numeracy', 3500.00, 1, 'DepEd K-12 Elementary Core Subject');`
  },
  {
    label: 'INSERT Sample Student',
    sql: `INSERT INTO student_information (lng_student_id, str_title, str_first_name, str_last_name, str_grade_level, str_assigned_block, str_student_type, str_enrollment_status)\nVALUES (1001, 'Master', 'Juan', 'Dela Cruz', 'Grade 1', 'Grade 1 - Hope', 'New Student', 'Officially Enrolled');`
  },
  {
    label: 'UPDATE Subject Fee',
    sql: `UPDATE course_list\nSET cur_course_cost = 3800.00, mem_notes = 'Updated SY 2026-2027 Tuition'\nWHERE lng_course_id = 101;`
  },
  {
    label: 'DELETE Sample Subject',
    sql: `DELETE FROM course_list\nWHERE lng_course_id = 101;`
  }
];

// =========================================================================
// SQL PARSER & POSTGRESQL DATA CONNECT EXECUTION HELPERS (FOR SECTION 6.4)
// =========================================================================
function cleanSqlIdentifier(raw) {
  return String(raw || '')
    .trim()
    .replace(/^[`"\[]+|[`"\]]+$/g, '');
}

function resolveSqlTable(rawTableName) {
  const cleaned = cleanSqlIdentifier(rawTableName).toLowerCase();
  for (const [stateKey, schema] of Object.entries(POSTGRES_TABLE_SCHEMAS)) {
    if (
      stateKey.toLowerCase() === cleaned ||
      schema.sqlTable.toLowerCase() === cleaned
    ) {
      return { stateKey, schema };
    }
  }
  return null;
}

function resolveSqlColumnKey(schema, rawColName) {
  // Strip optional table alias prefix (e.g., s.lng_student_id -> lng_student_id)
  const withoutAlias = String(rawColName || '').includes('.')
    ? String(rawColName).split('.').pop()
    : rawColName;
  const cleaned = cleanSqlIdentifier(withoutAlias).toLowerCase();
  const found = schema.columns.find(
    c => c.key.toLowerCase() === cleaned || c.sql.toLowerCase() === cleaned
  );
  return found ? found.key : cleanSqlIdentifier(withoutAlias);
}

function splitSqlCommaList(listStr) {
  const items = [];
  let current = '';
  let inSingle = false;
  let inDouble = false;

  for (let i = 0; i < listStr.length; i++) {
    const ch = listStr[i];
    const prev = i > 0 ? listStr[i - 1] : '';

    if (ch === "'" && !inDouble && prev !== '\\') {
      if (inSingle && listStr[i + 1] === "'") {
        current += "'";
        i++;
        continue;
      }
      inSingle = !inSingle;
      current += ch;
    } else if (ch === '"' && !inSingle && prev !== '\\') {
      inDouble = !inDouble;
      current += ch;
    } else if (ch === ',' && !inSingle && !inDouble) {
      items.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim().length > 0) {
    items.push(current.trim());
  }
  return items;
}

function parseSqlLiteralValue(token, colType = null) {
  const trimmed = String(token || '').trim();
  if (!trimmed || /^null$/i.test(trimmed)) return null;

  if (
    (trimmed.startsWith("'") && trimmed.endsWith("'")) ||
    (trimmed.startsWith('"') && trimmed.endsWith('"'))
  ) {
    const unquoted = trimmed.slice(1, -1).replace(/''/g, "'");
    if (colType === 'INT') {
      const n = parseInt(unquoted, 10);
      return Number.isNaN(n) ? 0 : n;
    }
    if (colType === 'currency') {
      const f = parseFloat(unquoted);
      return Number.isNaN(f) ? 0 : f;
    }
    if (colType === 'boolean') {
      return unquoted.toLowerCase() === 'true' || unquoted === '1';
    }
    return unquoted;
  }

  if (/^(true|false)$/i.test(trimmed)) {
    return trimmed.toLowerCase() === 'true';
  }

  if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
    const num = Number(trimmed);
    if (colType === 'VARCHAR' || colType === 'TEXT' || colType === 'DATE' || colType === 'status') {
      return String(num);
    }
    return num;
  }

  if (/^current_date/i.test(trimmed)) {
    return new Date().toISOString().split('T')[0];
  }

  return trimmed;
}

function buildSqlMutationVariables(stateKey, schema, rawObj, existingRow = null) {
  const today = new Date().toISOString().split('T')[0];
  const actorName = state.currentUser ? state.currentUser.strEmpName : 'SQL Console Admin';
  const actorId = state.currentUser ? Number(state.currentUser.lngEmpID) : 1;

  const merged = { ...(existingRow || {}), ...rawObj };

  // Validate required NOT NULL columns before invoking Data Connect
  for (const col of schema.columns) {
    if (col.required) {
      const val = merged[col.key];
      const isMissing =
        val === undefined ||
        val === null ||
        (typeof val === 'string' && val.trim() === '') ||
        (col.type === 'INT' && Number.isNaN(Number(val)));

      if (isMissing) {
        throw new Error(
          `Missing required NOT NULL column "${col.sql}" (${col.key}) for table "${schema.sqlTable}".`
        );
      }
    }
  }

  switch (stateKey) {
    case 'tblEmpJobPosition':
      return {
        lngEmpPositionID: Number(merged.lngEmpPositionID),
        strEmpPosition: String(merged.strEmpPosition).trim()
      };

    case 'tblEmployees':
      return {
        lngEmpID: Number(merged.lngEmpID),
        strEmpLoginCode: String(merged.strEmpLoginCode).trim(),
        strEmpName: String(merged.strEmpName).trim(),
        lngEmpPositionID: Number(merged.lngEmpPositionID || 5),
        strEmpPassword: String(merged.strEmpPassword || 'pass123'),
        strAccess: String(merged.strAccess || 'TUTOR_STRICT'),
        strAssignedBlock: String(merged.strAssignedBlock || 'Grade 1 - Hope')
      };

    case 'tblStudentInformation':
      return {
        lngStudentID: Number(merged.lngStudentID),
        strTitle: String(merged.strTitle || 'Master'),
        strFirstName: String(merged.strFirstName).trim(),
        strLastName: String(merged.strLastName).trim(),
        strAddress1: String(merged.strAddress1 || 'N/A'),
        strAddress2: String(merged.strAddress2 || ''),
        strCity: String(merged.strCity || 'Manila'),
        strCounty: String(merged.strCounty || 'Metro Manila'),
        strPostCode: String(merged.strPostCode || '1000'),
        strCountry: String(merged.strCountry || 'Philippines'),
        strTelephone: String(merged.strTelephone || 'N/A'),
        strAltTelephone: String(merged.strAltTelephone || ''),
        hypEmailAddress: String(merged.hypEmailAddress || 'parent@newhope.edu.ph'),
        dtmDOB: String(merged.dtmDOB || '2018-01-01'),
        dtmEnrolled: String(merged.dtmEnrolled || today),
        dtmLastChanged: today,
        strUpdatedBy: String(merged.strUpdatedBy || actorName),
        strGradeLevel: String(merged.strGradeLevel || 'Grade 1'),
        strAssignedBlock: String(merged.strAssignedBlock || 'Grade 1 - Hope'),
        strStudentType: String(merged.strStudentType || 'New Student'),
        strEnrollmentStatus: String(merged.strEnrollmentStatus || 'For Document Verification'),
        strOfficialReceiptNo: String(merged.strOfficialReceiptNo || '')
      };

    case 'tblCourseList':
      return {
        lngCourseID: Number(merged.lngCourseID),
        strCourseDescription: String(merged.strCourseDescription).trim(),
        curCourseCost: Number(merged.curCourseCost ?? 0),
        intCourseDurationYears: Number(merged.intCourseDurationYears ?? 1),
        memNotes: String(merged.memNotes ?? '')
      };

    case 'tblLINKStudent_Course': {
      const sId = Number(merged.lngStudentID);
      const cId = Number(merged.lngCourseID);
      return {
        strLinkID: String(merged.strLinkID || `${sId}-${cId}`),
        lngStudentID: sId,
        lngCourseID: cId,
        lngAppointedTutorID: Number(merged.lngAppointedTutorID || 1),
        dteCourseStartDate: String(merged.dteCourseStartDate || today),
        ysnCourseComplete: Boolean(merged.ysnCourseComplete ?? false)
      };
    }

    case 'tblContactType':
      return {
        lngContactTypeID: Number(merged.lngContactTypeID),
        strContactType: String(merged.strContactType).trim()
      };

    case 'tblContacts':
      return {
        lngContactID: Number(merged.lngContactID),
        lngStudentID: Number(merged.lngStudentID),
        lngContactTypeID: Number(merged.lngContactTypeID || 1),
        lngEmployeeID: Number(merged.lngEmployeeID || actorId),
        dteContactDate: String(merged.dteContactDate || today),
        memContactDetails: String(merged.memContactDetails).trim()
      };

    default:
      throw new Error(`Unsupported target table: ${stateKey}`);
  }
}

// =========================================================================
// MODULE 8: pages/academics.page.js — Subject Catalog, SQL Tables, Modules & SQL Console
// =========================================================================
export const AcademicsPage = {
  _fileCache: {},
  _loadingKey: null,

  ensureSqlConsoleState() {
    if (typeof state.sqlConsoleQuery !== 'string') {
      state.sqlConsoleQuery = SQL_CONSOLE_TEMPLATES[0].sql;
    }
    if (!Array.isArray(state.sqlConsoleResults)) {
      state.sqlConsoleResults = [];
    }
    if (typeof state.sqlConsoleStatus !== 'string') {
      state.sqlConsoleStatus = '';
    }
    if (typeof state.sqlConsoleError !== 'string') {
      state.sqlConsoleError = '';
    }
  },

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
      { id: 'modules', label: '6.3 All 10 Project Files Explorer', icon: 'code-2' },
      { id: 'sql', label: '6.4 SQL Console & Query Builder', icon: 'terminal' }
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
        ${sub === 'sql' ? this.renderSqlConsole() : ''}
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
                      <span class="font-bold text-sm text-slate-800">${escapeHtml(c.strCourseDescription)}</span>
                    </div>
                    <p class="text-xs text-slate-500 mt-1">${escapeHtml(c.memNotes || 'Standard Elementary Subject')}</p>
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

  // =========================================================================
  // 6.4 SQL Console & Query Builder (Matches Exact Page UI)
  // =========================================================================
  renderSqlConsole() {
    if (!isFullAccess()) {
      return renderAccessDeniedCard('Management Exclusive', 'Only Management can execute raw SQL queries against PostgreSQL.');
    }

    this.ensureSqlConsoleState();
    const results = state.sqlConsoleResults || [];
    const resultCols = results.length > 0 ? Object.keys(results[0]) : [];

    return `
      <div class="space-y-6">
        <!-- Header Card -->
        <div class="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 class="text-lg font-extrabold text-[#054A91]">PostgreSQL SQL Console & Query Builder (Firebase SQL Connect)</h2>
            <p class="text-xs text-slate-500 mt-1">
              Execute <code class="bg-slate-100 px-1.5 py-0.5 rounded text-[#054A91]">SELECT</code>, <code class="bg-slate-100 px-1.5 py-0.5 rounded text-[#054A91]">JOIN</code>, <code class="bg-slate-100 px-1.5 py-0.5 rounded text-[#054A91]">INSERT INTO</code>, <code class="bg-slate-100 px-1.5 py-0.5 rounded text-[#054A91]">UPDATE</code>, and <code class="bg-slate-100 px-1.5 py-0.5 rounded text-[#054A91]">DELETE FROM</code> statements on <code class="bg-slate-100 px-1.5 py-0.5 rounded text-[#054A91]">${connectorConfig.service}</code>
            </p>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <button
              onclick="AcademicsPage.clearSqlConsole()"
              class="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 text-xs font-semibold cursor-pointer"
            >
              Clear
            </button>
            <button
              onclick="AcademicsPage.executeSqlConsole()"
              class="px-5 py-2.5 rounded-xl bg-[#054A91] hover:bg-[#043b75] text-white text-xs font-bold shadow-sm flex items-center gap-2 cursor-pointer"
            >
              <i data-lucide="play" class="w-4 h-4"></i>
              <span>Run SQL Query</span>
            </button>
          </div>
        </div>

        <!-- Dark SQL Terminal Card (Matches 6.3 Code Container) -->
        <div class="bg-slate-900 text-slate-100 p-6 rounded-3xl shadow-lg space-y-4">
          <div class="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-4">
            <span class="text-[11px] font-mono text-[#41C37E] font-bold mr-1">SQL Templates:</span>
            ${SQL_CONSOLE_TEMPLATES.map((tpl, idx) => `
              <button
                onclick="AcademicsPage.loadSqlTemplate(${idx})"
                class="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-[#054A91] text-slate-200 hover:text-white text-xs font-semibold transition cursor-pointer"
              >
                ${escapeHtml(tpl.label)}
              </button>
            `).join('')}
          </div>

          <textarea
            id="sql-console-textarea"
            rows="6"
            oninput="AcademicsPage.updateSqlDraft(this.value)"
            onkeydown="if((event.ctrlKey || event.metaKey) && event.key === 'Enter'){ event.preventDefault(); AcademicsPage.executeSqlConsole(); }"
            placeholder="Write PostgreSQL statement here (e.g., SELECT * FROM course_list;)"
            class="w-full p-4 rounded-2xl bg-slate-950/80 text-emerald-200 font-mono text-xs leading-relaxed border border-slate-800 focus:outline-none focus:border-[#2A9D8F]"
          >${escapeHtml(state.sqlConsoleQuery)}</textarea>

          ${state.sqlConsoleError ? `
            <div class="p-3.5 rounded-2xl bg-rose-950/80 border border-rose-700/70 text-rose-200 text-xs font-medium flex items-start gap-2">
              <i data-lucide="alert-circle" class="w-4 h-4 shrink-0 mt-0.5 text-rose-400"></i>
              <span>${escapeHtml(state.sqlConsoleError)}</span>
            </div>
          ` : ''}

          ${state.sqlConsoleStatus && !state.sqlConsoleError ? `
            <div class="p-3.5 rounded-2xl bg-emerald-950/70 border border-emerald-700/60 text-emerald-200 text-xs font-medium flex items-center gap-2">
              <i data-lucide="check-circle-2" class="w-4 h-4 shrink-0 text-[#41C37E]"></i>
              <span>${escapeHtml(state.sqlConsoleStatus)}</span>
            </div>
          ` : ''}
        </div>

        <!-- Query Results Table (Matches 6.2 Table Card) -->
        <div class="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
          <div class="p-5 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50/70">
            <div class="flex items-center gap-2">
              <i data-lucide="table" class="w-4 h-4 text-[#054A91]"></i>
              <h3 class="font-mono text-sm font-extrabold text-[#054A91]">SQL Query Output</h3>
            </div>
            <span class="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[#1E847F] text-xs font-bold self-start sm:self-auto">
              ${results.length} row(s)
            </span>
          </div>

          <div class="overflow-x-auto max-h-[28rem]">
            <table class="w-full text-left border-collapse text-xs">
              ${results.length === 0 ? `
                <tbody>
                  <tr>
                    <td class="py-12 px-4 text-center text-slate-400 text-xs">
                      Click <strong class="text-slate-600">Run SQL Query</strong> above (or press <code class="bg-slate-100 px-1.5 py-0.5 rounded font-mono text-slate-600">Ctrl+Enter</code>) to execute your SQL statement.
                    </td>
                  </tr>
                </tbody>
              ` : `
                <thead class="sticky top-0 z-10 bg-slate-100 border-b border-slate-200 text-slate-600">
                  <tr>
                    ${resultCols.map(col => `
                      <th class="py-3 px-4 font-mono font-bold whitespace-nowrap">${escapeHtml(col)}</th>
                    `).join('')}
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  ${results.map(row => `
                    <tr class="hover:bg-blue-50/40 transition">
                      ${resultCols.map(col => {
                        const val = row[col];
                        return `
                          <td class="py-3 px-4 whitespace-nowrap text-slate-700">
                            ${val !== null && val !== undefined && val !== '' ? escapeHtml(String(val)) : '<span class="text-slate-300">—</span>'}
                          </td>
                        `;
                      }).join('')}
                    </tr>
                  `).join('')}
                </tbody>
              `}
            </table>
          </div>
        </div>
      </div>
    `;
  },

  loadSqlTemplate(idx) {
    this.ensureSqlConsoleState();
    const tpl = SQL_CONSOLE_TEMPLATES[idx];
    if (!tpl) return;
    state.sqlConsoleQuery = tpl.sql;
    state.sqlConsoleError = '';
    state.sqlConsoleStatus = `Loaded template: ${tpl.label}`;
    renderApp();
  },

  updateSqlDraft(val) {
    state.sqlConsoleQuery = val;
  },

  clearSqlConsole() {
    state.sqlConsoleQuery = '';
    state.sqlConsoleResults = [];
    state.sqlConsoleError = '';
    state.sqlConsoleStatus = '';
    renderApp();
  },

  async executeSqlConsole() {
    if (!isFullAccess()) return;
    this.ensureSqlConsoleState();
    const rawSql = String(state.sqlConsoleQuery || '').trim().replace(/;+\s*$/, '');
    state.sqlConsoleError = '';
    state.sqlConsoleStatus = '';

    if (!rawSql) {
      state.sqlConsoleError = 'Please enter a SQL statement (SELECT, INSERT INTO, UPDATE, or DELETE FROM).';
      renderApp();
      return;
    }

    try {
      // 1. SELECT (including optional LEFT/INNER JOIN across relational tables)
      if (/^select\b/i.test(rawSql)) {
        const fromMatch = rawSql.match(/\bfrom\s+([`"\[\]a-zA-Z0-9_]+)(?:\s+(?:as\s+)?([a-zA-Z0-9_]+))?/i);
        if (!fromMatch) {
          throw new Error('Invalid SELECT syntax: missing FROM <table_name> clause.');
        }

        const baseResolved = resolveSqlTable(fromMatch[1]);
        if (!baseResolved) {
          throw new Error(
            `Unknown table "${cleanSqlIdentifier(fromMatch[1])}". Valid PostgreSQL tables: ${Object.values(POSTGRES_TABLE_SCHEMAS).map(s => s.sqlTable).join(', ')}`
          );
        }

        const baseAlias = (fromMatch[2] && !/^(where|order|limit|left|inner|join)$/i.test(fromMatch[2]))
          ? fromMatch[2].toLowerCase()
          : baseResolved.schema.sqlTable.toLowerCase();

        // Parse optional JOIN clauses
        const joinRegex = /\b(?:left|inner)?\s*join\s+([`"\[\]a-zA-Z0-9_]+)(?:\s+(?:as\s+)?([a-zA-Z0-9_]+))?\s+on\s+([a-zA-Z0-9_.`"\[\]]+)\s*=\s*([a-zA-Z0-9_.`"\[\]]+)/gi;
        const joins = [];
        let jMatch;
        while ((jMatch = joinRegex.exec(rawSql)) !== null) {
          const joinedTable = resolveSqlTable(jMatch[1]);
          if (!joinedTable) {
            throw new Error(`Unknown joined table "${cleanSqlIdentifier(jMatch[1])}".`);
          }
          const alias = (jMatch[2] && jMatch[2].toLowerCase() !== 'on')
            ? jMatch[2].toLowerCase()
            : joinedTable.schema.sqlTable.toLowerCase();
          joins.push({
            stateKey: joinedTable.stateKey,
            schema: joinedTable.schema,
            alias,
            leftExpr: jMatch[3],
            rightExpr: jMatch[4]
          });
        }

        // Build combined rows with alias prefixes
        let combinedRows = (state.db[baseResolved.stateKey] || []).map(r => {
          const entry = { _base: r, [baseAlias]: r };
          return entry;
        });

        for (const j of joins) {
          const nextCombined = [];
          const jRows = state.db[j.stateKey] || [];

          for (const current of combinedRows) {
            const getSideVal = (expr, candidateRow) => {
              const parts = expr.split('.');
              if (parts.length === 2) {
                const tblAlias = cleanSqlIdentifier(parts[0]).toLowerCase();
                const colRaw = parts[1];
                if (tblAlias === j.alias) {
                  return candidateRow[resolveSqlColumnKey(j.schema, colRaw)];
                }
                const sourceObj = current[tblAlias] || current._base;
                const sourceSchema = tblAlias === baseAlias
                  ? baseResolved.schema
                  : (joins.find(x => x.alias === tblAlias)?.schema || baseResolved.schema);
                return sourceObj ? sourceObj[resolveSqlColumnKey(sourceSchema, colRaw)] : undefined;
              }
              return current._base[resolveSqlColumnKey(baseResolved.schema, expr)];
            };

            const matched = jRows.filter(jr => {
              const v1 = getSideVal(j.leftExpr, jr);
              const v2 = getSideVal(j.rightExpr, jr);
              return v1 !== undefined && v2 !== undefined && String(v1) === String(v2);
            });

            if (matched.length > 0) {
              matched.forEach(mr => {
                nextCombined.push({ ...current, [j.alias]: mr });
              });
            } else {
              nextCombined.push({ ...current, [j.alias]: {} });
            }
          }
          combinedRows = nextCombined;
        }

        // Helper to resolve any column expression across base & joined aliases
        const readCombinedField = (combo, expr) => {
          const parts = expr.trim().split('.');
          if (parts.length === 2) {
            const alias = cleanSqlIdentifier(parts[0]).toLowerCase();
            const colRaw = parts[1];
            const targetSchema = alias === baseAlias
              ? baseResolved.schema
              : (joins.find(x => x.alias === alias)?.schema || baseResolved.schema);
            const targetObj = combo[alias] || {};
            return targetObj[resolveSqlColumnKey(targetSchema, colRaw)];
          }
          const baseKey = resolveSqlColumnKey(baseResolved.schema, expr);
          if (combo._base && combo._base[baseKey] !== undefined) return combo._base[baseKey];
          for (const j of joins) {
            const jKey = resolveSqlColumnKey(j.schema, expr);
            if (combo[j.alias] && combo[j.alias][jKey] !== undefined) return combo[j.alias][jKey];
          }
          return undefined;
        };

        // Optional WHERE filter
        const whereMatch = rawSql.match(/\bwhere\s+(.+?)(?:\border\s+by\b|\blimit\b|$)/i);
        if (whereMatch) {
          const cond = whereMatch[1].trim();
          const eqMatch = cond.match(/^([`"\[\]a-zA-Z0-9_.]+)\s*(=|!=|<>|like)\s*(.+)$/i);
          if (eqMatch) {
            const op = eqMatch[2].toLowerCase();
            const targetVal = parseSqlLiteralValue(eqMatch[3]);
            combinedRows = combinedRows.filter(combo => {
              const cell = readCombinedField(combo, eqMatch[1]);
              if (op === '=') return String(cell).toLowerCase() === String(targetVal).toLowerCase();
              if (op === '!=' || op === '<>') return String(cell).toLowerCase() !== String(targetVal).toLowerCase();
              if (op === 'like') {
                const pattern = String(targetVal).replace(/%/g, '').toLowerCase();
                return String(cell || '').toLowerCase().includes(pattern);
              }
              return true;
            });
          }
        }

        // Optional ORDER BY
        const orderMatch = rawSql.match(/\border\s+by\s+([`"\[\]a-zA-Z0-9_.]+)(?:\s+(asc|desc))?/i);
        if (orderMatch) {
          const expr = orderMatch[1];
          const desc = (orderMatch[2] || '').toLowerCase() === 'desc';
          combinedRows.sort((a, b) => {
            const vA = readCombinedField(a, expr);
            const vB = readCombinedField(b, expr);
            const cmp = typeof vA === 'number' && typeof vB === 'number'
              ? vA - vB
              : String(vA ?? '').localeCompare(String(vB ?? ''));
            return desc ? -cmp : cmp;
          });
        }

        // Optional LIMIT
        const limitMatch = rawSql.match(/\blimit\s+(\d+)/i);
        if (limitMatch) {
          combinedRows = combinedRows.slice(0, parseInt(limitMatch[1], 10));
        }

        // Column projection
        const selectClause = rawSql.replace(/^select\s+/i, '').split(/\bfrom\b/i)[0].trim();
        if (selectClause !== '*') {
          if (/count\s*\(\s*\*\s*\)/i.test(selectClause)) {
            state.sqlConsoleResults = [{ total_count: combinedRows.length }];
          } else {
            const cols = splitSqlCommaList(selectClause).map(c => {
              const aliasParts = c.split(/\s+as\s+/i);
              const colExpr = aliasParts[0].trim();
              const customAlias = aliasParts[1] ? cleanSqlIdentifier(aliasParts[1]) : null;
              const fallbackLabel = cleanSqlIdentifier(colExpr.includes('.') ? colExpr.split('.').pop() : colExpr);
              return { expr: colExpr, label: customAlias || fallbackLabel };
            });

            state.sqlConsoleResults = combinedRows.map(combo => {
              const out = {};
              cols.forEach(c => {
                const val = readCombinedField(combo, c.expr);
                out[c.label] = val !== undefined ? val : null;
              });
              return out;
            });
          }
        } else {
          state.sqlConsoleResults = combinedRows.map(combo => {
            const mapped = {};
            baseResolved.schema.columns.forEach(c => {
              mapped[c.sql] = combo._base[c.key] !== undefined ? combo._base[c.key] : null;
            });
            return mapped;
          });
        }

        state.sqlConsoleStatus = `SELECT executed on "${baseResolved.schema.sqlTable}" — ${state.sqlConsoleResults.length} row(s) returned.`;
        renderApp();
        return;
      }

      // 2. INSERT INTO (Supports explicit columns AND positional VALUES)
      if (/^insert\s+into\b/i.test(rawSql)) {
        const insertMatch = rawSql.match(
          /^insert\s+into\s+([`"\[\]a-zA-Z0-9_]+)\s*(?:\(([^)]+)\))?\s*values\s*(.+)$/i
        );
        if (!insertMatch) {
          throw new Error('Invalid INSERT syntax. Expected: INSERT INTO table_name (col1, col2) VALUES (val1, val2);');
        }

        const resolved = resolveSqlTable(insertMatch[1]);
        if (!resolved) {
          throw new Error(`Unknown target table "${cleanSqlIdentifier(insertMatch[1])}".`);
        }

        const { stateKey, schema } = resolved;
        const explicitCols = insertMatch[2]
          ? splitSqlCommaList(insertMatch[2]).map(c => resolveSqlColumnKey(schema, c))
          : schema.columns.map(c => c.key);

        const valuesSection = insertMatch[3].replace(/\s+on\s+conflict[\s\S]*$/i, '').trim();
        const tupleMatches = [...valuesSection.matchAll(/\(([^()]+)\)/g)];
        if (tupleMatches.length === 0) {
          throw new Error('Could not parse VALUES (...) tuple in INSERT statement.');
        }

        let insertedCount = 0;
        for (const tuple of tupleMatches) {
          const rawVals = splitSqlCommaList(tuple[1]);
          if (rawVals.length !== explicitCols.length) {
            throw new Error(
              `Column/value count mismatch: ${explicitCols.length} column(s) specified, but ${rawVals.length} value(s) provided.`
            );
          }

          const rowObj = {};
          explicitCols.forEach((colKey, idx) => {
            const colDef = schema.columns.find(c => c.key === colKey);
            rowObj[colKey] = parseSqlLiteralValue(rawVals[idx], colDef ? colDef.type : null);
          });

          const payload = buildSqlMutationVariables(stateKey, schema, rowObj, null);
          await runSqlMutation(schema.mutation, payload);
          insertedCount++;
        }

        await syncAllSqlTables();
        state.sqlConsoleResults = (state.db[stateKey] || []).map(r => {
          const mapped = {};
          schema.columns.forEach(c => { mapped[c.sql] = r[c.key] ?? null; });
          return mapped;
        });
        state.sqlConsoleStatus = `INSERT committed to PostgreSQL "${schema.sqlTable}" (${insertedCount} row(s) upserted).`;
        showToast(`Inserted ${insertedCount} row(s) into ${schema.sqlTable}.`, 'success');
        renderApp();
        return;
      }

      // 3. UPDATE
      if (/^update\b/i.test(rawSql)) {
        const updateMatch = rawSql.match(
          /^update\s+([`"\[\]a-zA-Z0-9_]+)\s+set\s+(.+?)\s+where\s+(.+)$/i
        );
        if (!updateMatch) {
          throw new Error('Invalid UPDATE syntax. Expected: UPDATE table_name SET col1 = val1 WHERE pk_col = val;');
        }

        const resolved = resolveSqlTable(updateMatch[1]);
        if (!resolved) {
          throw new Error(`Unknown target table "${cleanSqlIdentifier(updateMatch[1])}".`);
        }

        const { stateKey, schema } = resolved;
        const assignments = splitSqlCommaList(updateMatch[2]);
        const updates = {};

        for (const assign of assignments) {
          const eqIdx = assign.indexOf('=');
          if (eqIdx === -1) throw new Error(`Invalid SET assignment: "${assign}"`);
          const colKey = resolveSqlColumnKey(schema, assign.slice(0, eqIdx));
          const colDef = schema.columns.find(c => c.key === colKey);
          updates[colKey] = parseSqlLiteralValue(assign.slice(eqIdx + 1), colDef ? colDef.type : null);
        }

        const whereParts = updateMatch[3].trim().match(/^([`"\[\]a-zA-Z0-9_]+)\s*=\s*(.+)$/);
        if (!whereParts) {
          throw new Error('UPDATE WHERE clause must filter by equality (e.g., WHERE lng_course_id = 101).');
        }

        const whereCol = resolveSqlColumnKey(schema, whereParts[1]);
        const whereVal = parseSqlLiteralValue(whereParts[2]);
        const matchingRows = (state.db[stateKey] || []).filter(
          r => String(r[whereCol]).toLowerCase() === String(whereVal).toLowerCase()
        );

        if (matchingRows.length === 0) {
          throw new Error(`No existing row matched WHERE ${whereParts[1].trim()} = ${whereParts[2].trim()}.`);
        }

        for (const existing of matchingRows) {
          const payload = buildSqlMutationVariables(stateKey, schema, updates, existing);
          await runSqlMutation(schema.mutation, payload);
        }

        await syncAllSqlTables();
        state.sqlConsoleResults = (state.db[stateKey] || []).map(r => {
          const mapped = {};
          schema.columns.forEach(c => { mapped[c.sql] = r[c.key] ?? null; });
          return mapped;
        });
        state.sqlConsoleStatus = `UPDATE committed on PostgreSQL "${schema.sqlTable}" (${matchingRows.length} row(s) updated).`;
        showToast(`Updated ${matchingRows.length} row(s) in ${schema.sqlTable}.`, 'success');
        renderApp();
        return;
      }

      // 4. DELETE FROM
      if (/^delete\s+from\b/i.test(rawSql)) {
        const deleteMatch = rawSql.match(
          /^delete\s+from\s+([`"\[\]a-zA-Z0-9_]+)\s+where\s+(.+)$/i
        );
        if (!deleteMatch) {
          throw new Error('Invalid DELETE syntax. Expected: DELETE FROM table_name WHERE pk_col = val;');
        }

        const resolved = resolveSqlTable(deleteMatch[1]);
        if (!resolved) {
          throw new Error(`Unknown target table "${cleanSqlIdentifier(deleteMatch[1])}".`);
        }

        const { stateKey, schema } = resolved;
        const whereParts = deleteMatch[2].trim().match(/^([`"\[\]a-zA-Z0-9_]+)\s*=\s*(.+)$/);
        if (!whereParts) {
          throw new Error('DELETE WHERE clause must specify equality (e.g., WHERE lng_course_id = 101).');
        }

        const whereCol = resolveSqlColumnKey(schema, whereParts[1]);
        const whereVal = parseSqlLiteralValue(whereParts[2]);
        const targets = (state.db[stateKey] || []).filter(
          r => String(r[whereCol]).toLowerCase() === String(whereVal).toLowerCase()
        );

        if (targets.length === 0) {
          throw new Error(`No row found matching WHERE ${whereParts[1].trim()} = ${whereParts[2].trim()}.`);
        }

        for (const row of targets) {
          if (stateKey === 'tblEmployees' && Number(row.lngEmpID) === ROOT_MANAGEMENT_ID) {
            throw new Error('Root Management account (EMP-001) is protected and cannot be deleted.');
          }
          await runSqlMutation(schema.deleteMutation, { [schema.pk]: row[schema.pk] });
        }

        await syncAllSqlTables();
        state.sqlConsoleResults = (state.db[stateKey] || []).map(r => {
          const mapped = {};
          schema.columns.forEach(c => { mapped[c.sql] = r[c.key] ?? null; });
          return mapped;
        });
        state.sqlConsoleStatus = `DELETE committed on PostgreSQL "${schema.sqlTable}" (${targets.length} row(s) removed).`;
        showToast(`Deleted ${targets.length} row(s) from ${schema.sqlTable}.`, 'info');
        renderApp();
        return;
      }

      throw new Error('Unsupported SQL command. Use SELECT, INSERT INTO, UPDATE, or DELETE FROM.');
    } catch (err) {
      state.sqlConsoleError = err.message || 'SQL execution failed.';
      showToast(state.sqlConsoleError, 'error');
      renderApp();
    }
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
