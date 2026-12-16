import type { ModuleId } from "./courseData";

export interface QuizQuestion {
  prompt: string;
  options: string[];
  /** Index of the correct option. */
  answer: number;
  /** Shown after answering: why the right answer is right. */
  explanation: string;
}

/** Knowledge checks: passing (2 of 3) marks the module complete. */
export const PASS_SCORE = 2;

export const QUIZZES: Record<ModuleId, QuizQuestion[]> = {
  bayesian: [
    {
      prompt: "Your Bayesian A/B test reports P(Variant > Control) = 93%. What does that actually tell you?",
      options: [
        "The variant converts 93% better than control",
        "Given the data and your prior, there is a 93% chance the variant's true conversion rate is higher",
        "There is a 7% chance the result is a false positive, like a p-value of 0.07",
        "93% of visitors preferred the variant page",
      ],
      answer: 1,
      explanation:
        "A posterior probability answers the business question directly: how likely is it that B really beats A? It says nothing about the size of the lift, and it is not a p-value.",
    },
    {
      prompt: "You set a prior worth 400 pseudo-visitors centered on 22% conversion, then run a test with 120 real visitors. What's the risk?",
      options: [
        "None — a stronger prior always gives more accurate answers",
        "The test will need more bots filtered out",
        "The prior outweighs the real data, so the posterior barely moves toward what you observed",
        "The posterior becomes too wide to read",
      ],
      answer: 2,
      explanation:
        "A Beta prior acts like extra observations. 400 imaginary visitors drown out 120 real ones. Use weak priors (a few pseudo-observations) unless you have strong, relevant history, and run a prior sensitivity check.",
    },
    {
      prompt: "A burst of bot traffic hits only the control arm, and bots never convert. What happens to your result?",
      options: [
        "Control's conversion rate is dragged down, so the variant looks better than it really is",
        "Nothing — the bots cancel out across both arms",
        "The variant's posterior gets wider but stays centered correctly",
        "The prior automatically corrects for it",
      ],
      answer: 0,
      explanation:
        "Bots inflate control's denominator with zero conversions. Check traffic balance and bot flags per arm before computing posteriors — Bayesian math can't fix corrupted inputs.",
    },
  ],
  gmm: [
    {
      prompt: "Why reach for a Gaussian Mixture Model instead of K-Means for customer segments?",
      options: [
        "It's always faster on large datasets",
        "It gives each customer soft membership probabilities and fits tilted, elliptical clusters",
        "It doesn't need you to choose the number of clusters",
        "It works without scaling or transforming features",
      ],
      answer: 1,
      explanation:
        "K-Means assumes round clusters and gives hard labels. A GMM models stretched, correlated groups and tells you how confident each assignment is — perfect for spotting borderline customers.",
    },
    {
      prompt: "Your data has a few dozen bot-like 'whale' accounts with extreme activity. What usually happens if you fit a GMM without handling them?",
      options: [
        "They're ignored because they're so rare",
        "They make every cluster slightly wider but otherwise harmless",
        "A whole component gets spent on the outliers, squeezing the real segments together",
        "The model refuses to converge",
      ],
      answer: 2,
      explanation:
        "Gaussian tails fall off fast, so EM dedicates a component to absorb extreme points. Fence them off first (for example an IQR rule on a behavioral column) and treat them as their own audit segment.",
    },
    {
      prompt: "How should you choose the number of components K?",
      options: [
        "Pick the K with the highest training log-likelihood",
        "Always use K = 3",
        "Compare BIC across K with several restarts (n_init), preferring the simplest K when BIC values are close",
        "Use as many components as you have features",
      ],
      answer: 2,
      explanation:
        "Log-likelihood always improves as you add clusters. BIC penalizes complexity; n_init avoids bad local optima; and a BIC gap under ~10 isn't strong evidence for extra clusters.",
    },
  ],
  gp: [
    {
      prompt: "Your sensors never recorded temperatures between 22°C and 29°C. What should a well-fit Gaussian Process do there?",
      options: [
        "Predict exactly the average of all readings",
        "Widen its uncertainty band, signalling it is less sure inside the gap",
        "Refuse to predict",
        "Keep the band just as tight as near real readings",
      ],
      answer: 1,
      explanation:
        "A GP's confidence comes from nearby data. Far from observations the band widens automatically — that honest uncertainty is the main reason to use a GP.",
    },
    {
      prompt: "Why add a WhiteKernel to your GP kernel?",
      options: [
        "To make training faster",
        "To model measurement noise, so the curve doesn't chase every noisy reading",
        "To let the GP extrapolate further",
        "It's required for categorical features",
      ],
      answer: 1,
      explanation:
        "Without a noise term, the GP must pass through every point: wiggly fits and unrealistically tight bands. WhiteKernel learns how noisy your sensors are.",
    },
    {
      prompt: "You ask the GP for a prediction at 55°C, far above anything in training. What should you expect?",
      options: [
        "A prediction just as reliable as inside the training range",
        "It continues the last trend in a straight line",
        "It drifts back toward its prior mean with a very wide band — treat it as a guess",
        "An error",
      ],
      answer: 2,
      explanation:
        "Outside the data, a GP falls back to its prior: the mean of the training targets (with normalize_y=True) and large uncertainty. Don't use it to extrapolate.",
    },
  ],
  xgboost: [
    {
      prompt: "Fraud is about 2.7% of transactions. A model that predicts 'not fraud' every time scores ~97.3% accuracy. What should you judge your model by instead?",
      options: [
        "Accuracy at a 0.5 threshold",
        "PR-AUC (average precision) plus the dollar cost at a threshold tuned on validation data",
        "Training-set ROC-AUC",
        "The number of trees XGBoost used",
      ],
      answer: 1,
      explanation:
        "With rare positives, accuracy rewards doing nothing. PR-AUC focuses on how well you rank the rare class, and a cost-based threshold ties the model to real business losses.",
    },
    {
      prompt: "One feature, chargeback_review_flag, pushes offline AUC to 0.99. What's the most likely explanation?",
      options: [
        "You found an amazing fraud signal",
        "Target leakage: the column is only filled in after fraud happens, so it won't exist at checkout",
        "XGBoost is overfitting because max_depth is too low",
        "The column needs to be scaled",
      ],
      answer: 1,
      explanation:
        "If a value is written after the outcome, the model is reading the answer key. Only keep features that exist at decision time.",
    },
    {
      prompt: "Your transactions have timestamps. Why split train/test by time instead of randomly?",
      options: [
        "Random splits are slower",
        "A time split hides concept drift so scores look better",
        "Random splits let the model learn from the future and hide drift, so offline scores overstate real performance",
        "XGBoost can't handle shuffled rows",
      ],
      answer: 2,
      explanation:
        "In production you always predict the future from the past. Testing on the most recent slice shows how the model copes with new patterns, like week-4 card-testing fraud.",
    },
  ],
  baseline: [
    {
      prompt: "Why put your imputer and scaler inside a scikit-learn Pipeline and fit it only on training data?",
      options: [
        "Pipelines run faster",
        "Fitting them on all rows leaks test-set statistics into training, inflating your scores",
        "Scalers don't work outside a Pipeline",
        "It's required for logistic regression to converge",
      ],
      answer: 1,
      explanation:
        "Medians and means computed on the full dataset quietly include test rows. A Pipeline learns preprocessing from the training split only, including inside cross-validation.",
    },
    {
      prompt: "Accounts that skip the NPS survey churn much more often. How should you handle the missing NPS values?",
      options: [
        "Drop those rows",
        "Fill with the median and move on",
        "Fill with the median and add a 'was missing' indicator column (add_indicator=True)",
        "Fill with zero",
      ],
      answer: 2,
      explanation:
        "When missingness itself predicts the outcome (missing not at random), imputing alone erases the signal. The indicator lets the model learn that silence means risk.",
    },
    {
      prompt: "When your model says 88% chance of renewal, only about 68% of those accounts actually renew. What's the fix?",
      options: [
        "Add more trees",
        "Calibrate the probabilities (for example with CalibratedClassifierCV) and check a reliability curve and Brier score",
        "Lower the decision threshold to 0.5",
        "Remove regularization",
      ],
      answer: 1,
      explanation:
        "Ranking well (good ROC-AUC) isn't the same as honest probabilities. If finance multiplies by these numbers, calibrate them and verify predicted vs. actual rates.",
    },
  ],
  triage: [
    {
      prompt: "A column has lots of exact zeros and a few values of -999. What should you suspect first?",
      options: [
        "Normal data — leave it as is",
        "Sentinel values that really mean 'missing', which should become NaN",
        "A unit conversion problem",
        "Strong outliers that should be clipped to the 99th percentile",
      ],
      answer: 1,
      explanation:
        "Databases often encode missing as 0, -1, -999 or 1970-01-01. Check min, max and top value counts for every column and convert sentinels to NaN before anything else.",
    },
    {
      prompt: "The same customer appears in many rows. How should you split train and test?",
      options: [
        "A random row-level split is fine",
        "Group the split by customer (GroupShuffleSplit or GroupKFold) so no customer appears on both sides",
        "Put each customer's first row in train and the rest in test",
        "Remove duplicate customers entirely",
      ],
      answer: 1,
      explanation:
        "Row-level splits leak a customer's behavior into the test set, so the model gets credit for memorizing people instead of generalizing to new ones.",
    },
    {
      prompt: "Why fit a dummy classifier and a regularized linear model before tuning anything fancy?",
      options: [
        "They are usually the final production model",
        "To set the bar: if a complex model can't clearly beat them, it isn't adding value (or something is broken)",
        "XGBoost requires a baseline to train",
        "To speed up hyperparameter search",
      ],
      answer: 1,
      explanation:
        "Baselines take minutes and expose problems early. A suspiciously huge gain over them is often leakage; a tiny gain may not justify the complexity.",
    },
  ],
};
