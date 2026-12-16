import type { ModuleId } from "./courseData";

/**
 * Narrated "how to use this experiment" guides (ElevenLabs, voice: Bella). The transcript is the exact
 * script each clip was generated from, so the follow-along highlight and captions match the audio.
 */
export const LAB_GUIDES: Record<ModuleId, { src: string; transcript: string }> = {
  bayesian: {
    src: "/audio/lab-bayesian.mp3",
    transcript:
      "Here's your experiment. Two checkout pages, and one number that matters: the chance the new page really wins. First, switch on bot traffic. Bots flood the control page and never buy, so the new page suddenly looks like a sure winner. That win is fake. Switch it off and try the stubborn prior. Both curves get dragged toward twenty-two percent, whatever the data says. Last, peek early at forty-five visitors per page. The curves overlap almost completely. Too little data means no decision yet.",
  },
  gmm: {
    src: "/audio/lab-gmm.mp3",
    transcript:
      "Here's your experiment. Each dot is a customer, and each ellipse is a segment the model found. Start clean: three tilted segments that fit the data. Now add the whale outliers on the right. Watch the model waste a whole segment on a handful of extreme customers. Remove them, and skip the log scaling instead. Everyone gets squashed against the left edge. Finally, switch to spherical shapes. Round circles can't follow the tilt, so the segments stop matching reality. Keep an eye on the BIC score as you go. Lower is better.",
  },
  gp: {
    src: "/audio/lab-gp.mp3",
    transcript:
      "Here's your experiment. The green line is the model's best guess at energy use by temperature, and the shaded band shows how unsure it is. Look at the stretch with no readings. The band balloons, and that's the model being honest. Now remove the white noise kernel. The line zigzags through every noisy dot, and the band shrinks to almost nothing. That's false confidence. Next, add two broken sensor spikes and watch the curve bend toward them. Finally, extend past forty-two degrees. The guess drifts back toward average while the real curve keeps climbing.",
  },
  xgboost: {
    src: "/audio/lab-xgboost.mp3",
    transcript:
      "Here's your experiment. You're catching card fraud, and every mistake costs money: a hundred and eighty dollars for missed fraud, eight dollars for a false alarm. Watch the dollar cost. First, slide the threshold to find the cheapest setting. Then trigger the accuracy paradox. Accuracy hits ninety-seven percent while almost every fraud slips through. Now leave the leakage column in. The scores look perfect, but that column doesn't exist at checkout, so the real model would collapse. Last, push tree depth past six, and watch every score get worse.",
  },
  baseline: {
    src: "/audio/lab-baseline.mp3",
    transcript:
      "Here's your experiment. A simple logistic regression predicts which customers will renew. The chart compares predicted chances with what really happened. Points on the diagonal mean honest predictions. First, switch off calibration. Predictions of eighty-eight percent turn into sixty-eight percent in reality, so forecasts overpromise. Next, drop the missing-survey indicator. Customers who never answered were a strong churn signal, and the scores get worse. Last, add correlated features with weak regularization. Two weights explode in opposite directions. Slide regularization up to calm them down.",
  },
  triage: {
    src: "/audio/lab-triage.mp3",
    transcript:
      "Here's your experiment. Pick the kind of problem you're facing, and the guide points you to the right model, the Python class to use, and the trap to watch for. Then work through the audit checklist before you train anything: duplicates, fake missing values like minus one, leaky columns, and the right train and test split. Five minutes of checks here can save weeks of chasing a model that only looked good.",
  },
};
