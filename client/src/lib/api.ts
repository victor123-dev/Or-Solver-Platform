import axios from "axios";

const api = axios.create({
  baseURL: "/api",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 60000,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authApi = {
  login: async (data: { open_id: string; name?: string; email?: string }) => {
    const response = await api.post("/auth/login", data);
    if (response.data.access_token) {
      localStorage.setItem("access_token", response.data.access_token);
    }
    return response.data;
  },
  me: async () => {
    try {
      const response = await api.get("/auth/me");
      return response.data;
    } catch {
      return null;
    }
  },
  logout: async () => {
    localStorage.removeItem("access_token");
    await api.post("/auth/logout");
  },
};

export const solverApi = {
  list: async () => {
    const response = await api.get("/solver/list");
    return response.data;
  },
  examples: async () => {
    const response = await api.get("/solver/examples");
    return response.data;
  },
};

export const modelApi = {
  list: async () => {
    const response = await api.get("/model/list");
    return response.data;
  },
  get: async (id: number) => {
    const response = await api.get(`/model/${id}`);
    return response.data;
  },
  create: async (data: {
    name: string;
    description?: string;
    problem_type: string;
    input_format: string;
    model_data: string;
  }) => {
    const response = await api.post("/model/", data);
    return response.data;
  },
  update: async (id: number, data: {
    name: string;
    description?: string;
    problem_type: string;
    input_format: string;
    model_data: string;
  }) => {
    const response = await api.put(`/model/${id}`, data);
    return response.data;
  },
  delete: async (id: number) => {
    const response = await api.delete(`/model/${id}`);
    return response.data;
  },
};

export const taskApi = {
  list: async () => {
    const response = await api.get("/task/list");
    return response.data;
  },
  get: async (id: number) => {
    const response = await api.get(`/task/${id}`);
    return response.data;
  },
  submit: async (data: {
    name: string;
    problem_type: string;
    solver: string;
    model_data: string;
    input_format: string;
    parameters?: string;
    model_id?: number;
  }) => {
    const response = await api.post("/task/submit", data);
    return response.data;
  },
};

export const presetApi = {
  list: async () => {
    const response = await api.get("/preset/list");
    return response.data;
  },
  get: async (id: number) => {
    const response = await api.get(`/preset/${id}`);
    return response.data;
  },
  create: async (data: { name: string; solver: string; parameters: string }) => {
    const response = await api.post("/preset/", data);
    return response.data;
  },
  update: async (id: number, data: { name: string; solver: string; parameters: string }) => {
    const response = await api.put(`/preset/${id}`, data);
    return response.data;
  },
  delete: async (id: number) => {
    const response = await api.delete(`/preset/${id}`);
    return response.data;
  },
};

export const apsApi = {
  plants: {
    list: async () => {
      const response = await api.get("/aps/plants");
      return response.data;
    },
    create: async (data: { name: string; code: string; description?: string; location?: string; capacity?: number }) => {
      const response = await api.post("/aps/plants", data);
      return response.data;
    },
    get: async (id: number) => {
      const response = await api.get(`/aps/plants/${id}`);
      return response.data;
    },
  },
  resources: {
    list: async (plantId?: number) => {
      const params = plantId ? { plant_id: plantId } : {};
      const response = await api.get("/aps/resources", { params });
      return response.data;
    },
    create: async (data: { plant_id?: number; name: string; code: string; type: string; capacity?: number; efficiency?: number; setup_time?: number; available?: boolean; calendar_id?: number }) => {
      const response = await api.post("/aps/resources", data);
      return response.data;
    },
  },
  materials: {
    list: async () => {
      const response = await api.get("/aps/materials");
      return response.data;
    },
    create: async (data: { code: string; name: string; description?: string; unit?: string; safety_stock?: number; lead_time?: number }) => {
      const response = await api.post("/aps/materials", data);
      return response.data;
    },
  },
  boms: {
    list: async (parentCode?: string) => {
      const params = parentCode ? { parent_code: parentCode } : {};
      const response = await api.get("/aps/boms", { params });
      return response.data;
    },
    create: async (data: { parent_code: string; component_code: string; quantity: number; scrap?: number; offset_days?: number }) => {
      const response = await api.post("/aps/boms", data);
      return response.data;
    },
  },
  routings: {
    list: async (materialCode?: string) => {
      const params = materialCode ? { material_code: materialCode } : {};
      const response = await api.get("/aps/routings", { params });
      return response.data;
    },
    create: async (data: { material_code: string; operation_seq: number; operation_name: string; resource_code?: string; setup_time?: number; run_time: number; queue_time?: number; wait_time?: number; move_time?: number }) => {
      const response = await api.post("/aps/routings", data);
      return response.data;
    },
  },
  productionOrders: {
    list: async (status?: string) => {
      const params = status ? { status } : {};
      const response = await api.get("/aps/production-orders", { params });
      return response.data;
    },
    create: async (data: { order_no: string; material_code: string; quantity: number; due_date: string; start_date?: string; priority?: number; plant_id?: number }) => {
      const response = await api.post("/aps/production-orders", data);
      return response.data;
    },
  },
  calendars: {
    list: async () => {
      const response = await api.get("/aps/calendars");
      return response.data;
    },
    create: async (data: { name: string; code: string; workdays: string; start_time: string; end_time: string; break_start?: string; break_end?: string }) => {
      const response = await api.post("/aps/calendars", data);
      return response.data;
    },
  },
  inventories: {
    list: async (materialCode?: string) => {
      const params = materialCode ? { material_code: materialCode } : {};
      const response = await api.get("/aps/inventories", { params });
      return response.data;
    },
    create: async (data: { material_code: string; location: string; quantity: number; batch_no?: string; expiry_date?: string }) => {
      const response = await api.post("/aps/inventories", data);
      return response.data;
    },
  },
  schedule: {
    run: async (data: { order_ids?: number[]; resource_codes?: string[]; start_date?: string; end_date?: string; objective?: string; constraints?: object }) => {
      const response = await api.post("/aps/schedule", data);
      return response.data;
    },
    ganttData: async () => {
      const response = await api.get("/aps/gantt-data");
      return response.data;
    },
    operationPlans: async (orderId?: number) => {
      const params = orderId ? { order_id: orderId } : {};
      const response = await api.get("/aps/operation-plans", { params });
      return response.data;
    },
  },
  mrp: {
    run: async () => {
      const response = await api.post("/aps/mrp");
      return response.data;
    },
  },
};

export default api;
