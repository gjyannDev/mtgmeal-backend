import Agenda, { Job } from "agenda";
import { MONGO_URL } from "../config/env";

const agenda = new Agenda({
  db: { address: MONGO_URL, collection: "jobs" },
});

agenda.on("start", (job: Job) => {
  console.log(
    `[AGENDA] ▶  START   | ${new Date().toISOString()} | ${job.attrs.name}`,
  );
});

agenda.on("success", (job: Job) => {
  const duration =
    job.attrs.lastFinishedAt && job.attrs.lastRunAt
      ? `${new Date(job.attrs.lastFinishedAt).getTime() - new Date(job.attrs.lastRunAt).getTime()}ms`
      : "N/A";
  console.log(
    `[AGENDA] ✅ SUCCESS | ${new Date().toISOString()} | ${job.attrs.name} | duration: ${duration}`,
  );
});

agenda.on("fail", (err: Error, job: Job) => {
  console.error(
    `[AGENDA] ❌ FAILED  | ${new Date().toISOString()} | ${job.attrs.name} | error: ${err.message}`,
  );
});

export default agenda;
