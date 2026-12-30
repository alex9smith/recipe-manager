import { useState } from "react";
import { formatDate, toIsoDate } from "../../services/date";
import {
  categoryClass,
  categoryLabel,
  lengthLabel,
} from "../../services/labels";
import CategoryIcon from "../CategoryIcon/CategoryIcon";
import Icon from "../Icon/Icon";
import PlanPopup from "../PlanPopup/PlanPopup";

import "./Day.css";

function onDragOver(e) {
  e.preventDefault();
  e.dataTransfer.effectAllowed = "copy";
}

function Meal({ recipe, notes }) {
  if (!recipe?.name) {
    return notes ? (
      <span className="day-meal category">
        <span className="day-name">{notes}</span>
      </span>
    ) : (
      <span className="day-empty">
        <Icon name="add" />
        Add a meal
      </span>
    );
  }
  return (
    <span className={`day-meal ${categoryClass(recipe.category)}`}>
      <span className="day-name">{recipe.name}</span>
      {notes && <span className="day-notes">{notes}</span>}
      <span className="day-details">
        <CategoryIcon category={recipe.category} className="day-icon" />
        <span>{categoryLabel(recipe.category)}</span>
        <span>{lengthLabel(recipe.length)}</span>
      </span>
    </span>
  );
}

function Day({
  date,
  isToday,
  isOutside,
  isCompact,
  plan,
  setPlan,
  recipes,
}) {
  const [popupOpen, setPopupOpen] = useState(false);
  const isoDate = toIsoDate(date);
  const daysPlan = plan[isoDate] ?? { recipe: {}, notes: "" };

  function onDrop(e) {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/id");
    const recipe = recipes.find((recipe) => recipe.id === id);
    if (recipe) {
      setPlan({ ...plan, [isoDate]: { recipe, notes: "" } });
    }
  }

  const classes = ["day"];
  if (isToday) classes.push("day-today");
  if (isOutside) classes.push("day-outside");
  if (isCompact) classes.push("day-compact");

  return (
    <>
      <button
        type="button"
        className={classes.join(" ")}
        data-date={isoDate}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onClick={() => setPopupOpen(true)}
      >
        <span className="day-date">
          <span className="day-number">{date.getDate()}</span>
          {isToday ? "Today" : formatDate(date, { weekday: "short" })}
        </span>
        <Meal {...daysPlan} />
      </button>
      {popupOpen && (
        <PlanPopup
          date={date}
          plan={plan}
          setPlan={setPlan}
          recipes={recipes}
          onClose={() => setPopupOpen(false)}
        />
      )}
    </>
  );
}

export default Day;
