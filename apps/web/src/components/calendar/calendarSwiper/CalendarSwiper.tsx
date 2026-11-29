'use client';

import {
  useEffect,
  useLayoutEffect,
  useRef,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { animate, useDragControls, useMotionValue, type PanInfo } from 'framer-motion';
import { CalendarGrid, CalendarMonthButton } from '@/components/calendar/Calendar';
import {
  shiftYearMonth,
  toYearMonthKey,
  type CalendarDayInfo,
  type YearMonth,
} from '@/utils/calendar';
import * as S from './CalendarSwiper.styles';

/** 화면 너비 대비 이 비율 이상 밀면 옆 달로 넘어감 */
const SWIPE_DISTANCE_RATIO = 0.25;
/** 이 속도(px/s) 이상으로 튕기면 거리가 짧아도 옆 달로 넘어감 */
const SWIPE_VELOCITY = 500;
/**
 * 튕겨서 넘길 때, 플릭 방향이 수평에서 이 각도(도) 이내여야 인정.
 * 넓히면 사선 플릭이 잘 넘어가지만, 세로로 쓸어내리는 동작에 달이 넘어갈 수 있다.
 */
const FLICK_ANGLE = 60;
const FLICK_SLOPE = Math.tan((FLICK_ANGLE * Math.PI) / 180);
const SLIDE_TRANSITION = { type: 'tween', ease: 'easeOut', duration: 0.25 } as const;

/** 이 거리(px) 이상 움직인 뒤에 제스처 방향을 판정 (미세한 떨림으로 오판정하지 않도록) */
const GESTURE_DECISION_DISTANCE = 5;
/** 거의 수평으로만 움직였다면 이 거리(px)만 움직여도 바로 달 넘김으로 판정 */
const EARLY_SWIPE_DISTANCE = 2;
/** 세로 스크롤이 가능한 방향으로 끌 때, 시작 방향이 수평에서 이 각도(도) 이내면 달 넘김으로 판정 */
const SWIPE_ANGLE = 45;
const SWIPE_SLOPE = Math.tan((SWIPE_ANGLE * Math.PI) / 180);
/** 세로 스크롤이 더 갈 수 없는 방향이면 스크롤을 빼앗을 일이 없으므로 더 넉넉하게 판정 */
const BLOCKED_SCROLL_SWIPE_ANGLE = 75;
const BLOCKED_SCROLL_SWIPE_SLOPE = Math.tan((BLOCKED_SCROLL_SWIPE_ANGLE * Math.PI) / 180);

/** 손을 뗄 때의 속도를 이 시간(ms) 동안의 이동으로 계산 */
const VELOCITY_WINDOW_MS = 100;

/** 이전 / 현재 / 다음 달 */
const PANEL_OFFSETS = [-1, 0, 1] as const;

/** 가장 가까운 세로 스크롤 조상 요소 */
const findScrollParent = (element: HTMLElement): HTMLElement | null => {
  let parent = element.parentElement;
  while (parent) {
    const { overflowY } = getComputedStyle(parent);
    if (overflowY === 'auto' || overflowY === 'scroll') return parent;
    parent = parent.parentElement;
  }
  return null;
};

/** 손가락이 세로로 deltaY만큼 움직였을 때, 그 방향으로 세로 스크롤이 더 갈 수 있는지 */
const canScrollVertically = (scroller: HTMLElement | null, deltaY: number) => {
  if (!scroller) return false;
  const { scrollTop, scrollHeight, clientHeight } = scroller;
  // 손가락을 아래로 끌면 내용은 위쪽으로 스크롤된다
  if (deltaY > 0) return scrollTop > 0;
  return scrollTop + clientHeight < scrollHeight - 1;
};

interface CalendarSwiperProps {
  /** 현재 보고 있는 연/월 */
  yearMonth: YearMonth;
  /** 오늘 날짜 (YYYY-MM-DD) */
  todayKey: string;
  /** 연월 키(yyyy-MM)별 날짜 칸 정보. 이전/현재/다음 달을 넘겨야 스와이프 중에도 옆 달이 채워져 보인다. */
  daysByMonth: Record<string, Record<string, CalendarDayInfo>>;
  /** 이전 달로 이동 가능 여부 (조회 범위 시작이면 false) */
  hasPrev?: boolean;
  /** 다음 달로 이동 가능 여부 (조회 범위 끝이면 false) */
  hasNext?: boolean;
  /** 스와이프로 옆 달로 넘어갔을 때 */
  onChangeMonth: (yearMonth: YearMonth) => void;
  /** 연/월 영역 클릭 */
  onClickMonth?: () => void;
  /** 날짜 클릭 */
  onClickDate?: (dateKey: string) => void;
}

/** 연/월 버튼은 고정하고, 요일 + 날짜 격자를 좌우로 끌어 이전/다음 달로 이동하는 캘린더 */
const CalendarSwiper = ({
  yearMonth,
  todayKey,
  daysByMonth,
  hasPrev = true,
  hasNext = true,
  onChangeMonth,
  onClickMonth,
  onClickDate,
}: CalendarSwiperProps) => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);
  const x = useMotionValue(0);
  const dragControls = useDragControls();

  // 달이 바뀌어 세 패널이 다시 그려진 직후 트랙을 가운데로 되돌린다.
  // 화면에 그려지기 전에 처리해야 이전 위치가 한 프레임 보이는 깜빡임이 없다.
  useLayoutEffect(() => {
    x.set(0);
  }, [yearMonth, x]);

  /** 손을 뗐을 때: 끈 거리·속도로 옆 달로 넘길지 제자리로 돌릴지 정한다 */
  const settle = (offsetX: number, velocity: { x: number; y: number }) => {
    // 드래그를 끝낸 손가락이 떼어지며 발생하는 click은 무시하고, 그다음 클릭부터 받는다.
    setTimeout(() => {
      isDraggingRef.current = false;
    }, 0);

    const width = viewportRef.current?.offsetWidth ?? 0;
    const threshold = width * SWIPE_DISTANCE_RATIO;

    // 세로에 가까운 빠른 플릭(맨 위에서 습관적으로 쓸어내리는 동작 등)이 달을 넘기지 않도록,
    // 속도로 넘기는 건 플릭 방향이 수평에서 FLICK_ANGLE 이내일 때만 인정한다. 거리 기준은 그대로 둔다.
    const isHorizontalFlick =
      Math.abs(velocity.x) >= SWIPE_VELOCITY &&
      Math.abs(velocity.y) <= Math.abs(velocity.x) * FLICK_SLOPE;

    let direction = 0;
    if (offsetX < -threshold || (isHorizontalFlick && velocity.x < 0)) direction = 1;
    else if (offsetX > threshold || (isHorizontalFlick && velocity.x > 0)) direction = -1;

    // 범위 끝에서는 더 넘어가지 않고 제자리로
    if ((direction === -1 && !hasPrev) || (direction === 1 && !hasNext)) direction = 0;

    if (direction === 0 || width === 0) {
      animate(x, 0, SLIDE_TRANSITION);
      return;
    }

    animate(x, -direction * width, {
      ...SLIDE_TRANSITION,
      onComplete: () => onChangeMonth(shiftYearMonth(yearMonth, direction)),
    });
  };

  // 터치 리스너는 한 번만 등록하므로, 항상 최신 props를 보는 settle을 ref로 넘긴다.
  const settleRef = useRef(settle);
  useLayoutEffect(() => {
    settleRef.current = settle;
  });

  // 터치는 framer-motion 드래그(포인터 이벤트) 대신 터치 이벤트로 직접 처리한다.
  // iOS는 가로로 시작한 드래그라도 도중에 포인터 이벤트를 취소(pointercancel)해 버려서,
  // 포인터 이벤트 기반 드래그는 빠른 사선 스와이프에서 끊긴다. 터치 이벤트는 끝까지 들어온다.
  // 시작 방향으로 달 넘김 여부를 한 번 정하고, 달 넘김이면 손을 뗄 때까지 세로 스크롤을 막는다.
  // (스크롤 시작 전에 preventDefault해야 하므로 passive가 아닌 리스너로 직접 등록)
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    let startX = 0;
    let startY = 0;
    let scroller: HTMLElement | null = null;
    let gesture: 'undecided' | 'swipe' | 'native' = 'native';
    /** 속도 계산용 최근 이동 기록 */
    let samples: { x: number; y: number; time: number }[] = [];

    const handleTouchStart = (event: TouchEvent) => {
      // 두 손가락 제스처이거나, 넘어가는 애니메이션 도중이면 관여하지 않는다
      if (event.touches.length !== 1 || x.isAnimating()) {
        gesture = 'native';
        return;
      }
      const touch = event.touches[0];
      startX = touch.clientX;
      startY = touch.clientY;
      scroller = findScrollParent(viewport);
      gesture = 'undecided';
      samples = [{ x: touch.clientX, y: touch.clientY, time: event.timeStamp }];
    };

    const handleTouchMove = (event: TouchEvent) => {
      if (gesture === 'native') return;
      const touch = event.touches[0];

      if (gesture === 'undecided') {
        // 이미 브라우저가 스크롤을 시작했으면 되돌릴 수 없다
        if (!event.cancelable) {
          gesture = 'native';
          return;
        }
        const deltaX = Math.abs(touch.clientX - startX);
        const deltaY = touch.clientY - startY;
        // 아직 방향을 알 수 없으면 기다린다. 이때 preventDefault하면 iOS에서 그 제스처의
        // 세로 스크롤이 통째로 막히므로 이벤트는 건드리지 않는다.
        // 단, 세로 움직임이 거의 없이 가로로만 움직였으면 기다리지 않고 바로 달 넘김으로 본다.
        const isClearlyHorizontal =
          deltaX >= EARLY_SWIPE_DISTANCE && Math.abs(deltaY) * 2 <= deltaX;
        if (
          !isClearlyHorizontal &&
          Math.max(deltaX, Math.abs(deltaY)) < GESTURE_DECISION_DISTANCE
        ) {
          return;
        }

        const canScroll = canScrollVertically(scroller, deltaY);
        const maxSlope = canScroll ? SWIPE_SLOPE : BLOCKED_SCROLL_SWIPE_SLOPE;
        const isSwipe = Math.abs(deltaY) <= deltaX * maxSlope;
        gesture = isSwipe ? 'swipe' : 'native';
        if (!isSwipe) return;
        isDraggingRef.current = true;
      }

      if (event.cancelable) event.preventDefault();

      x.set(touch.clientX - startX);
      samples.push({ x: touch.clientX, y: touch.clientY, time: event.timeStamp });
      // 속도 계산에 필요한 최근 구간만 남긴다
      while (
        samples.length > 2 &&
        event.timeStamp - samples[1].time > VELOCITY_WINDOW_MS
      ) {
        samples.shift();
      }
    };

    const handleTouchEnd = (event: TouchEvent) => {
      if (gesture !== 'swipe') {
        gesture = 'native';
        return;
      }
      gesture = 'native';

      const last = samples[samples.length - 1];
      const first = samples[0];
      const elapsed = (last.time - first.time) / 1000;
      // 손가락을 멈췄다가 뗀 경우는 튕긴 것으로 보지 않는다
      const isPausedBeforeRelease = event.timeStamp - last.time > VELOCITY_WINDOW_MS;
      const velocity =
        elapsed > 0 && !isPausedBeforeRelease
          ? { x: (last.x - first.x) / elapsed, y: (last.y - first.y) / elapsed }
          : { x: 0, y: 0 };

      settleRef.current(last.x - startX, velocity);
    };

    viewport.addEventListener('touchstart', handleTouchStart, { passive: true });
    viewport.addEventListener('touchmove', handleTouchMove, { passive: false });
    viewport.addEventListener('touchend', handleTouchEnd);
    viewport.addEventListener('touchcancel', handleTouchEnd);
    return () => {
      viewport.removeEventListener('touchstart', handleTouchStart);
      viewport.removeEventListener('touchmove', handleTouchMove);
      viewport.removeEventListener('touchend', handleTouchEnd);
      viewport.removeEventListener('touchcancel', handleTouchEnd);
    };
  }, [x]);

  // 마우스·펜은 기존처럼 framer-motion 드래그로 처리한다 (터치는 위 리스너가 담당)
  const handlePointerDown = (event: ReactPointerEvent) => {
    if (event.pointerType === 'touch') return;
    dragControls.start(event);
  };

  const handleDragStart = () => {
    isDraggingRef.current = true;
  };

  const handleDragEnd = (_event: unknown, info: PanInfo) => {
    settle(info.offset.x, info.velocity);
  };

  const handleClickCapture = (event: MouseEvent) => {
    if (!isDraggingRef.current) return;
    event.stopPropagation();
    event.preventDefault();
  };

  return (
    <S.Container>
      <CalendarMonthButton yearMonth={yearMonth} onClick={onClickMonth} />
      <S.Viewport ref={viewportRef}>
        <S.Track
          style={{ x }}
          drag="x"
          dragListener={false}
          dragControls={dragControls}
          dragMomentum={false}
          onPointerDown={handlePointerDown}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onClickCapture={handleClickCapture}
        >
          {PANEL_OFFSETS.map((offset) => {
            const panelYearMonth = shiftYearMonth(yearMonth, offset);
            const key = toYearMonthKey(panelYearMonth);
            const isCurrent = offset === 0;
            const isOutOfRange =
              (offset === -1 && !hasPrev) || (offset === 1 && !hasNext);
            return (
              <S.Panel key={key} aria-hidden={!isCurrent || undefined}>
                {!isOutOfRange && (
                  <CalendarGrid
                    yearMonth={panelYearMonth}
                    todayKey={todayKey}
                    days={daysByMonth[key] ?? {}}
                    onClickDate={isCurrent ? onClickDate : undefined}
                  />
                )}
              </S.Panel>
            );
          })}
        </S.Track>
      </S.Viewport>
    </S.Container>
  );
};

export default CalendarSwiper;
