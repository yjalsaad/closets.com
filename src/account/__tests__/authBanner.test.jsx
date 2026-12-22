import { render, screen } from '@testing-library/react';
import AuthBanner from '../AuthBanner';
test('sign up: the card takes the name, the rules are the live ones', () => {
  const { rerender, container } = render(<AuthBanner mode="register" name="" lang="en" />); expect(screen.getByText('Your name')).toBeTruthy();
  rerender(<AuthBanner mode="register" name="Maryam" lang="en" />); expect(screen.getByText('Maryam')).toBeTruthy();
  expect(container.textContent).toMatch(/1point for every BD 1 you spend/); expect(container.textContent).toMatch(/BD 1off for every 100 points/); expect(container.querySelectorAll('.au-tiers li')).toHaveLength(4);
});
test('sign in, Arabic: no welcome points promised, one language', () => {
  const { container } = render(<AuthBanner mode="login" name="" lang="ar" />); expect(container.textContent).not.toMatch(/ترحيبية/); expect(container.textContent).not.toMatch(/[A-Za-z]{3}/);
});
