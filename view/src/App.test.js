import { render, screen } from '@testing-library/react';
import App from './App';

test('renders the application shell', async () => {
  global.fetch = jest.fn(() => Promise.resolve({
    ok: true,
    json: () => Promise.resolve({ user: null, coupons: [] }),
  }));

  render(<App />);
  expect(await screen.findAllByText('Home')).not.toHaveLength(0);
});
