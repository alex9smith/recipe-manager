import { getApiBaseUrl } from "../constants";

// 5 minutes in milliseconds
const EXPIRES_IN = 5 * 60 * 10000;

class ApiClient {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
    this.prefix = "/api/v1";
    this.storage = window.sessionStorage;
  }

  async #getUrl(route) {
    const response = await fetch(this.baseUrl + this.prefix + route);
    if (!response.ok) {
      throw new Error(`Response status: ${response.status}`);
    }

    return await response.json();
  }

  async getAllRecipes() {
    const recipes = await this.#getUrl("/recipes");
    return recipes;
  }

  async getRecipe(id) {
    return await this.#getUrl(`/recipes/${id}`);
  }

  async saveRecipe(recipe) {
    const response = await fetch(this.baseUrl + this.prefix + "/recipes", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(recipe),
    });

    if (!response.ok) {
      throw new Error(`Response status: ${response.status}`);
    }
    const savedRecipe = await response.json();
    return savedRecipe;
  }

  async getPlan() {
    const plan = await this.#getUrl("/plan");
    return plan.plan;
  }

  async savePlan(plan) {
    const response = await fetch(this.baseUrl + this.prefix + "/plan", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(plan),
    });

    if (!response.ok) {
      throw new Error(`Response status: ${response.status}`);
    }
  }

  async deleteRecipe(id) {
    const response = await fetch(
      this.baseUrl + this.prefix + `/recipes/${id}`,
      {
        method: "DELETE",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
      }
    );

    if (!response.ok) {
      throw new Error(`Error deleting recipe - status: ${response.status}`);
    }
  }

}

export const apiClient = new ApiClient(getApiBaseUrl());
