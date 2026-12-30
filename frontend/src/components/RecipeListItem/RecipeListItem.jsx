import { Link } from "react-router-dom";
import {
  categoryClass,
  categoryLabel,
  lengthLabel,
} from "../../services/labels";
import CategoryIcon from "../CategoryIcon/CategoryIcon";

function RecipeListItem({ recipe }) {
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
      </span>
    </Link>
  );
}

export default RecipeListItem;
