export function recipeNameMatches(recipe, searchText) {
  return recipe.name.toLowerCase().indexOf(searchText.toLowerCase()) !== -1;
}

function ingredientsMatch(recipe, searchText) {
  return recipe.ingredients.some(
    (ingredient) =>
      ingredient.toLowerCase().indexOf(searchText.toLowerCase()) !== -1
  );
}

function bookNameMatches(recipe, searchText) {
  if (recipe.source.type === "book") {
    return (
      recipe.source.title.toLowerCase().indexOf(searchText.toLowerCase()) !== -1
    );
  } else {
    return false;
  }
}

export function matchesSearch(recipe, searchText) {
  return (
    recipeNameMatches(recipe, searchText) ||
    ingredientsMatch(recipe, searchText) ||
    bookNameMatches(recipe, searchText)
  );
}

export function sortRecipes(a, b) {
  if (a.name < b.name) {
    return -1;
  }
  if (a.name > b.name) {
    return 1;
  }
  return 0;
}

export function categoryAllOrMatches(recipe, selectedCategory) {
  if (selectedCategory === "all") {
    return true;
  }

  return recipe.category.toLowerCase() === selectedCategory.toLowerCase();
}

export function difficultyAllOrMatches(recipe, selectedDifficulty) {
  if (selectedDifficulty === "all") {
    return true;
  }

  return recipe.difficulty.toLowerCase() === selectedDifficulty.toLowerCase();
}

export function lengthAllOrMatches(recipe, selectedLength) {
  if (selectedLength === "all") {
    return true;
  }

  return recipe.length.toLowerCase() === selectedLength.toLowerCase();
}

// Recipes with no record of being had come first.
export function sortByLastHad(lastHad) {
  return (a, b) => {
    const dayA = lastHad[a.id] ?? "";
    const dayB = lastHad[b.id] ?? "";
    if (dayA === dayB) {
      return sortRecipes(a, b);
    }
    return dayA < dayB ? -1 : 1;
  };
}
