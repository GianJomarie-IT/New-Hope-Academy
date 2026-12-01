import {
  state,
  GRADE_LEVELS,
  isCashier,
  canAccessPage,
  getStudentById,
  getEmployeeById,
  getContactTypeName
} from '../core/app-core.js';

// =========================================================================
// MODULE 3: pages/dashboard.page.js — Executive Home & Analytics Dashboard
// =========================================================================
export const DashboardPage = {
  render() {
    const students = state.db.tblStudentInformation;
    const courses = state.db.tblCourseList;
    const employees = state.db.tblEmployees;
    const contacts = [...state.db.tblContacts].sort((a, b) => Number(b.lngContactID) - Number(a.lngContactID));

    const enrolledCount = students.filter(s => s.strEnrollmentStatus === 'Officially Enrolled').length;
    const pendingCount = students.filter(s => s.strEnrollmentStatus !== 'Officially Enrolled').length;
    const totalCapacity = 360; // 12 sections * 30 pupils

    const gradeBreakdown = GRADE_LEVELS.map(grade => {
      const count = students.filter(s => s.strGradeLevel === grade).length;
      const pct = Math.min(100, Math.round((count / 60) * 100));
      return { grade, count, pct };
    });

    const quickCards = [
      {
        page: 'registration',
        sub: isCashier() ? 'pipeline' : 'new',
        title: isCashier() ? 'Cashier OR Clearance' : 'New & Old Enrollment',
        desc: isCashier() ? 'Issue official receipts & clear verified pupils' : 'Register pupils, verify documents & appoint tutors',
        icon: 'user-plus',
        accent: 'from-[#054A91] to-[#1BA1E2]'
      },
      {
        page: 'students',
        sub: 'blocks',
        title: '12-Block Student Roster',
        desc: 'Manage students across all 12 elementary sections',
        icon: 'users',
        accent: 'from-[#2A9D8F] to-[#41C37E]'
      },
      {
        page: 'staff',
        sub: 'directory',
        title: 'Staff & Role Access',
        desc: 'Provision staff accounts & assign homeroom blocks',
        icon: 'shield-check',
        accent: 'from-[#1E847F] to-[#054A91]'
      },
      {
        page: 'tutor',
        sub: 'roster',
        title: 'Tutor Homeroom Portal',
        desc: 'Section-isolated class list & parent consultations',
        icon: 'book-open-check',
        accent: 'from-[#F59E0B] to-[#F7A823]'
      }
    ].filter(c => canAccessPage(c.page));

    return `
      <div class="space-y-6 fade-in">
        <!-- Hero Welcome Card -->
        <div class="bg-gradient-to-r from-[#054A91] via-[#0759AE] to-[#1E847F] rounded-3xl p-6 sm:p-8 text-white shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold mb-3">
              <span class="w-2 h-2 rounded-full bg-[#F7A823]"></span>
              Welcome back, ${state.currentUser.strEmpName}
            </div>
            <h2 class="text-2xl sm:text-3xl font-extrabold tracking-tight">New Hope Academy Command Center</h2>
            <p class="text-xs sm:text-sm text-blue-100 mt-1.5 max-w-2xl">
              Real-time relational school operations connecting Student Information, Subject Appointments, Financial Clearances, and Faculty Block Assignments.
            </p>
          </div>
          <div class="bg-white/10 backdrop-blur-xs border border-white/20 rounded-2xl p-4 shrink-0 text-right">
            <div class="text-[11px] uppercase tracking-wider text-blue-200 font-semibold">Institutional Capacity</div>
            <div class="text-2xl sm:text-3xl font-extrabold text-[#F7A823] mt-0.5">${students.length} <span class="text-sm font-medium text-white">/ ${totalCapacity}</span></div>
            <div class="text-[11px] text-blue-100 mt-0.5">Across 12 Elementary Sections</div>
          </div>
        </div>

        <!-- KPI Metrics Grid -->
        <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold text-slate-500">Officially Enrolled</span>
              <div class="w-9 h-9 rounded-xl bg-emerald-50 text-[#2A9D8F] flex items-center justify-center">
                <i data-lucide="graduation-cap" class="w-5 h-5"></i>
              </div>
            </div>
            <div class="text-2xl font-extrabold text-slate-800 mt-3">${enrolledCount}</div>
            <div class="text-[11px] text-[#2A9D8F] font-medium mt-1">Cleared with Official Receipt</div>
          </div>

          <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold text-slate-500">Pending Admissions</span>
              <div class="w-9 h-9 rounded-xl bg-amber-50 text-[#F59E0B] flex items-center justify-center">
                <i data-lucide="clock" class="w-5 h-5"></i>
              </div>
            </div>
            <div class="text-2xl font-extrabold text-slate-800 mt-3">${pendingCount}</div>
            <div class="text-[11px] text-amber-600 font-medium mt-1">Awaiting Docs or Cashier OR</div>
          </div>

          <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold text-slate-500">Active Subjects</span>
              <div class="w-9 h-9 rounded-xl bg-blue-50 text-[#054A91] flex items-center justify-center">
                <i data-lucide="book-open" class="w-5 h-5"></i>
              </div>
            </div>
            <div class="text-2xl font-extrabold text-slate-800 mt-3">${courses.length}</div>
            <div class="text-[11px] text-slate-500 font-medium mt-1">Listed in tblCourseList</div>
          </div>

          <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold text-slate-500">Staff & Faculty</span>
              <div class="w-9 h-9 rounded-xl bg-teal-50 text-[#1E847F] flex items-center justify-center">
                <i data-lucide="briefcase" class="w-5 h-5"></i>
              </div>
            </div>
            <div class="text-2xl font-extrabold text-slate-800 mt-3">${employees.length}</div>
            <div class="text-[11px] text-slate-500 font-medium mt-1">Active in tblEmployees</div>
          </div>
        </div>

        <!-- Quick Navigation Hub -->
        ${quickCards.length > 0 ? `
          <div>
            <h3 class="text-sm font-bold text-slate-700 uppercase tracking-wider mb-3">Quick Workspace Navigation</h3>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              ${quickCards.map(card => `
                <button
                  onclick="AppRouter.setSubPage('${card.page}', '${card.sub}')"
                  class="bg-white p-5 rounded-2xl border border-slate-200 hover:border-[#054A91] shadow-xs hover:shadow-md transition text-left group cursor-pointer"
                >
                  <div class="w-10 h-10 rounded-xl bg-gradient-to-br ${card.accent} text-white flex items-center justify-center mb-3 group-hover:scale-105 transition">
                    <i data-lucide="${card.icon}" class="w-5 h-5"></i>
                  </div>
                  <div class="font-bold text-sm text-slate-800 group-hover:text-[#054A91]">${card.title}</div>
                  <p class="text-xs text-slate-500 mt-1 leading-relaxed">${card.desc}</p>
                </button>
              `).join('')}
            </div>
          </div>
        ` : ''}

        <!-- Grade Level Distribution & Recent Contact Logs -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <!-- Grade 1 to Grade 6 Enrollment Bars -->
          <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
            <div class="flex items-center justify-between mb-4">
              <div>
                <h3 class="font-bold text-base text-[#054A91]">Enrollment by Grade Level</h3>
                <p class="text-xs text-slate-500">2 sections per grade level (60 pupil target per grade)</p>
              </div>
              <span class="text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600">Grades 1–6</span>
            </div>
            <div class="space-y-3.5">
              ${gradeBreakdown.map(g => `
                <div>
                  <div class="flex justify-between text-xs font-semibold mb-1">
                    <span class="text-slate-700">${g.grade}</span>
                    <span class="text-slate-500">${g.count} / 60 pupils (${g.pct}%)</span>
                  </div>
                  <div class="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div class="h-full bg-gradient-to-r from-[#054A91] to-[#41C37E] rounded-full transition-all duration-300" style="width: ${g.pct}%"></div>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>

          <!-- Recent Relational Activity Feed (tblContacts JOIN Student, Type, Employee) -->
          <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col">
            <div class="flex items-center justify-between mb-4">
              <div>
                <h3 class="font-bold text-base text-[#054A91]">Recent Administrative & Contact Logs</h3>
                <p class="text-xs text-slate-500">Live feed from tblContacts joined with Student & Staff tables</p>
              </div>
              <span class="text-xs font-bold px-2.5 py-1 rounded-lg bg-blue-50 text-[#054A91]">${contacts.length} Logs</span>
            </div>
            <div class="space-y-3 flex-1 overflow-y-auto max-h-72 pr-1">
              ${contacts.length === 0 ? `
                <div class="text-center py-10 text-slate-400 text-xs">
                  <i data-lucide="inbox" class="w-8 h-8 mx-auto mb-2 opacity-50"></i>
                  No administrative or parent contact logs recorded yet.
                </div>
              ` : contacts.slice(0, 8).map(c => {
                const stu = getStudentById(c.lngStudentID);
                const emp = getEmployeeById(c.lngEmployeeID);
                const stuName = stu ? `${stu.strFirstName} ${stu.strLastName}` : `Student #${c.lngStudentID}`;
                const empName = emp ? emp.strEmpName : `Staff #${c.lngEmployeeID}`;
                return `
                  <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 text-xs">
                    <div class="flex items-center justify-between gap-2">
                      <span class="font-bold text-[#054A91]">${stuName}</span>
                      <span class="text-[10px] text-slate-400">${c.dteContactDate || ''}</span>
                    </div>
                    <div class="mt-1 inline-block px-2 py-0.5 rounded-md bg-[#2A9D8F]/15 text-[#1E847F] font-semibold text-[10px]">
                      ${getContactTypeName(c.lngContactTypeID)}
                    </div>
                    <p class="text-slate-600 mt-1.5 leading-relaxed">${c.memContactDetails || ''}</p>
                    <div class="text-[10px] text-slate-400 mt-1">Logged by: ${empName}</div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      </div>
    `;
  }
};