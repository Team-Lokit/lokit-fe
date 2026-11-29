import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import {
  VELOCITY_WINDOW_MS,
  getReleaseVelocity,
  judgeGestureStart,
  type TouchSample,
  type Velocity,
} from './swipeGesture.calc';

interface TouchSwipeHandlers {
  /** 터치를 시작할 때 호출. false를 반환하면 이번 터치에는 관여하지 않는다. */
  canStart?: () => boolean;
  /** 달 넘김 제스처로 정해졌을 때 */
  onStart?: () => void;
  /** 손가락을 따라 가로로 움직인 거리 (왼쪽이 음수) */
  onMove: (offsetX: number) => void;
  /** 손을 뗐을 때 */
  onEnd: (offsetX: number, velocity: Velocity) => void;
}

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

/**
 * 세로 스크롤 영역 안에서 가로 스와이프를 터치 이벤트로 직접 처리한다.
 *
 * iOS는 가로로 시작한 드래그라도 도중에 포인터 이벤트를 취소(pointercancel)해 버려서,
 * 포인터 이벤트 기반 드래그(framer-motion drag)는 빠른 사선 스와이프에서 끊긴다.
 * 터치 이벤트는 끝까지 들어오므로, 시작 방향으로 스와이프 여부를 한 번 정하고
 * 스와이프면 손을 뗄 때까지 세로 스크롤을 막는다.
 */
export const useTouchSwipe = (
  targetRef: RefObject<HTMLElement | null>,
  handlers: TouchSwipeHandlers,
) => {
  // 리스너는 한 번만 등록하므로, 항상 최신 핸들러를 보도록 ref로 넘긴다.
  const handlersRef = useRef(handlers);
  useLayoutEffect(() => {
    handlersRef.current = handlers;
  });

  useEffect(() => {
    const target = targetRef.current;
    if (!target) return;

    let startX = 0;
    let startY = 0;
    let scroller: HTMLElement | null = null;
    let gesture: 'undecided' | 'swipe' | 'native' = 'native';
    /** 속도 계산용 최근 이동 기록 */
    let samples: TouchSample[] = [];

    const handleTouchStart = (event: TouchEvent) => {
      const canStart = handlersRef.current.canStart?.() ?? true;
      // 두 손가락 제스처에는 관여하지 않는다
      if (event.touches.length !== 1 || !canStart) {
        gesture = 'native';
        return;
      }
      const touch = event.touches[0];
      startX = touch.clientX;
      startY = touch.clientY;
      scroller = findScrollParent(target);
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
        const deltaX = touch.clientX - startX;
        const deltaY = touch.clientY - startY;
        gesture = judgeGestureStart({
          deltaX,
          deltaY,
          canScrollVertically: canScrollVertically(scroller, deltaY),
        });
        // 방향을 알 수 없는 동안에는 이벤트를 건드리지 않는다.
        // 이때 preventDefault하면 iOS에서 그 제스처의 세로 스크롤이 통째로 막힌다.
        if (gesture !== 'swipe') return;
        handlersRef.current.onStart?.();
      }

      if (event.cancelable) event.preventDefault();

      handlersRef.current.onMove(touch.clientX - startX);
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
      const wasSwipe = gesture === 'swipe';
      gesture = 'native';
      if (!wasSwipe) return;

      const last = samples[samples.length - 1];
      handlersRef.current.onEnd(
        last.x - startX,
        getReleaseVelocity(samples, event.timeStamp),
      );
    };

    // 스크롤 시작 전에 preventDefault해야 하므로 touchmove는 passive가 아니어야 한다
    target.addEventListener('touchstart', handleTouchStart, { passive: true });
    target.addEventListener('touchmove', handleTouchMove, { passive: false });
    target.addEventListener('touchend', handleTouchEnd);
    target.addEventListener('touchcancel', handleTouchEnd);
    return () => {
      target.removeEventListener('touchstart', handleTouchStart);
      target.removeEventListener('touchmove', handleTouchMove);
      target.removeEventListener('touchend', handleTouchEnd);
      target.removeEventListener('touchcancel', handleTouchEnd);
    };
  }, [targetRef]);
};
