import { Link } from "react-router";
import {
  categoryClass,
  categoryLabel,
  lengthLabel,
} from "../../services/labels";
import { timeSince } from "../../services/date";
import CategoryIcon from "../CategoryIcon/CategoryIcon";

function RecipeListItem({ recipe, lastHad }) {
  function onDragStart(e) {
    e.dataTransfer.setData("text/id", recipe.id);
  }

  return (
    <Link
      to={`/recipes/${recipe.id}`}
      className="recipe-item"
      draggable="true"
      onDragStart={onDragStart}
    >
      <span
        className={`recipe-icon ${categoryClass(recipe.category)}`}
      >
        <CategoryIcon category={recipe.category} />
      </span>
      <span className="recipe-item-text">
        <span className="recipe-item-name">{recipe.name}</span>
        <span className="recipe-item-details">
          {categoryLabel(recipe.category)},{" "}
          {lengthLabel(recipe.length).toLowerCase()}
        </span>
        {lastHad && (
          <span className="recipe-item-details">
            Last had {timeSince(lastHad)}
          </span>
        )}
      </span>
    </Link>
  );
}

export default RecipeListItem;
