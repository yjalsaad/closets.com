import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { EShopPage } from '../pages/EShopPage';
import { saveCart, loadCart } from '../shop/cartStore';
import { groupCart } from '../shop/CartDrawer';

const products = [
  { id: 'p1', name: 'Walnut coffee table', category: 'Coffee Tables', price: 120, stock: 1, image_url: '' },
  { id: 'p2', name: 'Stone pouf', category: 'poufs', price: 45, stock: 0, image_url: '' },
  { id: 'p3', name: 'Sliding wardrobe', category: 'Sliding Wardrobes', price: 900, stock: 1 },
];
beforeEach(() => localStorage.clear());
const mount = (url, extra = {}) => {
  const addToCart = jest.fn(), setPage = jest.fn();
  render(<MemoryRouter initialEntries={[url]}><EShopPage products={products} addToCart={addToCart} setPage={setPage} {...extra} /></MemoryRouter>);
  return { addToCart, setPage };
};

test('home shows the wall, the pieces and every room', () => {
  mount('/e-shop');
  expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/Choose it here/);
  expect(screen.getAllByText('Coffee tables').length).toBeGreaterThan(0);
  expect(screen.getAllByText('Poufs').length).toBeGreaterThan(0);
});

test('price 0 shows price on request and no add button', () => {
  const addToCart = jest.fn(), setPage = jest.fn();
  render(<MemoryRouter initialEntries={['/e-shop?p=z1']}><EShopPage products={[{ id: 'z1', name: 'Stone Bed', category: 'Beds with Storage', price: 0, stock: 0 }]} addToCart={addToCart} setPage={setPage} /></MemoryRouter>);
  expect(screen.getAllByText('Price on request').length).toBeGreaterThan(0);
  expect(screen.queryByText('Add to cart')).toBeNull();
  const ask = screen.getAllByRole('link', { name: /Ask the price on WhatsApp/ })[0];
  expect(ask.getAttribute('href')).toMatch(/^https:\/\/wa\.me\/\d+\?text=/);
  expect(decodeURIComponent(ask.getAttribute('href'))).toContain('Stone Bed');
  fireEvent.click(screen.getByText('Visit a showroom'));
  expect(setPage).toHaveBeenCalledWith('showrooms');
});

test('a room lists only its Bonsai category and adds to cart', () => {
  const { addToCart } = mount('/e-shop?room=coffee');
  expect(screen.getByText('Walnut coffee table')).toBeTruthy();
  expect(screen.queryByText('Sliding wardrobe')).toBeNull();
  fireEvent.click(screen.getByText('Walnut coffee table'));
  fireEvent.click(screen.getAllByText('Add to cart')[0]);
  expect(addToCart).toHaveBeenCalledWith(expect.objectContaining({ id: 'p1' }));
});

test('category match ignores case and out-of-stock has no add button', () => {
  mount('/e-shop?room=poufs');
  fireEvent.click(screen.getByText('Stone pouf'));
  expect(screen.getAllByText('Out of stock').length).toBeGreaterThan(0);
  expect(screen.queryByText('Add to cart')).toBeNull();
});

test('empty room shows the showroom link', () => {
  const { setPage } = mount('/e-shop?room=dining');
  fireEvent.click(screen.getByText('Visit a showroom'));
  expect(setPage).toHaveBeenCalledWith('showrooms');
});

test('all products view skips non-shop items', () => {
  mount('/e-shop?view=list');
  expect(screen.getByText('Walnut coffee table')).toBeTruthy();
  expect(screen.queryByText('Sliding wardrobe')).toBeNull();
});

test('search and type filters narrow the pieces; saved pieces collect into one WhatsApp message', () => {
  localStorage.clear();
  mount('/e-shop?view=list');
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'pouf' } });
  expect(screen.queryByText('Walnut coffee table')).toBeNull();
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: '' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save: Walnut coffee table' }));
  fireEvent.click(screen.getByRole('button', { name: 'Save: Stone pouf' }));
  fireEvent.click(screen.getByRole('button', { name: /^Saved\s*2$/ }));
  const href = decodeURIComponent(screen.getByRole('link', { name: 'Ask for all the prices' }).getAttribute('href'));
  expect(href).toContain('Walnut coffee table'); expect(href).toContain('Stone pouf');
});

test('the kept cart holds ids only and drops pieces that can no longer be bought', () => {
  localStorage.clear();
  saveCart([products[0], products[0], { id: 'gone', price: 5 }], products);
  expect(localStorage.getItem('tc.cart.v1')).toBe('["p1","p1"]');
  expect(loadCart(products).map(p => p.id)).toEqual(['p1', 'p1']);
  expect(loadCart([{ ...products[0], stock: 0 }])).toEqual([]);
  expect(groupCart([products[0], products[1], products[0]]).map(l => l.qty)).toEqual([2, 1]);
});
