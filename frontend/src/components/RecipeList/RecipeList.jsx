import RecipeListItem from "../RecipeListItem/RecipeListItem";

import "./RecipeList.css";

function RecipeList({ recipes }) {
  return (
    <div className="recipe-list">
      {recipes.map((recipe) => (
        <RecipeListItem recipe={recipe} key={recipe.id} />
      ))}
      {recipes.length === 0 && (
        <p className="recipe-list-empty">No recipes found</p>
      )}
    </div>
  );
}

export default RecipeList;
