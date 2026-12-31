import { VantComponent } from '../../common/component';
import { getMonths } from '../utils';
import '../index';
import '../components/month/index';

jest.mock('../../common/component', () => ({ VantComponent: jest.fn() }));
jest.mock('../../common/utils', () => ({ requestAnimationFrame: jest.fn() }));
jest.mock('../../toast/toast', () => jest.fn());

const definitions = (VantComponent as jest.Mock).mock.calls.map(
  ([options]) => options
);
const calendarOptions = definitions.find(({ props }) => props.title);
const monthOptions = definitions.find(({ props }) => props.date);

const timestamp = (month: number, day: number) =>
  new Date(2025, month - 1, day).getTime();

// Exercise the actual calendar/month methods without the simulator's Date
// serialization, which converts Date objects in day data and events to {}.
function createCalendar(disabled: number[][]) {
  const calendar = {
    ...calendarOptions.methods,
    data: {
      type: 'range',
      currentDate: [],
      minDate: timestamp(1, 1),
      maxDate: timestamp(3, 31),
      showConfirm: true
    },
    setData(data) {
      Object.assign(this.data, data);
    },
    $emit: jest.fn(),
    selectAllComponents() {
      return getMonths(this.data.minDate, this.data.maxDate).map((date) => {
        const month = {
          ...monthOptions.methods,
          data: {
            ...this.data,
            date,
            formatter(day) {
              if (
                disabled.some(
                  ([month, date]) =>
                    timestamp(month, date) === day.date.getTime()
                )
              ) {
                day.type = 'disabled';
              }
              return day;
            }
          },
          setData(data) {
            Object.assign(this.data, data);
          }
        };
        month.setDays();
        return month;
      });
    },
    selectComponent() {
      return this.selectAllComponents()[0];
    }
  };
  return calendar;
}

describe('calendar range with disabled dates', () => {
  const originalWx = Object.getOwnPropertyDescriptor(global, 'wx');
  beforeAll(() => {
    Object.defineProperty(global, 'wx', {
      configurable: true,
      value: { nextTick: (callback: () => void) => callback() }
    });
  });
  afterAll(() => {
    if (originalWx) {
      Object.defineProperty(global, 'wx', originalWx);
    } else {
      Reflect.deleteProperty(global, 'wx');
    }
  });

  test.each([
    {
      name: 'stops before a disabled date in the first month',
      start: [1, 5],
      end: [1, 15],
      disabled: [[1, 10]],
      expected: [1, 9]
    },
    {
      name: 'stops before a disabled date when selecting within a later month',
      start: [2, 5],
      end: [2, 15],
      disabled: [[2, 10]],
      expected: [2, 9]
    },
    {
      name: 'stops at the previous month end when the next month starts disabled',
      start: [1, 25],
      end: [2, 5],
      disabled: [[2, 1]],
      expected: [1, 31]
    },
    {
      name: 'checks disabled dates in intermediate months',
      start: [1, 25],
      end: [3, 5],
      disabled: [[2, 10]],
      expected: [2, 9]
    },
    {
      name: 'uses the first disabled date across multiple months',
      start: [1, 25],
      end: [3, 5],
      disabled: [
        [2, 10],
        [3, 1]
      ],
      expected: [2, 9]
    },
    {
      name: 'preserves ranges without disabled dates',
      start: [1, 25],
      end: [3, 5],
      disabled: [],
      expected: [3, 5]
    },
    {
      name: 'ignores disabled dates outside the selected range',
      start: [2, 5],
      end: [2, 15],
      disabled: [
        [1, 10],
        [2, 20]
      ],
      expected: [2, 15]
    }
  ])('$name', ({ start, end, disabled, expected }) => {
    const calendar = createCalendar(disabled);
    const clickDay = ([month, day]: number[]) => {
      calendar.onClickDay({
        detail: { date: new Date(timestamp(month, day)) }
      });
    };

    clickDay(start);
    expect(calendar.data.currentDate).toEqual([
      timestamp(start[0], start[1]),
      null
    ]);

    clickDay(end);
    expect(calendar.data.currentDate).toEqual([
      timestamp(start[0], start[1]),
      timestamp(expected[0], expected[1])
    ]);
    const range = [
      new Date(timestamp(start[0], start[1])),
      new Date(timestamp(expected[0], expected[1]))
    ];
    expect(calendar.$emit).toHaveBeenLastCalledWith('select', range);
    calendar.onConfirm();
    expect(calendar.$emit).toHaveBeenLastCalledWith('confirm', range);
  });
});
