import { Box, Flash, PageLayout } from "@primer/react";
import { useLoaderData } from "react-router";
import { useEditablePlan } from "../../services/plan";
import TopNav from "../TopNav/TopNav";
import FilterableRecipeList from "../FilterableRecipeList/FilterableRecipeList";
import Calendar from "../Calendar/Calendar";

function NewPlan() {
  const data = useLoaderData();
  const { plan, setPlan, hasFailed } = useEditablePlan(data.planned);

  return (
    <PageLayout
      padding={"none"}
      containerWidth="full"
      rowGap="none"
      columnGap="none"
    >
      <TopNav />
      <PageLayout.Content width={"full"} padding={"normal"}>
        {hasFailed && (
          <Flash variant="danger" sx={{ mb: 2 }}>
            Your last change isn't saved yet. Trying again. If this doesn't go
            away, reload the page and make the change again.
          </Flash>
        )}
        <Calendar plan={plan} setPlan={setPlan} recipes={data.recipes} />
      </PageLayout.Content>
      <Box
        className="sidebar"
        sx={{ borderRight: "solid", borderColor: "border.default" }}
      >
        <PageLayout.Pane
          position="start"
          resizable
          padding="normal"
          divider="none"
          sticky="true"
          aria-label="recipe-list"
          hidden={{ narrow: true, regular: false, wide: false }}
        >
          <FilterableRecipeList recipes={data.recipes} />
        </PageLayout.Pane>
      </Box>
    </PageLayout>
  );
}

export default NewPlan;
