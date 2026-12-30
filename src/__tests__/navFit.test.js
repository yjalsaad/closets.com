import { fit } from '../design/useNavFit';
test('what has no room goes into More, in the given order; below the minimum the menu button takes over', () => {
  const w = [100, 100, 100, 100, 80, 80, 60], drop = [5, 2, 3, 1, 0, 4], f = room => fit(w, room, 4, 4, drop); // six items and More
  expect(f(644)).toEqual({ out: [], compact: false }); expect(f(643)).toEqual({ out: [5], compact: false }); expect(f(500)).toEqual({ out: [2, 5], compact: false }); expect(f(400)).toEqual({ out: [2, 3, 5], compact: true }); expect(f(0)).toEqual({ out: [0, 1, 2, 3, 4, 5], compact: true });
});
