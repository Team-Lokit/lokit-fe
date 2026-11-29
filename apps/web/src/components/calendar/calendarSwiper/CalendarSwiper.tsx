'use client';

import {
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
import { getSwipeDirection, type Velocity } from './swipeGesture.calc';
import { useTouchSwipe } from './useTouchSwipe';

const SLIDE_TRANSITION = { type: 'tween', ease: 'easeOut', duration: 0.25 } as const;

/** 이전 / 현재 / 다음 달 */
const PANEL_OFFSETS = [-1, 0, 1] as const;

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
  const settle = (offsetX: number, velocity: Velocity) => {
    // 드래그를 끝낸 손가락이 떼어지며 발생하는 click은 무시하고, 그다음 클릭부터 받는다.
    setTimeout(() => {
      isDraggingRef.current = false;
    }, 0);

    const width = viewportRef.current?.offsetWidth ?? 0;
    let direction = getSwipeDirection({ offsetX, velocity, width });
    // 범위 끝에서는 더 넘어가지 않고 제자리로
    if ((direction === -1 && !hasPrev) || (direction === 1 && !hasNext)) direction = 0;

    if (direction === 0) {
      animate(x, 0, SLIDE_TRANSITION);
      return;
    }

    animate(x, -direction * width, {
      ...SLIDE_TRANSITION,
      onComplete: () => onChangeMonth(shiftYearMonth(yearMonth, direction)),
    });
  };

  const handleDragStart = () => {
    isDraggingRef.current = true;
  };

  // 터치는 터치 이벤트로 직접 처리한다 (iOS에서 포인터 이벤트 기반 드래그가 끊기는 문제 때문)
  useTouchSwipe(viewportRef, {
    // 넘어가는 애니메이션 도중에는 새로 끌지 않는다
    canStart: () => !x.isAnimating(),
    onStart: handleDragStart,
    onMove: (offsetX) => x.set(offsetX),
    onEnd: settle,
  });

  // 마우스·펜은 framer-motion 드래그로 처리한다
  const handlePointerDown = (event: ReactPointerEvent) => {
    if (event.pointerType === 'touch') return;
    dragControls.start(event);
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
