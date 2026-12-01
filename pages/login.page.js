import {
  state,
  getLogoSVG,
  isStrictTutor,
  isCashier,
  renderApp,
  showToast
} from '../core/app-core.js';

// =========================================================================
// MODULE 1: pages/login.page.js — Closed Login-Only Authentication Page
// =========================================================================
export const LoginPage = {
  render() {
    return `
      <div class="min-h-screen flex flex-col lg:flex-row bg-[#F4F8FB]">
        <!-- Left Institutional Brand Panel -->
        <div class="lg:w-1/2 bg-gradient-to-br from-[#054A91] via-[#0658AC] to-[#1E847F] text-white p-8 sm:p-12 lg:p-16 flex flex-col justify-between relative overflow-hidden">
          <div class="absolute -right-24 -top-24 w-96 h-96 rounded-full bg-white/5 blur-2xl pointer-events-none"></div>
          <div class="absolute -left-20 -bottom-24 w-80 h-80 rounded-full bg-[#41C37E]/15 blur-2xl pointer-events-none"></div>

          <div class="relative z-10">
            <div class="inline-flex items-center gap-3 bg-white/95 px-4 py-2.5 rounded-2xl shadow-md">
              ${getLogoSVG(42, true)}
            </div>
            <div class="mt-8 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-medium tracking-wide">
              <span class="w-2 h-2 rounded-full bg-[#41C37E]"></span>
              Private Elementary School • Grades 1 to 6
            </div>
            <h1 class="mt-4 text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">
              Learn. Grow. <span class="text-[#F7A823]">Succeed.</span>
            </h1>
            <p class="mt-4 text-sm sm:text-base text-blue-100 max-w-lg leading-relaxed">
              Centralized Admissions, 12-Section Class Placement, Financial Clearance, and Role-Isolated Faculty Management System for <strong>New Hope Academy</strong>.
            </p>
          </div>

          <div class="relative z-10 mt-10 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div class="bg-white/10 backdrop-blur-xs p-4 rounded-xl border border-white/15">
              <div class="font-bold text-[#F7A823] uppercase tracking-wider mb-1">School Mission</div>
              <p class="text-blue-50 leading-relaxed">To provide accessible and quality elementary education while maintaining organized, reliable, and student-centered school services.</p>
            </div>
            <div class="bg-white/10 backdrop-blur-xs p-4 rounded-xl border border-white/15">
              <div class="font-bold text-[#41C37E] uppercase tracking-wider mb-1">Campus Location</div>
              <p class="text-blue-50 leading-relaxed">13 Konoha St., Dapitan, Manila, Metro Manila, Philippines • 12 Elementary Sections (Grades 1–6)</p>
            </div>
          </div>
        </div>

        <!-- Right Login-Only Portal (Strictly No Self-Registration) -->
        <div class="lg:w-1/2 flex items-center justify-center p-6 sm:p-12">
          <div class="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-200/80 p-8 sm:p-10 fade-in">
            <div class="flex flex-col items-center text-center mb-6">
              ${getLogoSVG(68, false)}
              <h2 class="mt-3 text-2xl font-extrabold text-[#054A91]">Authorized Staff Portal</h2>
              <p class="text-xs text-slate-500 mt-1">
                Closed Institutional Access • Self-registration is disabled. Accounts are provisioned strictly by Management.
              </p>
            </div>

            ${state.loginError ? `
              <div class="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
                <i data-lucide="alert-circle" class="w-4 h-4 shrink-0"></i>
                <span>${state.loginError}</span>
              </div>
            ` : ''}

            <form id="login-form" class="space-y-4">
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1.5">Employee Login ID or Full Name</label>
                <div class="relative">
                  <i data-lucide="user-check" class="w-4 h-4 text-slate-400 absolute left-3.5 top-3"></i>
                  <input
                    type="text"
                    name="identifier"
                    required
                    placeholder="EMP-001 or Management"
                    class="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#054A91] focus:border-transparent transition"
                  />
                </div>
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1.5">System Password</label>
                <div class="relative">
                  <i data-lucide="lock" class="w-4 h-4 text-slate-400 absolute left-3.5 top-3"></i>
                  <input
                    type="password"
                    name="password"
                    required
                    placeholder="••••••••"
                    class="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#054A91] focus:border-transparent transition"
                  />
                </div>
              </div>

              <button
                type="submit"
                class="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#054A91] to-[#1E847F] hover:from-[#043b75] hover:to-[#176b67] text-white font-semibold text-sm shadow-md hover:shadow-lg transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <i data-lucide="log-in" class="w-4 h-4"></i>
                <span>Sign In to School System</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    `;
  },

  handleSubmit(form) {
    const fd = new FormData(form);
    const identifier = String(fd.get('identifier') || '').trim().toLowerCase();
    const password = String(fd.get('password') || '').trim();

    const matchedEmp = state.db.tblEmployees.find(emp => {
      const codeMatch = (emp.strEmpLoginCode || '').toLowerCase() === identifier;
      const idMatch = String(emp.lngEmpID) === identifier;
      const nameMatch = (emp.strEmpName || '').toLowerCase() === identifier;
      return (codeMatch || idMatch || nameMatch) && emp.strEmpPassword === password;
    });

    if (matchedEmp) {
      state.currentUser = matchedEmp;
      state.loginError = '';
      if (isStrictTutor(matchedEmp)) {
        state.currentPage = 'tutor';
        state.subPages.tutor = 'roster';
      } else if (isCashier(matchedEmp)) {
        state.currentPage = 'registration';
        state.subPages.registration = 'pipeline';
      } else {
        state.currentPage = 'dashboard';
      }
      renderApp();
      showToast(`Welcome, ${matchedEmp.strEmpName} (${matchedEmp.strAccess})!`, 'success');
    } else {
      state.loginError = 'Invalid Employee Login ID/Name or Password. Please check your credentials and try again.';
      renderApp();
    }
  }
};