import { describe, test, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ReadingForm } from '../ReadingForm';

describe('ReadingForm', () => {
  const onSubmit = async (data) => data;

  test('shows error when value is empty', async () => {
    render(<ReadingForm onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText(/glucose value/i), { target: { value: '' } });

    await userEvent.click(screen.getByRole('button', { name: /add reading/i }));

    expect(await screen.findByText(/please enter a glucose value/i)).toBeInTheDocument();
  });

  test('shows error when value is out of range', async () => {
    render(<ReadingForm onSubmit={onSubmit} />);

    await userEvent.type(screen.getByLabelText(/glucose value/i), '700');

    await userEvent.click(screen.getByRole('button', { name: /add reading/i }));

    expect(await screen.findByText(/value must be between 40 and 600/i)).toBeInTheDocument();
  });

  test('shows error when date is in the future', async () => {
    render(<ReadingForm onSubmit={onSubmit} />);

    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().slice(0, 10);

    fireEvent.change(screen.getByLabelText(/date/i), { target: { value: tomorrowStr } });
    fireEvent.change(screen.getByLabelText(/time slot/i), { target: { value: 'Morning' } });
    fireEvent.change(screen.getByLabelText(/glucose value/i), { target: { value: '100' } });

    await userEvent.click(screen.getByRole('button', { name: /add reading/i }));

    expect(await screen.findByText(/date cannot be in the future/i)).toBeInTheDocument();
  });

  test('submits valid reading', async () => {
    render(<ReadingForm onSubmit={onSubmit} />);

    const today = new Date().toISOString().slice(0, 10);
    fireEvent.change(screen.getByLabelText(/date/i), { target: { value: today } });
    fireEvent.change(screen.getByLabelText(/time slot/i), { target: { value: 'Morning' } });
    fireEvent.change(screen.getByLabelText(/glucose value/i), { target: { value: '100' } });

    await userEvent.click(screen.getByRole('button', { name: /add reading/i }));

    expect(screen.queryByText(/please enter a glucose value/i)).not.toBeInTheDocument();
  });

  test('shows duplicate slot error', async () => {
    render(<ReadingForm onSubmit={onSubmit} existingReadings={[{ id: 1, reading_date: '2026-01-15', time_slot: 'Morning' }]} />);

    fireEvent.change(screen.getByLabelText(/date/i), { target: { value: '2026-01-15' } });
    fireEvent.change(screen.getByLabelText(/time slot/i), { target: { value: 'Morning' } });
    fireEvent.change(screen.getByLabelText(/glucose value/i), { target: { value: '100' } });

    await userEvent.click(screen.getByRole('button', { name: /add reading/i }));

    expect(await screen.findByText(/you already have an morning reading for this date/i)).toBeInTheDocument();
  });

  test('shows duplicate slot error when all 4 slots are taken', async () => {
    render(<ReadingForm onSubmit={onSubmit} existingReadings={[
      { id: 1, reading_date: '2026-01-15', time_slot: 'Morning' },
      { id: 2, reading_date: '2026-01-15', time_slot: 'After breakfast' },
      { id: 3, reading_date: '2026-01-15', time_slot: 'After lunch' },
      { id: 4, reading_date: '2026-01-15', time_slot: 'After dinner' },
    ]} />);

    fireEvent.change(screen.getByLabelText(/date/i), { target: { value: '2026-01-15' } });
    fireEvent.change(screen.getByLabelText(/time slot/i), { target: { value: 'Morning' } });
    fireEvent.change(screen.getByLabelText(/glucose value/i), { target: { value: '100' } });

    await userEvent.click(screen.getByRole('button', { name: /add reading/i }));

    // Since all slots are taken, duplicate slot check fires first
    expect(await screen.findByText(/you already have an morning reading for this date/i)).toBeInTheDocument();
  });
});