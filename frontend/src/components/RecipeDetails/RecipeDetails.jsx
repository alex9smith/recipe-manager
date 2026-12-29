import { useLoaderData, useNavigate } from "react-router";
import { useState } from "react";
import {
  LabelGroup,
  Heading,
  Box,
  Button,
  Dialog,
  Flash,
  ButtonGroup,
  Spinner,
} from "@primer/react";
import FullWidthPage from "../FullWidthPage/FullWidthPage";
import BorderBox from "../BorderBox/BorderBox";
import CategoryLabel from "../CategoryLabel/CategoryLabel";
import DifficultyLabel from "../DifficultyLabel/DifficultyLabel";
import LengthLabel from "../LengthLabel/LengthLabel";
import Source from "../Source/Source";
import Ingredients from "../Ingredients/Ingredients";
import AddOrEditRecipe from "../AddNewOrEditRecipe/AddNewOrEditRecipe";
import { apiClient } from "../../services/apiClient";

function RecipeDetails() {
  const navigate = useNavigate();
  const recipe = useLoaderData().recipe;
  const [isEditing, setIsEditing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteHasFailed, setDeleteHasFailed] = useState(false);
  const [showDeletePopup, setShowDeletePopup] = useState(false);

  async function deleteRecipe() {
    setIsDeleting(true);
    setDeleteHasFailed(false);
    try {
      await apiClient.deleteRecipe(recipe.id);
      navigate("/");
    } catch (error) {
      console.error(error);
      setDeleteHasFailed(true);
    }
    setIsDeleting(false);
  }

  const displayRecipe = (
    <Box>
      <Heading as={"h1"} sx={{ mb: 2 }}>
        {recipe.name}
      </Heading>
      <LabelGroup>
        <CategoryLabel category={recipe.category} />
        <DifficultyLabel difficulty={recipe.difficulty} />
        <LengthLabel length={recipe.length} />
      </LabelGroup>
      <BorderBox>
        <Source source={recipe.source} />
        <Ingredients recipe={recipe} />
      </BorderBox>
      <ButtonGroup>
        <Button variant="primary" onClick={() => setIsEditing(true)}>
          Edit recipe
        </Button>
        <Button variant="danger" onClick={() => setShowDeletePopup(true)}>
          Delete recipe
        </Button>
      </ButtonGroup>

      {showDeletePopup && (
        <Dialog
          title="Are you sure?"
          onClose={() => setShowDeletePopup(false)}
          footerButtons={[
            {
              buttonType: "primary",
              content: "Close",
              onClick: () => setShowDeletePopup(false),
            },
            {
              buttonType: "danger",
              content: "Delete recipe",
              onClick: deleteRecipe,
            },
          ]}
        >
          {deleteHasFailed && (
            <Flash variant="danger" sx={{ mb: 2 }}>
              The recipe wasn't deleted. Try again.
            </Flash>
          )}
          {isDeleting ? (
            <Spinner />
          ) : (
            "Are you sure you want to delete this recipe?"
          )}
        </Dialog>
      )}
    </Box>
  );

  return (
    <FullWidthPage>
      {isEditing ? (
        <AddOrEditRecipe
          recipe={recipe}
          onSubmit={() => setIsEditing(false)}
          onCancel={() => setIsEditing(false)}
        />
      ) : (
        displayRecipe
      )}
    </FullWidthPage>
  );
}

export default RecipeDetails;
