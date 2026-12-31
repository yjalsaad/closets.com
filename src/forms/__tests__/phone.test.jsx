import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { flag, join, readPlus } from '../countries';
import { joinName, splitName } from '../name';
import Phone from '../Phone';
import { validatePhone } from '../validate';
import { fromMap, lineIn, readLine, writeLine } from '../../account/address';

let last; const Box = ({ start = '' }) => { const [v, set] = useState(start); last = v; return <Phone id="p" label="Mobile" value={v} onChange={e => set(e.target.value)} />; };
const type = v => fireEvent.change(screen.getByLabelText('Mobile'), { target: { value: v } });
test('the flag follows the number, Bahrain stays eight digits', () => {
  render(<Box />); type('36123456'); expect(last).toBe('36123456'); expect(screen.getByText('+973')).toBeTruthy();
  type('+97339111222'); expect(last).toBe('39111222'); expect(screen.getByLabelText('Mobile').value).toBe('39111222');
  type('00966512345678'); expect(last).toBe('+966512345678'); expect(screen.getByText('+966')).toBeTruthy(); expect(screen.getByLabelText('Mobile').value).toBe('512345678');
  type('0512345678'); expect(last).toBe('+966512345678'); type(''); expect(last).toBe('');
  fireEvent.change(screen.getByLabelText('Country'), { target: { value: 'KW' } }); type('٥١٢٣٤٥٦٧'); expect(last).toBe('+96551234567');
});
test('a stored number shows its own country', () => { render(<Box start="+971501234567" />); expect(screen.getByText('+971')).toBeTruthy(); expect(screen.getByLabelText('Mobile').value).toBe('501234567'); });
test('codes and lengths', () => {
  expect(flag('BH')).toBe('🇧🇭'); expect(readPlus('+14155550100', 'CA').iso).toBe('CA'); expect(readPlus('+14155550100').iso).toBe('US'); expect(join('SA', '0512345678')).toBe('+966512345678');
  expect(['36123456', '+966512345678', '+97143210000', '+96551234567'].every(validatePhone)).toBe(true); expect(['3612345', '+96651234', '+9655123456', '+974123456789'].some(validatePhone)).toBe(false);
});
test('first and last name go back to the same full name', () => {
  expect(splitName('Maryam Al Khalifa')).toEqual(['Maryam', 'Al Khalifa']); expect(splitName('Abdul Rahman Ali')).toEqual(['Abdul Rahman', 'Ali']); expect(splitName('عبد الله علي')).toEqual(['عبد الله', 'علي']); expect(splitName('Ali')).toEqual(['Ali', '']); expect(joinName(...splitName('  Maryam  Al Khalifa '))).toBe('Maryam Al Khalifa');
});
test('an address is read, written and shown in the reader\'s language', () => {
  const a = readLine('Building 12, Road 90, Block 1014, blue gate'); expect(a).toEqual({ flat: '', building: '12', road: '90', block: '1014', more: 'blue gate' }); expect(writeLine(a)).toBe('Building 12, Road 90, Block 1014, blue gate');
  expect(readLine('مبنى ٥، طريق ٩٠، مجمع ٣٣٨').block).toBe('338'); expect(lineIn({ line1: 'Building 12, Road 90', area: 'Hamala' }, 1)).toBe('مبنى 12، طريق 90، Hamala'); expect(writeLine(readLine('Near the mosque'))).toBe('Near the mosque');
});
test('the map service answers in many shapes', () => {
  expect(fromMap({ address: { house_number: '55', road: 'Road 1435', neighbourhood: 'Block 1014', village: 'Hamala', country_code: 'bh' } })).toEqual({ country: 'BH', building: '55', road: '1435', block: '1014', area: 'Hamala', more: '' });
  expect(fromMap({ address: { road: 'طريق ٩٠', suburb: 'مجمع ٣٣٨', city: 'المنامة' } })).toMatchObject({ road: '90', block: '338', area: 'المنامة' });
  expect(fromMap({ address: { road: 'Budaiya Highway', town: 'Budaiya' } })).toMatchObject({ road: '', more: 'Budaiya Highway', area: 'Budaiya' }); expect(fromMap({})).toMatchObject({ area: '', block: '' });
});
