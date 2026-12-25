import { act, renderHook, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import useCart from './useCart';
import useWishlist from './useWishlist';

describe('authenticated data hooks', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    global.fetch = jest.fn();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  test('does not request cart data or add items while logged out', async () => {
    const { result } = renderHook(() => useCart());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.cart).toEqual([]);
    expect(global.fetch).not.toHaveBeenCalled();
    await act(async () => {
      await expect(result.current.addToCart('product-id')).rejects.toMatchObject({ status: 401 });
    });
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('does not request wishlist data while logged out', async () => {
    const wrapper = ({ children }) => (
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        {children}
      </MemoryRouter>
    );
    const { result } = renderHook(() => useWishlist(), { wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.wishlist).toEqual([]);
    expect(global.fetch).not.toHaveBeenCalled();
  });
});
