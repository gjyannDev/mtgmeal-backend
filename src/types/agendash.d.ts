declare module "agendash" {
  import type { Application, Router } from "express";
  import type Agenda from "agenda";

  function Agendash(
    agenda: Agenda,
    options?: { title?: string; middleware?: string },
  ): Router;

  export = Agendash;
}
