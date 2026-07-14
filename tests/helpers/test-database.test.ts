import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  client: {
    query: vi.fn(),
    release: vi.fn(),
  },
  connect: vi.fn(),
  end: vi.fn(),
}));

vi.mock("pg", () => ({
  Pool: class {
    connect = mocks.connect;
    end = mocks.end;
  },
}));

import { acquireTestDatabaseLock } from "./test-database";

describe("acquireTestDatabaseLock", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.connect.mockResolvedValue(mocks.client);
    mocks.client.query.mockResolvedValue(undefined);
    mocks.end.mockResolvedValue(undefined);
  });

  it("sets a session lock timeout before acquiring and releases an exclusive lock", async () => {
    const release = await acquireTestDatabaseLock("exclusive");

    expect(mocks.client.query).toHaveBeenNthCalledWith(
      1,
      "SET lock_timeout = '15s'",
    );
    expect(mocks.client.query).toHaveBeenNthCalledWith(
      2,
      "SELECT pg_advisory_lock(1919349609)",
    );

    await release();

    expect(mocks.client.query).toHaveBeenLastCalledWith(
      "SELECT pg_advisory_unlock(1919349609)",
    );
    expect(mocks.client.release).toHaveBeenCalledWith();
    expect(mocks.end).toHaveBeenCalledOnce();
  });

  it("destroys the checked-out client and ends the pool when lock acquisition times out", async () => {
    const timeout = new Error("canceling statement due to lock timeout");
    mocks.client.query
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(timeout);

    await expect(acquireTestDatabaseLock("shared")).rejects.toThrow(
      "Unable to acquire the shared E2E database lock within 15s",
    );

    expect(mocks.client.release).toHaveBeenCalledWith(timeout);
    expect(mocks.end).toHaveBeenCalledOnce();
  });
});
