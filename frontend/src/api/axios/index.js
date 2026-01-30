// src/api/axios/index.js
import { api } from "./instance";
import { setupInterceptors } from "./interceptors";

export default setupInterceptors(api);
