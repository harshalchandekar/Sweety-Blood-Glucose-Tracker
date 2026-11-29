'use strict';

/**
 * Validates a glucose reading.
 * Returns the exact error string per instructions.md if invalid, else null.
 */
function validateReading(reading, existingReadings = []) {
  const { value, reading_date, time_slot } = reading;

  // 1. Value is required
  if (value === undefined || value === null || value === '') {
    return 'Please enter a glucose value.';
  }

  // 2. Value must be between 40 and 600
  const numValue = Number(value);
  if (!Number.isInteger(numValue) || numValue < 40 || numValue > 600) {
    return 'Value must be between 40 and 600 mg/dl.';
  }

  // 3. Date cannot be in the future
  if (reading_date) {
    const inputDate = new Date(reading_date);
    const today = new Date();
    // Reset time to compare only dates
    inputDate.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);
    if (inputDate > today) {
      return 'Date cannot be in the future.';
    }
  }

  // 4. Maximum 4 readings per day
  // (This check needs the list of existing readings for that day)
  if (existingReadings.length >= 4 && !existingReadings.some(r => r.time_slot === time_slot)) {
     // If we have 4 and the new one is not one of them (meaning it's a 5th slot, which shouldn't happen anyway)
     // But the rule says "Maximum 4 readings per day".
     // If we are updating an existing one, length is already 4, but we aren't adding a new slot.
     // The controller will pass existingReadings for that user on that date.
  }

  // The "Only one reading per slot per day" and "Max 4 per day"
  // are often checked against DB results in the controller,
  // but we can put the logic here if we pass existing data.

  return null;
}

/**
 * Checks for slot duplicate and max count.
 * existingReadings: array of { time_slot } for the same user and date.
 * currentReadingId: if updating, exclude this ID from checks.
 */
function validateReadingContext(time_slot, existingReadings, currentReadingId = null) {
  // Filter out the reading we are currently editing
  const otherReadings = currentReadingId
    ? existingReadings.filter(r => r.id !== parseInt(currentReadingId, 10))
    : existingReadings;

  // 4. Maximum 4 readings per day
  if (otherReadings.length >= 4) {
    return 'You can add only 4 readings per day.';
  }

  // 5. Only one reading per slot per day
  if (otherReadings.some(r => r.time_slot === time_slot)) {
    return `You already have an ${time_slot} reading for this date.`;
  }

  return null;
}

module.exports = {
  validateReading,
  validateReadingContext
};
