import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

/**
 * Glucose trend line chart.
 * Accepts either:
 *  - data.readings: array of { reading_date, value, time_slot } objects (dashboard), or
 *  - data.values:   array of numbers (report aggregates)
 * Points are labelled by index so the report series still plots distinctly.
 */
export function GlucoseChart({ data, title }) {
  const readings = data?.readings || [];
  const values = data?.values || [];

  // Normalise to an array of { date, value, timeSlot, index }
  let chartData = [];
  if (readings.length > 0) {
    chartData = [...readings]
      .sort((a, b) => new Date(a.reading_date) - new Date(b.reading_date))
      .map((reading, index) => ({
        date: new Date(reading.reading_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        label: reading.time_slot || `#${index + 1}`,
        value: reading.value,
        timeSlot: reading.time_slot,
        fullDate: reading.reading_date,
        index,
      }));
  } else if (values.length > 0) {
    chartData = values.map((v, index) => ({
      date: `#${index + 1}`,
      label: `Reading ${index + 1}`,
      value: v,
      timeSlot: null,
      fullDate: null,
      index,
    }));
  }

  if (chartData.length === 0) {
    return (
      <div className="bg-gray-50 rounded-lg p-8 text-center">
        <p className="text-gray-500">No data available for chart</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
      <h3 className="text-lg font-semibold text-gray-800 mb-4">{title || 'Glucose Trend'}</h3>
      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis
              dataKey="date"
              stroke="#6b7280"
              fontSize={12}
              tickLine={false}
              axisLine={{ stroke: '#e5e7eb' }}
            />
            <YAxis
              stroke="#6b7280"
              fontSize={12}
              tickLine={false}
              axisLine={{ stroke: '#e5e7eb' }}
              domain={[0, 'dataMax + 50']}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#fff',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
              }}
              formatter={(value) => [`${value} mg/dl`, 'Glucose']}
              labelFormatter={(label, payload) => payload?.[0]?.payload?.label || label}
            />
            <Legend />
            <Line
              type="monotone"
              dataKey="value"
              stroke="#0f766e"
              strokeWidth={2}
              dot={{ fill: '#0f766e', strokeWidth: 2, r: 4 }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
