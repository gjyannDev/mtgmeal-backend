import axios from "axios";
import { PAYMONGO_SECRET_KEY } from "../env";

const authHeader =
  "Basic " + Buffer.from(PAYMONGO_SECRET_KEY + ":").toString("base64");

const paymongoClient = axios.create({
  baseURL: "https://api.paymongo.com/v1",
  headers: {
    accept: "application/json",
    "Content-Type": "application/json",
    Authorization: authHeader,
  },
});
export const paymongoRefundClient = axios.create({
  baseURL: "https://api.paymongo.com",
  headers: {
    accept: "application/json",
    "Content-Type": "application/json",
    Authorization: authHeader,
  },
});

export default paymongoClient;
