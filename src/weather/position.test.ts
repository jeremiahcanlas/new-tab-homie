import { afterEach, describe, expect, it, vi } from "vitest";
import { partialMock } from "../test/helpers";
import { requestPosition } from "./position";

const stubGeolocation = (getCurrentPosition: Geolocation["getCurrentPosition"]) =>
  vi.stubGlobal("navigator", { geolocation: { getCurrentPosition } });

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("requestPosition", () => {
  it("asks for a quick, low-accuracy position", async () => {
    const getCurrentPosition = vi.fn((onSuccess: PositionCallback) =>
      onSuccess(
        partialMock<GeolocationPosition>({
          coords: partialMock<GeolocationCoordinates>({ latitude: 43.65, longitude: -79.38 }),
        })
      )
    );
    stubGeolocation(getCurrentPosition);
    await expect(requestPosition()).resolves.toEqual({ lat: 43.65, lon: -79.38 });
    expect(getCurrentPosition).toHaveBeenCalledWith(expect.any(Function), expect.any(Function), {
      enableHighAccuracy: false,
      timeout: 15_000,
      maximumAge: 1_800_000,
    });
  });

  it("rejects when the browser reports an error", async () => {
    stubGeolocation((_onSuccess, onError) => onError?.(partialMock<GeolocationPositionError>({ message: "denied" })));
    await expect(requestPosition()).rejects.toThrow("denied");
  });

  it("rejects when geolocation is missing", async () => {
    vi.stubGlobal("navigator", {});
    await expect(requestPosition()).rejects.toThrow();
  });

  it("rejects when neither callback ever fires", async () => {
    vi.useFakeTimers();
    stubGeolocation(() => {});
    const request = expect(requestPosition()).rejects.toThrow();
    await vi.advanceTimersByTimeAsync(20_000);
    await request;
  });
});
