import { useState } from "react";

import RecipeList from "../RecipeList/RecipeList";
import SearchBar from "../SearchBar/SearchBar";
import CategoryFilter from "../CategoryFilter/CategoryFilter";
import DifficultyFilter from "../DifficultyFilter/DifficultyFilter";
import LengthFilter from "../LengthFilter/LengthFilter";

import {
  categoryAllOrMatches,
  difficultyAllOrMatches,
  lengthAllOrMatches,
  matchesSearch,
  sortByLastHad,
  sortRecipes,
} from "../../services/filter";
import { useRefreshOnReturn } from "../../services/refresh";

import "./FilterableRecipeList.css";

function FilterableRecipeList({ recipes, lastHad }) {
  useRefreshOnReturn();
  const [searchText, setSearchText] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedDifficulty, setSelectedDifficulty] = useState("all");
  const [selectedLength, setSelectedLength] = useState("all");
  const [sortBy, setSortBy] = useState("name");

  function filterRecipes(accumulator, recipe) {
    // If the recipe matches the search term in any way
    // AND the recipe matches all of the filters
    if (
      matchesSearch(recipe, searchText) &&
      categoryAllOrMatches(recipe, selectedCategory) &&
      difficultyAllOrMatches(recipe, selectedDifficulty) &&
      lengthAllOrMatches(recipe, selectedLength)
    ) {
      accumulator.push(recipe);
    }
    return accumulator;
  }

  const filteredRecipes = recipes.reduce(filterRecipes, []);
  filteredRecipes.sort(
    sortBy === "name" ? sortRecipes : sortByLastHad(lastHad)
  );
  return (
    <div className="recipe-browser">
      <SearchBar searchText={searchText} onSearchTextChange={setSearchText} />
      <div className="recipe-filters">
        <CategoryFilter
          selectedCategory={selectedCategory}
          setSelectedCategory={setSelectedCategory}
        />
        <DifficultyFilter
          selectedDifficulty={selectedDifficulty}
          setSelectedDifficulty={setSelectedDifficulty}
        />
        <LengthFilter
          selectedLength={selectedLength}
          setSelectedLength={setSelectedLength}
        />
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="input recipe-sort"
          aria-label="Sort"
        >
          <option value="name">Sort by name</option>
          <option value="last-had">Longest since last had</option>
        </select>
      </div>
      <RecipeList recipes={filteredRecipes} lastHad={lastHad} />
    </div>
  );
}

export default FilterableRecipeList;
