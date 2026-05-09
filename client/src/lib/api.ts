import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api",
  timeout: 60000,
});

// Auth API
export const authApi = {
  login: (code: string) => api.post("/auth/login", { code }),
  logout: () => api.post("/auth/logout"),
  me: () => api.get("/auth/me"),
};

// Solver API
export const solverApi = {
  list: () => api.get("/solver/list").then((res) => res.data),
  info: (name: string) => api.get(`/solver/info/${name}`).then((res) => res.data),
  examples: () => api.get("/solver/examples").then((res) => res.data),
};

// Model API
export const modelApi = {
  list: () => api.get("/model/list").then((res) => res.data),
  get: (id: number) => api.get(`/model/${id}`).then((res) => res.data),
  create: (data: any) => api.post("/model/create", data).then((res) => res.data),
  update: (id: number, data: any) => api.put(`/model/${id}`, data).then((res) => res.data),
  delete: (id: number) => api.delete(`/model/${id}`).then((res) => res.data),
};

// Task API
export const taskApi = {
  list: () => api.get("/task/list").then((res) => res.data),
  get: (id: number) => api.get(`/task/${id}`).then((res) => res.data),
  submit: (data: any) => api.post("/task/submit", data).then((res) => res.data),
  download: (taskId: number, filename: string) =>
    `${api.defaults.baseURL}/task/download/${taskId}/${filename}`,
};

// Preset API
export const presetApi = {
  list: () => api.get("/preset/list").then((res) => res.data),
  get: (id: number) => api.get(`/preset/${id}`).then((res) => res.data),
  create: (data: any) => api.post("/preset/create", data).then((res) => res.data),
  update: (id: number, data: any) => api.put(`/preset/${id}`, data).then((res) => res.data),
  delete: (id: number) => api.delete(`/preset/${id}`).then((res) => res.data),
};

// AI Modeling API
export const aiModelingApi = {
  // Single agent endpoints
  generateFromText: (data: any) =>
    api.post("/ai-modeling/generate-from-text", data).then((res) => res.data),
  generateFromDocument: (file: File, problemType?: string) => {
    const formData = new FormData();
    formData.append("file", file);
    if (problemType) {
      formData.append("problem_type", problemType);
    }
    return api.post("/ai-modeling/generate-from-document", formData).then((res) => res.data);
  },
  validate: (data: any) =>
    api.post("/ai-modeling/validate", data).then((res) => res.data),
  modify: (data: any) =>
    api.post("/ai-modeling/modify", data).then((res) => res.data),
  analyzeBusiness: (data: any) =>
    api.post("/ai-modeling/analyze-business", data).then((res) => res.data),

  // DeerFlow multi-agent endpoints
  deerflow: {
    generateFromText: (data: any) =>
      api.post("/ai-modeling/deerflow/generate-from-text", data).then((res) => res.data),
    generateFromDocument: (file: File, problemType?: string) => {
      const formData = new FormData();
      formData.append("file", file);
      if (problemType) {
        formData.append("problem_type", problemType);
      }
      return api
        .post("/ai-modeling/deerflow/generate-from-document", formData)
        .then((res) => res.data);
    },
  },
};

// APS API
export const apsApi = {
  optimizeSchedule: (data: any) =>
    api.post("/aps/optimize-schedule", data).then((res) => res.data),
};