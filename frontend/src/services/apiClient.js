import { getApiBaseUrl } from "../constants";
import { setLoginExpired } from "./login";

const RECONNECT_AFTER = 5000;

class ApiClient {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
    this.prefix = "/api/v1";
  }

  async #request(route, options = {}) {
    const response = await fetch(this.baseUrl + this.prefix + route, {
      ...options,
      headers: {
        Accept: "application/json",
        // Makes Cloudflare Access answer 401 when the login has expired, instead of redirecting to another site.
        "X-Requested-With": "XMLHttpRequest",
        ...(options.body && { "Content-Type": "application/json" }),
      },
    });
    setLoginExpired(response.status === 401);
    if (!response.ok) {
      const error = new Error(`Response status: ${response.status}`);
      error.status = response.status;
      throw error;
    }
    return await response.json();
  }

  async getAllRecipes() {
    return await this.#request("/recipes");
  }

  async getRecipe(id) {
    return await this.#request(`/recipes/${id}`);
  }

  async saveRecipe(recipe) {
    return await this.#request("/recipes", {
      method: "POST",
      body: JSON.stringify(recipe),
    });
  }

  async deleteRecipe(id) {
    await this.#request(`/recipes/${id}`, { method: "DELETE" });
  }

  async getPlan() {
    return (await this.#request("/plan")).plan;
  }

  // Takes only the days that changed. A day set to null is cleared.
  async savePlanDays(days) {
    const body = JSON.stringify(days);
    const response = await this.#request("/plan", {
      method: "PATCH",
      body,
      // Lets the save finish after the page closes. Browsers refuse it for more than 64 KB.
      keepalive: new Blob([body]).size < 60_000,
    });
    return response.plan;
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

    // A websocket that is refused doesn't say why, so this finds out whether the login has expired.
    const checkLogin = () => this.getPlan().catch(() => {});

    function disconnect() {
      clearTimeout(retry);
      if (socket) {
        socket.onopen = null;
        socket.onmessage = null;
        socket.onclose = null;
        socket.close();
      }
    }

    function connect() {
      disconnect();
      let hasOpened = false;
      socket = new WebSocket(url);
      socket.onopen = () => {
        hasOpened = true;
        setLoginExpired(false);
      };
      socket.onmessage = (event) => onPlan(JSON.parse(event.data).plan);
      socket.onclose = () => {
        if (!hasOpened) {
          checkLogin();
        }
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
}

export const apiClient = new ApiClient(getApiBaseUrl());
