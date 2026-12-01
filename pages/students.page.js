import { setDoc, updateDoc, deleteDoc } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";
import {
  state,
  SCHOOL_BLOCKS,
  getTableDoc,
  todayISO,
  canAccessPage,
  renderAccessDeniedCard,
  getStudentById,
  getCourseById,
  getEmployeeById,
  showToast,
  renderApp
} from '../core/app-core.js';

// =========================================================================
// MODULE 5: pages/students.page.js — 12-Block Student Roster (Registrar/Admin)
// =========================================================================
export const StudentsPage = {
  render() {
    if (!canAccessPage('students')) {
      return renderAccessDeniedCard(
        'Registrar & Management Exclusive Area',
        'The complete 12-Block Student Directory is restricted strictly to School Registrars and Management.'
      );
    }

    const sub = state.subPages.students;
    return `
      <div class="space-y-6 fade-in">
        <div class="bg-white p-2 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap gap-2">
          <button
            onclick="AppRouter.setSubPage('students', 'blocks')"
            class="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition cursor-pointer ${
              sub === 'blocks' ? 'bg-[#054A91] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
            }"
          >
            <i data-lucide="layout-grid" class="w-4 h-4"></i>
            <span>3.1 12-Block Student Directory</span>
          </button>
          ${state.selectedStudentId ? `
            <button
              onclick="AppRouter.setSubPage('students', 'detail')"
              class="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition cursor-pointer ${
                sub === 'detail' ? 'bg-[#054A91] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
              }"
            >
              <i data-lucide="file-text" class="w-4 h-4"></i>
              <span>3.2 Pupil Record & Subject Assignments (STU-${state.selectedStudentId})</span>
            </button>
          ` : ''}
        </div>

        ${sub === 'detail' && state.selectedStudentId ? this.renderStudentDetail(state.selectedStudentId) : this.renderBlocksDirectory()}
      </div>
    `;
  },

  renderBlocksDirectory() {
    const allStudents = state.db.tblStudentInformation;
    const filtered = allStudents.filter(s => {
      const matchBlock = state.selectedBlockFilter === 'ALL' || s.strAssignedBlock === state.selectedBlockFilter;
      const matchType = state.selectedStudentTypeFilter === 'ALL' || (s.strStudentType || 'New Student') === state.selectedStudentTypeFilter;
      const q = state.studentSearch.trim().toLowerCase();
      const matchSearch = !q ||
        `${s.strFirstName} ${s.strLastName}`.toLowerCase().includes(q) ||
        `stu-${s.lngStudentID}`.includes(q) ||
        (s.strAssignedBlock || '').toLowerCase().includes(q);
      return matchBlock && matchType && matchSearch;
    });

    return `
      <div class="space-y-6">
        <!-- 12 Section Block Selector Cards -->
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          ${SCHOOL_BLOCKS.map(b => {
            const count = allStudents.filter(s => s.strAssignedBlock === b.block).length;
            const isSelected = state.selectedBlockFilter === b.block;
            return `
              <button
                onclick="StudentsPage.setBlockFilter('${isSelected ? 'ALL' : b.block}')"
                class="p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                  isSelected
                    ? 'bg-[#054A91] text-white border-[#054A91] shadow-md'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-[#1BA1E2]'
                }"
              >
                <div class="text-[10px] font-bold uppercase tracking-wider ${isSelected ? 'text-blue-200' : 'text-[#2A9D8F]'}">${b.grade}</div>
                <div class="font-extrabold text-sm mt-0.5 truncate">${b.section}</div>
                <div class="text-[11px] mt-1.5 ${isSelected ? 'text-blue-100' : 'text-slate-500'}">${count} / ${b.capacity} pupils</div>
              </button>
            `;
          }).join('')}
        </div>

        <!-- Filter & Search Controls -->
        <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div class="flex flex-wrap items-center gap-2">
            <select
              onchange="StudentsPage.setBlockFilter(this.value)"
              class="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
            >
              <option value="ALL" ${state.selectedBlockFilter === 'ALL' ? 'selected' : ''}>All 12 Blocks / Sections</option>
              ${SCHOOL_BLOCKS.map(b => `<option value="${b.block}" ${state.selectedBlockFilter === b.block ? 'selected' : ''}>${b.block}</option>`).join('')}
            </select>

            <select
              onchange="StudentsPage.setTypeFilter(this.value)"
              class="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
            >
              <option value="ALL" ${state.selectedStudentTypeFilter === 'ALL' ? 'selected' : ''}>All Student Types (New & Old)</option>
              <option value="New Student" ${state.selectedStudentTypeFilter === 'New Student' ? 'selected' : ''}>New Students Only</option>
              <option value="Old Student" ${state.selectedStudentTypeFilter === 'Old Student' ? 'selected' : ''}>Old / Returning Students Only</option>
            </select>
          </div>

          <div class="relative w-full md:w-72">
            <i data-lucide="search" class="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5"></i>
            <input
              type="text"
              value="${state.studentSearch}"
              oninput="StudentsPage.setSearch(this.value)"
              placeholder="Search name or STU-ID..."
              class="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-300 text-xs"
            />
          </div>
        </div>

        <!-- Roster Table -->
        <div class="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
          ${filtered.length === 0 ? `
            <div class="text-center py-14 text-slate-400 text-sm">
              No student records match the current block or filter selection.
            </div>
          ` : `
            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr class="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500 bg-slate-50">
                    <th class="py-3.5 px-4">ID</th>
                    <th class="py-3.5 px-4">Full Name</th>
                    <th class="py-3.5 px-4">Block / Section</th>
                    <th class="py-3.5 px-4">Category</th>
                    <th class="py-3.5 px-4">Enrollment Status</th>
                    <th class="py-3.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  ${filtered.map(s => `
                    <tr class="hover:bg-slate-50">
                      <td class="py-3.5 px-4 font-mono text-xs font-bold text-slate-600">STU-${s.lngStudentID}</td>
                      <td class="py-3.5 px-4 font-bold text-slate-800">${s.strFirstName} ${s.strLastName}</td>
                      <td class="py-3.5 px-4 font-semibold text-[#054A91]">${s.strAssignedBlock}</td>
                      <td class="py-3.5 px-4">
                        <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          s.strStudentType === 'Old Student' ? 'bg-purple-100 text-purple-700' : 'bg-sky-100 text-sky-700'
                        }">
                          ${s.strStudentType || 'New Student'}
                        </span>
                      </td>
                      <td class="py-3.5 px-4 text-xs">${s.strEnrollmentStatus || 'Pending'}</td>
                      <td class="py-3.5 px-4 text-right">
                        <button
                          onclick="StudentsPage.openDetail(${s.lngStudentID})"
                          class="px-3.5 py-1.5 rounded-xl bg-[#054A91] hover:bg-[#043b75] text-white text-xs font-semibold cursor-pointer"
                        >
                          Manage Profile
                        </button>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>
      </div>
    `;
  },

  renderStudentDetail(studentId) {
    const stu = getStudentById(studentId);
    if (!stu) return `<div class="p-8 bg-white rounded-2xl text-sm text-slate-500">Student record not found.</div>`;

    const links = state.db.tblLINKStudent_Course.filter(l => Number(l.lngStudentID) === Number(studentId));
    const courses = state.db.tblCourseList;
    const tutors = state.db.tblEmployees.filter(e => e.strAccess === 'TUTOR_STRICT' || Number(e.lngEmpPositionID) === 5);

    return `
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- Edit Student Profile -->
        <div class="lg:col-span-2 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
          <div class="flex items-center justify-between border-b border-slate-100 pb-4 mb-5">
            <div>
              <h3 class="text-lg font-extrabold text-[#054A91]">${stu.strFirstName} ${stu.strLastName} (STU-${stu.lngStudentID})</h3>
              <p class="text-xs text-slate-500">Last updated: ${stu.dtmLastChanged || '—'} by ${stu.strUpdatedBy || 'System'}</p>
            </div>
            <button onclick="AppRouter.setSubPage('students', 'blocks')" class="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer">
              &larr; Back to Roster
            </button>
          </div>

          <form id="edit-student-form" data-student-id="${stu.lngStudentID}" class="space-y-4">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">First Name</label>
                <input type="text" name="strFirstName" required value="${stu.strFirstName}" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Last Name</label>
                <input type="text" name="strLastName" required value="${stu.strLastName}" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Assigned Block / Section</label>
                <select name="strAssignedBlock" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white">
                  ${SCHOOL_BLOCKS.map(b => `<option value="${b.block}" ${stu.strAssignedBlock === b.block ? 'selected' : ''}>${b.block}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Student Category</label>
                <select name="strStudentType" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white">
                  <option value="New Student" ${stu.strStudentType === 'New Student' ? 'selected' : ''}>New Student</option>
                  <option value="Old Student" ${stu.strStudentType === 'Old Student' ? 'selected' : ''}>Old Student</option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Telephone</label>
                <input type="text" name="strTelephone" value="${stu.strTelephone || ''}" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Guardian E-mail</label>
                <input type="email" name="hypEmailAddress" value="${stu.hypEmailAddress || ''}" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm" />
              </div>
            </div>
            <div class="flex justify-end">
              <button type="submit" class="px-5 py-2.5 rounded-xl bg-[#054A91] text-white text-xs font-bold hover:bg-[#043b75] cursor-pointer">
                Save Profile Changes
              </button>
            </div>
          </form>
        </div>

        <!-- Enrolled Subjects & Appointed Tutors -->
        <div class="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-5">
          <div>
            <h3 class="text-base font-extrabold text-[#054A91]">Enrolled Subjects</h3>
            <p class="text-xs text-slate-500">Junction table: tblLINKStudent_Course</p>
          </div>

          <div class="space-y-2.5">
            ${links.length === 0 ? `
              <p class="text-xs text-slate-400 py-4 text-center">No subjects linked to this pupil yet.</p>
            ` : links.map(l => {
              const course = getCourseById(l.lngCourseID);
              const tutor = l.lngAppointedTutorID ? getEmployeeById(l.lngAppointedTutorID) : null;
              return `
                <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <div class="font-bold text-slate-800">${course ? course.strCourseDescription : `Course #${l.lngCourseID}`}</div>
                  <div class="text-[11px] text-slate-500 mt-0.5">Tutor: ${tutor ? tutor.strEmpName : 'Homeroom Block Tutor'}</div>
                  <div class="mt-2 flex items-center justify-between">
                    <span class="px-2 py-0.5 rounded text-[10px] font-bold ${l.ysnCourseComplete ? 'bg-emerald-100 text-[#1E847F]' : 'bg-amber-100 text-amber-800'}">
                      ${l.ysnCourseComplete ? 'Completed' : 'In Progress'}
                    </span>
                    <button onclick="StudentsPage.removeSubjectLink('${l.id}')" class="text-rose-600 hover:underline text-[11px] font-semibold cursor-pointer">Remove</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          ${courses.length > 0 ? `
            <form id="assign-subject-form" data-student-id="${stu.lngStudentID}" class="pt-4 border-t border-slate-100 space-y-3">
              <div class="text-xs font-bold text-slate-700">Appoint Additional Subject</div>
              <select name="lngCourseID" required class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                ${courses.map(c => `<option value="${c.lngCourseID}">${c.strCourseDescription}</option>`).join('')}
              </select>
              <select name="lngAppointedTutorID" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                <option value="">-- Appoint Teacher --</option>
                ${tutors.map(t => `<option value="${t.lngEmpID}">${t.strEmpName} (${t.strAssignedBlock})</option>`).join('')}
              </select>
              <button type="submit" class="w-full py-2 rounded-xl bg-[#2A9D8F] text-white text-xs font-bold hover:bg-[#1E847F] cursor-pointer">
                + Link Subject & Teacher
              </button>
            </form>
          ` : ''}
        </div>
      </div>
    `;
  },

  setBlockFilter(block) {
    state.selectedBlockFilter = block;
    renderApp();
  },

  setTypeFilter(type) {
    state.selectedStudentTypeFilter = type;
    renderApp();
  },

  setSearch(val) {
    state.studentSearch = val;
    renderApp();
  },

  openDetail(studentId) {
    state.selectedStudentId = Number(studentId);
    state.subPages.students = 'detail';
    renderApp();
  },

  async handleUpdateStudent(form, studentId) {
    if (!canAccessPage('students')) return;
    try {
      const fd = new FormData(form);
      const block = String(fd.get('strAssignedBlock'));
      await updateDoc(getTableDoc('tblStudentInformation', studentId), {
        strFirstName: String(fd.get('strFirstName')).trim(),
        strLastName: String(fd.get('strLastName')).trim(),
        strAssignedBlock: block,
        strGradeLevel: block.split(' - ')[0] || 'Grade 1',
        strStudentType: String(fd.get('strStudentType')),
        strTelephone: String(fd.get('strTelephone')).trim(),
        hypEmailAddress: String(fd.get('hypEmailAddress')).trim(),
        dtmLastChanged: todayISO(),
        strUpdatedBy: state.currentUser.strEmpName
      });
      showToast('Student record updated!', 'success');
    } catch (err) {
      showToast(`Update error: ${err.message}`, 'error');
    }
  },

  async handleAssignSubject(form, studentId) {
    if (!canAccessPage('students')) return;
    try {
      const fd = new FormData(form);
      const courseId = Number(fd.get('lngCourseID'));
      const tutorId = Number(fd.get('lngAppointedTutorID')) || null;
      const linkDocId = `${studentId}_${courseId}_${Date.now()}`;
      await setDoc(getTableDoc('tblLINKStudent_Course', linkDocId), {
        lngStudentID: Number(studentId),
        lngCourseID: courseId,
        dteCourseStartDate: todayISO(),
        ysnCourseComplete: false,
        lngAppointedTutorID: tutorId
      });
      showToast('Subject & tutor appointed to student!', 'success');
    } catch (err) {
      showToast(`Error appointing subject: ${err.message}`, 'error');
    }
  },

  async removeSubjectLink(linkDocId) {
    if (!canAccessPage('students')) return;
    try {
      await deleteDoc(getTableDoc('tblLINKStudent_Course', linkDocId));
      showToast('Subject link removed.', 'info');
    } catch (err) {
      showToast(`Delete failed: ${err.message}`, 'error');
    }
  }
};
