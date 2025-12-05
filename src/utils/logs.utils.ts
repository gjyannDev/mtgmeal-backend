import chalk from "chalk";
import { createLogger, format, transports } from "winston";
import { LOG_LEVEL } from "../config/env";

const colorStatus = (status: number) => {
  if (status >= 500) return chalk.red(status.toString());
  if (status >= 400) return chalk.yellow(status.toString());
  if (status >= 300) return chalk.cyan(status.toString());
  return chalk.green(status.toString());
};

export const customColoredFormat = (tokens: any, req: Request, res: any) => {
  const method = chalk.blue(tokens.method(req, res));
  const url = chalk.magenta(tokens.url(req, res));
  const status = colorStatus(parseInt(tokens.status(req, res)));
  const responseTime = chalk.cyan(`${tokens["response-time"](req, res)} ms`);
  const reqBody = chalk.gray(tokens["req-body"](req, res));

  return `${method} ${url} ${status} - ${responseTime} ${reqBody}`;
};

export const logger = createLogger({
  level: LOG_LEVEL,
  format: format.combine(
    format.timestamp(),
    format.errors({ stack: true }),
    format.splat(),
    format.json()
  ),
  transports: [new transports.Console()],
});
