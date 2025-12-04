import Agenda from "agenda";
import { MONGO_URL } from "../config/env";

const agenda = new Agenda({
  db: { address: MONGO_URL, collection: "jobs" },
});

agenda.on("start", (job) =>
  console.log(`Job ${job.attrs.name} starting with data:`, job.attrs.data)
);
agenda.on("success", (job) =>
  console.log(`Job ${job.attrs.name} finished successfully`)
);
agenda.on("fail", (err, job) =>
  console.error(`Job ${job.attrs.name} failed:`, err.message)
);  

export default agenda;
