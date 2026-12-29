import { apiClient } from "../../services/apiClient";

export default async function loader() {
  return await apiClient.getPlan();
}
