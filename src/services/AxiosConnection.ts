import axios from "axios";

export const axiosCon = axios.create({
  baseURL: process.env.EXPO_PUBLIC_API_URL,
  timeout: 12000,
});