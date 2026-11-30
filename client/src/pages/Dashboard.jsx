import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { getReadings, createReading, deleteReading } from '../api/readings';
import { getDailyReport, getMTDReport, getMonthlyReport } from '../api/reports';
import { ReadingForm } from '../components/ReadingForm';
import { GlucoseChart } from '../components/GlucoseChart';
import {
  LayoutDashboard,
  BarChart3,
  Plus,
  LogOut,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Clock,
  TrendingUp,
  Droplet,
  Sun,
  Moon,
  Utensils,
  MoonStar,
  Trash2,
  Settings,
  Bell,
  User,
  ArrowUpRight,
  Activity,
  Heart,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const TIME_SLOTS = ['Morning', 'After breakfast', 'After lunch', 'After dinner'];
const SLOT_ICONS = { Morning: Sun, 'After breakfast': Utensils, 'After lunch': Utensils, 'After dinner': MoonStar };
const SLOT_COLORS = { Morning: '#f59e0b', 'After breakfast': '#10b981', 'After lunch': '#3b82f6', 'After dinner': '#8b5cf6' };

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [view, setView] = useState('dashboard');
  const [readings, setReadings] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, totalItems: 0, totalPages: 1 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [reportType, setReportType] = useState('daily');
  const [report, setReport] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [reportLoading, setReportLoading] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [stats, setStats] = useState({ total: 0, avg: 0, highest: 0, lowest: 0 });
  const mainRef = useRef(null);

  useEffect(() => {
    if (user) {
      loadReadings();
      loadStats();
    }
  }, [user, pagination.page]);

  useEffect(() => {
    if (user && view === 'reports') {
      loadReport();
    }
  }, [user, view, reportType, selectedDate]);

  const loadReadings = async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const data = await getReadings(pagination.page, pagination.limit);
      setReadings(data.readings || []);
      setPagination(data.pagination || pagination);
    } catch (err) {
      setError('Failed to load readings');
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const data = await getReadings(1, 100);
      const all = data.readings || [];
      if (all.length > 0) {
        const values = all.map(r => r.value);
        setStats({
          total: all.length,
          avg: Math.round(values.reduce((a, b) => a + b, 0) / values.length),
          highest: Math.max(...values),
          lowest: Math.min(...values),
        });
      }
    } catch (err) {
      // silent
    }
  };

  const loadReport = async () => {
    if (!user) return;
    setReportLoading(true);
    setError(null);
    try {
      let data;
      if (reportType === 'daily') data = await getDailyReport(selectedDate);
      else if (reportType === 'mtd') data = await getMTDReport(selectedDate);
      else data = await getMonthlyReport();
      setReport(data);
    } catch (err) {
      setError('Failed to load report');
    } finally {
      setReportLoading(false);
    }
  };

  const handleAddReading = async (reading) => {
    await createReading(reading);
    await loadReadings();
    await loadStats();
    setShowAddModal(false);
  };

  const handleDelete = async (id) => {
    try {
      await deleteReading(id);
      await loadReadings();
      await loadStats();
    } catch (err) {
      setError('Failed to delete reading');
    }
  };

  const navigate = (v) => {
    setView(v);
    setMobileOpen(false);
    mainRef.current?.scrollTo({ top: 0 });
  };

  const formatDate = (d) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar - Desktop */}
      <motion.aside
        initial={{ x: -100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="hidden lg:flex flex-col w-64 bg-white border-r border-gray-200 fixed inset-y-0 left-0 z-40"
      >
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-teal-700 flex items-center justify-center flex-shrink-0">
            <Droplet className="w-6 h-6 text-white" fill="currentColor" />
          </div>
          <div className="min-w-0">
            <p className="text-xl font-bold text-gray-900 leading-tight">Sweety</p>
            <p className="text-[10px] font-medium text-teal-600 uppercase tracking-wider">Blood Glucose Tracker</p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">Menu</p>
          {[
            { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
            { id: 'reports', label: 'Reports', icon: BarChart3 },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => navigate(id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${view === id
                  ? 'bg-teal-50 text-teal-700'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
            >
              <Icon className="w-5 h-5" strokeWidth={view === id ? 2.5 : 2} />
              {label}
            </button>
          ))}
        </nav>

        <div className="p-3 border-t border-gray-100">
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-gray-50">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-teal-400 to-teal-600 flex items-center justify-center text-white font-semibold text-sm">
              {user?.name?.[0] || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{user?.name || 'User'}</p>
              <p className="text-xs text-gray-500 truncate">{user?.email || ''}</p>
            </div>
            <button
              onClick={logout}
              className="p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
              aria-label="Logout"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </motion.aside>

      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 lg:hidden"
            />
            <motion.aside
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed inset-y-0 left-0 w-72 bg-white z-50 lg:hidden flex flex-col"
            >
              <div className="p-6 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-teal-700 flex items-center justify-center flex-shrink-0">
                    <Droplet className="w-6 h-6 text-white" fill="currentColor" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xl font-bold text-gray-900 leading-tight">Sweety</p>
                    <p className="text-[10px] font-medium text-teal-600 uppercase tracking-wider">Blood Glucose Tracker</p>
                  </div>
                </div>
                <button onClick={() => setMobileOpen(false)} className="p-2 rounded-lg hover:bg-gray-100">
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>
              <nav className="flex-1 px-3 py-4 space-y-1">
                {[
                  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
                  { id: 'reports', label: 'Reports', icon: BarChart3 },
                ].map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    onClick={() => navigate(id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${view === id
                        ? 'bg-teal-50 text-teal-700'
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                      }`}
                  >
                    <Icon className="w-5 h-5" />
                    {label}
                  </button>
                ))}
              </nav>
              <div className="p-3 border-t border-gray-100">
                <button onClick={logout} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50">
                  <LogOut className="w-5 h-5" />
                  Logout
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 lg:ml-64 flex flex-col min-h-screen">
        {/* Top Bar */}
        <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
          <div className="flex items-center justify-between px-4 py-3 lg:px-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileOpen(true)}
                className="lg:hidden p-2 rounded-lg hover:bg-gray-100"
                aria-label="Open menu"
              >
                <Menu className="w-6 h-6 text-gray-600" />
              </button>
              <h1 className="text-lg lg:text-xl font-bold text-gray-900">
                {view === 'dashboard' ? 'Dashboard' : 'Reports'}
              </h1>
            </div>
            <div className="flex items-center gap-3">
              {view === 'dashboard' && (
                <button
                  onClick={() => setShowAddModal(true)}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span className="hidden sm:inline">Add Reading</span>
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Scrollable Content */}
        <main ref={mainRef} className="flex-1 overflow-y-auto">
          <div className="p-4 lg:p-6 max-w-7xl mx-auto">
            <AnimatePresence mode="wait">
              {view === 'dashboard' ? (
                <motion.div
                  key="dashboard"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-6"
                >
                  {/* Stats Cards */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      { label: 'Total Readings', value: stats.total, icon: Droplet, color: 'teal' },
                      { label: 'Average', value: `${stats.avg}`, unit: 'mg/dl', icon: Activity, color: 'blue' },
                      { label: 'Highest', value: `${stats.highest}`, unit: 'mg/dl', icon: TrendingUp, color: 'rose' },
                      { label: 'Lowest', value: `${stats.lowest}`, unit: 'mg/dl', icon: Heart, color: 'green' },
                    ].map(({ label, value, unit, icon: Icon, color }, i) => (
                      <motion.div
                        key={label}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.1 }}
                        className={`bg-white rounded-2xl p-4 lg:p-5 shadow-sm border border-gray-100`}
                      >
                        <div className="flex items-start justify-between">
                          <div className={`p-2.5 rounded-xl bg-${color}-50`}>
                            <Icon className={`w-5 h-5 text-${color}-600`} />
                          </div>
                        </div>
                        <p className="mt-3 text-2xl lg:text-3xl font-bold text-gray-900">
                          {value}
                          {unit && <span className="text-sm font-medium text-gray-400 ml-1">{unit}</span>}
                        </p>
                        <p className="mt-1 text-sm text-gray-500">{label}</p>
                      </motion.div>
                    ))}
                  </div>

                  {/* Chart */}
                  <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 lg:p-6">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">Glucose Trend</h2>
                    <GlucoseChart data={{ readings }} title="" className="!border-0 !shadow-none !p-0" />
                  </div>

                  {/* Readings List */}
                  <div className="bg-white rounded-2xl shadow-sm border border-gray-100">
                    <div className="p-4 lg:p-6 border-b border-gray-100 flex items-center justify-between">
                      <h2 className="text-lg font-semibold text-gray-900">Recent Readings</h2>
                      <div className="flex items-center gap-2 text-sm text-gray-500">
                        <button
                          onClick={() => setPagination(p => ({ ...p, page: p.page - 1 }))}
                          disabled={pagination.page <= 1}
                          className="p-1.5 rounded-lg hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <span>{pagination.page} / {pagination.totalPages || 1}</span>
                        <button
                          onClick={() => setPagination(p => ({ ...p, page: p.page + 1 }))}
                          disabled={pagination.page >= pagination.totalPages}
                          className="p-1.5 rounded-lg hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {loading ? (
                      <div className="p-8 text-center text-gray-500">Loading...</div>
                    ) : error ? (
                      <div className="p-8 text-center text-red-500">{error}</div>
                    ) : readings.length === 0 ? (
                      <div className="p-8 text-center">
                        <Droplet className="w-12 h-12 mx-auto text-gray-300 mb-3" />
                        <p className="text-gray-500">No readings yet. Add your first reading!</p>
                      </div>
                    ) : (
                      <div className="divide-y divide-gray-100">
                        {readings.map((reading, i) => {
                          const Icon = SLOT_ICONS[reading.time_slot] || Clock;
                          const color = SLOT_COLORS[reading.time_slot] || '#6b7280';
                          return (
                            <motion.div
                              key={reading.id}
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: i * 0.05 }}
                              className="p-4 lg:px-6 flex items-center gap-4 hover:bg-gray-50 transition-colors group"
                            >
                              <div
                                className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                                style={{ backgroundColor: `${color}15` }}
                              >
                                <Icon className="w-5 h-5" style={{ color }} />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-gray-900">{reading.time_slot}</p>
                                <p className="text-sm text-gray-500">{formatDate(reading.reading_date)}</p>
                              </div>
                              <div className="text-right">
                                <p className="text-lg font-bold text-gray-900">{reading.value}<span className="text-xs font-medium text-gray-400 ml-1">mg/dl</span></p>
                              </div>
                              <button
                                onClick={() => handleDelete(reading.id)}
                                className="p-2 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-all"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </motion.div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="reports"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-6"
                >
                  {/* Report Type Tabs */}
                  <div className="flex gap-2 p-1 bg-gray-100 rounded-xl w-fit">
                    {[
                      { id: 'daily', label: 'Daily', icon: Sun },
                      { id: 'mtd', label: 'Month-to-Date', icon: Calendar },
                      { id: 'monthly', label: 'Previous Month', icon: Moon },
                    ].map(({ id, label, icon: Icon }) => (
                      <button
                        key={id}
                        onClick={() => setReportType(id)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${reportType === id
                            ? 'bg-white text-teal-700 shadow-sm'
                            : 'text-gray-600 hover:text-gray-900'
                          }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span className="hidden sm:inline">{label}</span>
                      </button>
                    ))}
                  </div>

                  {/* Date Picker */}
                  {reportType !== 'monthly' && (
                    <div className="flex items-center gap-3">
                      <label className="text-sm font-medium text-gray-700">Select Date:</label>
                      <input
                        type="date"
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                        max={new Date().toISOString().slice(0, 10)}
                        className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent outline-none"
                      />
                    </div>
                  )}

                  {/* Report Content */}
                  {reportLoading ? (
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-12 text-center text-gray-500">
                      Loading report...
                    </div>
                  ) : error ? (
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-12 text-center text-red-500">
                      {error}
                    </div>
                  ) : report ? (
                    <>
                      {/* Stats Grid */}
                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        {[
                          { label: 'Average', value: report.average, icon: Activity },
                          { label: 'Highest', value: report.highest, icon: TrendingUp },
                          { label: 'Lowest', value: report.lowest, icon: Heart },
                          { label: 'Count', value: report.count, icon: Droplet },
                        ].map(({ label, value, icon: Icon }) => (
                          <div key={label} className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
                            <Icon className="w-5 h-5 text-teal-600 mb-2" />
                            <p className="text-2xl font-bold text-gray-900">{value ?? '—'}</p>
                            <p className="text-sm text-gray-500 mt-1">{label}</p>
                          </div>
                        ))}
                      </div>

                      {/* Chart */}
                      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 lg:p-6">
                        <h2 className="text-lg font-semibold text-gray-900 mb-4">Glucose Trend</h2>
                        <GlucoseChart
                          data={report?.values ? { values: report.values } : { values: [] }}
                          title=""
                          className="!border-0 !shadow-none !p-0"
                        />
                      </div>

                      {/* Values */}
                      {report.values && report.values.length > 0 && (
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 lg:p-6">
                          <h2 className="text-lg font-semibold text-gray-900 mb-4">Reading Values</h2>
                          <div className="flex flex-wrap gap-2">
                            {report.values.map((value, i) => (
                              <span
                                key={i}
                                className="px-3 py-1.5 bg-teal-50 text-teal-700 rounded-lg text-sm font-medium"
                              >
                                {value} mg/dl
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-12 text-center text-gray-500">
                      Select a report type to view data
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </main>
      </div>

      {/* Add Reading Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddModal(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <h2 className="text-xl font-semibold text-gray-900">Add Reading</h2>
                <button onClick={() => setShowAddModal(false)} className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>
              <div className="p-6">
                <ReadingForm onSubmit={handleAddReading} existingReadings={readings} />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}