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
  sortRecipes,
} from "../../services/filter";

import "./FilterableRecipeList.css";

function FilterableRecipeList({ recipes }) {
  const [searchText, setSearchText] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedDifficulty, setSelectedDifficulty] = useState("all");
  const [selectedLength, setSelectedLength] = useState("all");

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
  filteredRecipes.sort(sortRecipes);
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
      </div>
      <RecipeList recipes={filteredRecipes} />
    </div>
  );
}

export default FilterableRecipeList;
