import { useLoaderData } from "react-router";
import { useEditablePlan } from "../../services/plan";
import TopNav from "../TopNav/TopNav";
import FilterableRecipeList from "../FilterableRecipeList/FilterableRecipeList";
import Calendar from "../Calendar/Calendar";

import "./Plan.css";

function Plan() {
  const data = useLoaderData();
  const { plan, setPlan, hasFailed } = useEditablePlan(data.planned);

  return (
    <>
      <TopNav />
      <main className="page plan">
        <div className="panel plan-calendar">
          {hasFailed && (
            <div role="alert" className="notice-danger">
              Your last change isn't saved yet. Trying again. If this doesn't
              go away, reload the page and make the change again.
            </div>
          )}
          <Calendar plan={plan} setPlan={setPlan} recipes={data.recipes} />
        </div>
        <section aria-label="Recipes" className="panel plan-recipes">
          <h2>Recipes</h2>
          <FilterableRecipeList
            recipes={data.recipes}
            lastHad={data.lastHad}
          />
        </section>
      </main>
    </>
  );
}

export default Plan;
