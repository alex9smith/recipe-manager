import { apiClient } from "../../services/apiClient";

export default async function loader({ params }) {
  const [recipe, planned] = await Promise.all([
    apiClient.getRecipe(params.recipeId),
    apiClient.getPlan(),
  ]);
  return { ...recipe, planned };
}
