import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000/api/v1";
const googleAuthUrl = new URL("/auth/google", new URL(API_URL, window.location.origin));

let session = null;

export const setApiSession = (nextSession) => {
  session = nextSession;
};

const axiosClient = axios.create({ baseURL: API_URL });

axiosClient.interceptors.request.use(
  (config) => {
    if (session) config.headers.set("Authorization", "Bearer " + session.token);
    return config;
  },
  undefined,
  { synchronous: true },
);

axiosClient.interceptors.response.use(undefined, (error) => {
  const authorization = error.config?.headers?.get("Authorization");
  if (error.response?.status === 401 && session && authorization === "Bearer " + session.token) {
    session.onUnauthorized();
  }
  return Promise.reject(error);
});

export const exchangeGoogleCredential = async (credential) => {
  const { data } = await axios.post(googleAuthUrl.href, { credential });
  return data;
};

export const apiStatus = (error) => error.response?.status ?? 0;

export const apiErrorText = (status, labels) => labels.errors[status] ?? labels.errors.default;

export default axiosClient;
