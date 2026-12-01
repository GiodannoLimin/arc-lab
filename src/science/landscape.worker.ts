import { buildLandscape, type LandscapeRequest } from "./landscape";

self.onmessage = ({ data }: MessageEvent<LandscapeRequest>) => {
  try {
    const result = buildLandscape(data, (done, total) =>
      self.postMessage({ type: "progress", done, total }),
    );
    self.postMessage({ type: "result", result });
  } catch (error) {
    self.postMessage({ type: "error", message: String(error) });
  }
};
