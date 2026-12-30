import { apiClient } from "../../services/apiClient";

async function loader() {
  const recipes = await apiClient.getAllRecipes();
  const planned = await apiClient.getPlan();
  return {
    recipes: recipes.recipes,
    lastHad: recipes.last_had,
    planned: planned,
  };
}

export default loader;
