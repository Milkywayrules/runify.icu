import { ActionIcon } from "@mantine/core";
import { useIsomorphicEffect } from "@mantine/hooks";
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import dayjs from "dayjs";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useToday } from "@/components/use-today";
import { formatSpan } from "@/lib/format";
import classes from "./month-calendar.module.css";
import { type Bar, monthWeeks, shiftMonth } from "./weeks";

export interface CalendarItem {
  id: string;
  /** Short; it has to fit in the bar. */
  label: string;
  /** YYYY-MM-DD, both included. */
  start: string;
  end: string;
  tone: "race" | "pack-1" | "pack-2" | "pack-3" | "registration" | "closed";
  /** Without either, pressing the bar writes its name and dates under the month. */
  href?: string;
  onSelect?: () => void;
}

interface Props {
  items: CalendarItem[];
  /** YYYY-MM */
  month: string;
  onMonthChange: (month: string) => void;
  minMonth?: string;
  maxMonth?: string;
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function MonthCalendar({ items, month, onMonthChange, minMonth, maxMonth }: Props) {
  const today = useToday();
  const strip = useRef<HTMLDivElement>(null);
  const settled = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [picked, setPicked] = useState<CalendarItem | null>(null);

  const before = minMonth && month <= minMonth ? null : shiftMonth(month, -1);
  const after = maxMonth && month >= maxMonth ? null : shiftMonth(month, 1);
  // The neighbours are only there to swipe to. The server leaves them out: it cannot scroll past one.
  const months = [today && before, month, today && after].filter((m) => m !== null);
  const at = months.indexOf(month);

  // Keeps the month in view: after every change of month, and when the strip changes size.
  useIsomorphicEffect(() => {
    const el = strip.current;
    if (!el) return;
    const keep = () => el.scrollTo({ left: at * el.clientWidth, behavior: "instant" });
    keep();
    const observer = new ResizeObserver(keep);
    observer.observe(el);
    return () => observer.disconnect();
  }, [month, at]);
  useEffect(() => () => clearTimeout(settled.current), []);

  function go(to: string | null) {
    if (!to) return;
    setPicked(null);
    onMonthChange(to);
  }
  /** Not every browser has `scrollend`. */
  function onScroll() {
    clearTimeout(settled.current);
    settled.current = setTimeout(() => {
      const el = strip.current;
      if (!el?.clientWidth) return;
      const page = el.scrollLeft / el.clientWidth;
      const landed = months[Math.round(page)];
      if (Math.abs(page - Math.round(page)) < 0.02 && landed && landed !== month) go(landed);
    }, 120);
  }

  return (
    <div>
      <div className={classes.head}>
        <ActionIcon
          variant="subtle"
          color="gray"
          size={44}
          aria-label="Previous month"
          disabled={!before}
          onClick={() => go(before)}
        >
          <IconChevronLeft size={22} aria-hidden />
        </ActionIcon>
        <span className={classes.name} aria-live="polite">
          {dayjs(`${month}-01`).format("MMMM YYYY")}
        </span>
        <ActionIcon
          variant="subtle"
          color="gray"
          size={44}
          aria-label="Next month"
          disabled={!after}
          onClick={() => go(after)}
        >
          <IconChevronRight size={22} aria-hidden />
        </ActionIcon>
      </div>
      <div className={classes.weekdays} aria-hidden>
        {WEEKDAYS.map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>
      <div className={classes.strip} ref={strip} onScroll={onScroll}>
        {months.map((m) => (
          <Month
            key={m}
            month={m}
            items={items}
            today={today}
            inert={m !== month}
            onPick={setPicked}
          />
        ))}
      </div>
      <p className={classes.picked} aria-live="polite">
        {picked && (
          <>
            <strong>{picked.label}</strong>, {formatSpan(picked.start, picked.end)}
          </>
        )}
      </p>
    </div>
  );
}

function Month({
  month,
  items,
  today,
  inert,
  onPick,
}: {
  month: string;
  items: CalendarItem[];
  today: string | null;
  inert: boolean;
  onPick: (item: CalendarItem) => void;
}) {
  const weeks = monthWeeks(month, items);
  const races = items.filter((item) => item.tone === "race");
  const isRaceDay = (day: string) => races.some((race) => race.start <= day && race.end >= day);
  const seen = new Set<string>();
  return (
    <div className={classes.month} inert={inert}>
      {weeks.map(({ days, bars }) => (
        <div key={days.find(Boolean)} className={classes.week}>
          {days.map(
            (day, i) =>
              day && (
                <span
                  key={day}
                  className={classes.day}
                  style={{ gridColumn: i + 1 }}
                  data-race={isRaceDay(day) || undefined}
                  data-today={day === today || undefined}
                  aria-current={day === today ? "date" : undefined}
                >
                  {Number(day.slice(8))}
                </span>
              ),
          )}
          {bars.map((bar) => {
            const again = seen.has(bar.item.id);
            seen.add(bar.item.id);
            return <BarView key={bar.item.id} bar={bar} again={again} onPick={onPick} />;
          })}
        </div>
      ))}
    </div>
  );
}

/** `again`: this week only continues a bar that was already read out. */
function BarView({
  bar,
  again,
  onPick,
}: {
  bar: Bar<CalendarItem>;
  again: boolean;
  onPick: (item: CalendarItem) => void;
}) {
  const { item, from, to, lane, starts, ends } = bar;
  const props = {
    className: classes.bar,
    style: { gridColumn: `${from} / ${to + 1}`, gridRow: lane + 2 },
    title: item.label,
    "data-tone": item.tone,
    "data-starts": starts || undefined,
    "data-ends": ends || undefined,
    "aria-label": `${item.label}, ${formatSpan(item.start, item.end)}`,
    "aria-hidden": again || undefined,
    tabIndex: again ? -1 : undefined,
  };
  if (item.href)
    return (
      <Link href={item.href} {...props}>
        {item.label}
      </Link>
    );
  return (
    <button type="button" onClick={item.onSelect ?? (() => onPick(item))} {...props}>
      {item.label}
    </button>
  );
}
