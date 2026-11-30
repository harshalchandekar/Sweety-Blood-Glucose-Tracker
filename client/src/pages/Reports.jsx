import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getDailyReport, getMTDReport, getMonthlyReport } from '../api/reports';
import { GlucoseChart } from '../components/GlucoseChart';

const Reports = () => {
  const { user } = useAuth();
  const [report, setReport] = useState(null);
  const [reportType, setReportType] = useState('daily'); // daily, mtd, monthly
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadReport = async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      let data;
      if (reportType === 'daily') {
        data = await getDailyReport(selectedDate);
      } else if (reportType === 'mtd') {
        data = await getMTDReport(selectedDate);
      } else if (reportType === 'monthly') {
        data = await getMonthlyReport();
      }
      setReport(data);
    } catch (err) {
      setError('Failed to load report');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      loadReport();
    }
  }, [user, reportType, selectedDate]);

  return (
    <section className="bg-white rounded-xl border border-gray-200 p-8 shadow-sm">
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 text-center mb-2">Reports</h1>
        <div className="flex justify-center gap-2">
          {['daily', 'mtd', 'monthly'].map((type) => (
            <button
              key={type}
              onClick={() => setReportType(type)}
              className={`px-4 py-2 rounded-md ${
                reportType === type
                  ? 'bg-teal-600 text-white'
                  : 'bg-gray-200 text-gray-700'
              }`}
            >
              {type === 'daily' ? 'Daily' : type === 'mtd' ? 'Month-to-Date' : 'Previous Month'}
            </button>
          ))}
        </div>
      </header>

      {loading && <p className="text-center py-8">Loading report...</p>}
      {error && <p className="text-red-600 text-center py-8">{error}</p>}

      {report && (
        <div className="space-y-4">
          {/* Chart */}
          <GlucoseChart
            data={report}
            title="Glucose Readings"
            className="mb-6"
          />

          {/* Summary stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-gray-50 rounded-lg p-4 text-center">
              <p className="text-sm text-gray-600 mb-1">Average</p>
              <p className="text-xl font-semibold">{report.average}</p>
            </div>
            <div className="bg-gray-50 rounded-lg p-4 text-center">
              <p className="text-sm text-gray-600 mb-1">Highest</p>
              <p className="text-xl font-semibold">{report.highest}</p>
            </div>
            <div className="bg-gray-50 rounded-lg p-4 text-center">
              <p className="text-sm text-gray-600 mb-1">Lowest</p>
              <p className="text-xl font-semibold">{report.lowest}</p>
            </div>
            <div className="bg-gray-50 rounded-lg p-4 text-center">
              <p className="text-sm text-gray-600 mb-1">Count</p>
              <p className="text-xl font-semibold">{report.count}</p>
            </div>
          </div>

          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="text-lg font-medium text-gray-800 mb-3">Values</h3>
            <div className="flex gap-2 flex-wrap">
              {report.values.map((value, idx) => (
                <span
                  key={idx}
                  className="bg-teal-100 text-teal-800 px-3 py-1 rounded-full text-sm font-medium"
                >
                  {value}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default Reports;