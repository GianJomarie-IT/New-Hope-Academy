import {
  state,
  getLogoSVG,
  canAccessPage,
  getPositionName
} from '../core/app-core.js';

// =========================================================================
// MODULE 2: components/app-shell.js — Navigation Sidebar, Header & Layout
// =========================================================================
export const AppShell = {
  render(contentHtml) {
    const user = state.currentUser;
    const navItems = [
      { id: 'dashboard', label: 'Home & Dashboard', icon: 'layout-dashboard', desc: 'KPIs & School Overview' },
      { id: 'registration', label: 'Registration & Admissions', icon: 'clipboard-check', desc: 'Enroll, Verify & Cashier OR' },
      { id: 'students', label: 'Student Directory', icon: 'users', desc: '12 Blocks & Student Files' },
      { id: 'staff', label: 'Staff & Role Access', icon: 'shield-check', desc: 'Employees & Permissions' },
      { id: 'tutor', label: 'Tutor Block Portal', icon: 'book-open-check', desc: 'Homeroom & Consultations' },
      { id: 'academics', label: 'Subjects, SQL & Modules', icon: 'database', desc: 'Courses, SQL Tables & Code' }
    ].filter(item => canAccessPage(item.id));

    const currentNav = navItems.find(n => n.id === state.currentPage) || navItems[0];

    const sidebarLinks = navItems.map(item => {
      const active = state.currentPage === item.id;
      return `
        <button
          onclick="AppRouter.navigateTo('${item.id}')"
          class="w-full text-left px-3.5 py-3 rounded-xl transition flex items-center gap-3 cursor-pointer ${
            active
              ? 'bg-gradient-to-r from-[#054A91] to-[#1E847F] text-white shadow-md'
              : 'text-slate-600 hover:bg-slate-100 hover:text-[#054A91]'
          }"
        >
          <i data-lucide="${item.icon}" class="w-5 h-5 shrink-0 ${active ? 'text-[#F7A823]' : 'text-slate-400'}"></i>
          <div class="min-w-0 flex-1">
            <div class="text-xs sm:text-sm font-semibold truncate">${item.label}</div>
            <div class="text-[10px] truncate ${active ? 'text-blue-100' : 'text-slate-400'}">${item.desc}</div>
          </div>
        </button>
      `;
    }).join('');

    return `
      <div class="min-h-screen flex bg-[#F4F8FB]">
        <!-- Mobile Sidebar Backdrop -->
        ${state.sidebarOpen ? `
          <div onclick="AppRouter.toggleSidebar()" class="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-30 lg:hidden"></div>
        ` : ''}

        <!-- Persistent Navigation Sidebar -->
        <aside class="fixed lg:static inset-y-0 left-0 z-40 w-72 bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-200 ease-in-out ${
          state.sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }">
          <div>
            <!-- Brand Header -->
            <div class="p-5 border-b border-slate-100 flex items-center justify-between">
              ${getLogoSVG(40, true)}
              <button onclick="AppRouter.toggleSidebar()" class="lg:hidden p-2 rounded-lg text-slate-400 hover:bg-slate-100">
                <i data-lucide="x" class="w-5 h-5"></i>
              </button>
            </div>

            <!-- Active User Role Card -->
            <div class="p-4 mx-3 mt-4 rounded-2xl bg-gradient-to-br from-[#F4F8FB] to-emerald-50/50 border border-slate-200/80">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-xl bg-[#054A91] text-white font-bold flex items-center justify-center text-sm shrink-0">
                  ${(user.strEmpName || 'U').substring(0, 2).toUpperCase()}
                </div>
                <div class="min-w-0">
                  <div class="text-xs font-bold text-slate-800 truncate">${user.strEmpName}</div>
                  <div class="text-[11px] text-slate-500 truncate">${getPositionName(user.lngEmpPositionID)}</div>
                </div>
              </div>
              <div class="mt-3 flex flex-wrap items-center gap-1.5">
                <span class="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#054A91]/10 text-[#054A91]">
                  ${user.strAccess}
                </span>
                <span class="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#2A9D8F]/15 text-[#1E847F]">
                  ${user.strAssignedBlock || 'All Blocks'}
                </span>
              </div>
            </div>

            <!-- Navigation Menu -->
            <nav class="p-3 mt-2 space-y-1">
              ${sidebarLinks}
            </nav>
          </div>

          <!-- Sidebar Footer -->
          <div class="p-4 border-t border-slate-100 space-y-2">
            <div class="flex items-center justify-between px-2 text-[11px] text-slate-500">
              <span class="flex items-center gap-1.5">
                <span class="w-2 h-2 rounded-full bg-[#41C37E] animate-pulse"></span>
                PostgreSQL SQL Connect
              </span>
              <span class="font-mono text-[10px] text-slate-400">${user.strEmpLoginCode || `EMP-${user.lngEmpID}`}</span>
            </div>
            <button
              onclick="AppRouter.logout()"
              class="w-full py-2.5 px-3 rounded-xl border border-rose-200 bg-rose-50/70 hover:bg-rose-100 text-rose-700 font-semibold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <i data-lucide="log-out" class="w-4 h-4"></i>
              <span>Sign Out</span>
            </button>
          </div>
        </aside>

        <!-- Main Content Workspace -->
        <div class="flex-1 flex flex-col min-w-0">
          <!-- Top App Bar -->
          <header class="bg-white/90 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-8 py-4 sticky top-0 z-20 flex items-center justify-between gap-4">
            <div class="flex items-center gap-3 min-w-0">
              <button onclick="AppRouter.toggleSidebar()" class="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50">
                <i data-lucide="menu" class="w-5 h-5"></i>
              </button>
              <div class="min-w-0">
                <h1 class="text-base sm:text-xl font-extrabold text-[#054A91] truncate">${currentNav ? currentNav.label : 'New Hope Academy'}</h1>
                <p class="text-xs text-slate-500 truncate hidden sm:block">New Hope Academy • Elementary School Management (Grades 1–6)</p>
              </div>
            </div>

            <div class="flex items-center gap-2 sm:gap-3 shrink-0">
              <button
                onclick="AppRouter.refreshSql()"
                title="Sync latest PostgreSQL rows"
                class="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <i data-lucide="refresh-cw" class="w-3.5 h-3.5 text-[#054A91]"></i>
                <span class="hidden sm:inline">Refresh SQL</span>
              </button>
              <span class="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[#1E847F] text-xs font-semibold">
                <i data-lucide="database" class="w-3.5 h-3.5"></i>
                SQL Connect Active
              </span>
            </div>
          </header>

          <!-- Dynamic Page View -->
          <main class="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
            ${contentHtml}
          </main>
        </div>
      </div>
    `;
  }
};