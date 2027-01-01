import { Link, useLoaderData, useNavigate } from "react-router";
import { useState } from "react";
import {
  categoryClass,
  categoryLabel,
  difficultyLabel,
  lengthLabel,
} from "../../services/labels";
import { formatDate, timeSince, toIsoDate } from "../../services/date";
import { useEditablePlan } from "../../services/plan";
import { useRefreshOnReturn } from "../../services/refresh";
import AddToPlan from "../AddToPlan/AddToPlan";
import FullWidthPage from "../FullWidthPage/FullWidthPage";
import Dialog from "../Dialog/Dialog";
import Ingredients from "../Ingredients/Ingredients";
import Source from "../Source/Source";
import TopNav from "../TopNav/TopNav";
import UnsavedNotice from "../UnsavedNotice/UnsavedNotice";
import AddOrEditRecipe from "../AddNewOrEditRecipe/AddNewOrEditRecipe";
import { apiClient } from "../../services/apiClient";

import "./RecipeDetails.css";

function RecipeDetails() {
  const navigate = useNavigate();
  const { recipe, last_had: lastHad, planned } = useLoaderData();
  const { plan, setPlan, hasFailed } = useEditablePlan(planned);
  const [showAddToPlan, setShowAddToPlan] = useState(false);
  const [addedTo, setAddedTo] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteHasFailed, setDeleteHasFailed] = useState(false);
  const [showDeletePopup, setShowDeletePopup] = useState(false);
  // A refresh that fails replaces the page, which would lose what was typed.
  useRefreshOnReturn({ isPaused: isEditing });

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

  function addToPlan(date) {
    const isoDate = toIsoDate(date);
    setPlan({
      ...plan,
      [isoDate]: { notes: plan[isoDate]?.notes ?? "", recipe },
    });
    setAddedTo(date);
    setShowAddToPlan(false);
  }

  if (isEditing) {
    return (
      <FullWidthPage>
        <AddOrEditRecipe
          recipe={recipe}
          onSubmit={() => setIsEditing(false)}
          onCancel={() => setIsEditing(false)}
        />
      </FullWidthPage>
    );
  }

  return (
    <>
      <TopNav />
      <main className="page recipe">
        <div className={`recipe-banner ${categoryClass(recipe.category)}`}>
          <div className="recipe-title">
            <span>{categoryLabel(recipe.category)}</span>
            <h1>{recipe.name}</h1>
          </div>
          <div className="recipe-actions">
            <button
              type="button"
              className="button button-primary"
              onClick={() => setShowAddToPlan(true)}
            >
              Add to plan
            </button>
            <button
              type="button"
              className="button"
              onClick={() => setIsEditing(true)}
            >
              Edit
            </button>
            <button
              type="button"
              className="button button-danger"
              onClick={() => setShowDeletePopup(true)}
            >
              Delete
            </button>
          </div>
        </div>
        <div role="status" className="recipe-added">
          {addedTo && !hasFailed && (
            <p>
              Added to{" "}
              {formatDate(addedTo, {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
              . <Link to="/plan">See the plan</Link>
            </p>
          )}
        </div>
        {hasFailed && <UnsavedNotice />}
        <section className="panel recipe-ingredients">
          <h2>Ingredients</h2>
          {recipe.ingredients.length > 0 ? (
            <Ingredients recipe={recipe} />
          ) : (
            <p>No ingredients saved</p>
          )}
        </section>
        <dl className="panel recipe-facts">
          <div>
            <dt>Source</dt>
            <dd>
              <Source source={recipe.source} />
            </dd>
          </div>
          <div>
            <dt>Length</dt>
            <dd>{lengthLabel(recipe.length)}</dd>
          </div>
          <div>
            <dt>Difficulty</dt>
            <dd>{difficultyLabel(recipe.difficulty)}</dd>
          </div>
          {lastHad && (
            <div>
              <dt>Last had</dt>
              <dd className="recipe-last-had">
                {timeSince(lastHad)},{" "}
                {formatDate(new Date(lastHad), {
                  day: "numeric",
                  month: "long",
                })}
              </dd>
            </div>
          )}
          {recipe.tags?.length > 0 && (
            <div>
              <dt>Tags</dt>
              <dd>{recipe.tags.join(", ")}</dd>
            </div>
          )}
        </dl>
      </main>
      {showAddToPlan && (
        <AddToPlan
          recipe={recipe}
          plan={plan}
          onAdd={addToPlan}
          onClose={() => setShowAddToPlan(false)}
        />
      )}
      {showDeletePopup && (
        <Dialog
          title="Delete this recipe?"
          onClose={() => setShowDeletePopup(false)}
          footer={
            <>
              <button
                type="button"
                className="button"
                onClick={() => setShowDeletePopup(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="button button-delete"
                disabled={isDeleting}
                onClick={deleteRecipe}
              >
                {isDeleting ? "Deleting…" : "Delete recipe"}
              </button>
            </>
          }
        >
          {deleteHasFailed && (
            <div role="alert" className="notice-danger">
              The recipe wasn't deleted. Try again.
            </div>
          )}
          <p className="recipe-delete-text">
            {recipe.name} will be removed from your recipes. Days it's already
            planned for don't change.
          </p>
        </Dialog>
      )}
    </>
  );
}

export default RecipeDetails;
