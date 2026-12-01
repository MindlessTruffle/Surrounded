export const catalog = [
  {
    "name": "Ad hominem",
    "aliases": [
      "personal attack"
    ],
    "definition": "Attacking a speaker in place of answering their argument.",
    "points": 10
  },
  {
    "name": "Anecdotal fallacy",
    "aliases": [
      "anecdotal evidence",
      "appeal to anecdote"
    ],
    "definition": "Treating a personal story as sufficient evidence for a general claim.",
    "points": 20
  },
  {
    "name": "Appeal to emotion",
    "aliases": [
      "emotional appeal",
      "ad passiones"
    ],
    "definition": "Using an emotional response as evidence for a claim.",
    "points": 10
  },
  {
    "name": "Appeal to false authority",
    "aliases": [
      "appeal to authority",
      "false authority",
      "ad verecundiam"
    ],
    "definition": "Using prestige outside the relevant field as proof.",
    "points": 10
  },
  {
    "name": "Appeal to flattery",
    "aliases": [
      "apple polishing",
      "adulation"
    ],
    "definition": "Seeking agreement by flattering the listener instead of supporting the conclusion.",
    "points": 35
  },
  {
    "name": "Appeal to ignorance",
    "aliases": [
      "argument from ignorance",
      "ad ignorantiam"
    ],
    "definition": "Taking a lack of disproof as proof, or vice versa.",
    "points": 10
  },
  {
    "name": "Appeal to pity",
    "aliases": [
      "ad misericordiam"
    ],
    "definition": "Using sympathy as evidence for an unrelated conclusion.",
    "points": 20
  },
  {
    "name": "Appeal to popularity",
    "aliases": [
      "bandwagon",
      "ad populum",
      "appeal to the people"
    ],
    "definition": "Treating widespread belief as proof.",
    "points": 10
  },
  {
    "name": "Appeal to ridicule",
    "aliases": [
      "ad ridiculum",
      "appeal to mockery"
    ],
    "definition": "Trying to defeat a proposal by making it sound laughable.",
    "points": 20
  },
  {
    "name": "Appeal to tradition",
    "aliases": [
      "traditionalism",
      "ad antiquitatem"
    ],
    "definition": "Using a practice’s age as proof that it is right.",
    "points": 10
  },
  {
    "name": "Biased sample",
    "aliases": [
      "unrepresentative sample",
      "sampling bias"
    ],
    "definition": "Drawing a conclusion about a group from a sample selected in a way that favours one result.",
    "points": 20
  },
  {
    "name": "Causal slippery slope",
    "aliases": [
      "causal slope",
      "causal slippery slope fallacy"
    ],
    "definition": "Treating one small decision as the trigger for a chain of increasingly serious events without establishing the links.",
    "points": 20
  },
  {
    "name": "Circular reasoning",
    "aliases": [
      "begging the question",
      "circular argument",
      "petitio principii"
    ],
    "definition": "Using the conclusion as support for itself.",
    "points": 10
  },
  {
    "name": "Circumstantial ad hominem",
    "aliases": [
      "circumstantial personal attack"
    ],
    "definition": "Dismissing a proposal solely because the speaker has something to gain from it.",
    "points": 35
  },
  {
    "name": "Equivocation",
    "aliases": [
      "ambiguity",
      "semantic equivocation"
    ],
    "definition": "Switching the meaning of a term within an argument.",
    "points": 10
  },
  {
    "name": "False cause",
    "aliases": [
      "questionable cause"
    ],
    "definition": "Inferring causation without adequate evidence.",
    "points": 10
  },
  {
    "name": "False dilemma",
    "aliases": [
      "false dichotomy",
      "either or",
      "black and white thinking"
    ],
    "definition": "Presenting two choices as the only possibilities.",
    "points": 10
  },
  {
    "name": "Guilt by association",
    "aliases": [
      "association fallacy",
      "bad company fallacy"
    ],
    "definition": "Rejecting a person’s argument because of an unrelated fault of someone they associate with.",
    "points": 35
  },
  {
    "name": "Hasty generalization",
    "aliases": [
      "hasty generalisation",
      "overgeneralization",
      "small sample"
    ],
    "definition": "Drawing a broad conclusion from too little evidence.",
    "points": 10
  },
  {
    "name": "Nirvana fallacy",
    "aliases": [
      "perfect solution fallacy",
      "perfect solution"
    ],
    "definition": "Rejecting an improvement because it falls short of a perfect solution.",
    "points": 35
  },
  {
    "name": "No true Scotsman",
    "aliases": [
      "appeal to purity"
    ],
    "definition": "Redefining a group to dismiss a counterexample.",
    "points": 35
  },
  {
    "name": "Post hoc",
    "aliases": [
      "post hoc ergo propter hoc",
      "after this therefore because of this"
    ],
    "definition": "Giving an earlier event credit for a later one merely because it happened first.",
    "points": 35
  },
  {
    "name": "Red herring",
    "aliases": [
      "irrelevant diversion"
    ],
    "definition": "Diverting attention to an unrelated issue.",
    "points": 10
  },
  {
    "name": "Shifting the burden of proof",
    "aliases": [
      "burden of proof reversal",
      "onus probandi"
    ],
    "definition": "Demanding that a challenger disprove a claim the speaker has yet to support.",
    "points": 20
  },
  {
    "name": "Slippery slope",
    "aliases": [
      "domino fallacy"
    ],
    "definition": "Assuming a first step will trigger an unsupported chain of consequences.",
    "points": 10
  },
  {
    "name": "Straw man",
    "aliases": [
      "strawman"
    ],
    "definition": "Distorting a position to make it easier to attack.",
    "points": 10
  },
  {
    "name": "Sunk cost fallacy",
    "aliases": [
      "sunk cost",
      "escalation of commitment"
    ],
    "definition": "Using irrecoverable past costs to justify further spending.",
    "points": 10
  },
  {
    "name": "Survivorship bias",
    "aliases": [
      "survivor bias"
    ],
    "definition": "Inferring a general success rate from examples that survived a selection process, overlooking the failures.",
    "points": 35
  },
  {
    "name": "Tu quoque",
    "aliases": [
      "appeal to hypocrisy"
    ],
    "definition": "Dismissing criticism because the critic also does the thing criticized.",
    "points": 35
  }
];

const entries = new Map(catalog.map(entry => [entry.name, entry]));
export const entryFor = name => entries.get(name);
export const tierFor = points => ({10:"Common",20:"Uncommon",35:"Rare"})[points];
