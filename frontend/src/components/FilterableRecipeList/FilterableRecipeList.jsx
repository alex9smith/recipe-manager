import { useState } from "react";
import { Box, FormControl } from "@primer/react";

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
    <Box>
      <Box
        as="form"
        sx={{
          pb: 1,
          borderBottom: "solid",
          borderBottomColor: "border.default",
        }}
      >
        <FormControl>
          <FormControl.Label visuallyHidden>Recipe filters</FormControl.Label>
          <SearchBar
            searchText={searchText}
            onSearchTextChange={setSearchText}
          />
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
        </FormControl>
      </Box>
      <RecipeList recipes={filteredRecipes} />
    </Box>
  );
}

export default FilterableRecipeList;
