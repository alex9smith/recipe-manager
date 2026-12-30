import { useState } from "react";
import {
  matchesSearch,
  recipeNameMatches,
  sortRecipes,
} from "../../services/filter";

import "./RecipePicker.css";

const maxResults = 8;

function findRecipes(recipes, searchText) {
  const matches = recipes
    .filter((recipe) => matchesSearch(recipe, searchText))
    .sort(sortRecipes);
  const byName = matches.filter((r) => recipeNameMatches(r, searchText));
  const byOther = matches.filter((r) => !recipeNameMatches(r, searchText));
  return [...byName, ...byOther].slice(0, maxResults);
}

function RecipePicker({ recipes, onPick }) {
  const [searchText, setSearchText] = useState("");
  const search = searchText.trim();
  const results = search ? findRecipes(recipes, search) : [];

  function pick(recipe) {
    setSearchText("");
    onPick(recipe);
  }

  return (
    <div>
      <label className="field">
        Choose a recipe
        <input
          type="text"
          className="input"
          placeholder="Name, ingredient or book"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
        />
      </label>
      {results.map((recipe) => (
        <button
          key={recipe.id}
          type="button"
          className="recipe-result"
          onClick={() => pick(recipe)}
        >
          {recipe.name}
        </button>
      ))}
      {search && results.length === 0 && (
        <p className="recipe-no-results">No recipes found</p>
      )}
    </div>
  );
}

export default RecipePicker;
