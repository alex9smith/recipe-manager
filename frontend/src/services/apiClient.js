import { getApiBaseUrl } from "../constants";

const RECONNECT_AFTER = 5000;

class ApiClient {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
    this.prefix = "/api/v1";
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

  // Takes only the days that changed. A day set to null is cleared.
  async savePlanDays(days) {
    const body = JSON.stringify(days);
    const response = await fetch(this.baseUrl + this.prefix + "/plan", {
      method: "PATCH",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body,
      // Lets the save finish after the page closes. Browsers refuse it for more than 64 KB.
      keepalive: new Blob([body]).size < 60_000,
    });

    if (!response.ok) {
      throw new Error(`Response status: ${response.status}`);
    }
    return (await response.json()).plan;
  }

  // Calls onPlan with the whole plan now and after every change. Returns a function that stops it.
  watchPlan(onPlan) {
    const url = new URL(
      this.prefix + "/plan/live",
      this.baseUrl || window.location.href
    );
    url.protocol = url.protocol.replace("http", "ws");
    let socket;
    let retry;

    function disconnect() {
      clearTimeout(retry);
      if (socket) {
        socket.onmessage = null;
        socket.onclose = null;
        socket.close();
      }
    }

    function connect() {
      disconnect();
      socket = new WebSocket(url);
      socket.onmessage = (event) => onPlan(JSON.parse(event.data).plan);
      socket.onclose = () => {
        retry = setTimeout(connect, RECONNECT_AFTER);
      };
    }

    // A device that has been asleep may not notice that its connection is dead.
    function onVisibilityChange() {
      if (document.visibilityState === "visible") {
        connect();
      }
    }

    document.addEventListener("visibilitychange", onVisibilityChange);
    connect();
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      disconnect();
    };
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
