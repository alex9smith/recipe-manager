import RecipeListItem from "../RecipeListItem/RecipeListItem";

import "./RecipeList.css";

function RecipeList({ recipes, lastHad }) {
  return (
    <div className="recipe-list">
      {recipes.map((recipe) => (
        <RecipeListItem
          recipe={recipe}
          lastHad={lastHad[recipe.id]}
          key={recipe.id}
        />
      ))}
      {recipes.length === 0 && (
        <p className="recipe-list-empty">No recipes found</p>
      )}
    </div>
  );
}

export default RecipeList;
