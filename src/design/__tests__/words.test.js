import { plain, headline } from '../words';
test('house style for words staff can edit', () => {
  expect(headline('Your dream kitchen starts here.')).toBe('Your dream kitchen starts here');
  expect(headline('Precision. Durability.')).toBe('Precision. Durability.');
  expect(plain('Plan it — free')).toBe('Plan it, free');
  expect(plain('خطّط — مجانًا')).toBe('خطّط، مجانًا');
  expect(plain('4–6 weeks')).toBe('4–6 weeks');
  expect(headline(undefined)).toBeUndefined();
});
