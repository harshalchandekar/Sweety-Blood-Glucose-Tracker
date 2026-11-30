import { describe, test, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Register from '../Register';
import { AuthProvider } from '../../context/AuthContext';
import { act } from 'react-dom/test-utils';

const renderWithAuth = (component) => render(<AuthProvider>{component}</AuthProvider>);

describe('Register Form', () => {
  test('shows error for empty name', async () => {
    renderWithAuth(<Register />);

    await userEvent.type(screen.getByLabelText(/email/i), 'test@example.com');
    await userEvent.type(screen.getByLabelText(/password/i), '123456');

    // Submit without name
    await userEvent.click(screen.getByRole('button', { name: /register/i }));

    expect(await screen.findByText(/please enter a name/i)).toBeInTheDocument();
  });

  test('shows error for short password', async () => {
    renderWithAuth(<Register />);

    await userEvent.type(screen.getByLabelText(/name/i), 'test');
    await userEvent.type(screen.getByLabelText(/email/i), 'test@example.com');
    await userEvent.type(screen.getByLabelText(/password/i), '123');

    await userEvent.click(screen.getByRole('button', { name: /register/i }));

    expect(await screen.findByText(/password must be at least 6 characters/i)).toBeInTheDocument();
  });

  test('shows error for invalid email format', async () => {
    renderWithAuth(<Register />);

    await userEvent.type(screen.getByLabelText(/name/i), 'test');
    await userEvent.type(screen.getByLabelText(/password/i), '123456');
    await userEvent.type(screen.getByLabelText(/email/i), 'invalid-email');

    await userEvent.click(screen.getByRole('button', { name: /register/i }));

    expect(await screen.findByText(/please enter an email/i)).toBeInTheDocument();
  });

  test('allows valid registration', async () => {
    renderWithAuth(<Register />);

    await userEvent.type(screen.getByLabelText(/name/i), 'John Doe');
    await userEvent.type(screen.getByLabelText(/email/i), 'john@example.com');
    await userEvent.type(screen.getByLabelText(/password/i), '123456');

    await userEvent.click(screen.getByRole('button', { name: /register/i }));

    // Should show loading state
    expect(await screen.findByText(/registering\.\.\./i)).toBeInTheDocument();
  });
});