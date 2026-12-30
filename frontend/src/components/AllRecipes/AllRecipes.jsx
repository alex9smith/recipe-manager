import { useLoaderData } from "react-router";
import FilterableRecipeList from "../FilterableRecipeList/FilterableRecipeList";
import FullWidthPage from "../FullWidthPage/FullWidthPage";

import "./AllRecipes.css";

function AllRecipes() {
  const data = useLoaderData();
  return (
    <FullWidthPage>
      <div className="all-recipes">
        <h1>Recipes</h1>
        <FilterableRecipeList
          recipes={data.recipes}
          lastHad={data.last_had}
        />
      </div>
    </FullWidthPage>
  );
}

export default AllRecipes;
