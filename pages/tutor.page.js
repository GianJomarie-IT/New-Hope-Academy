import { setDoc, updateDoc } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";
import {
  state,
  SCHOOL_BLOCKS,
  getTableDoc,
  getNextId,
  todayISO,
  isFullAccess,
  isStrictTutor,
  canAccessPage,
  renderAccessDeniedCard,
  getStudentById,
  getCourseById,
  getContactTypeName,
  showToast,
  renderApp
} from '../core/app-core.js';

// =========================================================================
// MODULE 7: pages/tutor.page.js — Strictly Section-Isolated Faculty Portal
// =========================================================================
export const TutorPage = {
  render() {
    if (!canAccessPage('tutor')) {
      return renderAccessDeniedCard(
        'Tutor Homeroom Portal Restricted',
        'Only assigned Faculty Tutors and Management can access homeroom block rosters.'
      );
    }

    const user = state.currentUser;
    const sub = state.subPages.tutor;
    const activeBlock = isStrictTutor(user) ? user.strAssignedBlock : state.adminPreviewBlock;

    return `
      <div class="space-y-6 fade-in">
        <!-- Strict Isolation Banner -->
        <div class="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div class="flex items-center gap-3">
            <div class="w-11 h-11 rounded-2xl bg-[#2A9D8F]/15 text-[#1E847F] flex items-center justify-center shrink-0">
              <i data-lucide="lock" class="w-5 h-5"></i>
            </div>
            <div>
              <div class="text-xs font-bold uppercase tracking-wider text-[#2A9D8F]">Strict Section Isolation Active</div>
              <h2 class="text-lg font-extrabold text-[#054A91]">Assigned Homeroom: ${activeBlock}</h2>
            </div>
          </div>

          ${isFullAccess(user) ? `
            <div class="flex items-center gap-2">
              <span class="text-xs font-semibold text-slate-500">Admin Block Preview:</span>
              <select
                onchange="TutorPage.setAdminPreviewBlock(this.value)"
                class="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-white"
              >
                ${SCHOOL_BLOCKS.map(b => `<option value="${b.block}" ${activeBlock === b.block ? 'selected' : ''}>${b.block}</option>`).join('')}
              </select>
            </div>
          ` : `
            <span class="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-600 text-xs font-semibold">
              Locked to ${user.strEmpName}
            </span>
          `}
        </div>

        <!-- Sub-Page Navigation -->
        <div class="bg-white p-2 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap gap-2">
          <button
            onclick="AppRouter.setSubPage('tutor', 'roster')"
            class="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition cursor-pointer ${
              sub === 'roster' ? 'bg-[#054A91] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
            }"
          >
            <i data-lucide="users" class="w-4 h-4"></i>
            <span>5.1 My Block Pupils & Subject Progress</span>
          </button>
          <button
            onclick="AppRouter.setSubPage('tutor', 'logs')"
            class="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition cursor-pointer ${
              sub === 'logs' ? 'bg-[#054A91] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
            }"
          >
            <i data-lucide="message-square" class="w-4 h-4"></i>
            <span>5.2 Parent-Teacher Consultation Logs</span>
          </button>
        </div>

        ${sub === 'logs' ? this.renderConsultationLogs(activeBlock) : this.renderBlockRoster(activeBlock)}
      </div>
    `;
  },

  getScopedStudents(activeBlock) {
    const user = state.currentUser;
    const appointedStudentIds = new Set(
      state.db.tblLINKStudent_Course
        .filter(l => Number(l.lngAppointedTutorID) === Number(user.lngEmpID))
        .map(l => Number(l.lngStudentID))
    );

    return state.db.tblStudentInformation.filter(s =>
      s.strAssignedBlock === activeBlock || (isStrictTutor(user) && appointedStudentIds.has(Number(s.lngStudentID)))
    );
  },

  renderBlockRoster(activeBlock) {
    const scopedStudents = this.getScopedStudents(activeBlock);

    return `
      <div class="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div class="p-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 class="text-base font-extrabold text-[#054A91]">Pupils in ${activeBlock}</h3>
            <p class="text-xs text-slate-500">Only pupils assigned to your block or appointed directly to you are visible.</p>
          </div>
          <span class="px-3 py-1 rounded-full bg-emerald-50 text-[#1E847F] text-xs font-bold">${scopedStudents.length} Pupils</span>
        </div>

        ${scopedStudents.length === 0 ? `
          <div class="text-center py-14 text-slate-400 text-sm">
            No pupils assigned to <strong>${activeBlock}</strong> yet.
          </div>
        ` : `
          <div class="divide-y divide-slate-100">
            ${scopedStudents.map(stu => {
              const links = state.db.tblLINKStudent_Course.filter(l => Number(l.lngStudentID) === Number(stu.lngStudentID));
              return `
                <div class="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70">
                  <div>
                    <div class="flex items-center gap-2">
                      <span class="font-mono text-xs font-bold text-slate-500">STU-${stu.lngStudentID}</span>
                      <span class="font-extrabold text-sm text-slate-800">${stu.strFirstName} ${stu.strLastName}</span>
                      <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-[#054A91]">${stu.strEnrollmentStatus}</span>
                    </div>
                    <div class="text-xs text-slate-500 mt-1">Guardian Contact: ${stu.strTelephone || '—'} • ${stu.hypEmailAddress || '—'}</div>
                  </div>

                  <div class="flex flex-wrap gap-2">
                    ${links.length === 0 ? `
                      <span class="text-xs text-slate-400 italic">No subjects linked</span>
                    ` : links.map(l => {
                      const course = getCourseById(l.lngCourseID);
                      return `
                        <button
                          onclick="TutorPage.toggleCourseCompletion('${l.id}', ${Boolean(l.ysnCourseComplete)})"
                          class="px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                            l.ysnCourseComplete
                              ? 'bg-emerald-50 border-emerald-200 text-[#1E847F]'
                              : 'bg-amber-50 border-amber-200 text-amber-800'
                          }"
                        >
                          <i data-lucide="${l.ysnCourseComplete ? 'check-circle-2' : 'circle'}" class="w-3.5 h-3.5"></i>
                          <span>${course ? course.strCourseDescription : `Course #${l.lngCourseID}`}</span>
                        </button>
                      `;
                    }).join('')}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `}
      </div>
    `;
  },

  renderConsultationLogs(activeBlock) {
    const scopedStudents = this.getScopedStudents(activeBlock);
    const scopedIds = new Set(scopedStudents.map(s => Number(s.lngStudentID)));
    const logs = state.db.tblContacts
      .filter(c => scopedIds.has(Number(c.lngStudentID)))
      .sort((a, b) => Number(b.lngContactID) - Number(a.lngContactID));

    return `
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div class="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
          <h3 class="text-base font-extrabold text-[#054A91] mb-1">Log Parent Consultation</h3>
          <p class="text-xs text-slate-500 mb-4">Records entry in tblContacts strictly for pupils in ${activeBlock}.</p>

          ${scopedStudents.length === 0 ? `
            <p class="text-xs text-slate-400 py-6 text-center">No pupils in ${activeBlock} to log consultations for.</p>
          ` : `
            <form id="tutor-log-form" class="space-y-4">
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Select Pupil *</label>
                <select name="lngStudentID" required class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs bg-white">
                  ${scopedStudents.map(s => `<option value="${s.lngStudentID}">${s.strFirstName} ${s.strLastName} (STU-${s.lngStudentID})</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Consultation Type *</label>
                <select name="lngContactTypeID" required class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs bg-white">
                  <option value="4">Parent-Teacher Consultation</option>
                  <option value="5">Academic Progress Update</option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Consultation Notes *</label>
                <textarea name="memContactDetails" rows="3" required placeholder="Summary of parent consultation or pupil progress..." class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs"></textarea>
              </div>
              <button type="submit" class="w-full py-2.5 rounded-xl bg-[#054A91] text-white text-xs font-bold hover:bg-[#043b75] cursor-pointer">
                Save Consultation Log
              </button>
            </form>
          `}
        </div>

        <div class="lg:col-span-2 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
          <h3 class="text-base font-extrabold text-[#054A91] mb-4">Section Consultation History (${logs.length})</h3>
          <div class="space-y-3">
            ${logs.length === 0 ? `
              <p class="text-xs text-slate-400 text-center py-10">No consultation logs recorded for ${activeBlock} yet.</p>
            ` : logs.map(c => {
              const stu = getStudentById(c.lngStudentID);
              return `
                <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                  <div class="flex justify-between font-bold text-[#054A91]">
                    <span>${stu ? `${stu.strFirstName} ${stu.strLastName}` : `STU-${c.lngStudentID}`}</span>
                    <span class="text-slate-400 font-normal">${c.dteContactDate}</span>
                  </div>
                  <div class="mt-1 text-[11px] font-semibold text-[#1E847F]">${getContactTypeName(c.lngContactTypeID)}</div>
                  <p class="mt-1.5 text-slate-600">${c.memContactDetails}</p>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;
  },

  setAdminPreviewBlock(block) {
    state.adminPreviewBlock = block;
    renderApp();
  },

  async toggleCourseCompletion(linkDocId, currentStatus) {
    try {
      await updateDoc(getTableDoc('tblLINKStudent_Course', linkDocId), {
        ysnCourseComplete: !currentStatus
      });
      showToast(`Subject marked as ${!currentStatus ? 'Completed' : 'In Progress'}.`, 'success');
    } catch (err) {
      showToast(`Update error: ${err.message}`, 'error');
    }
  },

  async handleAddTutorLog(form) {
    try {
      const fd = new FormData(form);
      const stuId = Number(fd.get('lngStudentID'));
      const activeBlock = isStrictTutor() ? state.currentUser.strAssignedBlock : state.adminPreviewBlock;
      const allowedIds = new Set(this.getScopedStudents(activeBlock).map(s => Number(s.lngStudentID)));
      if (!allowedIds.has(stuId)) {
        showToast('Security Block: Pupil is outside your assigned block.', 'error');
        return;
      }

      const nextId = getNextId(state.db.tblContacts, 'lngContactID', 1);
      await setDoc(getTableDoc('tblContacts', nextId), {
        lngContactID: nextId,
        lngStudentID: stuId,
        lngContactTypeID: Number(fd.get('lngContactTypeID')),
        dteContactDate: todayISO(),
        lngEmployeeID: state.currentUser.lngEmpID,
        memContactDetails: String(fd.get('memContactDetails')).trim()
      });
      form.reset();
      showToast('Parent consultation logged!', 'success');
    } catch (err) {
      showToast(`Error saving consultation: ${err.message}`, 'error');
    }
  }
};
