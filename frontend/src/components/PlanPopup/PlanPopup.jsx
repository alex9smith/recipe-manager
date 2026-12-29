import { Box, Dialog, FormControl, Textarea } from "@primer/react";
import Source from "../Source/Source";
import Ingredients from "../Ingredients/Ingredients";
import RecipePicker from "../RecipePicker/RecipePicker";

function PlanPopup({ date, plan, setPlan, recipes, togglePopup }) {
  function clearDay(e) {
    togglePopup();
    const newPlan = { ...plan };
    delete newPlan[date];
    setPlan(newPlan);
  }

  function updateNotes(e) {
    setPlan({ ...plan, [date]: { ...daysPlan, notes: e.target.value } });
  }

  function pickRecipe(recipe) {
    setPlan({ ...plan, [date]: { ...daysPlan, recipe } });
  }

  const hasPlan = date in plan;
  const daysPlan = hasPlan ? plan[date] : { recipe: {}, notes: "" };

  return (
    <Dialog
      width="medium"
      height="auto"
      onClose={togglePopup}
      title={date}
      footerButtons={[
        { buttonType: "danger", content: "Clear recipe", onClick: clearDay },
        {
          buttonType: "primary",
          content: "Close",
          onClick: togglePopup,
        },
      ]}
    >
      <Box>{daysPlan.recipe?.name}</Box>
      <br></br>
      {daysPlan.recipe.source && (
        <Box>
          <Source source={daysPlan.recipe.source} />
          <Ingredients recipe={daysPlan.recipe} />
        </Box>
      )}
      <RecipePicker recipes={recipes} onPick={pickRecipe} />
      <FormControl>
        <FormControl.Label>Notes</FormControl.Label>
        <Textarea block value={daysPlan.notes} onChange={updateNotes} />
      </FormControl>
    </Dialog>
  );
}

export default PlanPopup;
