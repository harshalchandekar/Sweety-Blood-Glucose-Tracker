import { useState } from 'react';
import { Label } from './InputField';

const TIME_SLOTS = ['Morning', 'After breakfast', 'After lunch', 'After dinner'];

export const validateReadingForm = ({ reading_date, time_slot, value }) => {
  // 1. Value is required
  if (value === '' || value === null || value === undefined) return 'Please enter a glucose value.';

  // 2. Value must be between 40 and 600
  const numValue = Number(value);
  if (!Number.isInteger(numValue) || numValue < 40 || numValue > 600) {
    return 'Value must be between 40 and 600 mg/dl.';
  }

  // 3. Date validation - check if valid date and not in future
  if (reading_date) {
    const input = new Date(reading_date);
    // Check if it's a valid date (NaN check - handles "31 February" etc.)
    if (isNaN(input.getTime())) {
      return 'Please enter a valid date.';
    }
    const today = new Date();
    // Normalize both to UTC date-only comparison
    const inputNormalized = new Date(Date.UTC(input.getUTCFullYear(), input.getUTCMonth(), input.getUTCDate()));
    const todayNormalized = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
    if (inputNormalized > todayNormalized) return 'Date cannot be in the future.';
  }
  return null;
};

export const ReadingForm = ({ onSubmit, existingReadings = [] }) => {
  const [form, setForm] = useState({ reading_date: '', time_slot: '', value: '' });
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const validationError = validateReadingForm(form);
    if (validationError) {
      setError(validationError);
      return;
    }

    // Duplicate slot on same date
    const sameDate = existingReadings.filter((r) => r.reading_date === form.reading_date);
    if (sameDate.some((r) => r.time_slot === form.time_slot)) {
      setError(`You already have an ${form.time_slot} reading for this date.`);
      return;
    }

    // Max 4 per day
    if (sameDate.length >= 4) {
      setError('You can add only 4 readings per day.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        reading_date: form.reading_date,
        time_slot: form.time_slot,
        value: Number(form.value),
      });
      setForm({ reading_date: '', time_slot: '', value: '' });
      setError(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add reading.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3" noValidate>
      <div>
        <Label htmlFor="reading_date">Date</Label>
        <input
          id="reading_date"
          name="reading_date"
          type="date"
          value={form.reading_date}
          onChange={handleChange}
          className="input-field"
          required
        />
      </div>
      <div>
        <Label htmlFor="time_slot">Time slot</Label>
        <select
          id="time_slot"
          name="time_slot"
          value={form.time_slot}
          onChange={handleChange}
          className="input-field"
          required
        >
          <option value="">Select time slot</option>
          {TIME_SLOTS.map((slot) => (
            <option key={slot} value={slot}>
              {slot === 'Morning' ? 'Morning (fasting)' : slot}
            </option>
          ))}
        </select>
      </div>
      <div>
        <Label htmlFor="value">Glucose value (mg/dl)</Label>
        <input
          id="value"
          name="value"
          type="number"
          min="40"
          max="600"
          value={form.value}
          onChange={handleChange}
          className="input-field"
          required
        />
      </div>
      {error && (
        <p role="alert" className="input-error">
          {error}
        </p>
      )}
      <button type="submit" className="w-full btn-primary py-2" disabled={submitting}>
        {submitting ? 'Adding...' : 'Add reading'}
      </button>
    </form>
  );
};