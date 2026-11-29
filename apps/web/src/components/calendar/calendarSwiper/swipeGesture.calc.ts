/** 화면 너비 대비 이 비율 이상 밀면 옆 달로 넘어감 */
const SWIPE_DISTANCE_RATIO = 0.25;
/** 이 속도(px/s) 이상으로 튕기면 거리가 짧아도 옆 달로 넘어감 */
const SWIPE_VELOCITY = 500;
/**
 * 튕겨서 넘길 때, 플릭 방향이 수평에서 이 각도(도) 이내여야 인정.
 * 넓히면 사선 플릭이 잘 넘어가지만, 세로로 쓸어내리는 동작에 달이 넘어갈 수 있다.
 */
const FLICK_ANGLE = 60;

/** 이 거리(px) 이상 움직인 뒤에 제스처 방향을 판정 (미세한 떨림으로 오판정하지 않도록) */
const GESTURE_DECISION_DISTANCE = 5;
/** 거의 수평으로만 움직였다면 이 거리(px)만 움직여도 바로 달 넘김으로 판정 */
const EARLY_SWIPE_DISTANCE = 2;
/** 세로 스크롤이 가능한 방향으로 끌 때, 시작 방향이 수평에서 이 각도(도) 이내면 달 넘김으로 판정 */
const SWIPE_ANGLE = 45;
/** 세로 스크롤이 더 갈 수 없는 방향이면 스크롤을 빼앗을 일이 없으므로 더 넉넉하게 판정 */
const BLOCKED_SCROLL_SWIPE_ANGLE = 75;

/** 손을 뗄 때의 속도를 이 시간(ms) 동안의 이동으로 계산 */
export const VELOCITY_WINDOW_MS = 100;

/** 수평에서 angle(도)만큼 기운 방향의 기울기 (세로 이동 / 가로 이동) */
const toSlope = (angle: number) => Math.tan((angle * Math.PI) / 180);

const FLICK_SLOPE = toSlope(FLICK_ANGLE);
const SWIPE_SLOPE = toSlope(SWIPE_ANGLE);
const BLOCKED_SCROLL_SWIPE_SLOPE = toSlope(BLOCKED_SCROLL_SWIPE_ANGLE);

export interface Velocity {
  x: number;
  y: number;
}

/** 터치 위치 기록 (time은 ms) */
export interface TouchSample {
  x: number;
  y: number;
  time: number;
}

/**
 * 터치 시작 후 이동량으로 제스처 종류를 정한다.
 * - `swipe`: 달 넘김 (세로 스크롤을 막고 달력을 따라 움직인다)
 * - `native`: 브라우저에 맡김 (세로 스크롤)
 * - `undecided`: 아직 덜 움직여서 알 수 없음
 */
export const judgeGestureStart = ({
  deltaX,
  deltaY,
  canScrollVertically,
}: {
  deltaX: number;
  deltaY: number;
  /** deltaY 방향으로 세로 스크롤이 더 갈 수 있는지 */
  canScrollVertically: boolean;
}): 'swipe' | 'native' | 'undecided' => {
  const distanceX = Math.abs(deltaX);
  const distanceY = Math.abs(deltaY);

  // 세로 움직임이 거의 없이 가로로만 움직였으면 기다리지 않고 바로 달 넘김으로 본다.
  const isClearlyHorizontal =
    distanceX >= EARLY_SWIPE_DISTANCE && distanceY * 2 <= distanceX;
  if (
    !isClearlyHorizontal &&
    Math.max(distanceX, distanceY) < GESTURE_DECISION_DISTANCE
  ) {
    return 'undecided';
  }

  const maxSlope = canScrollVertically ? SWIPE_SLOPE : BLOCKED_SCROLL_SWIPE_SLOPE;
  return distanceY <= distanceX * maxSlope ? 'swipe' : 'native';
};

/** 손을 뗀 순간의 속도(px/s). samples는 최근 VELOCITY_WINDOW_MS 구간의 기록 */
export const getReleaseVelocity = (
  samples: TouchSample[],
  releaseTime: number,
): Velocity => {
  const first = samples[0];
  const last = samples[samples.length - 1];
  if (!first || !last) return { x: 0, y: 0 };

  const elapsed = (last.time - first.time) / 1000;
  // 손가락을 멈췄다가 뗀 경우는 튕긴 것으로 보지 않는다
  const isPausedBeforeRelease = releaseTime - last.time > VELOCITY_WINDOW_MS;
  if (elapsed <= 0 || isPausedBeforeRelease) return { x: 0, y: 0 };

  return { x: (last.x - first.x) / elapsed, y: (last.y - first.y) / elapsed };
};

/**
 * 손을 뗐을 때 넘어갈 방향. 1은 다음 달, -1은 이전 달, 0은 제자리.
 * 충분히 끌었거나(거리), 가로 방향으로 빠르게 튕겼으면(속도) 넘어간다.
 */
export const getSwipeDirection = ({
  offsetX,
  velocity,
  width,
}: {
  /** 시작 위치에서 가로로 끈 거리 (왼쪽이 음수) */
  offsetX: number;
  velocity: Velocity;
  /** 한 달이 차지하는 너비 */
  width: number;
}): -1 | 0 | 1 => {
  if (width === 0) return 0;
  const threshold = width * SWIPE_DISTANCE_RATIO;

  // 세로에 가까운 빠른 플릭(맨 위에서 습관적으로 쓸어내리는 동작 등)이 달을 넘기지 않도록,
  // 속도로 넘기는 건 플릭 방향이 수평에서 FLICK_ANGLE 이내일 때만 인정한다.
  const isHorizontalFlick =
    Math.abs(velocity.x) >= SWIPE_VELOCITY &&
    Math.abs(velocity.y) <= Math.abs(velocity.x) * FLICK_SLOPE;

  if (offsetX < -threshold || (isHorizontalFlick && velocity.x < 0)) return 1;
  if (offsetX > threshold || (isHorizontalFlick && velocity.x > 0)) return -1;
  return 0;
};
