import { useState } from "react";
import { Box, Button, FormControl, TextInput } from "@primer/react";
import { SearchIcon } from "@primer/octicons-react";
import {
  matchesSearch,
  recipeNameMatches,
  sortRecipes,
} from "../../services/filter";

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
    <Box sx={{ mb: 3 }}>
      <FormControl>
        <FormControl.Label>Choose a recipe</FormControl.Label>
        <TextInput
          block
          leadingVisual={<SearchIcon />}
          placeholder="Name, ingredient or book"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
        />
      </FormControl>
      {results.map((recipe) => (
        <Button
          key={recipe.id}
          block
          variant="invisible"
          alignContent="start"
          labelWrap
          sx={{ textAlign: "left" }}
          onClick={() => pick(recipe)}
        >
          {recipe.name}
        </Button>
      ))}
      {search && results.length === 0 && (
        <Box sx={{ mt: 2 }}>No recipes found</Box>
      )}
    </Box>
  );
}

export default RecipePicker;
