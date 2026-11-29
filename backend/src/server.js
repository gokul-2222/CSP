import app from './app.js';
import { config } from './config/config.js';
import { logger } from './utils/logger.js';

app.listen(config.port, () => {
  logger.info(`Server listening on port ${config.port} in ${config.env} mode`);
  logger.info(`OSRM Base URL: ${config.osrmBaseUrl}`);
  logger.info(`Nominatim Base URL: ${config.nominatimBaseUrl}`);
});
