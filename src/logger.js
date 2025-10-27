const formatMessage = (level, message) => `[${level}] ${message}`;

const logLine = (level, message, data) => {
  const payload = formatMessage(level, message);
  if (data !== undefined) {
    console[level === 'error' ? 'error' : level === 'warn' ? 'warn' : 'info'](payload, data);
  } else {
    console[level === 'error' ? 'error' : level === 'warn' ? 'warn' : 'info'](payload);
  }
};

export const info = (message, data) => logLine('info', message, data);
export const warn = (message, data) => logLine('warn', message, data);
export const error = (message, data) => logLine('error', message, data);

export default {
  info,
  warn,
  error,
};
