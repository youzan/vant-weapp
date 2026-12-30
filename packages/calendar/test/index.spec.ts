import path from 'path';
import simulate from 'miniprogram-simulate';

describe('calendar', () => {
  const calendar = simulate.load(path.resolve(__dirname, '../index'), {
    rootPath: path.resolve(__dirname, '../../'),
  });

  test.each([0, 1])(
    'should restart a range when min-date moves past its start (month %i)',
    async (month) => {
      const date = (m: number, day: number) => new Date(2026, m, day).getTime();
      const comp = simulate.render(calendar, {
        type: 'range',
        poppable: false,
        defaultDate: null,
        minDate: date(0, 15),
        maxDate: date(1, 28),
        // miniprogram-simulate copies Date objects as empty objects.
        formatter: (day) => ({ ...day, date: day.date.getTime() }),
      });
      comp.attach(document.createElement('parent-wrapper'));

      const tap = async (day: number) => {
        const days = comp
          .querySelector('.month')!
          .querySelectorAll('.van-calendar__day');
        days[day - 1].dispatchEvent('tap');
        await simulate.sleep(10);
      };

      await tap(17);
      expect(comp.data.currentDate).toEqual([date(0, 17), null]);

      comp.setData({ minDate: date(month, 20) });
      await tap(22);
      expect(comp.data.currentDate).toEqual([date(month, 22), null]);

      await tap(24);
      expect(comp.data.currentDate).toEqual([date(month, 22), date(month, 24)]);
    },
  );
});
