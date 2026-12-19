// [QA 2026-12-19] regressions found by the full website pass
import { render, screen, fireEvent } from '@testing-library/react';
import { CheckoutPage } from '../pages/CheckoutPage';
import { worktopSpecs } from '../pages/KitchenPage';
import { finishSpecs } from '../pages/WardrobesPage';

describe('checkout with an empty cart', () => {
  beforeEach(() => { /* the settings request never answers: no state update after the test */ global.fetch = jest.fn(() => new Promise(() => {})); });
  test('shows the empty state and no order form', () => {
    const setPage = jest.fn();
    render(<CheckoutPage cart={[]} setCart={() => {}} user={null} setPage={setPage} />);
    expect(screen.getByTestId('checkout-empty')).toBeInTheDocument();
    expect(document.getElementById('co-name')).toBeNull();
    fireEvent.click(screen.getByTestId('checkout-empty').querySelector('button'));
    expect(setPage).toHaveBeenCalledWith('products');
  });
  test('a cart with items still shows the form', () => {
    render(<CheckoutPage cart={[{ id: 'p1', name: 'Oak', price: 10 }]} setCart={() => {}} user={null} setPage={() => {}} />);
    expect(screen.queryByTestId('checkout-empty')).toBeNull();
    expect(document.getElementById('co-name')).not.toBeNull();
  });
});

describe('spec chips follow the page language', () => {
  const wt = { thick: '38mm', heat: 'Low', scratch: 'Very high', warranty: '2 years', lead: '2–3 weeks' };
  test('kitchen worktops', () => {
    expect(worktopSpecs(wt, 'en')).toEqual(['38mm', 'Heat Low', 'Scratch Very high', '2 years warranty', '2–3 weeks']);
    const ar = worktopSpecs(wt, 'ar').join(' ');
    expect(ar).not.toMatch(/Heat|Scratch|warranty|weeks|years/);
    expect(ar).toMatch(/سنتان/);
  });
  test('wardrobe finishes', () => {
    const f = { board: '18mm MDF core', durability: 'Medium-high', scratch: 'High', warranty: '10 years', lead: '3 weeks' };
    expect(finishSpecs(f, 'en')[1]).toBe('Durability Medium-high');
    expect(finishSpecs(f, 'ar').join(' ')).not.toMatch(/[A-Za-z]{4,}/);
  });
});
