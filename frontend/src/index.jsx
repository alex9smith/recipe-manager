import React from "react";
import ReactDOM from "react-dom/client";
import { createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import "@fontsource-variable/figtree";
import "./index.css";

import Home from "./components/Home/Home";
import homeLoader from "./components/Home/loader";
import RecipeDetails from "./components/RecipeDetails/RecipeDetails";
import recipeDetailsLoader from "./components/RecipeDetails/loader";
import Plan from "./components/Plan/Plan";
import planLoader from "./components/Plan/loader";
import NotFound from "./components/NotFound/NotFound";
import AddRecipe from "./components/AddRecipe/AddRecipe";
import LoadError from "./components/LoadError/LoadError";
import TopNav from "./components/TopNav/TopNav";
import AllRecipes from "./components/AllRecipes/AllRecipes";
import allRecipesLoader from "./components/AllRecipes/loader";

const router = createBrowserRouter([
  {
    HydrateFallback: TopNav,
    ErrorBoundary: LoadError,
    children: [
      {
        path: "/",
        element: <Home />,
        loader: homeLoader,
      },
      {
        path: "plan",
        element: <Plan />,
        loader: planLoader,
      },
      {
        path: "recipes",
        element: <AllRecipes />,
        loader: allRecipesLoader,
      },
      {
        path: "recipes/:recipeId",
        element: <RecipeDetails />,
        loader: recipeDetailsLoader,
      },
      {
        path: "recipes/new",
        element: <AddRecipe />,
      },
      {
        path: "*",
        element: <NotFound />,
        status: 404,
      },
    ],
  },
]);

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>
);
