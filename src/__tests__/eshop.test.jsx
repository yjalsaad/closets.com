import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { EShopPage } from '../pages/EShopPage';

const products = [
  { id: 'p1', name: 'Walnut coffee table', category: 'Coffee Tables', price: 120, stock: 1, image_url: '' },
  { id: 'p2', name: 'Stone pouf', category: 'poufs', price: 45, stock: 0, image_url: '' },
  { id: 'p3', name: 'Sliding wardrobe', category: 'Sliding Wardrobes', price: 900, stock: 1 },
];
const mount = (url, extra = {}) => {
  const addToCart = jest.fn(), setPage = jest.fn();
  render(<MemoryRouter initialEntries={[url]}><EShopPage products={products} addToCart={addToCart} setPage={setPage} {...extra} /></MemoryRouter>);
  return { addToCart, setPage };
};

test('home shows the hero and every room', () => {
  mount('/e-shop');
  expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/Warm light/);
  expect(screen.getAllByText('Coffee tables').length).toBeGreaterThan(0);
  expect(screen.getAllByText('Poufs').length).toBeGreaterThan(0);
});

test('price 0 shows price on request and no add button', () => {
  const addToCart = jest.fn(), setPage = jest.fn();
  render(<MemoryRouter initialEntries={['/e-shop?p=z1']}><EShopPage products={[{ id: 'z1', name: 'Stone Bed', category: 'Beds with Storage', price: 0, stock: 0 }]} addToCart={addToCart} setPage={setPage} /></MemoryRouter>);
  expect(screen.getAllByText('Price on request').length).toBeGreaterThan(0);
  expect(screen.queryByText('Add to cart')).toBeNull();
  fireEvent.click(screen.getByText('Ask in a showroom'));
  expect(setPage).toHaveBeenCalledWith('showrooms');
});

test('a room lists only its Bonsai category and adds to cart', () => {
  const { addToCart } = mount('/e-shop?room=coffee');
  expect(screen.getByText('Walnut coffee table')).toBeTruthy();
  expect(screen.queryByText('Sliding wardrobe')).toBeNull();
  fireEvent.click(screen.getByText('Walnut coffee table'));
  fireEvent.click(screen.getByText('Add to cart'));
  expect(addToCart).toHaveBeenCalledWith(expect.objectContaining({ id: 'p1' }));
});

test('category match ignores case and out-of-stock has no add button', () => {
  mount('/e-shop?room=poufs');
  fireEvent.click(screen.getByText('Stone pouf'));
  expect(screen.getByText('Out of stock')).toBeTruthy();
  expect(screen.queryByText('Add to cart')).toBeNull();
});

test('empty room shows the showroom link', () => {
  const { setPage } = mount('/e-shop?room=dining');
  fireEvent.click(screen.getByText('Visit a showroom'));
  expect(setPage).toHaveBeenCalledWith('showrooms');
});

test('all products view groups by room and skips non-shop items', () => {
  mount('/e-shop?view=list');
  expect(screen.getByText('Walnut coffee table')).toBeTruthy();
  expect(screen.queryByText('Sliding wardrobe')).toBeNull();
});
