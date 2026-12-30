import { useState } from "react";
import {
  addDays,
  addMonths,
  formatDate,
  startOfMonth,
  startOfWeek,
  toIsoDate,
} from "../../services/date";
import Day from "../Day/Day";
import Icon from "../Icon/Icon";

import "./Calendar.css";

const dayAndMonth = { day: "numeric", month: "long" };

function formatRange(start, days, month) {
  const end = addDays(start, days - 1);
  const isSameMonth = start.getMonth() === end.getMonth();
  const from = isSameMonth
    ? start.getDate()
    : formatDate(start, { day: "numeric", month });
  return `${from} to ${formatDate(end, { day: "numeric", month })}`;
}

function weekTitle(monday, today) {
  const thisWeek = startOfWeek(today);
  const names = [
    [-7, "Last week"],
    [0, "This week"],
    [7, "Next week"],
  ];
  const match = names.find(
    ([days]) => toIsoDate(addDays(thisWeek, days)) === toIsoDate(monday)
  );
  return match ? match[1] : `Week of ${formatDate(monday, dayAndMonth)}`;
}

function getMondays(date, isMonth) {
  const first = startOfWeek(isMonth ? startOfMonth(date) : date);
  if (!isMonth) {
    return [first, addDays(first, 7)];
  }
  const mondays = [];
  const nextMonth = addMonths(date, 1);
  for (let monday = first; monday < nextMonth; monday = addDays(monday, 7)) {
    mondays.push(monday);
  }
  return mondays;
}

function Calendar({ plan, setPlan, recipes }) {
  const today = new Date();
  const [date, setDate] = useState(today);
  const [isMonth, setIsMonth] = useState(false);
  const mondays = getMondays(date, isMonth);

  function move(direction) {
    setDate(
      isMonth ? addMonths(date, direction) : addDays(date, 7 * direction)
    );
  }

  const unit = isMonth ? "month" : "week";
  const title = isMonth
    ? formatDate(date, { month: "long", year: "numeric" })
    : formatRange(mondays[0], 14, "long");

  return (
    <div className={`calendar ${isMonth ? "calendar-month" : ""}`}>
      <div className="calendar-header">
        <h1>{title}</h1>
        <div className="calendar-views" role="group" aria-label="View">
          <button
            type="button"
            aria-pressed={!isMonth}
            onClick={() => setIsMonth(false)}
          >
            2 weeks
          </button>
          <button
            type="button"
            aria-pressed={isMonth}
            onClick={() => setIsMonth(true)}
          >
            Month
          </button>
        </div>
        <button
          type="button"
          className="button"
          onClick={() => setDate(new Date())}
        >
          Today
        </button>
        <button
          type="button"
          className="button button-icon"
          aria-label={`Back one ${unit}`}
          onClick={() => move(-1)}
        >
          <Icon name="previous" />
        </button>
        <button
          type="button"
          className="button button-icon"
          aria-label={`Forward one ${unit}`}
          onClick={() => move(1)}
        >
          <Icon name="next" />
        </button>
      </div>
      {mondays.map((monday) => (
        <section key={toIsoDate(monday)} className="week">
          {!isMonth && (
            <h2>
              {weekTitle(monday, today)}{" "}
              <span>{formatRange(monday, 7, "short")}</span>
            </h2>
          )}
          <div className="week-days">
            {[0, 1, 2, 3, 4, 5, 6].map((offset) => {
              const day = addDays(monday, offset);
              return (
                <Day
                  key={toIsoDate(day)}
                  date={day}
                  isToday={toIsoDate(day) === toIsoDate(today)}
                  isOutside={isMonth && day.getMonth() !== date.getMonth()}
                  isCompact={isMonth}
                  plan={plan}
                  setPlan={setPlan}
                  recipes={recipes}
                />
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

export default Calendar;
