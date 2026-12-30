import { useState } from "react";
import { useNavigate } from "react-router";
import { apiClient } from "../../services/apiClient";
import { useLoginExpired } from "../../services/login";
import { categories, difficulties, lengths } from "../../services/labels";
import Icon from "../Icon/Icon";

import "./AddNewOrEditRecipe.css";

function TextField({ name, label, ...props }) {
  return (
    <label className="field">
      {label}
      <input id={name} name={name} type="text" className="input" {...props} />
    </label>
  );
}

function SelectField({ name, label, options, ...props }) {
  return (
    <label className="field">
      {label}
      <select id={name} name={name} className="input" {...props}>
        {Object.entries(options).map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function AddOrEditRecipe({ recipe, onSubmit, onCancel }) {
  const navigate = useNavigate();
  const loginHasExpired = useLoginExpired();
  const [isSaving, setIsSaving] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const [sourceType, setSourceType] = useState(recipe?.source.type ?? "book");
  const [ingredients, setIngredients] = useState(recipe?.ingredients ?? []);
  const [newIngredient, setNewIngredient] = useState("");

  function withNewIngredient() {
    const ingredient = newIngredient.trim();
    return ingredient ? [...ingredients, ingredient] : ingredients;
  }

  function addIngredient() {
    setIngredients(withNewIngredient());
    setNewIngredient("");
  }

  function onIngredientKeyDown(e) {
    if (e.key === "Enter") {
      e.preventDefault();
      addIngredient();
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const values = new FormData(e.currentTarget);
    setIsSaving(true);
    setHasFailed(false);
    try {
      const response = await apiClient.saveRecipe({
        id: recipe?.id,
        name: values.get("recipe-name"),
        category: values.get("recipe-category"),
        length: values.get("recipe-length"),
        difficulty: values.get("recipe-difficulty"),
        tags: recipe?.tags ?? [],
        source: {
          type: values.get("recipe-source-type"),
          address: values.get("recipe-source-address"),
          title: values.get("recipe-source-title"),
          page: values.get("recipe-source-page"),
        },
        ingredients: withNewIngredient(),
      });
      if (onSubmit) {
        onSubmit();
      }
      navigate(`/recipes/${response.recipe.id}`, { replace: true });
    } catch (error) {
      console.error(error);
      setHasFailed(true);
    }
    setIsSaving(false);
  }

  return (
    <form className="recipe-form" onSubmit={handleSubmit}>
      <h1>{recipe ? "Edit recipe" : "Add a recipe"}</h1>
      <TextField
        name="recipe-name"
        label="Recipe name"
        defaultValue={recipe?.name}
        required
      />
      <div className="form-row">
        <SelectField
          name="recipe-category"
          label="Category"
          options={categories}
          defaultValue={recipe?.category}
        />
        <SelectField
          name="recipe-difficulty"
          label="Difficulty"
          options={difficulties}
          defaultValue={recipe?.difficulty}
        />
        <SelectField
          name="recipe-length"
          label="Length"
          options={lengths}
          defaultValue={recipe?.length}
        />
      </div>
      <div
        className={`form-row ${sourceType === "book" ? "form-row-source" : "form-row-website"}`}
      >
        <SelectField
          name="recipe-source-type"
          label="Source"
          options={{ book: "Cookbook", website: "Website" }}
          value={sourceType}
          onChange={(e) => setSourceType(e.target.value)}
        />
        {sourceType === "book" ? (
          <>
            <TextField
              name="recipe-source-title"
              label="Book title"
              defaultValue={recipe?.source.title}
              required
            />
            <TextField
              name="recipe-source-page"
              label="Page number"
              inputMode="numeric"
              defaultValue={recipe?.source.page}
              required
            />
          </>
        ) : (
          <TextField
            name="recipe-source-address"
            label="Website address"
            inputMode="url"
            placeholder="https://"
            defaultValue={recipe?.source.address}
          />
        )}
      </div>
      <div>
        <div className="ingredient-entry">
          <label className="field">
            Ingredients
            <input
              type="text"
              className="input"
              placeholder="Type one, then press Enter"
              enterKeyHint="enter"
              value={newIngredient}
              onChange={(e) => setNewIngredient(e.target.value)}
              onKeyDown={onIngredientKeyDown}
            />
          </label>
          <button type="button" className="button" onClick={addIngredient}>
            Add
          </button>
        </div>
        {ingredients.length > 0 && (
          <ul className="ingredient-list">
            {ingredients.map((ingredient, index) => (
              <li key={index}>
                <span>{ingredient}</span>
                <button
                  type="button"
                  className="button button-icon"
                  aria-label={`Remove ${ingredient}`}
                  onClick={() =>
                    setIngredients(ingredients.filter((_, i) => i !== index))
                  }
                >
                  <Icon name="close" size={16} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {hasFailed && (
        <div role="alert" className="notice-danger">
          The recipe wasn't saved.{" "}
          {loginHasExpired
            ? "Log in again, then save it."
            : "Check that the details are right, then try again."}
        </div>
      )}
      <div className="form-actions">
        {onCancel && (
          <button type="button" className="button" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button
          type="submit"
          className="button button-primary"
          disabled={isSaving}
        >
          {isSaving ? "Saving…" : "Save"}
        </button>
      </div>
    </form>
  );
}
