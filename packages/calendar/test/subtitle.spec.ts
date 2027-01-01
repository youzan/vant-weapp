import path from 'path';
import simulate from 'miniprogram-simulate';

test('should update the subtitle when a month is taller than the scroll area', () => {
  const id = simulate.load(path.resolve(__dirname, '../index'), {
    rootPath: path.resolve(__dirname, '../../'),
  });
  const comp = simulate.render(id, {
    poppable: false,
    minDate: new Date(2026, 11, 1).getTime(),
    maxDate: new Date(2027, 1, 28).getTime(),
    defaultDate: null,
  });
  comp.attach(document.createElement('parent-wrapper'));

  // jsdom has no layout. Give the simulator a 332px viewport and a six-row January.
  const body = comp.querySelector('.van-calendar__body')!.dom!;
  const rect = (top: number, height: number) =>
    ({
      top,
      bottom: top + height,
      left: 0,
      right: 350,
      width: 350,
      height,
    }) as DOMRect;
  body.getBoundingClientRect = () => rect(0, 332);
  const [dec, jan, feb] = comp.querySelectorAll('.month');
  dec.dom!.getBoundingClientRect = () => rect(-body.scrollTop, 320);
  jan.dom!.getBoundingClientRect = () => rect(320 - body.scrollTop, 428);
  feb.dom!.getBoundingClientRect = () => rect(748 - body.scrollTop, 364);

  const scrollTo = (top: number) => {
    body.scrollTop = top;
    body.dispatchEvent(new Event('scroll'));
    return comp.data.subtitle;
  };

  expect(scrollTo(0)).toBe('2026年12月');
  expect(scrollTo(300)).toBe('2026年12月');
  expect(scrollTo(320)).toBe('2027年1月');
  expect(scrollTo(350)).toBe('2027年1月');
  expect(scrollTo(300)).toBe('2026年12月');
  expect(scrollTo(760)).toBe('2027年2月');
  comp.detach();
});
