import { createApp } from "./app";
import { config } from "./config";
import { releaseStaleReservations } from "./services/holdings";

createApp().listen(config.port, () => {
  console.info(`Markjob API listening on :${config.port} (${config.env})`);
});

// Unpaid reservations hold a plot for 48 hours, then the plot goes back on sale
setInterval(() => releaseStaleReservations().then((n) => n && console.info(`Released ${n} unpaid reservations`)), 60 * 60 * 1000).unref();
