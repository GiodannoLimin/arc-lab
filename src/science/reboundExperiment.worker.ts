import {
  reboundExperiment,
  type ReboundExperimentRequest,
} from "./reboundExperiment";

self.onmessage = ({ data }: MessageEvent<ReboundExperimentRequest>) => {
  try {
    const result = reboundExperiment(data, (done, total, phase) =>
      self.postMessage({ type: "progress", done, total, phase }),
    );
    self.postMessage({ type: "result", result });
  } catch (error) {
    self.postMessage({ type: "error", message: String(error) });
  }
};
