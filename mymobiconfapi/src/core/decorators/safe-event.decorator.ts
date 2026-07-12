import { Logger } from '@nestjs/common';
import * as crypto from 'crypto';

/**
 * Decorator to wrap event listeners in a try-catch block to ensure errors are logged.
 * Also logs the start of the event processing.
 *
 * It will try to extract a `traceId` from the event payload (first argument).
 * If not present, it generates a new one to ensure the log context is unique.
 *
 * @param message Optional message to log when the event starts (default: 'Processing event <methodName>')
 */
export function SafeEvent(message?: string) {
  return function (
    target: any,
    propertyKey: string,
    descriptor: PropertyDescriptor
  ) {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: any[]) {
      // Try to use the class logger instance if available
      const logger = this.logger || new Logger(target.constructor.name);

      try {
        // Extract or generate traceId
        let payload = args[0];
        let traceId = payload?.traceId;

        if (!traceId) {
          traceId = crypto.randomUUID();
          // If payload is an object, inject the generated traceId for further use (if mutable)
          if (payload && typeof payload === 'object') {
            try {
              payload.traceId = traceId;
            } catch (e) {
              // Ignore if payload is immutable
            }
          }
        }

        const logMessage = message || `Processing event ${propertyKey}`;
        logger.log(`[${traceId}] ${logMessage}`);

        return await originalMethod.apply(this, args);
      } catch (err) {
        // Log the error with context
        logger.error(`Error handling event in ${propertyKey}`, err.stack, {
          event: propertyKey,
          args,
          error: err,
        });

        // Optionally rethrow if you want it to bubble up (usually not for async events)
        // throw err;
      }
    };
    return descriptor;
  };
}
