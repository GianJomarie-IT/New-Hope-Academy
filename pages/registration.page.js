import {
  state,
  SCHOOL_BLOCKS,
  runSqlMutation,
  syncAllSqlTables,
  isFullAccess,
  isRegistrar,
  isCashier,
  canAccessSubPage,
  getDefaultSubPage,
  renderAccessDeniedCard,
  getStudentById,
  getNextId,
  todayISO,
  showToast,
  openModal
} from '../core/app-core.js';

// =========================================================================
// MODULE 4: pages/registration.page.js — Enrollment, Verification & Cashier OR
// =========================================================================
export const RegistrationPage = {
  render() {
    const sub = getDefaultSubPage('registration');
    if (!canAccessSubPage('registration', sub)) {
      return renderAccessDeniedCard(
        'Admissions Sub-Page Restricted',
        'Your current role does not have permission to access this registration workflow.'
      );
    }

    const tabs = [
      { id: 'new', label: '2.1 New Student Enrollment', icon: 'user-plus' },
      { id: 'old', label: '2.2 Old / Returning Re-Enrollment', icon: 'refresh-cw' },
      { id: 'pipeline', label: '2.3 Document Verification & Cashier OR', icon: 'file-check-2' }
    ].filter(t => canAccessSubPage('registration', t.id));

    return `
      <div class="space-y-6 fade-in">
        <div class="bg-white p-2 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap gap-2">
          ${tabs.map(t => `
            <button
              onclick="AppRouter.setSubPage('registration', '${t.id}')"
              class="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition cursor-pointer ${
                sub === t.id
                  ? 'bg-[#054A91] text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }"
            >
              <i data-lucide="${t.icon}" class="w-4 h-4"></i>
              <span>${t.label}</span>
            </button>
          `).join('')}
        </div>

        ${sub === 'new' ? this.renderNewStudentForm() : ''}
        ${sub === 'old' ? this.renderOldStudentForm() : ''}
        ${sub === 'pipeline' ? this.renderPipeline() : ''}
      </div>
    `;
  },

  renderNewStudentForm() {
    const courses = state.db.tblCourseList;
    const tutors = state.db.tblEmployees.filter(e => e.strAccess === 'TUTOR_STRICT' || Number(e.lngEmpPositionID) === 5);

    return `
      <div class="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-xs">
        <div class="border-b border-slate-100 pb-4 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 class="text-lg font-extrabold text-[#054A91]">New Student Admission & Subject Appointment</h2>
            <p class="text-xs text-slate-500">Inserts row into PostgreSQL table <code class="bg-slate-100 px-1 rounded">tblStudentInformation</code> and appoints initial subject in <code class="bg-slate-100 px-1 rounded">tblLINKStudent_Course</code>.</p>
          </div>
          <span class="px-3 py-1 rounded-full bg-blue-50 text-[#054A91] text-xs font-bold self-start">New Student Intake</span>
        </div>

        ${courses.length === 0 ? `
          <div class="mb-6 p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div class="text-xs text-amber-900">
              <strong>No Elementary Subjects Configured Yet:</strong> You can still register the student now, or add subjects in <em>Subjects, SQL & Modules</em> first so you can appoint subjects immediately.
            </div>
            <button type="button" onclick="AppRouter.setSubPage('academics', 'courses')" class="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-semibold text-xs shrink-0 cursor-pointer">
              Add Subjects First
            </button>
          </div>
        ` : ''}

        <form id="new-student-form" class="space-y-6">
          <div>
            <h3 class="text-xs font-bold uppercase tracking-wider text-[#1E847F] mb-3">1. Pupil Personal & Section Details</h3>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Title</label>
                <select name="strTitle" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
                  <option value="Master">Master</option>
                  <option value="Miss">Miss</option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">First Name *</label>
                <input type="text" name="strFirstName" required placeholder="e.g., Juan" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Last Name *</label>
                <input type="text" name="strLastName" required placeholder="e.g., Dela Cruz" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Date of Birth *</label>
                <input type="date" name="dtmDOB" required class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Grade Level & Assigned Section (12 Blocks) *</label>
                <select name="strAssignedBlock" required class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
                  ${SCHOOL_BLOCKS.map(b => {
                    const count = state.db.tblStudentInformation.filter(s => s.strAssignedBlock === b.block).length;
                    return `<option value="${b.block}">${b.block} (${count}/${b.capacity} occupied)</option>`;
                  }).join('')}
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Guardian / Parent E-mail Address *</label>
                <input type="email" name="hypEmailAddress" required placeholder="parent@email.com" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
              </div>
            </div>
          </div>

          <div>
            <h3 class="text-xs font-bold uppercase tracking-wider text-[#1E847F] mb-3">2. Residential Address & Guardian Contact</h3>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Address Line 1 *</label>
                <input type="text" name="strAddress1" required placeholder="House No., Street" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Address Line 2 / Barangay</label>
                <input type="text" name="strAddress2" placeholder="Barangay / Subdivision" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">City *</label>
                <input type="text" name="strCity" required value="Manila" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Province / Region</label>
                <input type="text" name="strCounty" value="Metro Manila" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Postal Code</label>
                <input type="text" name="strPostCode" value="1007" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Country</label>
                <input type="text" name="strCountry" value="Philippines" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Primary Telephone / Mobile *</label>
                <input type="text" name="strTelephone" required placeholder="0917-000-0000" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Alternate Telephone</label>
                <input type="text" name="strAltTelephone" placeholder="(02) 8000-0000" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
              </div>
            </div>
          </div>

          <div class="p-5 rounded-2xl bg-[#F4F8FB] border border-slate-200">
            <h3 class="text-xs font-bold uppercase tracking-wider text-[#054A91] mb-3">3. Initial Subject Enrollment & Teacher Appointment (tblLINKStudent_Course)</h3>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Select Subject (Optional if none added)</label>
                <select name="lngCourseID" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
                  <option value="">-- Skip / Assign Later --</option>
                  ${courses.map(c => `<option value="${c.lngCourseID}">${c.strCourseDescription} (₱${Number(c.curCourseCost || 0).toLocaleString()})</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Appoint Homeroom / Subject Teacher</label>
                <select name="lngAppointedTutorID" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
                  <option value="">-- Unassigned / Auto-Block --</option>
                  ${tutors.map(t => `<option value="${t.lngEmpID}">${t.strEmpName} (${t.strAssignedBlock})</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Course Start Date</label>
                <input type="date" name="dteCourseStartDate" value="${todayISO()}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white" />
              </div>
            </div>
          </div>

          <div class="flex justify-end gap-3">
            <button type="submit" class="px-6 py-3 rounded-xl bg-gradient-to-r from-[#054A91] to-[#2A9D8F] hover:opacity-95 text-white font-bold text-sm shadow-md flex items-center gap-2 cursor-pointer">
              <i data-lucide="save" class="w-4 h-4"></i>
              <span>Submit New Student Application</span>
            </button>
          </div>
        </form>
      </div>
    `;
  },

  renderOldStudentForm() {
    const students = state.db.tblStudentInformation;
    const courses = state.db.tblCourseList;
    const tutors = state.db.tblEmployees.filter(e => e.strAccess === 'TUTOR_STRICT' || Number(e.lngEmpPositionID) === 5);

    return `
      <div class="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-xs">
        <div class="border-b border-slate-100 pb-4 mb-6">
          <h2 class="text-lg font-extrabold text-[#054A91]">Returning / Old Student Re-Enrollment</h2>
          <p class="text-xs text-slate-500">Promote an existing student to a new Grade Level / Block, mark as Old Student, and enroll additional subjects.</p>
        </div>

        ${students.length === 0 ? `
          <div class="text-center py-12 text-slate-500 text-sm">
            No existing student records found in <code class="text-xs bg-slate-100 px-2 py-0.5 rounded">tblStudentInformation</code> yet. Enroll a New Student first.
          </div>
        ` : `
          <form id="old-student-form" class="space-y-5">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Select Existing Student *</label>
                <select name="lngStudentID" required class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
                  ${students.map(s => `<option value="${s.lngStudentID}">[STU-${s.lngStudentID}] ${s.strFirstName} ${s.strLastName} — Current: ${s.strAssignedBlock}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">New Grade Level & Block Placement *</label>
                <select name="strAssignedBlock" required class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
                  ${SCHOOL_BLOCKS.map(b => `<option value="${b.block}">${b.block}</option>`).join('')}
                </select>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-2xl bg-[#F4F8FB] border border-slate-200">
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Enroll Additional Subject (Optional)</label>
                <select name="lngCourseID" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
                  <option value="">-- None --</option>
                  ${courses.map(c => `<option value="${c.lngCourseID}">${c.strCourseDescription}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Appoint Teacher</label>
                <select name="lngAppointedTutorID" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
                  <option value="">-- Unassigned --</option>
                  ${tutors.map(t => `<option value="${t.lngEmpID}">${t.strEmpName} (${t.strAssignedBlock})</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Start Date</label>
                <input type="date" name="dteCourseStartDate" value="${todayISO()}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white" />
              </div>
            </div>

            <div class="flex justify-end">
              <button type="submit" class="px-6 py-3 rounded-xl bg-[#2A9D8F] hover:bg-[#1E847F] text-white font-bold text-sm shadow-md flex items-center gap-2 cursor-pointer">
                <i data-lucide="refresh-cw" class="w-4 h-4"></i>
                <span>Process Returning Student Re-Enrollment</span>
              </button>
            </div>
          </form>
        `}
      </div>
    `;
  },

  renderPipeline() {
    const students = state.db.tblStudentInformation;
    const canVerifyDocs = isFullAccess() || isRegistrar();
    const canIssueOR = isFullAccess() || isCashier();

    return `
      <div class="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-5">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <h2 class="text-lg font-extrabold text-[#054A91]">Admissions Verification & Cashier Official Receipt Pipeline</h2>
            <p class="text-xs text-slate-500">Step 1: Registrar verifies credentials → Step 2: Cashier issues Official Receipt (OR) to finalize enrollment.</p>
          </div>
          <div class="flex flex-wrap gap-2 text-[11px] font-semibold">
            <span class="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-200">
              Pending Docs: ${students.filter(s => s.strEnrollmentStatus === 'Pending Document Verification').length}
            </span>
            <span class="px-2.5 py-1 rounded-lg bg-blue-50 text-[#054A91] border border-blue-200">
              Awaiting OR: ${students.filter(s => s.strEnrollmentStatus === 'Verified - Awaiting Cashier OR').length}
            </span>
            <span class="px-2.5 py-1 rounded-lg bg-emerald-50 text-[#1E847F] border border-emerald-200">
              Enrolled: ${students.filter(s => s.strEnrollmentStatus === 'Officially Enrolled').length}
            </span>
          </div>
        </div>

        ${students.length === 0 ? `
          <div class="text-center py-12 text-slate-400 text-sm">
            No applicants in the enrollment pipeline yet.
          </div>
        ` : `
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr class="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500 bg-slate-50">
                  <th class="py-3 px-4 rounded-tl-xl">Student ID</th>
                  <th class="py-3 px-4">Pupil Name</th>
                  <th class="py-3 px-4">Type</th>
                  <th class="py-3 px-4">Assigned Block</th>
                  <th class="py-3 px-4">Pipeline Status</th>
                  <th class="py-3 px-4">Official Receipt</th>
                  <th class="py-3 px-4 rounded-tr-xl text-right">Workflow Action</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                ${students.map(stu => {
                  const status = stu.strEnrollmentStatus || 'Pending Document Verification';
                  let badgeClass = 'bg-amber-100 text-amber-800';
                  if (status === 'Verified - Awaiting Cashier OR') badgeClass = 'bg-blue-100 text-[#054A91]';
                  if (status === 'Officially Enrolled') badgeClass = 'bg-emerald-100 text-[#1E847F]';

                  return `
                    <tr class="hover:bg-slate-50/80">
                      <td class="py-3 px-4 font-mono text-xs font-bold text-slate-600">STU-${stu.lngStudentID}</td>
                      <td class="py-3 px-4 font-bold text-slate-800">${stu.strFirstName} ${stu.strLastName}</td>
                      <td class="py-3 px-4 text-xs">${stu.strStudentType || 'New Student'}</td>
                      <td class="py-3 px-4 text-xs font-medium text-[#054A91]">${stu.strAssignedBlock}</td>
                      <td class="py-3 px-4">
                        <span class="px-2.5 py-1 rounded-full text-[11px] font-bold ${badgeClass}">${status}</span>
                      </td>
                      <td class="py-3 px-4 font-mono text-xs text-slate-600">${stu.strOfficialReceiptNo || '—'}</td>
                      <td class="py-3 px-4 text-right">
                        ${status === 'Pending Document Verification' ? (
                          canVerifyDocs
                            ? `<button onclick="RegistrationPage.verifyDocuments(${stu.lngStudentID})" class="px-3 py-1.5 rounded-lg bg-[#054A91] hover:bg-[#043b75] text-white text-xs font-semibold cursor-pointer">Verify Docs</button>`
                            : `<span class="text-[11px] text-slate-400 italic">Awaiting Registrar</span>`
                        ) : status === 'Verified - Awaiting Cashier OR' ? (
                          canIssueOR
                            ? `<button onclick="RegistrationPage.openOfficialReceiptModal(${stu.lngStudentID})" class="px-3 py-1.5 rounded-lg bg-[#2A9D8F] hover:bg-[#1E847F] text-white text-xs font-semibold cursor-pointer">Issue OR & Clear</button>`
                            : `<span class="text-[11px] text-slate-400 italic">Awaiting Cashier</span>`
                        ) : `
                          <span class="inline-flex items-center gap-1 text-xs font-bold text-[#2A9D8F]">
                            <i data-lucide="check-circle" class="w-4 h-4"></i> Cleared
                          </span>
                        `}
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>
    `;
  },

  async handleNewStudentSubmit(form) {
    if (!isFullAccess() && !isRegistrar()) {
      showToast('Access Denied: Only Registrar or Management can enroll students.', 'error');
      return;
    }
    try {
      const fd = new FormData(form);
      const nextStuId = getNextId(state.db.tblStudentInformation, 'lngStudentID', 1001);
      const block = String(fd.get('strAssignedBlock'));
      const grade = block.split(' - ')[0] || 'Grade 1';

      const studentRecord = {
        lngStudentID: nextStuId,
        strTitle: String(fd.get('strTitle') || 'Master'),
        strFirstName: String(fd.get('strFirstName') || '').trim(),
        strLastName: String(fd.get('strLastName') || '').trim(),
        strAddress1: String(fd.get('strAddress1') || '').trim(),
        strAddress2: String(fd.get('strAddress2') || '').trim(),
        strCity: String(fd.get('strCity') || '').trim(),
        strCounty: String(fd.get('strCounty') || '').trim(),
        strPostCode: String(fd.get('strPostCode') || '').trim(),
        strCountry: String(fd.get('strCountry') || 'Philippines').trim(),
        strTelephone: String(fd.get('strTelephone') || '').trim(),
        strAltTelephone: String(fd.get('strAltTelephone') || '').trim(),
        hypEmailAddress: String(fd.get('hypEmailAddress') || '').trim(),
        dtmDOB: String(fd.get('dtmDOB') || ''),
        dtmEnrolled: todayISO(),
        dtmLastChanged: todayISO(),
        strUpdatedBy: state.currentUser.strEmpName,
        strGradeLevel: grade,
        strAssignedBlock: block,
        strStudentType: 'New Student',
        strEnrollmentStatus: 'Pending Document Verification',
        strOfficialReceiptNo: ''
      };

      await runSqlMutation('UpsertStudentInformation', studentRecord);

      const courseId = Number(fd.get('lngCourseID'));
      if (courseId) {
        const tutorId = Number(fd.get('lngAppointedTutorID')) || null;
        const linkId = `${nextStuId}_${courseId}_${Date.now()}`;
        await runSqlMutation('UpsertLinkStudentCourse', {
          strLinkID: linkId,
          lngStudentID: nextStuId,
          lngCourseID: courseId,
          dteCourseStartDate: String(fd.get('dteCourseStartDate') || todayISO()),
          ysnCourseComplete: false,
          lngAppointedTutorID: tutorId
        });
      }

      const nextContactId = getNextId(state.db.tblContacts, 'lngContactID', 1);
      await runSqlMutation('UpsertContact', {
        lngContactID: nextContactId,
        lngStudentID: nextStuId,
        lngContactTypeID: 1,
        dteContactDate: todayISO(),
        lngEmployeeID: Number(state.currentUser.lngEmpID),
        memContactDetails: `New student admission submitted for ${block}.`
      });

      await syncAllSqlTables();
      showToast(`Student ${studentRecord.strFirstName} ${studentRecord.strLastName} (STU-${nextStuId}) inserted into PostgreSQL!`, 'success');
      AppRouter.setSubPage('registration', 'pipeline');
    } catch (err) {
      console.error(err);
      showToast(`SQL Connect Error: ${err.message}`, 'error');
    }
  },

  async handleOldStudentSubmit(form) {
    if (!isFullAccess() && !isRegistrar()) {
      showToast('Access Denied: Only Registrar or Management can process re-enrollment.', 'error');
      return;
    }
    try {
      const fd = new FormData(form);
      const stuId = Number(fd.get('lngStudentID'));
      const block = String(fd.get('strAssignedBlock'));
      const grade = block.split(' - ')[0] || 'Grade 1';

      await runSqlMutation('UpdateStudentInformation', {
        lngStudentID: stuId,
        strGradeLevel: grade,
        strAssignedBlock: block,
        strStudentType: 'Old Student',
        strEnrollmentStatus: 'Pending Document Verification',
        strOfficialReceiptNo: '',
        dtmLastChanged: todayISO(),
        strUpdatedBy: state.currentUser.strEmpName
      });

      const courseId = Number(fd.get('lngCourseID'));
      if (courseId) {
        const tutorId = Number(fd.get('lngAppointedTutorID')) || null;
        const linkId = `${stuId}_${courseId}_${Date.now()}`;
        await runSqlMutation('UpsertLinkStudentCourse', {
          strLinkID: linkId,
          lngStudentID: stuId,
          lngCourseID: courseId,
          dteCourseStartDate: String(fd.get('dteCourseStartDate') || todayISO()),
          ysnCourseComplete: false,
          lngAppointedTutorID: tutorId
        });
      }

      await syncAllSqlTables();
      showToast(`Returning student STU-${stuId} re-enrolled into ${block}!`, 'success');
      AppRouter.setSubPage('registration', 'pipeline');
    } catch (err) {
      console.error(err);
      showToast(`Re-enrollment error: ${err.message}`, 'error');
    }
  },

  async verifyDocuments(studentId) {
    if (!isFullAccess() && !isRegistrar()) {
      showToast('Access Denied: Only Registrar or Management can verify documents.', 'error');
      return;
    }
    try {
      await runSqlMutation('UpdateStudentInformation', {
        lngStudentID: Number(studentId),
        strEnrollmentStatus: 'Verified - Awaiting Cashier OR',
        dtmLastChanged: todayISO(),
        strUpdatedBy: state.currentUser.strEmpName
      });
      const nextContactId = getNextId(state.db.tblContacts, 'lngContactID', 1);
      await runSqlMutation('UpsertContact', {
        lngContactID: nextContactId,
        lngStudentID: Number(studentId),
        lngContactTypeID: 2,
        dteContactDate: todayISO(),
        lngEmployeeID: Number(state.currentUser.lngEmpID),
        memContactDetails: 'Physical admission credentials verified by Registrar. Cleared for Cashier payment.'
      });
      await syncAllSqlTables();
      showToast(`Documents verified for STU-${studentId}. Ready for Cashier OR.`, 'success');
    } catch (err) {
      showToast(`Verification failed: ${err.message}`, 'error');
    }
  },

  openOfficialReceiptModal(studentId) {
    if (!isFullAccess() && !isCashier()) {
      showToast('Access Denied: Only Cashier or Management can issue Official Receipts.', 'error');
      return;
    }
    const stu = getStudentById(studentId);
    if (!stu) return;
    const suggestedOR = `OR-${new Date().getFullYear()}-${String(studentId).padStart(4, '0')}`;
    openModal(`
      <div class="p-6 sm:p-8">
        <div class="flex items-center justify-between border-b border-slate-100 pb-4 mb-5">
          <div>
            <h3 class="text-lg font-extrabold text-[#054A91]">Issue Cashier Official Receipt</h3>
            <p class="text-xs text-slate-500">Finalizes official enrollment for <strong>${stu.strFirstName} ${stu.strLastName}</strong> (${stu.strAssignedBlock})</p>
          </div>
          <button onclick="closeModal()" class="p-2 rounded-lg text-slate-400 hover:bg-slate-100">&times;</button>
        </div>
        <form id="or-receipt-form" data-student-id="${studentId}" class="space-y-4">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Official Receipt Number (OR #) *</label>
            <input type="text" name="strOfficialReceiptNo" required value="${suggestedOR}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Payment / Clearance Notes *</label>
            <input type="text" name="paymentNote" required value="Full tuition & miscellaneous fees settled at Cashier." class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600">Cancel</button>
            <button type="submit" class="px-5 py-2 rounded-xl bg-[#2A9D8F] hover:bg-[#1E847F] text-white text-xs font-bold cursor-pointer">Confirm Payment & Enroll</button>
          </div>
        </form>
      </div>
    `);
  },

  async confirmOfficialReceipt(form, studentId) {
    if (!isFullAccess() && !isCashier()) {
      showToast('Access Denied: Only Cashier or Management can issue Official Receipts.', 'error');
      return;
    }
    try {
      const fd = new FormData(form);
      const orNo = String(fd.get('strOfficialReceiptNo') || '').trim();
      const note = String(fd.get('paymentNote') || '').trim();

      await runSqlMutation('UpdateStudentInformation', {
        lngStudentID: Number(studentId),
        strEnrollmentStatus: 'Officially Enrolled',
        strOfficialReceiptNo: orNo,
        dtmLastChanged: todayISO(),
        strUpdatedBy: state.currentUser.strEmpName
      });

      const nextContactId = getNextId(state.db.tblContacts, 'lngContactID', 1);
      await runSqlMutation('UpsertContact', {
        lngContactID: nextContactId,
        lngStudentID: Number(studentId),
        lngContactTypeID: 3,
        dteContactDate: todayISO(),
        lngEmployeeID: Number(state.currentUser.lngEmpID),
        memContactDetails: `Official Receipt ${orNo} issued. ${note}`
      });

      await syncAllSqlTables();
      closeModal();
      showToast(`Official Receipt ${orNo} recorded in PostgreSQL! Student is now Officially Enrolled.`, 'success');
    } catch (err) {
      showToast(`Error issuing receipt: ${err.message}`, 'error');
    }
  }
};