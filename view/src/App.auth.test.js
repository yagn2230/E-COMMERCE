import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from './App';

const jsonResponse = (body) => ({
  ok: true,
  json: async () => body,
});

describe('login session verification', () => {
  const originalFetch = global.fetch;
  const originalAlert = window.alert;
  const originalConsoleError = console.error;

  beforeEach(() => {
    window.history.replaceState({}, '', '/login');
    window.alert = jest.fn();
    console.error = jest.fn();
  });

  afterEach(() => {
    global.fetch = originalFetch;
    window.alert = originalAlert;
    console.error = originalConsoleError;
    window.history.replaceState({}, '', '/');
  });

  test('does not mark the user signed in if the server does not restore the session', async () => {
    global.fetch = jest.fn()
      .mockResolvedValueOnce(jsonResponse({ user: null }))
      .mockResolvedValueOnce(jsonResponse({
        user: { id: 'user-id', name: 'Test User', role: 'user' },
      }))
      .mockResolvedValueOnce(jsonResponse({ user: null }));

    render(<App />);

    fireEvent.change(await screen.findByPlaceholderText('Email'), {
      target: { value: 'test@example.com' },
    });
    fireEvent.change(screen.getByPlaceholderText('Password'), {
      target: { value: 'password' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Login' }));

    await waitFor(() => {
      expect(window.alert).toHaveBeenCalledWith(
        'Your session could not be confirmed. Please try logging in again.'
      );
    });
    expect(screen.getByPlaceholderText('Email')).toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledTimes(3);
  });
});
