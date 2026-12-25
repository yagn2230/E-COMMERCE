import { act, renderHook, waitFor } from '@testing-library/react';
import useOrder from './useOrder';

describe('useOrder place-order errors', () => {
  const originalFetch = global.fetch;
  const originalConsoleError = console.error;

  beforeEach(() => {
    global.fetch = jest.fn();
    console.error = jest.fn();
  });

  afterEach(() => {
    global.fetch = originalFetch;
    console.error = originalConsoleError;
  });

  test('preserves the API validation message for a 400 response', async () => {
    global.fetch.mockResolvedValue({
      ok: false,
      status: 400,
      text: async () => JSON.stringify({ message: 'Insufficient stock for Chair' }),
    });
    const { result } = renderHook(() => useOrder());

    await act(async () => {
      await expect(result.current.placeOrder({})).rejects.toThrow('Insufficient stock for Chair');
    });

    const [, requestOptions] = global.fetch.mock.calls[0];
    const { requestId } = JSON.parse(requestOptions.body);
    expect(typeof requestId).toBe('string');
    expect(requestId.trim().length).toBeGreaterThanOrEqual(8);
    expect(requestId.length).toBeLessThanOrEqual(128);
    expect(requestOptions.headers['Idempotency-Key']).toBe(requestId);

    await waitFor(() => {
      expect(result.current.error).toBe('Insufficient stock for Chair');
    });
  });

  test('reports the HTTP status if the API returns a non-JSON error page', async () => {
    global.fetch.mockResolvedValue({
      ok: false,
      status: 404,
      text: async () => '<html>Not Found</html>',
    });
    const { result } = renderHook(() => useOrder());

    await act(async () => {
      await expect(result.current.placeOrder({})).rejects.toThrow('Failed to place order (HTTP 404)');
    });
  });
});
