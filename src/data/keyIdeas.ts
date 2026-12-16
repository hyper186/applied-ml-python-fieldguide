import type { ModuleId } from "./courseData";

/** Three short takeaways per module, shown before the longer explanation so the page can be scanned. */
export const KEY_IDEAS: Record<ModuleId, { title: string; text: string }[]> = {
  bayesian: [
    { title: "Prior + data = posterior", text: "Start from a sensible belief, then let each new visitor update it." },
    { title: "More data, less doubt", text: "40 visitors gives a wide curve. 4,000 gives a tight one." },
    { title: "Ask the real question", text: "Get the chance B beats A, not just a single number." },
  ],
  gmm: [
    { title: "Tilted, overlapping segments", text: "Each segment is an ellipse that can stretch and tilt, unlike K-Means circles." },
    { title: "Every customer gets odds", text: "68% Subscriber, 32% Power Buyer, instead of one hard label." },
    { title: "Spot the borderline", text: "Customers under 70% sure of their segment deserve a second look." },
  ],
  gp: [
    { title: "A curve with honest error bars", text: "Every prediction comes with a ±95% band, not just a number." },
    { title: "The kernel sets the shape", text: "Matérn allows realistic roughness. WhiteKernel accounts for sensor noise." },
    { title: "Wide band = collect data here", text: "Bands balloon in gaps, showing exactly where the model is guessing." },
  ],
  xgboost: [
    { title: "Trees fixing trees", text: "Each small tree corrects the mistakes of the ones before it." },
    { title: "Messy data is fine", text: "No scaling needed, and missing values are handled automatically." },
    { title: "It exploits every bug", text: "Leaky columns or bad splits make it look brilliant, then fail in production." },
  ],
  baseline: [
    { title: "Start simple", text: "A regularized logistic regression is 10 lines and catches pipeline bugs fast." },
    { title: "One Pipeline", text: "Keep imputing, scaling and the model together so test data never leaks." },
    { title: "Good ranking isn't honest odds", text: "Check calibration before anyone multiplies your probabilities by revenue." },
  ],
  triage: [
    { title: "Failures start before fit()", text: "Duplicates, fake missing values and leaky columns hide in real data." },
    { title: "Audit, then split", text: "Run a quick audit and pick the right train/test split first." },
    { title: "Simple before fancy", text: "Reach for advanced models only when a simple one falls short." },
  ],
};
