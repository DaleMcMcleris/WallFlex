import React, { useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  BookOpen,
  CalendarCheck,
  ChevronDown,
  Database,
  GraduationCap,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  Menu,
  School as SchoolIcon,
  Search,
  Settings,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useDb } from '@/contexts/DbContext';
import { cn, getInitials, ROLE_LABELS } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import type { AppRole } from '@/types/database';

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: AppRole[];
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard, roles: ['school_admin', 'school_head', 'bursar', 'teacher'] },
  { label: 'Parent Portal', to: '/parent-portal', icon: HeartHandshake, roles: ['parent', 'school_admin'] },
  { label: 'Learners', to: '/learners', icon: Users, roles: ['school_admin', 'school_head', 'bursar', 'teacher'] },
  { label: 'Grades & Classes', to: '/classes', icon: SchoolIcon, roles: ['school_admin', 'school_head', 'teacher'] },
  { label: 'Subjects', to: '/subjects', icon: BookOpen, roles: ['school_admin', 'school_head', 'teacher'] },
  { label: 'School Fees', to: '/fees', icon: Wallet, roles: ['school_admin', 'school_head', 'bursar'] },
  { label: 'Attendance', to: '/attendance', icon: CalendarCheck, roles: ['school_admin', 'school_head', 'teacher'] },
  { label: 'Academics', to: '/academics', icon: GraduationCap, roles: ['school_admin', 'school_head', 'teacher'] },
  { label: 'Reports', to: '/reports', icon: BarChart3, roles: ['school_admin', 'school_head', 'bursar'] },
  { label: 'Settings', to: '/settings', icon: Settings, roles: ['school_admin'] },
];

export function AppLayout() {
  const { user, signOut, signInAsDemoUser, mode } = useAuth();
  const { db, school, selectedYearId, selectedTermId, setSelectedYearId, setSelectedTermId } = useDb();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const visibleNav = useMemo(
    () =>
      NAV_ITEMS.filter((item) =>
        user?.roles.some((r) => item.roles.includes(r)),
      ),
    [user],
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || !user) return [];
    const canSeeAll = user.roles.some((r) =>
      ['school_admin', 'school_head', 'bursar'].includes(r),
    );
    const parentGuardianId = user.guardian_id;
    const linkedLearnerIds = parentGuardianId
      ? new Set(
          db.learner_guardians
            .filter((lg) => lg.guardian_id === parentGuardianId)
            .map((lg) => lg.learner_id),
        )
      : new Set<string>();

    return db.learners
      .filter((l) => {
        if (!canSeeAll && user.roles.includes('parent') && !linkedLearnerIds.has(l.id)) {
          return false;
        }
        return (
          `${l.first_name} ${l.surname}`.toLowerCase().includes(q) ||
          l.admission_number.toLowerCase().includes(q)
        );
      })
      .slice(0, 6);
  }, [searchQuery, db.learners, db.learner_guardians, user]);

  const yearTerms = db.terms.filter((t) => t.academic_year_id === selectedYearId);

  const rolePrimary = user?.roles[0] ?? 'school_admin';

  const SidebarContent = (
    <div className="flex h-full flex-col bg-slate-950 text-slate-300">
      {/* Brand */}
      <div className="flex h-16 items-center gap-2.5 px-5 border-b border-slate-800/80">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white font-bold text-sm shadow-sm">
          W
        </div>
        <div className="min-w-0">
          <div className="text-sm font-semibold text-white tracking-tight truncate">WallFlex</div>
          <div className="text-[11px] text-slate-400 truncate">School Management</div>
        </div>
        <button
          onClick={() => setSidebarOpen(false)}
          className="ml-auto lg:hidden text-slate-400 hover:text-white"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5" aria-label="Primary navigation">
        {visibleNav.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-blue-600/15 text-blue-400'
                    : 'text-slate-400 hover:bg-slate-900 hover:text-slate-100',
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* School Footer */}
      <div className="border-t border-slate-800/80 p-3">
        <div className="rounded-lg bg-slate-900/90 px-3 py-2.5">
          <div className="text-xs font-medium text-white truncate">{school.name}</div>
          <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-400">
            <Database className="h-3 w-3 text-blue-400" />
            <span>{mode === 'supabase' ? 'Supabase PostgreSQL' : 'Local Demo Database'}</span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-60 lg:flex-col no-print z-30">
        {SidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden no-print">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 w-64 shadow-2xl">{SidebarContent}</aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex flex-1 flex-col lg:pl-60 min-w-0">
        {/* Demo Mode Indicator Banner */}
        {mode === 'local-demo' && (
          <div className="no-print bg-blue-600 text-white px-4 py-1.5 text-xs flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Demo Mode:</strong> Running on a live local browser database with removable sample Zimbabwean school records. All balances, counts &amp; receipts are calculated dynamically.
            </span>
            <Link to="/settings" className="underline underline-offset-2 font-medium hover:text-blue-100">
              Manage / Clear Demo Data →
            </Link>
          </div>
        )}

        {/* Top Navbar */}
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-slate-200/80 bg-white/95 backdrop-blur px-4 sm:px-6 no-print">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          {/* Global Learner Search */}
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              placeholder="Search learner by name or admission no..."
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
            />
            {searchFocused && searchQuery.trim().length > 0 && (
              <div className="absolute left-0 right-0 top-10 rounded-xl border border-slate-200 bg-white shadow-lg overflow-hidden z-40">
                {searchResults.length === 0 ? (
                  <div className="px-4 py-3 text-xs text-slate-500">No matching learners found.</div>
                ) : (
                  searchResults.map((l) => {
                    const cls = db.classes.find((c) => c.id === l.current_class_id);
                    return (
                      <button
                        key={l.id}
                        type="button"
                        onMouseDown={() => {
                          navigate(`/learners/${l.id}`);
                          setSearchQuery('');
                        }}
                        className="w-full flex items-center justify-between px-4 py-2.5 text-left hover:bg-slate-50 border-b border-slate-100 last:border-0 cursor-pointer"
                      >
                        <div>
                          <div className="text-sm font-medium text-slate-900">
                            {l.first_name} {l.surname}
                          </div>
                          <div className="text-xs text-slate-500">
                            {l.admission_number} • {cls?.name ?? 'Unassigned'}
                          </div>
                        </div>
                        <Badge variant="blue">View</Badge>
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>

          {/* Academic Year & Term Filters */}
          <div className="hidden md:flex items-center gap-2">
            <select
              aria-label="Select academic year"
              value={selectedYearId}
              onChange={(e) => setSelectedYearId(e.target.value)}
              className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
            >
              {db.academic_years.map((y) => (
                <option key={y.id} value={y.id}>{y.name}</option>
              ))}
            </select>
            <select
              aria-label="Select term"
              value={selectedTermId}
              onChange={(e) => setSelectedTermId(e.target.value)}
              className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
            >
              <option value="">All Terms</option>
              {yearTerms.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>

          {/* Notifications */}
          <div className="relative">
            <button
              onClick={() => setNotifOpen((o) => !o)}
              className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              aria-label="View school announcements"
            >
              <Bell className="h-4.5 w-4.5" />
              {db.announcements.length > 0 && (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-blue-600" />
              )}
            </button>
            {notifOpen && (
              <div className="absolute right-0 top-11 w-80 rounded-xl border border-slate-200 bg-white shadow-xl z-40 overflow-hidden">
                <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-100">
                  <span className="text-xs font-semibold text-slate-900">School Announcements</span>
                  <button onClick={() => setNotifOpen(false)} className="text-xs text-slate-400 hover:text-slate-700 cursor-pointer">Close</button>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                  {db.announcements.length === 0 ? (
                    <div className="p-4 text-xs text-slate-500">No announcements.</div>
                  ) : (
                    db.announcements.map((a) => (
                      <div key={a.id} className="p-3.5 hover:bg-slate-50">
                        <div className="text-xs font-semibold text-slate-900">{a.title}</div>
                        <div className="mt-1 text-xs text-slate-600 line-clamp-2">{a.body}</div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* User Profile & Demo Role Switcher */}
          <div className="relative">
            <button
              onClick={() => setMenuOpen((o) => !o)}
              className="flex items-center gap-2 rounded-lg pl-1 pr-2 py-1 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-900 text-white text-xs font-semibold">
                {getInitials(user?.full_name ?? 'WF')}
              </div>
              <div className="hidden sm:block text-left">
                <div className="text-xs font-semibold text-slate-900 leading-tight">{user?.full_name}</div>
                <div className="text-[10px] text-slate-500 leading-tight">{ROLE_LABELS[rolePrimary]}</div>
              </div>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-11 w-64 rounded-xl border border-slate-200 bg-white shadow-xl z-40 overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-100">
                  <div className="text-xs font-semibold text-slate-900">{user?.full_name}</div>
                  <div className="text-[11px] text-slate-500 truncate">{user?.email}</div>
                  <Badge variant="blue" className="mt-1.5">{ROLE_LABELS[rolePrimary]}</Badge>
                </div>
                {mode === 'local-demo' && (
                  <div className="p-2 border-b border-slate-100">
                    <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Switch Demo Role
                    </div>
                    {db.profiles.slice(0, 5).map((p) => (
                      <button
                        key={p.id}
                        onClick={() => {
                          signInAsDemoUser(p.id);
                          setMenuOpen(false);
                          navigate(p.roles[0] === 'parent' ? '/parent-portal' : '/');
                        }}
                        className={cn(
                          'w-full flex items-center justify-between rounded-md px-2 py-1.5 text-xs text-left hover:bg-slate-50 cursor-pointer',
                          p.id === user?.id && 'bg-blue-50 text-blue-700 font-medium',
                        )}
                      >
                        <span className="truncate">{ROLE_LABELS[p.roles[0]]}</span>
                        <span className="text-[10px] text-slate-400 ml-2 truncate">{p.full_name.split(' ')[0]}</span>
                      </button>
                    ))}
                  </div>
                )}
                <div className="p-1.5">
                  <button
                    onClick={async () => {
                      setMenuOpen(false);
                      await signOut();
                      navigate('/login');
                    }}
                    className="w-full flex items-center gap-2 rounded-md px-2.5 py-2 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Page Outlet */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
