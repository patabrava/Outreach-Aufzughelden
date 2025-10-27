import { describe, expect, test, beforeEach, afterEach, jest } from '@jest/globals';

describe('runExternalActor', () => {
  const callMock = jest.fn();
  const actorMock = jest.fn(() => ({
    call: callMock,
  }));
  const datasetListItemsMock = jest.fn();
  const datasetMock = jest.fn(() => ({
    listItems: datasetListItemsMock,
  }));
  const clientCtor = jest.fn(() => ({
    actor: actorMock,
    dataset: datasetMock,
  }));

  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
    process.env.APIFY_TOKEN = 'test-token';

    callMock.mockResolvedValue({
      id: 'run-1',
      defaultDatasetId: 'dataset-1',
    });

    datasetListItemsMock
      .mockResolvedValueOnce({ items: [{ id: 1 }, { id: 2 }] })
      .mockResolvedValueOnce({ items: [{ id: 3 }] });

    jest.unstable_mockModule('apify-client', () => ({
      ApifyClient: clientCtor,
    }));

    jest.unstable_mockModule('../src/logger.js', () => ({
      info: jest.fn(),
      error: jest.fn(),
      warn: jest.fn(),
      default: {
        info: jest.fn(),
        error: jest.fn(),
        warn: jest.fn(),
      },
    }));
  });

  afterEach(() => {
    delete process.env.APIFY_TOKEN;
  });

  test('invokes actor and aggregates dataset items', async () => {
    const { runExternalActor } = await import('../src/apifyClient.js');

    const result = await runExternalActor({ foo: 'bar' }, { datasetPageSize: 2 });

    expect(clientCtor).toHaveBeenCalledWith({ token: 'test-token' });
    expect(actorMock).toHaveBeenCalledWith('microworlds~leads-generator');
    expect(callMock).toHaveBeenCalledWith({ foo: 'bar' }, {});

    expect(datasetMock).toHaveBeenCalledWith('dataset-1');
    expect(datasetListItemsMock).toHaveBeenCalledTimes(2);

    expect(result.items).toEqual([{ id: 1 }, { id: 2 }, { id: 3 }]);
    expect(result.runId).toBe('run-1');
  });

  test('throws when APIFY_TOKEN missing', async () => {
    delete process.env.APIFY_TOKEN;
    const { runExternalActor } = await import('../src/apifyClient.js');

    await expect(runExternalActor({})).rejects.toThrow('APIFY_TOKEN');
  });
});
