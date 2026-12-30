import { useState } from "react";
import { addDays, formatDate, toIsoDate } from "../../services/date";
import Dialog from "../Dialog/Dialog";

import "./AddToPlan.css";

const DAYS_TO_SHOW = 14;

function AddToPlan({ recipe, plan, onAdd, onClose }) {
  const [selected, setSelected] = useState(null);
  const today = new Date();
  const days = Array.from({ length: DAYS_TO_SHOW }, (_, i) =>
    addDays(today, i)
  );
  const replaced = selected && plan[toIsoDate(selected)]?.recipe?.name;

  return (
    <Dialog
      title="Add to plan"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="button" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="button button-primary"
            disabled={!selected}
            onClick={() => onAdd(selected)}
          >
            {replaced ? "Replace meal" : "Add"}
          </button>
        </>
      }
    >
      <fieldset className="plan-days">
        <legend>Choose a day for {recipe.name}</legend>
        {days.map((day, index) => {
          const isoDate = toIsoDate(day);
          const planned = plan[isoDate];
          return (
            <label key={isoDate} className="plan-day">
              <input
                type="radio"
                name="plan-day"
                value={isoDate}
                onChange={() => setSelected(day)}
              />
              <span className="plan-day-date">
                {index === 0
                  ? "Today"
                  : formatDate(day, {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                    })}
              </span>
              <span className="plan-day-meal">
                {planned?.recipe?.name || planned?.notes}
              </span>
            </label>
          );
        })}
      </fieldset>
    </Dialog>
  );
}

export default AddToPlan;
