import {
  getReleaseVelocity,
  getSwipeDirection,
  judgeGestureStart,
} from '@/components/calendar/calendarSwiper/swipeGesture.calc';

describe('judgeGestureStart', () => {
  it('아직 덜 움직였으면 판정을 미룬다', () => {
    expect(judgeGestureStart({ deltaX: 1, deltaY: 3, canScrollVertically: true })).toBe(
      'undecided',
    );
  });

  it('세로 움직임 없이 가로로만 움직였으면 조금만 움직여도 달 넘김으로 본다', () => {
    expect(judgeGestureStart({ deltaX: -2, deltaY: 0, canScrollVertically: true })).toBe(
      'swipe',
    );
  });

  it('세로 스크롤이 가능한 방향이면 수평에서 45° 이내만 달 넘김으로 본다', () => {
    expect(judgeGestureStart({ deltaX: 10, deltaY: -6, canScrollVertically: true })).toBe(
      'swipe',
    );
    expect(judgeGestureStart({ deltaX: 6, deltaY: -10, canScrollVertically: true })).toBe(
      'native',
    );
  });

  it('세로 스크롤이 막힌 방향이면 수평에서 75° 이내까지 달 넘김으로 본다', () => {
    // 약 59°
    expect(judgeGestureStart({ deltaX: 6, deltaY: 10, canScrollVertically: false })).toBe(
      'swipe',
    );
    // 약 79°
    expect(judgeGestureStart({ deltaX: 2, deltaY: 10, canScrollVertically: false })).toBe(
      'native',
    );
  });
});

describe('getReleaseVelocity', () => {
  it('기록 구간의 이동으로 속도(px/s)를 계산한다', () => {
    const samples = [
      { x: 100, y: 100, time: 0 },
      { x: 50, y: 110, time: 50 },
    ];
    expect(getReleaseVelocity(samples, 60)).toEqual({ x: -1000, y: 200 });
  });

  it('손가락을 멈췄다가 떼면 속도를 0으로 본다', () => {
    const samples = [
      { x: 100, y: 100, time: 0 },
      { x: 50, y: 110, time: 50 },
    ];
    expect(getReleaseVelocity(samples, 300)).toEqual({ x: 0, y: 0 });
  });

  it('기록이 하나뿐이면 속도를 0으로 본다', () => {
    expect(getReleaseVelocity([{ x: 100, y: 100, time: 0 }], 10)).toEqual({ x: 0, y: 0 });
  });
});

describe('getSwipeDirection', () => {
  const width = 400;
  const still = { x: 0, y: 0 };

  it('너비의 25% 넘게 끌면 넘어간다', () => {
    expect(getSwipeDirection({ offsetX: -101, velocity: still, width })).toBe(1);
    expect(getSwipeDirection({ offsetX: 101, velocity: still, width })).toBe(-1);
  });

  it('조금 끌고 천천히 떼면 제자리로 돌아간다', () => {
    expect(getSwipeDirection({ offsetX: -60, velocity: still, width })).toBe(0);
  });

  it('가로로 빠르게 튕기면 거리가 짧아도 넘어간다', () => {
    expect(
      getSwipeDirection({ offsetX: -30, velocity: { x: -800, y: 100 }, width }),
    ).toBe(1);
    expect(getSwipeDirection({ offsetX: 30, velocity: { x: 800, y: -100 }, width })).toBe(
      -1,
    );
  });

  it('세로에 가까운 빠른 플릭은 가로 속도가 충분해도 넘어가지 않는다', () => {
    // 수평에서 약 70°
    expect(
      getSwipeDirection({ offsetX: -30, velocity: { x: -700, y: 1900 }, width }),
    ).toBe(0);
  });

  it('너비를 알 수 없으면 넘어가지 않는다', () => {
    expect(getSwipeDirection({ offsetX: -200, velocity: still, width: 0 })).toBe(0);
  });
});
