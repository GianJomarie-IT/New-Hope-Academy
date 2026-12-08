import {
  state,
  SCHOOL_BLOCKS,
  runSqlMutation,
  syncAllSqlTables,
  isRootManagement,
  isFullAccess,
  renderAccessDeniedCard,
  getPositionName,
  getEmployeeById,
  getNextId,
  showToast,
  openModal
} from '../core/app-core.js';

// =========================================================================
// MODULE 6: pages/staff.page.js — Staff Directory & RBAC Provisioning
// =========================================================================
export const StaffPage = {
  render() {
    if (!isFullAccess()) {
      return renderAccessDeniedCard(
        'Management Exclusive Area',
        'Only the Full Access Management account can view, provision, or modify staff roles and system permissions.'
      );
    }

    const sub = state.subPages.staff;
    return `
      <div class="space-y-6 fade-in">
        <div class="bg-white p-2 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap gap-2">
          <button
            onclick="AppRouter.setSubPage('staff', 'directory')"
            class="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition cursor-pointer ${
              sub === 'directory' ? 'bg-[#054A91] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
            }"
          >
            <i data-lucide="users" class="w-4 h-4"></i>
            <span>4.1 Staff & Role Access Directory</span>
          </button>
          <button
            onclick="AppRouter.setSubPage('staff', 'add')"
            class="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition cursor-pointer ${
              sub === 'add' ? 'bg-[#054A91] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
            }"
          >
            <i data-lucide="user-plus" class="w-4 h-4"></i>
            <span>4.2 Provision New Staff Account</span>
          </button>
        </div>

        ${sub === 'add' ? this.renderAddStaffForm() : this.renderStaffDirectory()}
      </div>
    `;
  },

  renderStaffDirectory() {
    const employees = state.db.tblEmployees;
    return `
      <div class="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div class="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 class="text-lg font-extrabold text-[#054A91]">Authorized Staff & Faculty Roster</h2>
            <p class="text-xs text-slate-500">Root Management (EMP-001) is permanently locked against demotion or deletion.</p>
          </div>
          <span class="px-3 py-1 rounded-full bg-blue-50 text-[#054A91] text-xs font-bold self-start">${employees.length} Active Accounts</span>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr class="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500 bg-slate-50">
                <th class="py-3.5 px-4">Login ID</th>
                <th class="py-3.5 px-4">Staff Name</th>
                <th class="py-3.5 px-4">Job Position</th>
                <th class="py-3.5 px-4">Access Level</th>
                <th class="py-3.5 px-4">Assigned Block</th>
                <th class="py-3.5 px-4 text-right">Permissions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${employees.map(emp => {
                const isRoot = isRootManagement(emp);
                const isSelf = Number(emp.lngEmpID) === Number(state.currentUser.lngEmpID);
                return `
                  <tr class="hover:bg-slate-50">
                    <td class="py-3.5 px-4 font-mono text-xs font-bold text-[#054A91]">${emp.strEmpLoginCode || `EMP-${emp.lngEmpID}`}</td>
                    <td class="py-3.5 px-4 font-bold text-slate-800">${emp.strEmpName}</td>
                    <td class="py-3.5 px-4 text-xs text-slate-600">${getPositionName(emp.lngEmpPositionID)}</td>
                    <td class="py-3.5 px-4">
                      <span class="px-2.5 py-1 rounded-full text-[11px] font-bold ${
                        isFullAccess(emp) ? 'bg-emerald-100 text-[#1E847F]' : 'bg-blue-100 text-[#054A91]'
                      }">
                        ${emp.strAccess}
                      </span>
                    </td>
                    <td class="py-3.5 px-4 text-xs font-medium text-slate-700">${emp.strAssignedBlock || 'All Blocks'}</td>
                    <td class="py-3.5 px-4 text-right">
                      ${isRoot || isSelf ? `
                        <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-bold">
                          <i data-lucide="shield" class="w-3.5 h-3.5 text-[#054A91]"></i> Protected Root Admin
                        </span>
                      ` : `
                        <div class="inline-flex items-center gap-2">
                          <button onclick="StaffPage.openEditStaffModal(${emp.lngEmpID})" class="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer">
                            Edit Role / Block
                          </button>
                          <button onclick="StaffPage.deleteStaff(${emp.lngEmpID})" class="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer">
                            Remove
                          </button>
                        </div>
                      `}
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  renderAddStaffForm() {
    const positions = state.db.tblEmpJobPosition;
    const nextEmpId = getNextId(state.db.tblEmployees, 'lngEmpID', 2);
    const suggestedCode = `EMP-${String(nextEmpId).padStart(3, '0')}`;

    return `
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div class="lg:col-span-2 bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-xs">
          <h2 class="text-lg font-extrabold text-[#054A91] mb-1">Provision New Staff or Faculty Account</h2>
          <p class="text-xs text-slate-500 mb-6">Inserts a new login credential row into PostgreSQL table <code class="bg-slate-100 px-1 rounded">tblEmployees</code>.</p>

          <form id="add-staff-form" class="space-y-4">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Employee Login Code *</label>
                <input type="text" name="strEmpLoginCode" required value="${suggestedCode}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                <input type="text" name="strEmpName" required placeholder="e.g., Prof. Maria Santos" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Job Position (tblEmpJobPosition) *</label>
                <select name="lngEmpPositionID" required class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
                  ${positions.map(p => `<option value="${p.lngEmpPositionID}">${p.strEmpPosition}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Initial System Password *</label>
                <input type="text" name="strEmpPassword" required placeholder="Minimum 6 characters" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Role Access Matrix *</label>
                <select name="strAccess" required class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
                  <option value="REGISTRAR_ONLY">REGISTRAR_ONLY (Admissions, Docs & 12-Block Roster)</option>
                  <option value="CASHIER_ONLY">CASHIER_ONLY (Official Receipt Issuance Only)</option>
                  <option value="TUTOR_STRICT">TUTOR_STRICT (Strictly Own Assigned Block Only)</option>
                  <option value="Full Access">Full Access (Administrator)</option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Assigned Block (Required for Tutors)</label>
                <select name="strAssignedBlock" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
                  <option value="All Blocks">All Blocks (Admin / Registrar / Cashier)</option>
                  ${SCHOOL_BLOCKS.map(b => `<option value="${b.block}">${b.block}</option>`).join('')}
                </select>
              </div>
            </div>

            <div class="flex justify-end pt-2">
              <button type="submit" class="px-6 py-3 rounded-xl bg-gradient-to-r from-[#054A91] to-[#1E847F] text-white font-bold text-sm shadow-md cursor-pointer">
                Create Staff Account
              </button>
            </div>
          </form>
        </div>

        <div class="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
          <h3 class="text-base font-extrabold text-[#054A91] mb-1">Job Positions Lookup</h3>
          <p class="text-xs text-slate-500 mb-4">PostgreSQL Table: tblEmpJobPosition</p>
          <div class="space-y-2 mb-5">
            ${positions.map(p => `
              <div class="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 flex justify-between">
                <span>${p.strEmpPosition}</span>
                <span class="font-mono text-slate-400">#${p.lngEmpPositionID}</span>
              </div>
            `).join('')}
          </div>
          <form id="add-position-form" class="space-y-3 pt-4 border-t border-slate-100">
            <label class="block text-xs font-semibold text-slate-700">Add New Position Title</label>
            <input type="text" name="strEmpPosition" required placeholder="e.g., Guidance Counselor" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs" />
            <button type="submit" class="w-full py-2.5 rounded-xl bg-[#2A9D8F] text-white text-xs font-bold hover:bg-[#1E847F] cursor-pointer">
              + Add Position
            </button>
          </form>
        </div>
      </div>
    `;
  },

  async handleAddStaff(form) {
    if (!isFullAccess()) {
      showToast('Access Denied: Only Management can provision staff accounts.', 'error');
      return;
    }
    try {
      const fd = new FormData(form);
      const nextId = getNextId(state.db.tblEmployees, 'lngEmpID', 2);
      const access = String(fd.get('strAccess'));
      let block = String(fd.get('strAssignedBlock') || 'All Blocks');
      if (access === 'TUTOR_STRICT' && block === 'All Blocks') {
        block = SCHOOL_BLOCKS[0].block;
      }

      await runSqlMutation('UpsertEmployee', {
        lngEmpID: nextId,
        strEmpLoginCode: String(fd.get('strEmpLoginCode')).trim(),
        strEmpName: String(fd.get('strEmpName')).trim(),
        lngEmpPositionID: Number(fd.get('lngEmpPositionID')),
        strEmpPassword: String(fd.get('strEmpPassword')).trim(),
        strAccess: access,
        strAssignedBlock: block
      });

      await syncAllSqlTables();
      showToast('New staff account inserted into PostgreSQL!', 'success');
      AppRouter.setSubPage('staff', 'directory');
    } catch (err) {
      showToast(`Error adding staff: ${err.message}`, 'error');
    }
  },

  async handleAddPosition(form) {
    if (!isFullAccess()) return;
    try {
      const fd = new FormData(form);
      const nextId = getNextId(state.db.tblEmpJobPosition, 'lngEmpPositionID', 1);
      await runSqlMutation('UpsertEmpJobPosition', {
        lngEmpPositionID: nextId,
        strEmpPosition: String(fd.get('strEmpPosition')).trim()
      });
      await syncAllSqlTables();
      form.reset();
      showToast('Job position added!', 'success');
    } catch (err) {
      showToast(`Error adding position: ${err.message}`, 'error');
    }
  },

  openEditStaffModal(empId) {
    if (!isFullAccess()) return;
    const emp = getEmployeeById(empId);
    if (!emp || isRootManagement(emp) || Number(emp.lngEmpID) === Number(state.currentUser.lngEmpID)) {
      showToast('This account is protected and cannot be modified.', 'warning');
      return;
    }
    openModal(`
      <div class="p-6 sm:p-8">
        <div class="flex items-center justify-between border-b border-slate-100 pb-4 mb-5">
          <div>
            <h3 class="text-lg font-extrabold text-[#054A91]">Edit Role & Block Assignment</h3>
            <p class="text-xs text-slate-500">${emp.strEmpName} (${emp.strEmpLoginCode})</p>
          </div>
          <button onclick="closeModal()" class="p-2 rounded-lg text-slate-400 hover:bg-slate-100">&times;</button>
        </div>
        <form id="edit-staff-form" data-emp-id="${emp.lngEmpID}" class="space-y-4">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Access Level</label>
            <select name="strAccess" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
              <option value="REGISTRAR_ONLY" ${emp.strAccess === 'REGISTRAR_ONLY' ? 'selected' : ''}>REGISTRAR_ONLY</option>
              <option value="CASHIER_ONLY" ${emp.strAccess === 'CASHIER_ONLY' ? 'selected' : ''}>CASHIER_ONLY</option>
              <option value="TUTOR_STRICT" ${emp.strAccess === 'TUTOR_STRICT' ? 'selected' : ''}>TUTOR_STRICT</option>
              <option value="Full Access" ${isFullAccess(emp) ? 'selected' : ''}>Full Access</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Assigned Homeroom Block</label>
            <select name="strAssignedBlock" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
              <option value="All Blocks" ${emp.strAssignedBlock === 'All Blocks' ? 'selected' : ''}>All Blocks</option>
              ${SCHOOL_BLOCKS.map(b => `<option value="${b.block}" ${emp.strAssignedBlock === b.block ? 'selected' : ''}>${b.block}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Reset Password (Optional)</label>
            <input type="text" name="strEmpPassword" value="${emp.strEmpPassword}" required class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600">Cancel</button>
            <button type="submit" class="px-5 py-2 rounded-xl bg-[#054A91] text-white text-xs font-bold cursor-pointer">Save Changes</button>
          </div>
        </form>
      </div>
    `);
  },

  async handleUpdateStaff(form, empId) {
    if (!isFullAccess()) return;
    const target = getEmployeeById(empId);
    if (!target || isRootManagement(target) || Number(target.lngEmpID) === Number(state.currentUser.lngEmpID)) {
      showToast('Security Block: Root Management or self-account cannot be modified.', 'error');
      return;
    }
    try {
      const fd = new FormData(form);
      const access = String(fd.get('strAccess'));
      let block = String(fd.get('strAssignedBlock'));
      if (access === 'TUTOR_STRICT' && block === 'All Blocks') {
        block = SCHOOL_BLOCKS[0].block;
      }
      await runSqlMutation('UpdateEmployee', {
        lngEmpID: Number(empId),
        strAccess: access,
        strAssignedBlock: block,
        strEmpPassword: String(fd.get('strEmpPassword')).trim()
      });
      await syncAllSqlTables();
      closeModal();
      showToast('Staff permissions updated in PostgreSQL!', 'success');
    } catch (err) {
      showToast(`Update error: ${err.message}`, 'error');
    }
  },

  async deleteStaff(empId) {
    if (!isFullAccess()) return;
    const target = getEmployeeById(empId);
    if (!target || isRootManagement(target) || Number(target.lngEmpID) === Number(state.currentUser.lngEmpID)) {
      showToast('Security Block: Root Management account cannot be deleted.', 'error');
      return;
    }
    try {
      await runSqlMutation('DeleteEmployee', { lngEmpID: Number(empId) });
      await syncAllSqlTables();
      showToast(`Removed staff account ${target.strEmpName}.`, 'info');
    } catch (err) {
      showToast(`Error removing staff: ${err.message}`, 'error');
    }
  }
};