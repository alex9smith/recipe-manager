import { formatDate, toIsoDate } from "../../services/date";
import { categoryClass } from "../../services/labels";
import Dialog from "../Dialog/Dialog";
import RecipePicker from "../RecipePicker/RecipePicker";
import Source from "../Source/Source";

import "./PlanPopup.css";

function PlanPopup({ date, plan, setPlan, recipes, onClose }) {
  const isoDate = toIsoDate(date);
  const daysPlan = plan[isoDate] ?? { recipe: {}, notes: "" };
  const { recipe, notes } = daysPlan;

  function clearDay() {
    onClose();
    const newPlan = { ...plan };
    delete newPlan[isoDate];
    setPlan(newPlan);
  }

  function updateNotes(e) {
    setPlan({ ...plan, [isoDate]: { ...daysPlan, notes: e.target.value } });
  }

  function pickRecipe(picked) {
    setPlan({ ...plan, [isoDate]: { ...daysPlan, recipe: picked } });
  }

  return (
    <Dialog
      title={formatDate(date, {
        weekday: "long",
        day: "numeric",
        month: "long",
      })}
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            className="button button-danger"
            onClick={clearDay}
          >
            Clear day
          </button>
          <button
            type="button"
            className="button button-primary"
            onClick={onClose}
          >
            Done
          </button>
        </>
      }
    >
      {recipe?.name && (
        <div className={`planned ${categoryClass(recipe.category)}`}>
          <h3>{recipe.name}</h3>
          {recipe.source && <Source source={recipe.source} />}
          {recipe.ingredients?.length > 0 && (
            <ul>
              {recipe.ingredients.map((ingredient, index) => (
                <li key={index}>{ingredient}</li>
              ))}
            </ul>
          )}
        </div>
      )}
      <RecipePicker recipes={recipes} onPick={pickRecipe} />
      <label className="field">
        Notes
        <textarea
          className="input"
          rows={3}
          value={notes ?? ""}
          onChange={updateNotes}
        />
      </label>
    </Dialog>
  );
}

export default PlanPopup;
