import { ApifyClient } from 'apify-client';
import { info, error } from './logger.js';

const DEFAULT_ACTOR_ID = process.env.MICROWORLDS_ACTOR_ID ?? 'microworlds~leads-generator';
const DEFAULT_PAGE_SIZE = 1000;

const resolveToken = () => {
  const token = process.env.APIFY_TOKEN ?? process.env.APIFY_API_TOKEN;
  if (!token) {
    throw new Error('APIFY_TOKEN environment variable must be set to call external actor.');
  }
  return token;
};

const fetchAllDatasetItems = async (datasetClient, pageSize = DEFAULT_PAGE_SIZE) => {
  const items = [];
  let offset = 0;

  while (true) {
    const { items: pageItems } = await datasetClient.listItems({
      clean: true,
      offset,
      limit: pageSize,
    });

    items.push(...pageItems);
    if (!pageItems.length || pageItems.length < pageSize) {
      break;
    }
    offset += pageItems.length;
  }

  return items;
};

export const runExternalActor = async (payload, options = {}) => {
  const {
    actorId = DEFAULT_ACTOR_ID,
    clientOptions = {},
    callOptions = {},
    datasetPageSize = DEFAULT_PAGE_SIZE,
  } = options;

  const token = resolveToken();
  const client = new ApifyClient({ token, ...clientOptions });

  info('Invoking external actor', { actorId });

  try {
    const run = await client.actor(actorId).call(payload, callOptions);
    const datasetId = run?.defaultDatasetId;
    let items = [];

    if (datasetId) {
      const datasetClient = client.dataset(datasetId);
      items = await fetchAllDatasetItems(datasetClient, datasetPageSize);
    }

    const runId = run?.id ?? run?.actorRunId ?? run?.runId ?? null;

    info('External actor completed', { actorId, runId, itemCount: items.length });

    return { items, runId, raw: run };
  } catch (err) {
    error('External actor invocation failed', { actorId, message: err.message });
    throw err;
  }
};

export default runExternalActor;
