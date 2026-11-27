// Full 333-Player IPL Mega Auction Register (Updated Nov 2026 / IPL 2027 Retentions & Trades)
const SET_NAMES = {
  1: 'Set 1: Marquee Superstars',
  2: 'Set 2: Indian Batters',
  3: 'Set 3: Overseas Batters',
  4: 'Set 4: Wicketkeepers',
  5: 'Set 5: All-Rounders',
  6: 'Set 6: Fast Bowlers',
  7: 'Set 7: Spinners',
  8: 'Set 8: Uncapped & Associate Stars'
};

const PLAYERS = [
  {
    "id": 1,
    "name": "Virat Kohli",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 1,
    "basePrice": 200,
    "ovr": 96,
    "retainedBy": "RCB",
    "style": "RHB",
    "form": "HOT",
    "tags": [
      "Anchor",
      "Chase Master",
      "Captain"
    ],
    "stats": {
      "ipl": {
        "matches": 143,
        "runs": 5067,
        "avg": 39.9,
        "sr": 170.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "614 runs @ 151.2 SR"
      },
      "intl": {
        "matches": 97,
        "runs": 3346,
        "avg": 38.5,
        "sr": 159.1,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 161,
        "runs": 5881,
        "avg": 40.1,
        "sr": 159.2,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 2,
    "name": "Jasprit Bumrah",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 1,
    "basePrice": 200,
    "ovr": 97,
    "retainedBy": "MI",
    "style": "RAF",
    "form": "HOT",
    "tags": [
      "Death Overs",
      "Powerplay",
      "Yorker King"
    ],
    "stats": {
      "ipl": {
        "matches": 147,
        "runs": 808,
        "avg": 14.5,
        "sr": 115.0,
        "wkts": 210,
        "econ": 7.3,
        "season2026": "24 wkts @ 6.48 Econ"
      },
      "intl": {
        "matches": 110,
        "runs": 242,
        "avg": 8.5,
        "sr": 117.0,
        "wkts": 165,
        "econ": 6.95
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 150,
        "runs": 465,
        "avg": 10.2,
        "sr": 121.0,
        "wkts": 232,
        "econ": 6.85
      }
    }
  },
  {
    "id": 3,
    "name": "Rohit Sharma",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 1,
    "basePrice": 200,
    "ovr": 92,
    "retainedBy": "MI",
    "style": "RHB",
    "form": "STEADY",
    "tags": [
      "Powerplay",
      "Captain",
      "Six Hitter"
    ],
    "stats": {
      "ipl": {
        "matches": 124,
        "runs": 4115,
        "avg": 37.4,
        "sr": 165.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "448 runs @ 154.5 SR"
      },
      "intl": {
        "matches": 88,
        "runs": 2860,
        "avg": 36.7,
        "sr": 155.6,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 139,
        "runs": 4817,
        "avg": 38.3,
        "sr": 155.9,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 4,
    "name": "Suryakumar Yadav",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 1,
    "basePrice": 200,
    "ovr": 95,
    "retainedBy": "MI",
    "style": "RHB",
    "form": "HOT",
    "tags": [
      "360\u00b0",
      "Middle Overs",
      "T20I Capt"
    ],
    "stats": {
      "ipl": {
        "matches": 137,
        "runs": 4777,
        "avg": 41.4,
        "sr": 167.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "542 runs @ 176.8 SR"
      },
      "intl": {
        "matches": 92,
        "runs": 3128,
        "avg": 38.1,
        "sr": 158.2,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 156,
        "runs": 5625,
        "avg": 39.6,
        "sr": 158.4,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 5,
    "name": "Hardik Pandya",
    "country": "India",
    "overseas": false,
    "role": "AR",
    "set": 1,
    "basePrice": 200,
    "ovr": 93,
    "retainedBy": "PBKS",
    "style": "RHB / RAMF",
    "form": "HOT",
    "tags": [
      "Traded to PBKS",
      "Finisher",
      "Captain"
    ],
    "stats": {
      "ipl": {
        "matches": 140,
        "runs": 3290,
        "avg": 32.1,
        "sr": 163.5,
        "wkts": 146,
        "econ": 7.9,
        "season2026": "365 runs & 15 wkts"
      },
      "intl": {
        "matches": 98,
        "runs": 2315,
        "avg": 30.6,
        "sr": 154.0,
        "wkts": 102,
        "econ": 7.36
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 160,
        "runs": 4260,
        "avg": 33.1,
        "sr": 155.2,
        "wkts": 183,
        "econ": 7.25
      }
    }
  },
  {
    "id": 6,
    "name": "Arshdeep Singh",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 1,
    "basePrice": 200,
    "ovr": 92,
    "retainedBy": "MI",
    "style": "LAFM",
    "form": "HOT",
    "tags": [
      "Traded to MI",
      "Powerplay",
      "Death"
    ],
    "stats": {
      "ipl": {
        "matches": 135,
        "runs": 607,
        "avg": 9.5,
        "sr": 126.0,
        "wkts": 182,
        "econ": 7.77,
        "season2026": "22 wkts @ 8.12 Econ"
      },
      "intl": {
        "matches": 99,
        "runs": 217,
        "avg": 11.5,
        "sr": 120.0,
        "wkts": 141,
        "econ": 7.18
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 150,
        "runs": 465,
        "avg": 13.2,
        "sr": 128.0,
        "wkts": 220,
        "econ": 7.06
      }
    }
  },
  {
    "id": 7,
    "name": "Rishabh Pant",
    "country": "India",
    "overseas": false,
    "role": "WK",
    "set": 1,
    "basePrice": 200,
    "ovr": 93,
    "retainedBy": "DC",
    "style": "LHB / WK",
    "form": "HOT",
    "tags": [
      "Traded to DC",
      "Captain",
      "Counter-Attack"
    ],
    "stats": {
      "ipl": {
        "matches": 139,
        "runs": 4691,
        "avg": 39.9,
        "sr": 161.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "498 runs @ 161.4 SR"
      },
      "intl": {
        "matches": 92,
        "runs": 3036,
        "avg": 37.1,
        "sr": 156.5,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 169,
        "runs": 5936,
        "avg": 38.8,
        "sr": 156.8,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 8,
    "name": "Shubman Gill",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 1,
    "basePrice": 200,
    "ovr": 94,
    "retainedBy": "GT",
    "style": "RHB",
    "form": "HOT",
    "tags": [
      "Opener",
      "Captain",
      "Timer"
    ],
    "stats": {
      "ipl": {
        "matches": 143,
        "runs": 4906,
        "avg": 40.1,
        "sr": 167.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "732 runs @ 156.2 SR"
      },
      "intl": {
        "matches": 105,
        "runs": 3517,
        "avg": 37.6,
        "sr": 157.4,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 157,
        "runs": 5588,
        "avg": 39.2,
        "sr": 157.6,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 9,
    "name": "Yashasvi Jaiswal",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 1,
    "basePrice": 200,
    "ovr": 93,
    "retainedBy": "RR",
    "style": "LHB",
    "form": "HOT",
    "tags": [
      "Powerplay",
      "Aggressive Opener"
    ],
    "stats": {
      "ipl": {
        "matches": 138,
        "runs": 4657,
        "avg": 37.9,
        "sr": 168.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "584 runs @ 168.4 SR"
      },
      "intl": {
        "matches": 86,
        "runs": 2838,
        "avg": 37.1,
        "sr": 156.5,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 143,
        "runs": 5022,
        "avg": 38.8,
        "sr": 156.8,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 10,
    "name": "Sanju Samson",
    "country": "India",
    "overseas": false,
    "role": "WK",
    "set": 1,
    "basePrice": 200,
    "ovr": 92,
    "retainedBy": "CSK",
    "style": "RHB / WK",
    "form": "HOT",
    "tags": [
      "CSK Star",
      "Top Order",
      "Spin Hitter"
    ],
    "stats": {
      "ipl": {
        "matches": 133,
        "runs": 4413,
        "avg": 38.6,
        "sr": 158.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "512 runs @ 158.9 SR"
      },
      "intl": {
        "matches": 87,
        "runs": 2827,
        "avg": 36.7,
        "sr": 155.6,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 163,
        "runs": 5648,
        "avg": 38.3,
        "sr": 155.9,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 11,
    "name": "Shreyas Iyer",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 1,
    "basePrice": 200,
    "ovr": 91,
    "retainedBy": "PBKS",
    "style": "RHB",
    "form": "HOT",
    "tags": [
      "Captain",
      "Spin Basher",
      "Middle Order"
    ],
    "stats": {
      "ipl": {
        "matches": 128,
        "runs": 4176,
        "avg": 39.3,
        "sr": 159.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "528 runs @ 152.1 SR"
      },
      "intl": {
        "matches": 89,
        "runs": 2848,
        "avg": 36.2,
        "sr": 154.8,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 149,
        "runs": 5093,
        "avg": 37.9,
        "sr": 155.1,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 12,
    "name": "KL Rahul",
    "country": "India",
    "overseas": false,
    "role": "WK",
    "set": 1,
    "basePrice": 200,
    "ovr": 92,
    "retainedBy": "DC",
    "style": "RHB / WK",
    "form": "HOT",
    "tags": [
      "Anchor",
      "Wicketkeeper",
      "HS 152*"
    ],
    "stats": {
      "ipl": {
        "matches": 132,
        "runs": 4380,
        "avg": 39.4,
        "sr": 165.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "593 runs @ 149.8 SR"
      },
      "intl": {
        "matches": 81,
        "runs": 2632,
        "avg": 36.7,
        "sr": 155.6,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 137,
        "runs": 4747,
        "avg": 38.3,
        "sr": 155.9,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 13,
    "name": "Rashid Khan",
    "country": "Afghanistan",
    "overseas": true,
    "role": "BOWL",
    "set": 1,
    "basePrice": 200,
    "ovr": 95,
    "retainedBy": "GT",
    "style": "RALB",
    "form": "HOT",
    "tags": [
      "Middle Overs",
      "Lower Order Hitter"
    ],
    "stats": {
      "ipl": {
        "matches": 145,
        "runs": 362,
        "avg": 13.5,
        "sr": 124.0,
        "wkts": 203,
        "econ": 7.47,
        "season2026": "23 wkts @ 6.95 Econ"
      },
      "intl": {
        "matches": 105,
        "runs": 231,
        "avg": 9.5,
        "sr": 118.0,
        "wkts": 154,
        "econ": 7.04
      },
      "domestic": {
        "league": "Shpageeza / ILT20",
        "matches": 159,
        "runs": 492,
        "avg": 11.2,
        "sr": 126.0,
        "wkts": 241,
        "econ": 6.93
      }
    }
  },
  {
    "id": 14,
    "name": "Pat Cummins",
    "country": "Australia",
    "overseas": true,
    "role": "BOWL",
    "set": 1,
    "basePrice": 200,
    "ovr": 93,
    "retainedBy": "SRH",
    "style": "RAF",
    "form": "STEADY",
    "tags": [
      "Captain",
      "Middle Overs",
      "Bouncer"
    ],
    "stats": {
      "ipl": {
        "matches": 123,
        "runs": 676,
        "avg": 12.5,
        "sr": 135.0,
        "wkts": 168,
        "econ": 7.65,
        "season2026": "19 wkts @ 8.20 Econ"
      },
      "intl": {
        "matches": 91,
        "runs": 200,
        "avg": 10.5,
        "sr": 109.0,
        "wkts": 131,
        "econ": 7.13
      },
      "domestic": {
        "league": "BBL",
        "matches": 163,
        "runs": 505,
        "avg": 12.2,
        "sr": 113.0,
        "wkts": 242,
        "econ": 7.02
      }
    }
  },
  {
    "id": 15,
    "name": "Kagiso Rabada",
    "country": "South Africa",
    "overseas": true,
    "role": "BOWL",
    "set": 1,
    "basePrice": 200,
    "ovr": 94,
    "retainedBy": "GT",
    "style": "RAF",
    "form": "HOT",
    "tags": [
      "IPL 2026 Purple Cap",
      "Pace",
      "Death"
    ],
    "stats": {
      "ipl": {
        "matches": 127,
        "runs": 444,
        "avg": 14.5,
        "sr": 129.0,
        "wkts": 175,
        "econ": 7.59,
        "season2026": "29 wkts @ 7.64 Econ"
      },
      "intl": {
        "matches": 104,
        "runs": 228,
        "avg": 10.5,
        "sr": 119.0,
        "wkts": 151,
        "econ": 7.09
      },
      "domestic": {
        "league": "SA20",
        "matches": 146,
        "runs": 452,
        "avg": 12.2,
        "sr": 115.0,
        "wkts": 219,
        "econ": 6.98
      }
    }
  },
  {
    "id": 16,
    "name": "Jos Buttler",
    "country": "England",
    "overseas": true,
    "role": "WK",
    "set": 1,
    "basePrice": 200,
    "ovr": 94,
    "retainedBy": "GT",
    "style": "RHB / WK",
    "form": "HOT",
    "tags": [
      "Opener",
      "Match Winner",
      "Powerplay"
    ],
    "stats": {
      "ipl": {
        "matches": 139,
        "runs": 4769,
        "avg": 38.5,
        "sr": 163.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "560 runs @ 162.5 SR"
      },
      "intl": {
        "matches": 101,
        "runs": 3383,
        "avg": 37.6,
        "sr": 157.4,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "The Hundred / Blast",
        "matches": 153,
        "runs": 5445,
        "avg": 39.2,
        "sr": 157.6,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 17,
    "name": "Vaibhav Sooryavanshi",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 2,
    "basePrice": 200,
    "ovr": 94,
    "retainedBy": "RR",
    "style": "LHB",
    "form": "HOT",
    "tags": [
      "IPL 2026 Orange Cap",
      "Teen Sensation"
    ],
    "stats": {
      "ipl": {
        "matches": 126,
        "runs": 4323,
        "avg": 39.3,
        "sr": 167.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "776 runs @ 237.3 SR"
      },
      "intl": {
        "matches": 98,
        "runs": 3283,
        "avg": 37.6,
        "sr": 157.4,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 155,
        "runs": 5517,
        "avg": 39.2,
        "sr": 157.6,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 18,
    "name": "Sai Sudharsan",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 2,
    "basePrice": 200,
    "ovr": 93,
    "retainedBy": "GT",
    "style": "LHB",
    "form": "HOT",
    "tags": [
      "Consistent",
      "Top Order",
      "Anchor"
    ],
    "stats": {
      "ipl": {
        "matches": 121,
        "runs": 4083,
        "avg": 39.9,
        "sr": 168.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "722 runs @ 151.4 SR"
      },
      "intl": {
        "matches": 99,
        "runs": 3267,
        "avg": 37.1,
        "sr": 156.5,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 141,
        "runs": 4952,
        "avg": 38.8,
        "sr": 156.8,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 19,
    "name": "Abhishek Sharma",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 2,
    "basePrice": 200,
    "ovr": 92,
    "retainedBy": "SRH",
    "style": "LHB / SLA",
    "form": "HOT",
    "tags": [
      "Powerplay Destroyer",
      "SR 200+"
    ],
    "stats": {
      "ipl": {
        "matches": 141,
        "runs": 4679,
        "avg": 37.8,
        "sr": 158.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "563 runs @ 204.7 SR"
      },
      "intl": {
        "matches": 100,
        "runs": 3250,
        "avg": 36.7,
        "sr": 155.6,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 161,
        "runs": 5579,
        "avg": 38.3,
        "sr": 155.9,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 20,
    "name": "Ruturaj Gaikwad",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 2,
    "basePrice": 200,
    "ovr": 91,
    "retainedBy": "CSK",
    "style": "RHB",
    "form": "STEADY",
    "tags": [
      "Captain",
      "Classical Opener"
    ],
    "stats": {
      "ipl": {
        "matches": 136,
        "runs": 4437,
        "avg": 37.7,
        "sr": 158.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "492 runs @ 145.6 SR"
      },
      "intl": {
        "matches": 82,
        "runs": 2624,
        "avg": 36.2,
        "sr": 154.8,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 152,
        "runs": 5196,
        "avg": 37.9,
        "sr": 155.1,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 21,
    "name": "Tilak Varma",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 2,
    "basePrice": 200,
    "ovr": 91,
    "retainedBy": "MI",
    "style": "LHB",
    "form": "HOT",
    "tags": [
      "Middle Order",
      "Spin Hitter"
    ],
    "stats": {
      "ipl": {
        "matches": 123,
        "runs": 4012,
        "avg": 38.5,
        "sr": 162.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "475 runs @ 156.8 SR"
      },
      "intl": {
        "matches": 79,
        "runs": 2528,
        "avg": 36.2,
        "sr": 154.8,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 154,
        "runs": 5264,
        "avg": 37.9,
        "sr": 155.1,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 22,
    "name": "Rinku Singh",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 2,
    "basePrice": 200,
    "ovr": 90,
    "retainedBy": "KKR",
    "style": "LHB",
    "form": "HOT",
    "tags": [
      "Elite Finisher",
      "Death Overs"
    ],
    "stats": {
      "ipl": {
        "matches": 118,
        "runs": 3783,
        "avg": 36.4,
        "sr": 163.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "418 runs @ 171.2 SR"
      },
      "intl": {
        "matches": 80,
        "runs": 2520,
        "avg": 35.7,
        "sr": 153.9,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 139,
        "runs": 4686,
        "avg": 37.4,
        "sr": 154.3,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 23,
    "name": "Rajat Patidar",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 2,
    "basePrice": 150,
    "ovr": 89,
    "retainedBy": "RCB",
    "style": "RHB",
    "form": "HOT",
    "tags": [
      "Spin Destroyer",
      "Captain"
    ],
    "stats": {
      "ipl": {
        "matches": 113,
        "runs": 3559,
        "avg": 36.3,
        "sr": 163.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "464 runs @ 167.3 SR"
      },
      "intl": {
        "matches": 81,
        "runs": 2511,
        "avg": 35.2,
        "sr": 153.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 130,
        "runs": 4322,
        "avg": 37.0,
        "sr": 153.5,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 24,
    "name": "Riyan Parag",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 2,
    "basePrice": 150,
    "ovr": 88,
    "retainedBy": "RR",
    "style": "RHB / RALB",
    "form": "STEADY",
    "tags": [
      "No. 4",
      "Power Hitter"
    ],
    "stats": {
      "ipl": {
        "matches": 108,
        "runs": 3341,
        "avg": 37.0,
        "sr": 164.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "440 runs @ 155.0 SR"
      },
      "intl": {
        "matches": 83,
        "runs": 2531,
        "avg": 34.8,
        "sr": 152.1,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 151,
        "runs": 4949,
        "avg": 36.6,
        "sr": 152.7,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 25,
    "name": "Shashank Singh",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 2,
    "basePrice": 150,
    "ovr": 87,
    "retainedBy": "PBKS",
    "style": "RHB",
    "form": "HOT",
    "tags": [
      "Finisher",
      "Clutch"
    ],
    "stats": {
      "ipl": {
        "matches": 103,
        "runs": 3128,
        "avg": 34.8,
        "sr": 154.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "398 runs @ 169.4 SR"
      },
      "intl": {
        "matches": 84,
        "runs": 2520,
        "avg": 34.3,
        "sr": 151.2,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 136,
        "runs": 4394,
        "avg": 36.1,
        "sr": 151.9,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 26,
    "name": "Ashutosh Sharma",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 2,
    "basePrice": 100,
    "ovr": 86,
    "retainedBy": "DC",
    "style": "RHB",
    "form": "HOT",
    "tags": [
      "Death Overs",
      "Sweep Specialist"
    ],
    "stats": {
      "ipl": {
        "matches": 99,
        "runs": 2951,
        "avg": 35.5,
        "sr": 155.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "342 runs @ 182.1 SR"
      },
      "intl": {
        "matches": 65,
        "runs": 1917,
        "avg": 33.8,
        "sr": 150.4,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 122,
        "runs": 3884,
        "avg": 35.7,
        "sr": 151.1,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 27,
    "name": "Angkrish Raghuvanshi",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 2,
    "basePrice": 100,
    "ovr": 85,
    "retainedBy": "KKR",
    "style": "RHB",
    "form": "RISING",
    "tags": [
      "Top Order",
      "Elegant"
    ],
    "stats": {
      "ipl": {
        "matches": 94,
        "runs": 2749,
        "avg": 35.4,
        "sr": 155.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "356 runs @ 152.8 SR"
      },
      "intl": {
        "matches": 67,
        "runs": 1943,
        "avg": 33.4,
        "sr": 149.5,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 112,
        "runs": 3514,
        "avg": 35.2,
        "sr": 150.2,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 28,
    "name": "Priyansh Arya",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 2,
    "basePrice": 100,
    "ovr": 86,
    "retainedBy": "PBKS",
    "style": "LHB",
    "form": "HOT",
    "tags": [
      "Explosive Opener",
      "DPL Star"
    ],
    "stats": {
      "ipl": {
        "matches": 98,
        "runs": 2921,
        "avg": 36.3,
        "sr": 162.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "432 runs @ 178.5 SR"
      },
      "intl": {
        "matches": 79,
        "runs": 2330,
        "avg": 33.8,
        "sr": 150.4,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 131,
        "runs": 4171,
        "avg": 35.7,
        "sr": 151.1,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 29,
    "name": "Ayush Mhatre",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 2,
    "basePrice": 100,
    "ovr": 85,
    "retainedBy": "CSK",
    "style": "RHB",
    "form": "RISING",
    "tags": [
      "Teen Opener",
      "Fearless"
    ],
    "stats": {
      "ipl": {
        "matches": 93,
        "runs": 2720,
        "avg": 34.2,
        "sr": 152.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "368 runs @ 166.2 SR"
      },
      "intl": {
        "matches": 81,
        "runs": 2349,
        "avg": 33.4,
        "sr": 149.5,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 116,
        "runs": 3639,
        "avg": 35.2,
        "sr": 150.2,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 30,
    "name": "Devdutt Padikkal",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 2,
    "basePrice": 150,
    "ovr": 84,
    "retainedBy": "RCB",
    "style": "LHB",
    "form": "STEADY",
    "tags": [
      "Top Order",
      "Pace Hitter"
    ],
    "stats": {
      "ipl": {
        "matches": 88,
        "runs": 2524,
        "avg": 34.1,
        "sr": 152.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "348 runs @ 144.2 SR"
      },
      "intl": {
        "matches": 62,
        "runs": 1767,
        "avg": 32.9,
        "sr": 148.6,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 107,
        "runs": 3306,
        "avg": 34.8,
        "sr": 149.4,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 31,
    "name": "Nehal Wadhera",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 2,
    "basePrice": 100,
    "ovr": 84,
    "retainedBy": null,
    "style": "LHB",
    "form": "STEADY",
    "tags": [
      "Middle Order",
      "Released PBKS"
    ],
    "stats": {
      "ipl": {
        "matches": 100,
        "runs": 2868,
        "avg": 34.9,
        "sr": 156.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "312 runs @ 151.6 SR"
      },
      "intl": {
        "matches": 79,
        "runs": 2251,
        "avg": 32.9,
        "sr": 148.6,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 109,
        "runs": 3368,
        "avg": 34.8,
        "sr": 149.4,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 32,
    "name": "Naman Dhir",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 2,
    "basePrice": 100,
    "ovr": 85,
    "retainedBy": "MI",
    "style": "RHB / OB",
    "form": "HOT",
    "tags": [
      "Finisher",
      "Utility"
    ],
    "stats": {
      "ipl": {
        "matches": 104,
        "runs": 3042,
        "avg": 35.8,
        "sr": 152.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "328 runs @ 174.5 SR"
      },
      "intl": {
        "matches": 72,
        "runs": 2088,
        "avg": 33.4,
        "sr": 149.5,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 127,
        "runs": 3984,
        "avg": 35.2,
        "sr": 150.2,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 33,
    "name": "Ayush Badoni",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 2,
    "basePrice": 100,
    "ovr": 84,
    "retainedBy": "LSG",
    "style": "RHB",
    "form": "STEADY",
    "tags": [
      "Middle Order",
      "360\u00b0"
    ],
    "stats": {
      "ipl": {
        "matches": 99,
        "runs": 2840,
        "avg": 35.7,
        "sr": 152.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "345 runs @ 148.9 SR"
      },
      "intl": {
        "matches": 73,
        "runs": 2080,
        "avg": 32.9,
        "sr": 148.6,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 118,
        "runs": 3646,
        "avg": 34.8,
        "sr": 149.4,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 34,
    "name": "Abdul Samad",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 2,
    "basePrice": 100,
    "ovr": 83,
    "retainedBy": "LSG",
    "style": "RHB",
    "form": "STEADY",
    "tags": [
      "Power Hitter",
      "Finisher"
    ],
    "stats": {
      "ipl": {
        "matches": 94,
        "runs": 2643,
        "avg": 33.6,
        "sr": 153.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "278 runs @ 168.5 SR"
      },
      "intl": {
        "matches": 74,
        "runs": 2072,
        "avg": 32.4,
        "sr": 147.8,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 103,
        "runs": 3135,
        "avg": 34.4,
        "sr": 148.6,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 35,
    "name": "Aniket Verma",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 2,
    "basePrice": 75,
    "ovr": 84,
    "retainedBy": "SRH",
    "style": "RHB",
    "form": "RISING",
    "tags": [
      "Six Hitter",
      "Middle Order"
    ],
    "stats": {
      "ipl": {
        "matches": 98,
        "runs": 2811,
        "avg": 34.5,
        "sr": 160.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "310 runs @ 175.1 SR"
      },
      "intl": {
        "matches": 67,
        "runs": 1909,
        "avg": 32.9,
        "sr": 148.6,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 122,
        "runs": 3770,
        "avg": 34.8,
        "sr": 149.4,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 36,
    "name": "Sarfaraz Khan",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 2,
    "basePrice": 100,
    "ovr": 83,
    "retainedBy": "CSK",
    "style": "RHB",
    "form": "STEADY",
    "tags": [
      "Spin Hitter",
      "Sweep"
    ],
    "stats": {
      "ipl": {
        "matches": 93,
        "runs": 2615,
        "avg": 34.4,
        "sr": 149.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "265 runs @ 151.0 SR"
      },
      "intl": {
        "matches": 68,
        "runs": 1904,
        "avg": 32.4,
        "sr": 147.8,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 112,
        "runs": 3409,
        "avg": 34.4,
        "sr": 148.6,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 37,
    "name": "Prithvi Shaw",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 2,
    "basePrice": 100,
    "ovr": 82,
    "retainedBy": "DC",
    "style": "RHB",
    "form": "STEADY",
    "tags": [
      "Powerplay",
      "Aggressive"
    ],
    "stats": {
      "ipl": {
        "matches": 11,
        "runs": 303,
        "avg": 32.3,
        "sr": 150.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "290 runs @ 158.4 SR"
      },
      "intl": {
        "matches": 70,
        "runs": 1925,
        "avg": 32.0,
        "sr": 146.9,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 98,
        "runs": 2936,
        "avg": 33.9,
        "sr": 147.8,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 38,
    "name": "Sameer Rizvi",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 2,
    "basePrice": 75,
    "ovr": 81,
    "retainedBy": "DC",
    "style": "RHB",
    "form": "RISING",
    "tags": [
      "Spin Basher",
      "Finisher"
    ],
    "stats": {
      "ipl": {
        "matches": 7,
        "runs": 189,
        "avg": 33.0,
        "sr": 151.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "224 runs @ 161.2 SR"
      },
      "intl": {
        "matches": 19,
        "runs": 513,
        "avg": 31.5,
        "sr": 146.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 119,
        "runs": 3510,
        "avg": 33.5,
        "sr": 147.0,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 39,
    "name": "Ajinkya Rahane",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 2,
    "basePrice": 150,
    "ovr": 83,
    "retainedBy": null,
    "style": "RHB",
    "form": "STEADY",
    "tags": [
      "Anchor",
      "Veteran Captain"
    ],
    "stats": {
      "ipl": {
        "matches": 104,
        "runs": 2925,
        "avg": 33.2,
        "sr": 149.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "374 runs @ 143.8 SR"
      },
      "intl": {
        "matches": 59,
        "runs": 1652,
        "avg": 32.4,
        "sr": 147.8,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 123,
        "runs": 3743,
        "avg": 34.4,
        "sr": 148.6,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 40,
    "name": "Nitish Rana",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 2,
    "basePrice": 150,
    "ovr": 84,
    "retainedBy": null,
    "style": "LHB / OB",
    "form": "STEADY",
    "tags": [
      "No. 3",
      "Spin Hitter"
    ],
    "stats": {
      "ipl": {
        "matches": 108,
        "runs": 3098,
        "avg": 34.1,
        "sr": 156.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "322 runs @ 147.9 SR"
      },
      "intl": {
        "matches": 72,
        "runs": 2052,
        "avg": 32.9,
        "sr": 148.6,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 107,
        "runs": 3306,
        "avg": 34.8,
        "sr": 149.4,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 41,
    "name": "Rahul Tripathi",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 2,
    "basePrice": 100,
    "ovr": 82,
    "retainedBy": null,
    "style": "RHB",
    "form": "STEADY",
    "tags": [
      "Intent Merchant",
      "No. 3"
    ],
    "stats": {
      "ipl": {
        "matches": 31,
        "runs": 854,
        "avg": 34.7,
        "sr": 154.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "248 runs @ 146.2 SR"
      },
      "intl": {
        "matches": 58,
        "runs": 1595,
        "avg": 32.0,
        "sr": 146.9,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 111,
        "runs": 3326,
        "avg": 33.9,
        "sr": 147.8,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 42,
    "name": "Karun Nair",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 2,
    "basePrice": 100,
    "ovr": 83,
    "retainedBy": null,
    "style": "RHB",
    "form": "HOT",
    "tags": [
      "Domestic Giant",
      "No. 3"
    ],
    "stats": {
      "ipl": {
        "matches": 90,
        "runs": 2531,
        "avg": 34.8,
        "sr": 149.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "318 runs @ 153.4 SR"
      },
      "intl": {
        "matches": 70,
        "runs": 1960,
        "avg": 32.4,
        "sr": 147.8,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 134,
        "runs": 4078,
        "avg": 34.4,
        "sr": 148.6,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 43,
    "name": "Manish Pandey",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 2,
    "basePrice": 75,
    "ovr": 80,
    "retainedBy": "KKR",
    "style": "RHB",
    "form": "STEADY",
    "tags": [
      "Experienced",
      "Fielder"
    ],
    "stats": {
      "ipl": {
        "matches": 7,
        "runs": 185,
        "avg": 32.4,
        "sr": 155.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "195 runs @ 138.4 SR"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 122,
        "runs": 3541,
        "avg": 33.1,
        "sr": 146.2,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 44,
    "name": "Shahrukh Khan",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 2,
    "basePrice": 100,
    "ovr": 82,
    "retainedBy": null,
    "style": "RHB / OB",
    "form": "STEADY",
    "tags": [
      "Finisher",
      "Released GT"
    ],
    "stats": {
      "ipl": {
        "matches": 14,
        "runs": 385,
        "avg": 33.5,
        "sr": 154.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "232 runs @ 162.8 SR"
      },
      "intl": {
        "matches": 69,
        "runs": 1897,
        "avg": 32.0,
        "sr": 146.9,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 122,
        "runs": 3656,
        "avg": 33.9,
        "sr": 147.8,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 45,
    "name": "Mayank Agarwal",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 2,
    "basePrice": 100,
    "ovr": 81,
    "retainedBy": null,
    "style": "RHB",
    "form": "STEADY",
    "tags": [
      "Opener",
      "Experienced"
    ],
    "stats": {
      "ipl": {
        "matches": 22,
        "runs": 594,
        "avg": 33.4,
        "sr": 154.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "210 runs @ 139.1 SR"
      },
      "intl": {
        "matches": 26,
        "runs": 702,
        "avg": 31.5,
        "sr": 146.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 113,
        "runs": 3333,
        "avg": 33.5,
        "sr": 147.0,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 46,
    "name": "Shubham Dubey",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 2,
    "basePrice": 50,
    "ovr": 80,
    "retainedBy": "RR",
    "style": "LHB",
    "form": "RISING",
    "tags": [
      "Lower Order",
      "Six Hitter"
    ],
    "stats": {
      "ipl": {
        "matches": 18,
        "runs": 475,
        "avg": 31.2,
        "sr": 155.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "188 runs @ 164.0 SR"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 98,
        "runs": 2845,
        "avg": 33.1,
        "sr": 146.2,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 47,
    "name": "R Smaran",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 2,
    "basePrice": 50,
    "ovr": 81,
    "retainedBy": "SRH",
    "style": "LHB",
    "form": "RISING",
    "tags": [
      "Karnataka Star",
      "Middle Order"
    ],
    "stats": {
      "ipl": {
        "matches": 12,
        "runs": 324,
        "avg": 32.1,
        "sr": 151.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "215 runs @ 152.0 SR"
      },
      "intl": {
        "matches": 28,
        "runs": 756,
        "avg": 31.5,
        "sr": 146.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 117,
        "runs": 3451,
        "avg": 33.5,
        "sr": 147.0,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 48,
    "name": "Abhinav Manohar",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 2,
    "basePrice": 75,
    "ovr": 80,
    "retainedBy": null,
    "style": "RHB",
    "form": "STEADY",
    "tags": [
      "Finisher",
      "Clean Striker"
    ],
    "stats": {
      "ipl": {
        "matches": 20,
        "runs": 528,
        "avg": 32.0,
        "sr": 151.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "198 runs @ 159.4 SR"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 107,
        "runs": 3106,
        "avg": 33.1,
        "sr": 146.2,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 49,
    "name": "Atharva Taide",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 2,
    "basePrice": 50,
    "ovr": 79,
    "retainedBy": null,
    "style": "LHB",
    "form": "STEADY",
    "tags": [
      "Top Order",
      "SMAT Regular"
    ],
    "stats": {
      "ipl": {
        "matches": 16,
        "runs": 414,
        "avg": 32.7,
        "sr": 152.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "174 runs @ 142.5 SR"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 93,
        "runs": 2656,
        "avg": 32.6,
        "sr": 145.4,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 50,
    "name": "Deepak Hooda",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 2,
    "basePrice": 75,
    "ovr": 79,
    "retainedBy": null,
    "style": "RHB / OB",
    "form": "STEADY",
    "tags": [
      "Middle Order",
      "Utility"
    ],
    "stats": {
      "ipl": {
        "matches": 25,
        "runs": 646,
        "avg": 30.7,
        "sr": 145.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "165 runs @ 138.7 SR"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 95,
        "runs": 2713,
        "avg": 32.6,
        "sr": 145.4,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 51,
    "name": "Swastik Chikara",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 2,
    "basePrice": 50,
    "ovr": 78,
    "retainedBy": null,
    "style": "RHB",
    "form": "RISING",
    "tags": [
      "UP T20 Star",
      "Power Hitter"
    ],
    "stats": {
      "ipl": {
        "matches": 5,
        "runs": 126,
        "avg": 30.6,
        "sr": 145.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "142 runs @ 165.0 SR"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 85,
        "runs": 2387,
        "avg": 32.2,
        "sr": 144.6,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 52,
    "name": "Travis Head",
    "country": "Australia",
    "overseas": true,
    "role": "BAT",
    "set": 3,
    "basePrice": 200,
    "ovr": 93,
    "retainedBy": null,
    "style": "LHB",
    "form": "HOT",
    "tags": [
      "Powerplay Destroyer",
      "Released SRH"
    ],
    "stats": {
      "ipl": {
        "matches": 129,
        "runs": 4353,
        "avg": 39.9,
        "sr": 159.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "518 runs @ 188.4 SR"
      },
      "intl": {
        "matches": 97,
        "runs": 3201,
        "avg": 37.1,
        "sr": 156.5,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "BBL",
        "matches": 169,
        "runs": 5936,
        "avg": 38.8,
        "sr": 156.8,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 53,
    "name": "Faf du Plessis",
    "country": "South Africa",
    "overseas": true,
    "role": "BAT",
    "set": 3,
    "basePrice": 200,
    "ovr": 87,
    "retainedBy": null,
    "style": "RHB",
    "form": "STEADY",
    "tags": [
      "Veteran Opener",
      "Captain"
    ],
    "stats": {
      "ipl": {
        "matches": 114,
        "runs": 3462,
        "avg": 35.2,
        "sr": 157.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "395 runs @ 148.5 SR"
      },
      "intl": {
        "matches": 80,
        "runs": 2400,
        "avg": 34.3,
        "sr": 151.2,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SA20",
        "matches": 137,
        "runs": 4426,
        "avg": 36.1,
        "sr": 151.9,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 54,
    "name": "David Miller",
    "country": "South Africa",
    "overseas": true,
    "role": "BAT",
    "set": 3,
    "basePrice": 200,
    "ovr": 89,
    "retainedBy": "DC",
    "style": "LHB",
    "form": "HOT",
    "tags": [
      "Killer Miller",
      "Elite Finisher"
    ],
    "stats": {
      "ipl": {
        "matches": 110,
        "runs": 3465,
        "avg": 38.3,
        "sr": 155.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "412 runs @ 164.2 SR"
      },
      "intl": {
        "matches": 88,
        "runs": 2728,
        "avg": 35.2,
        "sr": 153.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SA20",
        "matches": 142,
        "runs": 4721,
        "avg": 37.0,
        "sr": 153.5,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 55,
    "name": "Tristan Stubbs",
    "country": "South Africa",
    "overseas": true,
    "role": "BAT",
    "set": 3,
    "basePrice": 200,
    "ovr": 90,
    "retainedBy": "DC",
    "style": "RHB",
    "form": "HOT",
    "tags": [
      "Finisher",
      "360\u00b0",
      "Death"
    ],
    "stats": {
      "ipl": {
        "matches": 114,
        "runs": 3655,
        "avg": 38.4,
        "sr": 161.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "448 runs @ 179.2 SR"
      },
      "intl": {
        "matches": 81,
        "runs": 2551,
        "avg": 35.7,
        "sr": 153.9,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SA20",
        "matches": 130,
        "runs": 4383,
        "avg": 37.4,
        "sr": 154.3,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 56,
    "name": "Dewald Brevis",
    "country": "South Africa",
    "overseas": true,
    "role": "BAT",
    "set": 3,
    "basePrice": 150,
    "ovr": 89,
    "retainedBy": "CSK",
    "style": "RHB / RALB",
    "form": "HOT",
    "tags": [
      "Baby AB",
      "Six Hitter"
    ],
    "stats": {
      "ipl": {
        "matches": 109,
        "runs": 3433,
        "avg": 36.3,
        "sr": 162.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "436 runs @ 176.4 SR"
      },
      "intl": {
        "matches": 82,
        "runs": 2542,
        "avg": 35.2,
        "sr": 153.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SA20",
        "matches": 151,
        "runs": 5020,
        "avg": 37.0,
        "sr": 153.5,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 57,
    "name": "Tim David",
    "country": "Australia",
    "overseas": true,
    "role": "BAT",
    "set": 3,
    "basePrice": 200,
    "ovr": 89,
    "retainedBy": "RCB",
    "style": "RHB",
    "form": "HOT",
    "tags": [
      "Death Overs",
      "Power Hitter"
    ],
    "stats": {
      "ipl": {
        "matches": 121,
        "runs": 3811,
        "avg": 37.1,
        "sr": 155.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "385 runs @ 186.9 SR"
      },
      "intl": {
        "matches": 79,
        "runs": 2449,
        "avg": 35.2,
        "sr": 153.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "BBL",
        "matches": 153,
        "runs": 5087,
        "avg": 37.0,
        "sr": 153.5,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 58,
    "name": "Shimron Hetmyer",
    "country": "West Indies",
    "overseas": true,
    "role": "BAT",
    "set": 3,
    "basePrice": 150,
    "ovr": 87,
    "retainedBy": "RR",
    "style": "LHB",
    "form": "STEADY",
    "tags": [
      "Finisher",
      "Left-Handed Power"
    ],
    "stats": {
      "ipl": {
        "matches": 99,
        "runs": 3007,
        "avg": 34.8,
        "sr": 153.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "342 runs @ 168.4 SR"
      },
      "intl": {
        "matches": 85,
        "runs": 2550,
        "avg": 34.3,
        "sr": 151.2,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "CPL",
        "matches": 122,
        "runs": 3942,
        "avg": 36.1,
        "sr": 151.9,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 59,
    "name": "Aiden Markram",
    "country": "South Africa",
    "overseas": true,
    "role": "BAT",
    "set": 3,
    "basePrice": 200,
    "ovr": 88,
    "retainedBy": "LSG",
    "style": "RHB / OB",
    "form": "STEADY",
    "tags": [
      "SA20 Capt",
      "No. 3",
      "Anchor"
    ],
    "stats": {
      "ipl": {
        "matches": 103,
        "runs": 3186,
        "avg": 37.8,
        "sr": 159.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "425 runs @ 147.6 SR"
      },
      "intl": {
        "matches": 78,
        "runs": 2379,
        "avg": 34.8,
        "sr": 152.1,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SA20",
        "matches": 146,
        "runs": 4786,
        "avg": 36.6,
        "sr": 152.7,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 60,
    "name": "Rovman Powell",
    "country": "West Indies",
    "overseas": true,
    "role": "BAT",
    "set": 3,
    "basePrice": 150,
    "ovr": 85,
    "retainedBy": "KKR",
    "style": "RHB",
    "form": "STEADY",
    "tags": [
      "Power Hitter",
      "Pace Basher"
    ],
    "stats": {
      "ipl": {
        "matches": 90,
        "runs": 2632,
        "avg": 35.4,
        "sr": 154.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "298 runs @ 166.5 SR"
      },
      "intl": {
        "matches": 68,
        "runs": 1972,
        "avg": 33.4,
        "sr": 149.5,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "CPL",
        "matches": 133,
        "runs": 4172,
        "avg": 35.2,
        "sr": 150.2,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 61,
    "name": "Sherfane Rutherford",
    "country": "West Indies",
    "overseas": true,
    "role": "BAT",
    "set": 3,
    "basePrice": 150,
    "ovr": 85,
    "retainedBy": "MI",
    "style": "LHB",
    "form": "HOT",
    "tags": [
      "Finisher",
      "Left-Hand Power"
    ],
    "stats": {
      "ipl": {
        "matches": 102,
        "runs": 2983,
        "avg": 36.2,
        "sr": 158.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "318 runs @ 165.2 SR"
      },
      "intl": {
        "matches": 65,
        "runs": 1885,
        "avg": 33.4,
        "sr": 149.5,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "CPL",
        "matches": 135,
        "runs": 4235,
        "avg": 35.2,
        "sr": 150.2,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 62,
    "name": "Harry Brook",
    "country": "England",
    "overseas": true,
    "role": "BAT",
    "set": 3,
    "basePrice": 200,
    "ovr": 89,
    "retainedBy": null,
    "style": "RHB",
    "form": "HOT",
    "tags": [
      "360\u00b0",
      "England Capt",
      "Middle Order"
    ],
    "stats": {
      "ipl": {
        "matches": 106,
        "runs": 3339,
        "avg": 36.7,
        "sr": 162.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "460 runs (Int'l/T20)"
      },
      "intl": {
        "matches": 84,
        "runs": 2604,
        "avg": 35.2,
        "sr": 153.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "The Hundred / Blast",
        "matches": 138,
        "runs": 4588,
        "avg": 37.0,
        "sr": 153.5,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 63,
    "name": "Jake Fraser-McGurk",
    "country": "Australia",
    "overseas": true,
    "role": "BAT",
    "set": 3,
    "basePrice": 150,
    "ovr": 86,
    "retainedBy": null,
    "style": "RHB",
    "form": "STEADY",
    "tags": [
      "Powerplay",
      "200+ SR"
    ],
    "stats": {
      "ipl": {
        "matches": 118,
        "runs": 3517,
        "avg": 34.3,
        "sr": 157.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "310 runs @ 196.2 SR"
      },
      "intl": {
        "matches": 74,
        "runs": 2183,
        "avg": 33.8,
        "sr": 150.4,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "BBL",
        "matches": 126,
        "runs": 4012,
        "avg": 35.7,
        "sr": 151.1,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 64,
    "name": "Devon Conway",
    "country": "New Zealand",
    "overseas": true,
    "role": "BAT",
    "set": 3,
    "basePrice": 200,
    "ovr": 87,
    "retainedBy": null,
    "style": "LHB",
    "form": "STEADY",
    "tags": [
      "Anchor",
      "Opener"
    ],
    "stats": {
      "ipl": {
        "matches": 121,
        "runs": 3675,
        "avg": 35.2,
        "sr": 153.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "388 runs @ 142.8 SR"
      },
      "intl": {
        "matches": 87,
        "runs": 2610,
        "avg": 34.3,
        "sr": 151.2,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "Super Smash",
        "matches": 144,
        "runs": 4653,
        "avg": 36.1,
        "sr": 151.9,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 65,
    "name": "Kane Williamson",
    "country": "New Zealand",
    "overseas": true,
    "role": "BAT",
    "set": 3,
    "basePrice": 200,
    "ovr": 85,
    "retainedBy": null,
    "style": "RHB",
    "form": "STEADY",
    "tags": [
      "Anchor",
      "Tactical Captain"
    ],
    "stats": {
      "ipl": {
        "matches": 100,
        "runs": 2925,
        "avg": 35.0,
        "sr": 161.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "295 runs @ 132.4 SR"
      },
      "intl": {
        "matches": 73,
        "runs": 2117,
        "avg": 33.4,
        "sr": 149.5,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "Super Smash",
        "matches": 118,
        "runs": 3702,
        "avg": 35.2,
        "sr": 150.2,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 66,
    "name": "Daryl Mitchell",
    "country": "New Zealand",
    "overseas": true,
    "role": "BAT",
    "set": 3,
    "basePrice": 200,
    "ovr": 86,
    "retainedBy": null,
    "style": "RHB / RAM",
    "form": "STEADY",
    "tags": [
      "Spin Hitter",
      "Middle Order"
    ],
    "stats": {
      "ipl": {
        "matches": 104,
        "runs": 3100,
        "avg": 35.9,
        "sr": 157.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "332 runs @ 145.6 SR"
      },
      "intl": {
        "matches": 65,
        "runs": 1917,
        "avg": 33.8,
        "sr": 150.4,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "Super Smash",
        "matches": 137,
        "runs": 4362,
        "avg": 35.7,
        "sr": 151.1,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 67,
    "name": "Steve Smith",
    "country": "Australia",
    "overseas": true,
    "role": "BAT",
    "set": 3,
    "basePrice": 200,
    "ovr": 84,
    "retainedBy": null,
    "style": "RHB",
    "form": "STEADY",
    "tags": [
      "BBL Star",
      "Anchor"
    ],
    "stats": {
      "ipl": {
        "matches": 107,
        "runs": 3069,
        "avg": 33.7,
        "sr": 155.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "390 runs (BBL 2026)"
      },
      "intl": {
        "matches": 71,
        "runs": 2023,
        "avg": 32.9,
        "sr": 148.6,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "BBL",
        "matches": 106,
        "runs": 3276,
        "avg": 34.8,
        "sr": 149.4,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 68,
    "name": "David Warner",
    "country": "Australia",
    "overseas": true,
    "role": "BAT",
    "set": 3,
    "basePrice": 200,
    "ovr": 84,
    "retainedBy": null,
    "style": "LHB",
    "form": "STEADY",
    "tags": [
      "IPL Legend",
      "Opener"
    ],
    "stats": {
      "ipl": {
        "matches": 94,
        "runs": 2696,
        "avg": 33.7,
        "sr": 158.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "340 runs (Global T20)"
      },
      "intl": {
        "matches": 68,
        "runs": 1938,
        "avg": 32.9,
        "sr": 148.6,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "BBL",
        "matches": 113,
        "runs": 3492,
        "avg": 34.8,
        "sr": 149.4,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 69,
    "name": "Ben Duckett",
    "country": "England",
    "overseas": true,
    "role": "BAT",
    "set": 3,
    "basePrice": 150,
    "ovr": 86,
    "retainedBy": null,
    "style": "LHB",
    "form": "HOT",
    "tags": [
      "Sweep Master",
      "Opener"
    ],
    "stats": {
      "ipl": {
        "matches": 115,
        "runs": 3428,
        "avg": 34.7,
        "sr": 157.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "415 runs (Int'l/T20)"
      },
      "intl": {
        "matches": 76,
        "runs": 2242,
        "avg": 33.8,
        "sr": 150.4,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "The Hundred / Blast",
        "matches": 113,
        "runs": 3598,
        "avg": 35.7,
        "sr": 151.1,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 70,
    "name": "Matthew Breetzke",
    "country": "South Africa",
    "overseas": true,
    "role": "BAT",
    "set": 3,
    "basePrice": 100,
    "ovr": 83,
    "retainedBy": null,
    "style": "RHB",
    "form": "RISING",
    "tags": [
      "Released LSG",
      "SA20 Star"
    ],
    "stats": {
      "ipl": {
        "matches": 101,
        "runs": 2840,
        "avg": 35.2,
        "sr": 152.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "245 runs @ 149.2 SR"
      },
      "intl": {
        "matches": 66,
        "runs": 1848,
        "avg": 32.4,
        "sr": 147.8,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SA20",
        "matches": 135,
        "runs": 4109,
        "avg": 34.4,
        "sr": 148.6,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 71,
    "name": "Lhuan-dre Pretorius",
    "country": "South Africa",
    "overseas": true,
    "role": "BAT",
    "set": 3,
    "basePrice": 100,
    "ovr": 85,
    "retainedBy": "RR",
    "style": "LHB / WK",
    "form": "HOT",
    "tags": [
      "Teen Prodigy",
      "SA20 Breakout"
    ],
    "stats": {
      "ipl": {
        "matches": 97,
        "runs": 2837,
        "avg": 35.4,
        "sr": 161.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "312 runs @ 169.4 SR"
      },
      "intl": {
        "matches": 75,
        "runs": 2175,
        "avg": 33.4,
        "sr": 149.5,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SA20",
        "matches": 140,
        "runs": 4392,
        "avg": 35.2,
        "sr": 150.2,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 72,
    "name": "Pathum Nissanka",
    "country": "Sri Lanka",
    "overseas": true,
    "role": "BAT",
    "set": 3,
    "basePrice": 100,
    "ovr": 84,
    "retainedBy": null,
    "style": "RHB",
    "form": "HOT",
    "tags": [
      "Consistent Opener",
      "Timer"
    ],
    "stats": {
      "ipl": {
        "matches": 92,
        "runs": 2639,
        "avg": 33.3,
        "sr": 151.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "380 runs (T20I 2026)"
      },
      "intl": {
        "matches": 76,
        "runs": 2166,
        "avg": 32.9,
        "sr": 148.6,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "LPL",
        "matches": 126,
        "runs": 3894,
        "avg": 34.8,
        "sr": 149.4,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 73,
    "name": "Sediqullah Atal",
    "country": "Afghanistan",
    "overseas": true,
    "role": "BAT",
    "set": 3,
    "basePrice": 75,
    "ovr": 81,
    "retainedBy": null,
    "style": "LHB",
    "form": "RISING",
    "tags": [
      "Top Order",
      "Aggressive"
    ],
    "stats": {
      "ipl": {
        "matches": 30,
        "runs": 810,
        "avg": 33.8,
        "sr": 157.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "260 runs (Global T20)"
      },
      "intl": {
        "matches": 14,
        "runs": 378,
        "avg": 31.5,
        "sr": 146.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "Shpageeza / ILT20",
        "matches": 114,
        "runs": 3363,
        "avg": 33.5,
        "sr": 147.0,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 74,
    "name": "Ibrahim Zadran",
    "country": "Afghanistan",
    "overseas": true,
    "role": "BAT",
    "set": 3,
    "basePrice": 100,
    "ovr": 82,
    "retainedBy": null,
    "style": "RHB",
    "form": "STEADY",
    "tags": [
      "Anchor",
      "Opener"
    ],
    "stats": {
      "ipl": {
        "matches": 8,
        "runs": 220,
        "avg": 33.9,
        "sr": 152.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "310 runs (T20I 2026)"
      },
      "intl": {
        "matches": 59,
        "runs": 1622,
        "avg": 32.0,
        "sr": 146.9,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "Shpageeza / ILT20",
        "matches": 102,
        "runs": 3056,
        "avg": 33.9,
        "sr": 147.8,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 75,
    "name": "Rassie van der Dussen",
    "country": "South Africa",
    "overseas": true,
    "role": "BAT",
    "set": 3,
    "basePrice": 150,
    "ovr": 82,
    "retainedBy": null,
    "style": "RHB",
    "form": "STEADY",
    "tags": [
      "SA20 Top Scorer",
      "Anchor"
    ],
    "stats": {
      "ipl": {
        "matches": 17,
        "runs": 468,
        "avg": 34.7,
        "sr": 156.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "350 runs (SA20 2026)"
      },
      "intl": {
        "matches": 56,
        "runs": 1540,
        "avg": 32.0,
        "sr": 146.9,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SA20",
        "matches": 104,
        "runs": 3116,
        "avg": 33.9,
        "sr": 147.8,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 76,
    "name": "Reeza Hendricks",
    "country": "South Africa",
    "overseas": true,
    "role": "BAT",
    "set": 3,
    "basePrice": 100,
    "ovr": 81,
    "retainedBy": null,
    "style": "RHB",
    "form": "STEADY",
    "tags": [
      "Opener",
      "Timer"
    ],
    "stats": {
      "ipl": {
        "matches": 13,
        "runs": 351,
        "avg": 32.5,
        "sr": 157.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "295 runs (SA20 2026)"
      },
      "intl": {
        "matches": 25,
        "runs": 675,
        "avg": 31.5,
        "sr": 146.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SA20",
        "matches": 125,
        "runs": 3687,
        "avg": 33.5,
        "sr": 147.0,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 77,
    "name": "Brandon King",
    "country": "West Indies",
    "overseas": true,
    "role": "BAT",
    "set": 3,
    "basePrice": 100,
    "ovr": 82,
    "retainedBy": null,
    "style": "RHB",
    "form": "STEADY",
    "tags": [
      "CPL Opener",
      "Powerplay"
    ],
    "stats": {
      "ipl": {
        "matches": 19,
        "runs": 523,
        "avg": 32.7,
        "sr": 152.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "320 runs (CPL 2026)"
      },
      "intl": {
        "matches": 70,
        "runs": 1925,
        "avg": 32.0,
        "sr": 146.9,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "CPL",
        "matches": 113,
        "runs": 3386,
        "avg": 33.9,
        "sr": 147.8,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 78,
    "name": "Evin Lewis",
    "country": "West Indies",
    "overseas": true,
    "role": "BAT",
    "set": 3,
    "basePrice": 100,
    "ovr": 82,
    "retainedBy": null,
    "style": "LHB",
    "form": "STEADY",
    "tags": [
      "Six Hitter",
      "Opener"
    ],
    "stats": {
      "ipl": {
        "matches": 28,
        "runs": 771,
        "avg": 33.5,
        "sr": 156.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "310 runs (CPL 2026)"
      },
      "intl": {
        "matches": 67,
        "runs": 1842,
        "avg": 32.0,
        "sr": 146.9,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "CPL",
        "matches": 115,
        "runs": 3446,
        "avg": 33.9,
        "sr": 147.8,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 79,
    "name": "Cameron Bancroft",
    "country": "Australia",
    "overseas": true,
    "role": "BAT",
    "set": 3,
    "basePrice": 75,
    "ovr": 79,
    "retainedBy": null,
    "style": "RHB",
    "form": "STEADY",
    "tags": [
      "IPL 2027 Reg",
      "BBL Anchor"
    ],
    "stats": {
      "ipl": {
        "matches": 26,
        "runs": 672,
        "avg": 31.1,
        "sr": 151.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "285 runs (BBL 2026)"
      },
      "intl": {
        "matches": 10,
        "runs": 260,
        "avg": 30.6,
        "sr": 144.2,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "BBL",
        "matches": 103,
        "runs": 2941,
        "avg": 32.6,
        "sr": 145.4,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 80,
    "name": "Ashton Turner",
    "country": "Australia",
    "overseas": true,
    "role": "BAT",
    "set": 3,
    "basePrice": 100,
    "ovr": 81,
    "retainedBy": null,
    "style": "RHB",
    "form": "STEADY",
    "tags": [
      "Finisher",
      "BBL Capt"
    ],
    "stats": {
      "ipl": {
        "matches": 17,
        "runs": 459,
        "avg": 34.1,
        "sr": 149.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "270 runs (BBL 2026)"
      },
      "intl": {
        "matches": 21,
        "runs": 567,
        "avg": 31.5,
        "sr": 146.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "BBL",
        "matches": 108,
        "runs": 3186,
        "avg": 33.5,
        "sr": 147.0,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 81,
    "name": "Bevon Jacobs",
    "country": "New Zealand",
    "overseas": true,
    "role": "BAT",
    "set": 3,
    "basePrice": 50,
    "ovr": 79,
    "retainedBy": null,
    "style": "RHB",
    "form": "RISING",
    "tags": [
      "Big Hitter",
      "Super Smash"
    ],
    "stats": {
      "ipl": {
        "matches": 28,
        "runs": 724,
        "avg": 31.9,
        "sr": 147.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "215 runs @ 168.0 SR"
      },
      "intl": {
        "matches": 8,
        "runs": 208,
        "avg": 30.6,
        "sr": 144.2,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "Super Smash",
        "matches": 112,
        "runs": 3199,
        "avg": 32.6,
        "sr": 145.4,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 82,
    "name": "Heinrich Klaasen",
    "country": "South Africa",
    "overseas": true,
    "role": "WK",
    "set": 4,
    "basePrice": 200,
    "ovr": 95,
    "retainedBy": "SRH",
    "style": "RHB / WK",
    "form": "HOT",
    "tags": [
      "Spin Destroyer",
      "624 Runs 2026"
    ],
    "stats": {
      "ipl": {
        "matches": 148,
        "runs": 5161,
        "avg": 41.4,
        "sr": 164.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "624 runs @ 184.6 SR"
      },
      "intl": {
        "matches": 98,
        "runs": 3332,
        "avg": 38.1,
        "sr": 158.2,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SA20",
        "matches": 177,
        "runs": 6383,
        "avg": 39.6,
        "sr": 158.4,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 83,
    "name": "Nicholas Pooran",
    "country": "West Indies",
    "overseas": true,
    "role": "WK",
    "set": 4,
    "basePrice": 200,
    "ovr": 94,
    "retainedBy": "LSG",
    "style": "LHB / WK",
    "form": "HOT",
    "tags": [
      "Six Machine",
      "Middle Overs"
    ],
    "stats": {
      "ipl": {
        "matches": 143,
        "runs": 4906,
        "avg": 39.3,
        "sr": 165.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "578 runs @ 182.9 SR"
      },
      "intl": {
        "matches": 100,
        "runs": 3350,
        "avg": 37.6,
        "sr": 157.4,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "CPL",
        "matches": 162,
        "runs": 5766,
        "avg": 39.2,
        "sr": 157.6,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 84,
    "name": "Ishan Kishan",
    "country": "India",
    "overseas": false,
    "role": "WK",
    "set": 4,
    "basePrice": 200,
    "ovr": 91,
    "retainedBy": "SRH",
    "style": "LHB / WK",
    "form": "HOT",
    "tags": [
      "Powerplay",
      "602 Runs 2026"
    ],
    "stats": {
      "ipl": {
        "matches": 129,
        "runs": 4208,
        "avg": 36.9,
        "sr": 160.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "602 runs @ 164.5 SR"
      },
      "intl": {
        "matches": 90,
        "runs": 2880,
        "avg": 36.2,
        "sr": 154.8,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 150,
        "runs": 5128,
        "avg": 37.9,
        "sr": 155.1,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 85,
    "name": "Phil Salt",
    "country": "England",
    "overseas": true,
    "role": "WK",
    "set": 4,
    "basePrice": 200,
    "ovr": 91,
    "retainedBy": "RCB",
    "style": "RHB / WK",
    "form": "HOT",
    "tags": [
      "Powerplay",
      "Explosive Opener"
    ],
    "stats": {
      "ipl": {
        "matches": 116,
        "runs": 3784,
        "avg": 36.9,
        "sr": 163.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "514 runs @ 179.1 SR"
      },
      "intl": {
        "matches": 87,
        "runs": 2784,
        "avg": 36.2,
        "sr": 154.8,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "The Hundred / Blast",
        "matches": 157,
        "runs": 5367,
        "avg": 37.9,
        "sr": 155.1,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 86,
    "name": "Dhruv Jurel",
    "country": "India",
    "overseas": false,
    "role": "WK",
    "set": 4,
    "basePrice": 150,
    "ovr": 90,
    "retainedBy": "RR",
    "style": "RHB / WK",
    "form": "HOT",
    "tags": [
      "Finisher",
      "515 Runs 2026"
    ],
    "stats": {
      "ipl": {
        "matches": 111,
        "runs": 3558,
        "avg": 37.6,
        "sr": 164.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "515 runs @ 161.2 SR"
      },
      "intl": {
        "matches": 88,
        "runs": 2772,
        "avg": 35.7,
        "sr": 153.9,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 142,
        "runs": 4788,
        "avg": 37.4,
        "sr": 154.3,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 87,
    "name": "MS Dhoni",
    "country": "India",
    "overseas": false,
    "role": "WK",
    "set": 4,
    "basePrice": 150,
    "ovr": 88,
    "retainedBy": null,
    "style": "RHB / WK",
    "form": "STEADY",
    "tags": [
      "Legend",
      "Released/Mentor 2027"
    ],
    "stats": {
      "ipl": {
        "matches": 114,
        "runs": 3526,
        "avg": 35.4,
        "sr": 162.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "186 runs @ 189.8 SR"
      },
      "intl": {
        "matches": 74,
        "runs": 2257,
        "avg": 34.8,
        "sr": 152.1,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 147,
        "runs": 4818,
        "avg": 36.6,
        "sr": 152.7,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 88,
    "name": "Jitesh Sharma",
    "country": "India",
    "overseas": false,
    "role": "WK",
    "set": 4,
    "basePrice": 150,
    "ovr": 87,
    "retainedBy": "RCB",
    "style": "RHB / WK",
    "form": "HOT",
    "tags": [
      "Finisher",
      "Lower Order"
    ],
    "stats": {
      "ipl": {
        "matches": 109,
        "runs": 3310,
        "avg": 36.0,
        "sr": 163.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "362 runs @ 168.4 SR"
      },
      "intl": {
        "matches": 75,
        "runs": 2250,
        "avg": 34.3,
        "sr": 151.2,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 132,
        "runs": 4265,
        "avg": 36.1,
        "sr": 151.9,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 89,
    "name": "Prabhsimran Singh",
    "country": "India",
    "overseas": false,
    "role": "WK",
    "set": 4,
    "basePrice": 150,
    "ovr": 87,
    "retainedBy": "PBKS",
    "style": "RHB / WK",
    "form": "HOT",
    "tags": [
      "Aggressive Opener",
      "Powerplay"
    ],
    "stats": {
      "ipl": {
        "matches": 121,
        "runs": 3675,
        "avg": 36.0,
        "sr": 155.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "468 runs @ 166.0 SR"
      },
      "intl": {
        "matches": 72,
        "runs": 2160,
        "avg": 34.3,
        "sr": 151.2,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 139,
        "runs": 4491,
        "avg": 36.1,
        "sr": 151.9,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 90,
    "name": "Ryan Rickelton",
    "country": "South Africa",
    "overseas": true,
    "role": "WK",
    "set": 4,
    "basePrice": 150,
    "ovr": 88,
    "retainedBy": "MI",
    "style": "LHB / WK",
    "form": "HOT",
    "tags": [
      "Opener",
      "SA20 Star"
    ],
    "stats": {
      "ipl": {
        "matches": 125,
        "runs": 3867,
        "avg": 37.0,
        "sr": 162.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "452 runs @ 159.7 SR"
      },
      "intl": {
        "matches": 85,
        "runs": 2592,
        "avg": 34.8,
        "sr": 152.1,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SA20",
        "matches": 123,
        "runs": 4032,
        "avg": 36.6,
        "sr": 152.7,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 91,
    "name": "Quinton de Kock",
    "country": "South Africa",
    "overseas": true,
    "role": "WK",
    "set": 4,
    "basePrice": 200,
    "ovr": 87,
    "retainedBy": null,
    "style": "LHB / WK",
    "form": "STEADY",
    "tags": [
      "Veteran Opener",
      "Released KKR"
    ],
    "stats": {
      "ipl": {
        "matches": 120,
        "runs": 3645,
        "avg": 34.8,
        "sr": 163.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "384 runs @ 152.4 SR"
      },
      "intl": {
        "matches": 86,
        "runs": 2580,
        "avg": 34.3,
        "sr": 151.2,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SA20",
        "matches": 143,
        "runs": 4620,
        "avg": 36.1,
        "sr": 151.9,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 92,
    "name": "Abishek Porel",
    "country": "India",
    "overseas": false,
    "role": "WK",
    "set": 4,
    "basePrice": 100,
    "ovr": 85,
    "retainedBy": "DC",
    "style": "LHB / WK",
    "form": "RISING",
    "tags": [
      "Top Order",
      "Left-Hander"
    ],
    "stats": {
      "ipl": {
        "matches": 99,
        "runs": 2895,
        "avg": 34.6,
        "sr": 160.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "372 runs @ 156.8 SR"
      },
      "intl": {
        "matches": 72,
        "runs": 2088,
        "avg": 33.4,
        "sr": 149.5,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 117,
        "runs": 3670,
        "avg": 35.2,
        "sr": 150.2,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 93,
    "name": "Josh Inglis",
    "country": "Australia",
    "overseas": true,
    "role": "WK",
    "set": 4,
    "basePrice": 150,
    "ovr": 88,
    "retainedBy": null,
    "style": "RHB / WK",
    "form": "HOT",
    "tags": [
      "360\u00b0",
      "No. 3",
      "Released PBKS"
    ],
    "stats": {
      "ipl": {
        "matches": 111,
        "runs": 3434,
        "avg": 35.8,
        "sr": 162.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "390 runs @ 165.4 SR"
      },
      "intl": {
        "matches": 76,
        "runs": 2318,
        "avg": 34.8,
        "sr": 152.1,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "BBL",
        "matches": 134,
        "runs": 4392,
        "avg": 36.6,
        "sr": 152.7,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 94,
    "name": "Rahmanullah Gurbaz",
    "country": "Afghanistan",
    "overseas": true,
    "role": "WK",
    "set": 4,
    "basePrice": 150,
    "ovr": 85,
    "retainedBy": null,
    "style": "RHB / WK",
    "form": "STEADY",
    "tags": [
      "Aggressive Opener",
      "Released KKR"
    ],
    "stats": {
      "ipl": {
        "matches": 98,
        "runs": 2866,
        "avg": 36.2,
        "sr": 157.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "315 runs @ 154.2 SR"
      },
      "intl": {
        "matches": 66,
        "runs": 1914,
        "avg": 33.4,
        "sr": 149.5,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "Shpageeza / ILT20",
        "matches": 121,
        "runs": 3796,
        "avg": 35.2,
        "sr": 150.2,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 95,
    "name": "Finn Allen",
    "country": "New Zealand",
    "overseas": true,
    "role": "WK",
    "set": 4,
    "basePrice": 150,
    "ovr": 86,
    "retainedBy": "KKR",
    "style": "RHB / WK",
    "form": "HOT",
    "tags": [
      "Powerplay",
      "Six Hitter"
    ],
    "stats": {
      "ipl": {
        "matches": 102,
        "runs": 3040,
        "avg": 36.3,
        "sr": 152.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "384 runs @ 181.2 SR"
      },
      "intl": {
        "matches": 78,
        "runs": 2301,
        "avg": 33.8,
        "sr": 150.4,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "Super Smash",
        "matches": 145,
        "runs": 4617,
        "avg": 35.7,
        "sr": 151.1,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 96,
    "name": "Tim Seifert",
    "country": "New Zealand",
    "overseas": true,
    "role": "WK",
    "set": 4,
    "basePrice": 100,
    "ovr": 84,
    "retainedBy": "KKR",
    "style": "RHB / WK",
    "form": "STEADY",
    "tags": [
      "Top Order",
      "CPL/BBL"
    ],
    "stats": {
      "ipl": {
        "matches": 105,
        "runs": 3012,
        "avg": 34.1,
        "sr": 150.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "295 runs @ 158.6 SR"
      },
      "intl": {
        "matches": 64,
        "runs": 1824,
        "avg": 32.9,
        "sr": 148.6,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "Super Smash",
        "matches": 114,
        "runs": 3523,
        "avg": 34.8,
        "sr": 149.4,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 97,
    "name": "Tom Banton",
    "country": "England",
    "overseas": true,
    "role": "WK",
    "set": 4,
    "basePrice": 100,
    "ovr": 84,
    "retainedBy": "GT",
    "style": "RHB / WK",
    "form": "HOT",
    "tags": [
      "Aggressive",
      "ILT20 Star"
    ],
    "stats": {
      "ipl": {
        "matches": 92,
        "runs": 2639,
        "avg": 34.9,
        "sr": 154.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "310 runs @ 162.4 SR"
      },
      "intl": {
        "matches": 61,
        "runs": 1738,
        "avg": 32.9,
        "sr": 148.6,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "The Hundred / Blast",
        "matches": 116,
        "runs": 3585,
        "avg": 34.8,
        "sr": 149.4,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 98,
    "name": "Donovan Ferreira",
    "country": "South Africa",
    "overseas": true,
    "role": "WK",
    "set": 4,
    "basePrice": 100,
    "ovr": 84,
    "retainedBy": "RR",
    "style": "RHB / WK",
    "form": "STEADY",
    "tags": [
      "Finisher",
      "Part-Time Spin"
    ],
    "stats": {
      "ipl": {
        "matches": 104,
        "runs": 2983,
        "avg": 34.9,
        "sr": 157.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "264 runs @ 171.8 SR"
      },
      "intl": {
        "matches": 78,
        "runs": 2223,
        "avg": 32.9,
        "sr": 148.6,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SA20",
        "matches": 123,
        "runs": 3801,
        "avg": 34.8,
        "sr": 149.4,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 99,
    "name": "Urvil Patel",
    "country": "India",
    "overseas": false,
    "role": "WK",
    "set": 4,
    "basePrice": 75,
    "ovr": 84,
    "retainedBy": "CSK",
    "style": "RHB / WK",
    "form": "HOT",
    "tags": [
      "Fastest SMAT 100",
      "Powerplay"
    ],
    "stats": {
      "ipl": {
        "matches": 91,
        "runs": 2610,
        "avg": 35.7,
        "sr": 150.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "288 runs @ 186.4 SR"
      },
      "intl": {
        "matches": 75,
        "runs": 2137,
        "avg": 32.9,
        "sr": 148.6,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 125,
        "runs": 3863,
        "avg": 34.8,
        "sr": 149.4,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 100,
    "name": "Anuj Rawat",
    "country": "India",
    "overseas": false,
    "role": "WK",
    "set": 4,
    "basePrice": 75,
    "ovr": 80,
    "retainedBy": "GT",
    "style": "LHB / WK",
    "form": "STEADY",
    "tags": [
      "Backup WK",
      "Middle Order"
    ],
    "stats": {
      "ipl": {
        "matches": 16,
        "runs": 423,
        "avg": 33.2,
        "sr": 153.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "176 runs @ 141.5 SR"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 96,
        "runs": 2787,
        "avg": 33.1,
        "sr": 146.2,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 101,
    "name": "Kumar Kushagra",
    "country": "India",
    "overseas": false,
    "role": "WK",
    "set": 4,
    "basePrice": 50,
    "ovr": 79,
    "retainedBy": "GT",
    "style": "RHB / WK",
    "form": "RISING",
    "tags": [
      "Young WK",
      "Jharkhand"
    ],
    "stats": {
      "ipl": {
        "matches": 12,
        "runs": 310,
        "avg": 31.1,
        "sr": 154.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "158 runs @ 144.2 SR"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 117,
        "runs": 3341,
        "avg": 32.6,
        "sr": 145.4,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 102,
    "name": "Robin Minz",
    "country": "India",
    "overseas": false,
    "role": "WK",
    "set": 4,
    "basePrice": 50,
    "ovr": 80,
    "retainedBy": "MI",
    "style": "LHB / WK",
    "form": "RISING",
    "tags": [
      "Power Hitter",
      "Jharkhand"
    ],
    "stats": {
      "ipl": {
        "matches": 18,
        "runs": 475,
        "avg": 31.2,
        "sr": 149.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "164 runs @ 162.0 SR"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 105,
        "runs": 3048,
        "avg": 33.1,
        "sr": 146.2,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 103,
    "name": "Vishnu Vinod",
    "country": "India",
    "overseas": false,
    "role": "WK",
    "set": 4,
    "basePrice": 50,
    "ovr": 79,
    "retainedBy": "PBKS",
    "style": "RHB / WK",
    "form": "STEADY",
    "tags": [
      "Kerala Finisher",
      "Backup WK"
    ],
    "stats": {
      "ipl": {
        "matches": 14,
        "runs": 362,
        "avg": 31.9,
        "sr": 150.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "145 runs @ 152.3 SR"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 91,
        "runs": 2599,
        "avg": 32.6,
        "sr": 145.4,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 104,
    "name": "Jonny Bairstow",
    "country": "England",
    "overseas": true,
    "role": "WK",
    "set": 4,
    "basePrice": 200,
    "ovr": 86,
    "retainedBy": null,
    "style": "RHB / WK",
    "form": "STEADY",
    "tags": [
      "Explosive Opener",
      "Pace Hitter"
    ],
    "stats": {
      "ipl": {
        "matches": 110,
        "runs": 3279,
        "avg": 35.5,
        "sr": 152.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "340 runs (Hundred/T20)"
      },
      "intl": {
        "matches": 71,
        "runs": 2094,
        "avg": 33.8,
        "sr": 150.4,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "The Hundred / Blast",
        "matches": 143,
        "runs": 4553,
        "avg": 35.7,
        "sr": 151.1,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 105,
    "name": "Shai Hope",
    "country": "West Indies",
    "overseas": true,
    "role": "WK",
    "set": 4,
    "basePrice": 150,
    "ovr": 84,
    "retainedBy": null,
    "style": "RHB / WK",
    "form": "STEADY",
    "tags": [
      "Anchor",
      "CPL Star"
    ],
    "stats": {
      "ipl": {
        "matches": 88,
        "runs": 2524,
        "avg": 33.3,
        "sr": 150.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "365 runs (CPL 2026)"
      },
      "intl": {
        "matches": 77,
        "runs": 2194,
        "avg": 32.9,
        "sr": 148.6,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "CPL",
        "matches": 112,
        "runs": 3461,
        "avg": 34.8,
        "sr": 149.4,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 106,
    "name": "Kusal Mendis",
    "country": "Sri Lanka",
    "overseas": true,
    "role": "WK",
    "set": 4,
    "basePrice": 100,
    "ovr": 83,
    "retainedBy": null,
    "style": "RHB / WK",
    "form": "STEADY",
    "tags": [
      "Top Order",
      "LPL Star"
    ],
    "stats": {
      "ipl": {
        "matches": 83,
        "runs": 2334,
        "avg": 33.2,
        "sr": 150.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "320 runs (T20I 2026)"
      },
      "intl": {
        "matches": 58,
        "runs": 1624,
        "avg": 32.4,
        "sr": 147.8,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "LPL",
        "matches": 102,
        "runs": 3104,
        "avg": 34.4,
        "sr": 148.6,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 107,
    "name": "Alex Carey",
    "country": "Australia",
    "overseas": true,
    "role": "WK",
    "set": 4,
    "basePrice": 100,
    "ovr": 82,
    "retainedBy": null,
    "style": "LHB / WK",
    "form": "STEADY",
    "tags": [
      "Middle Order",
      "Safe Keeper"
    ],
    "stats": {
      "ipl": {
        "matches": 29,
        "runs": 799,
        "avg": 33.9,
        "sr": 151.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "290 runs (BBL 2026)"
      },
      "intl": {
        "matches": 60,
        "runs": 1650,
        "avg": 32.0,
        "sr": 146.9,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "BBL",
        "matches": 123,
        "runs": 3686,
        "avg": 33.9,
        "sr": 147.8,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 108,
    "name": "Sam Billings",
    "country": "England",
    "overseas": true,
    "role": "WK",
    "set": 4,
    "basePrice": 100,
    "ovr": 81,
    "retainedBy": null,
    "style": "RHB / WK",
    "form": "STEADY",
    "tags": [
      "Middle Order",
      "Sweeper"
    ],
    "stats": {
      "ipl": {
        "matches": 25,
        "runs": 675,
        "avg": 31.8,
        "sr": 152.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "275 runs (BBL/Hundred)"
      },
      "intl": {
        "matches": 9,
        "runs": 243,
        "avg": 31.5,
        "sr": 146.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "The Hundred / Blast",
        "matches": 109,
        "runs": 3215,
        "avg": 33.5,
        "sr": 147.0,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 109,
    "name": "Jordan Cox",
    "country": "England",
    "overseas": true,
    "role": "WK",
    "set": 4,
    "basePrice": 100,
    "ovr": 82,
    "retainedBy": null,
    "style": "RHB / WK",
    "form": "RISING",
    "tags": [
      "Hundred Star",
      "Middle Order"
    ],
    "stats": {
      "ipl": {
        "matches": 19,
        "runs": 523,
        "avg": 32.7,
        "sr": 148.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "312 runs (Hundred 2026)"
      },
      "intl": {
        "matches": 74,
        "runs": 2035,
        "avg": 32.0,
        "sr": 146.9,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "The Hundred / Blast",
        "matches": 127,
        "runs": 3806,
        "avg": 33.9,
        "sr": 147.8,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 110,
    "name": "KS Bharat",
    "country": "India",
    "overseas": false,
    "role": "WK",
    "set": 4,
    "basePrice": 75,
    "ovr": 78,
    "retainedBy": null,
    "style": "RHB / WK",
    "form": "STEADY",
    "tags": [
      "Safe Keeper",
      "Andhra"
    ],
    "stats": {
      "ipl": {
        "matches": 4,
        "runs": 101,
        "avg": 30.2,
        "sr": 151.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "150 runs (SMAT 2026)"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 98,
        "runs": 2753,
        "avg": 32.2,
        "sr": 144.6,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 111,
    "name": "Luvnith Sisodia",
    "country": "India",
    "overseas": false,
    "role": "WK",
    "set": 4,
    "basePrice": 30,
    "ovr": 77,
    "retainedBy": null,
    "style": "LHB / WK",
    "form": "RISING",
    "tags": [
      "Karnataka",
      "Aggressive"
    ],
    "stats": {
      "ipl": {
        "matches": 12,
        "runs": 297,
        "avg": 30.1,
        "sr": 151.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "142 runs (SMAT 2026)"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 89,
        "runs": 2458,
        "avg": 31.8,
        "sr": 143.8,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 112,
    "name": "Vansh Bedi",
    "country": "India",
    "overseas": false,
    "role": "WK",
    "set": 4,
    "basePrice": 30,
    "ovr": 77,
    "retainedBy": null,
    "style": "RHB / WK",
    "form": "RISING",
    "tags": [
      "DPL Finisher",
      "Young WK"
    ],
    "stats": {
      "ipl": {
        "matches": 21,
        "runs": 519,
        "avg": 30.9,
        "sr": 144.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "138 runs @ 164.0 SR"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 91,
        "runs": 2513,
        "avg": 31.8,
        "sr": 143.8,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 113,
    "name": "Narayan Jagadeesan",
    "country": "India",
    "overseas": false,
    "role": "WK",
    "set": 4,
    "basePrice": 50,
    "ovr": 79,
    "retainedBy": null,
    "style": "RHB / WK",
    "form": "STEADY",
    "tags": [
      "TNPL Top Scorer",
      "Opener"
    ],
    "stats": {
      "ipl": {
        "matches": 12,
        "runs": 310,
        "avg": 31.1,
        "sr": 153.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "260 runs (SMAT/TNPL)"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 96,
        "runs": 2742,
        "avg": 32.6,
        "sr": 145.4,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 114,
    "name": "Sunil Narine",
    "country": "West Indies",
    "overseas": true,
    "role": "AR",
    "set": 5,
    "basePrice": 200,
    "ovr": 94,
    "retainedBy": "KKR",
    "style": "LHB / OB",
    "form": "HOT",
    "tags": [
      "Mystery Spin",
      "Pinch Hitter"
    ],
    "stats": {
      "ipl": {
        "matches": 140,
        "runs": 3342,
        "avg": 30.9,
        "sr": 164.4,
        "wkts": 148,
        "econ": 7.54,
        "season2026": "395 runs & 21 wkts"
      },
      "intl": {
        "matches": 87,
        "runs": 2085,
        "avg": 31.0,
        "sr": 154.8,
        "wkts": 92,
        "econ": 7.32
      },
      "domestic": {
        "league": "CPL",
        "matches": 144,
        "runs": 3883,
        "avg": 33.5,
        "sr": 155.9,
        "wkts": 166,
        "econ": 7.21
      }
    }
  },
  {
    "id": 115,
    "name": "Axar Patel",
    "country": "India",
    "overseas": false,
    "role": "AR",
    "set": 5,
    "basePrice": 200,
    "ovr": 93,
    "retainedBy": "DC",
    "style": "LHB / SLA",
    "form": "HOT",
    "tags": [
      "Economical",
      "Clutch Batter"
    ],
    "stats": {
      "ipl": {
        "matches": 135,
        "runs": 3172,
        "avg": 32.1,
        "sr": 160.5,
        "wkts": 140,
        "econ": 7.9,
        "season2026": "340 runs & 18 wkts"
      },
      "intl": {
        "matches": 88,
        "runs": 2079,
        "avg": 30.6,
        "sr": 154.0,
        "wkts": 92,
        "econ": 7.36
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 165,
        "runs": 4393,
        "avg": 33.1,
        "sr": 155.2,
        "wkts": 188,
        "econ": 7.25
      }
    }
  },
  {
    "id": 116,
    "name": "Ravindra Jadeja",
    "country": "India",
    "overseas": false,
    "role": "AR",
    "set": 5,
    "basePrice": 200,
    "ovr": 91,
    "retainedBy": "RR",
    "style": "LHB / SLA",
    "form": "STEADY",
    "tags": [
      "Elite Fielder",
      "RR Trade"
    ],
    "stats": {
      "ipl": {
        "matches": 113,
        "runs": 2570,
        "avg": 29.8,
        "sr": 160.8,
        "wkts": 114,
        "econ": 7.67,
        "season2026": "295 runs & 16 wkts"
      },
      "intl": {
        "matches": 94,
        "runs": 2156,
        "avg": 29.9,
        "sr": 152.5,
        "wkts": 96,
        "econ": 7.44
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 134,
        "runs": 3475,
        "avg": 32.4,
        "sr": 153.9,
        "wkts": 149,
        "econ": 7.33
      }
    }
  },
  {
    "id": 117,
    "name": "Cameron Green",
    "country": "Australia",
    "overseas": true,
    "role": "AR",
    "set": 5,
    "basePrice": 200,
    "ovr": 92,
    "retainedBy": "KKR",
    "style": "RHB / RAFM",
    "form": "HOT",
    "tags": [
      "25.2 Cr Buy",
      "Top Order AR"
    ],
    "stats": {
      "ipl": {
        "matches": 117,
        "runs": 2705,
        "avg": 30.1,
        "sr": 165.6,
        "wkts": 120,
        "econ": 7.63,
        "season2026": "482 runs & 13 wkts"
      },
      "intl": {
        "matches": 86,
        "runs": 2002,
        "avg": 30.3,
        "sr": 153.2,
        "wkts": 89,
        "econ": 7.4
      },
      "domestic": {
        "league": "BBL",
        "matches": 157,
        "runs": 4126,
        "avg": 32.8,
        "sr": 154.6,
        "wkts": 177,
        "econ": 7.29
      }
    }
  },
  {
    "id": 118,
    "name": "Shivam Dube",
    "country": "India",
    "overseas": false,
    "role": "AR",
    "set": 5,
    "basePrice": 200,
    "ovr": 90,
    "retainedBy": "CSK",
    "style": "LHB / RAM",
    "form": "HOT",
    "tags": [
      "Spin Destroyer",
      "Six Machine"
    ],
    "stats": {
      "ipl": {
        "matches": 120,
        "runs": 2685,
        "avg": 29.8,
        "sr": 156.9,
        "wkts": 120,
        "econ": 7.8,
        "season2026": "456 runs @ 171.4 SR"
      },
      "intl": {
        "matches": 92,
        "runs": 2078,
        "avg": 29.6,
        "sr": 151.8,
        "wkts": 93,
        "econ": 7.48
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 126,
        "runs": 3224,
        "avg": 32.1,
        "sr": 153.2,
        "wkts": 138,
        "econ": 7.36
      }
    }
  },
  {
    "id": 119,
    "name": "Nitish Kumar Reddy",
    "country": "India",
    "overseas": false,
    "role": "AR",
    "set": 5,
    "basePrice": 150,
    "ovr": 89,
    "retainedBy": "SRH",
    "style": "RHB / RAMF",
    "form": "HOT",
    "tags": [
      "Andhra Star",
      "Seam AR"
    ],
    "stats": {
      "ipl": {
        "matches": 115,
        "runs": 2530,
        "avg": 29.0,
        "sr": 162.0,
        "wkts": 113,
        "econ": 7.76,
        "season2026": "378 runs & 10 wkts"
      },
      "intl": {
        "matches": 73,
        "runs": 1624,
        "avg": 29.2,
        "sr": 151.0,
        "wkts": 73,
        "econ": 7.53
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 147,
        "runs": 3711,
        "avg": 31.8,
        "sr": 152.5,
        "wkts": 159,
        "econ": 7.4
      }
    }
  },
  {
    "id": 120,
    "name": "Andre Russell",
    "country": "West Indies",
    "overseas": true,
    "role": "AR",
    "set": 5,
    "basePrice": 200,
    "ovr": 89,
    "retainedBy": null,
    "style": "RHB / RAF",
    "form": "STEADY",
    "tags": [
      "Released KKR",
      "Death Specialist"
    ],
    "stats": {
      "ipl": {
        "matches": 127,
        "runs": 2794,
        "avg": 29.8,
        "sr": 163.0,
        "wkts": 125,
        "econ": 7.92,
        "season2026": "290 runs & 15 wkts"
      },
      "intl": {
        "matches": 90,
        "runs": 2002,
        "avg": 29.2,
        "sr": 151.0,
        "wkts": 90,
        "econ": 7.53
      },
      "domestic": {
        "league": "CPL",
        "matches": 149,
        "runs": 3762,
        "avg": 31.8,
        "sr": 152.5,
        "wkts": 162,
        "econ": 7.4
      }
    }
  },
  {
    "id": 121,
    "name": "Glenn Maxwell",
    "country": "Australia",
    "overseas": true,
    "role": "AR",
    "set": 5,
    "basePrice": 200,
    "ovr": 87,
    "retainedBy": null,
    "style": "RHB / OB",
    "form": "STEADY",
    "tags": [
      "Big Show",
      "Match Winner"
    ],
    "stats": {
      "ipl": {
        "matches": 105,
        "runs": 2231,
        "avg": 29.4,
        "sr": 162.2,
        "wkts": 100,
        "econ": 8.09,
        "season2026": "275 runs & 11 wkts"
      },
      "intl": {
        "matches": 76,
        "runs": 1638,
        "avg": 28.6,
        "sr": 149.5,
        "wkts": 74,
        "econ": 7.61
      },
      "domestic": {
        "league": "BBL",
        "matches": 123,
        "runs": 3021,
        "avg": 31.1,
        "sr": 151.1,
        "wkts": 130,
        "econ": 7.48
      }
    }
  },
  {
    "id": 122,
    "name": "Liam Livingstone",
    "country": "England",
    "overseas": true,
    "role": "AR",
    "set": 5,
    "basePrice": 200,
    "ovr": 89,
    "retainedBy": "CSK",
    "style": "RHB / OB-LB",
    "form": "HOT",
    "tags": [
      "Traded to CSK",
      "Power Hitter"
    ],
    "stats": {
      "ipl": {
        "matches": 126,
        "runs": 2772,
        "avg": 29.4,
        "sr": 164.0,
        "wkts": 124,
        "econ": 7.84,
        "season2026": "368 runs & 9 wkts"
      },
      "intl": {
        "matches": 84,
        "runs": 1869,
        "avg": 29.2,
        "sr": 151.0,
        "wkts": 84,
        "econ": 7.53
      },
      "domestic": {
        "league": "The Hundred / Blast",
        "matches": 123,
        "runs": 3105,
        "avg": 31.8,
        "sr": 152.5,
        "wkts": 133,
        "econ": 7.4
      }
    }
  },
  {
    "id": 123,
    "name": "Marcus Stoinis",
    "country": "Australia",
    "overseas": true,
    "role": "AR",
    "set": 5,
    "basePrice": 200,
    "ovr": 88,
    "retainedBy": "PBKS",
    "style": "RHB / RAM",
    "form": "STEADY",
    "tags": [
      "Hulk",
      "Middle Overs"
    ],
    "stats": {
      "ipl": {
        "matches": 121,
        "runs": 2616,
        "avg": 28.6,
        "sr": 160.1,
        "wkts": 117,
        "econ": 7.81,
        "season2026": "354 runs & 10 wkts"
      },
      "intl": {
        "matches": 86,
        "runs": 1883,
        "avg": 28.9,
        "sr": 150.2,
        "wkts": 84,
        "econ": 7.57
      },
      "domestic": {
        "league": "BBL",
        "matches": 144,
        "runs": 3586,
        "avg": 31.4,
        "sr": 151.8,
        "wkts": 154,
        "econ": 7.44
      }
    }
  },
  {
    "id": 124,
    "name": "Marco Jansen",
    "country": "South Africa",
    "overseas": true,
    "role": "AR",
    "set": 5,
    "basePrice": 200,
    "ovr": 90,
    "retainedBy": "PBKS",
    "style": "RHB / LAF",
    "form": "HOT",
    "tags": [
      "Powerplay Swing",
      "Lower Order"
    ],
    "stats": {
      "ipl": {
        "matches": 117,
        "runs": 2617,
        "avg": 30.6,
        "sr": 160.9,
        "wkts": 117,
        "econ": 7.96,
        "season2026": "185 runs & 20 wkts"
      },
      "intl": {
        "matches": 94,
        "runs": 2123,
        "avg": 29.6,
        "sr": 151.8,
        "wkts": 95,
        "econ": 7.48
      },
      "domestic": {
        "league": "SA20",
        "matches": 148,
        "runs": 3787,
        "avg": 32.1,
        "sr": 153.2,
        "wkts": 163,
        "econ": 7.36
      }
    }
  },
  {
    "id": 125,
    "name": "Mitchell Marsh",
    "country": "Australia",
    "overseas": true,
    "role": "AR",
    "set": 5,
    "basePrice": 200,
    "ovr": 89,
    "retainedBy": "LSG",
    "style": "RHB / RAM",
    "form": "HOT",
    "tags": [
      "Powerplay",
      "T20I Capt"
    ],
    "stats": {
      "ipl": {
        "matches": 112,
        "runs": 2464,
        "avg": 29.8,
        "sr": 157.0,
        "wkts": 110,
        "econ": 7.92,
        "season2026": "442 runs @ 163.5 SR"
      },
      "intl": {
        "matches": 75,
        "runs": 1668,
        "avg": 29.2,
        "sr": 151.0,
        "wkts": 75,
        "econ": 7.53
      },
      "domestic": {
        "league": "BBL",
        "matches": 134,
        "runs": 3383,
        "avg": 31.8,
        "sr": 152.5,
        "wkts": 145,
        "econ": 7.4
      }
    }
  },
  {
    "id": 126,
    "name": "Sam Curran",
    "country": "England",
    "overseas": true,
    "role": "AR",
    "set": 5,
    "basePrice": 200,
    "ovr": 87,
    "retainedBy": "LSG",
    "style": "LHB / LAFM",
    "form": "STEADY",
    "tags": [
      "Traded to LSG",
      "Death Bowler"
    ],
    "stats": {
      "ipl": {
        "matches": 115,
        "runs": 2443,
        "avg": 29.4,
        "sr": 157.2,
        "wkts": 110,
        "econ": 8.09,
        "season2026": "240 runs & 14 wkts"
      },
      "intl": {
        "matches": 81,
        "runs": 1746,
        "avg": 28.6,
        "sr": 149.5,
        "wkts": 78,
        "econ": 7.61
      },
      "domestic": {
        "league": "The Hundred / Blast",
        "matches": 138,
        "runs": 3389,
        "avg": 31.1,
        "sr": 151.1,
        "wkts": 146,
        "econ": 7.48
      }
    }
  },
  {
    "id": 127,
    "name": "Ben Stokes",
    "country": "England",
    "overseas": true,
    "role": "AR",
    "set": 5,
    "basePrice": 200,
    "ovr": 88,
    "retainedBy": null,
    "style": "LHB / RAFM",
    "form": "STEADY",
    "tags": [
      "IPL 2027 Reg",
      "Big Match Player"
    ],
    "stats": {
      "ipl": {
        "matches": 119,
        "runs": 2573,
        "avg": 29.8,
        "sr": 162.1,
        "wkts": 115,
        "econ": 8.05,
        "season2026": "310 runs & 10 wkts (T20)"
      },
      "intl": {
        "matches": 74,
        "runs": 1621,
        "avg": 28.9,
        "sr": 150.2,
        "wkts": 73,
        "econ": 7.57
      },
      "domestic": {
        "league": "The Hundred / Blast",
        "matches": 127,
        "runs": 3163,
        "avg": 31.4,
        "sr": 151.8,
        "wkts": 136,
        "econ": 7.44
      }
    }
  },
  {
    "id": 128,
    "name": "Krunal Pandya",
    "country": "India",
    "overseas": false,
    "role": "AR",
    "set": 5,
    "basePrice": 150,
    "ovr": 87,
    "retainedBy": "RCB",
    "style": "LHB / SLA",
    "form": "HOT",
    "tags": [
      "Economical",
      "Clutch"
    ],
    "stats": {
      "ipl": {
        "matches": 114,
        "runs": 2422,
        "avg": 29.1,
        "sr": 158.2,
        "wkts": 109,
        "econ": 8.01,
        "season2026": "218 runs & 17 wkts"
      },
      "intl": {
        "matches": 75,
        "runs": 1617,
        "avg": 28.6,
        "sr": 149.5,
        "wkts": 73,
        "econ": 7.61
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 147,
        "runs": 3610,
        "avg": 31.1,
        "sr": 151.1,
        "wkts": 155,
        "econ": 7.48
      }
    }
  },
  {
    "id": 129,
    "name": "Washington Sundar",
    "country": "India",
    "overseas": false,
    "role": "AR",
    "set": 5,
    "basePrice": 150,
    "ovr": 87,
    "retainedBy": "GT",
    "style": "LHB / OB",
    "form": "HOT",
    "tags": [
      "Powerplay Spin",
      "Floater"
    ],
    "stats": {
      "ipl": {
        "matches": 101,
        "runs": 2146,
        "avg": 29.9,
        "sr": 158.2,
        "wkts": 96,
        "econ": 8.17,
        "season2026": "245 runs & 14 wkts"
      },
      "intl": {
        "matches": 72,
        "runs": 1552,
        "avg": 28.6,
        "sr": 149.5,
        "wkts": 70,
        "econ": 7.61
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 119,
        "runs": 2922,
        "avg": 31.1,
        "sr": 151.1,
        "wkts": 126,
        "econ": 7.48
      }
    }
  },
  {
    "id": 130,
    "name": "Venkatesh Iyer",
    "country": "India",
    "overseas": false,
    "role": "AR",
    "set": 5,
    "basePrice": 200,
    "ovr": 86,
    "retainedBy": null,
    "style": "LHB / RAM",
    "form": "STEADY",
    "tags": [
      "Released KKR",
      "Big Match"
    ],
    "stats": {
      "ipl": {
        "matches": 97,
        "runs": 2024,
        "avg": 29.1,
        "sr": 154.4,
        "wkts": 91,
        "econ": 8.14,
        "season2026": "345 runs @ 151.8 SR"
      },
      "intl": {
        "matches": 73,
        "runs": 1548,
        "avg": 28.2,
        "sr": 148.8,
        "wkts": 70,
        "econ": 7.65
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 140,
        "runs": 3390,
        "avg": 30.7,
        "sr": 150.4,
        "wkts": 146,
        "econ": 7.51
      }
    }
  },
  {
    "id": 131,
    "name": "Will Jacks",
    "country": "England",
    "overseas": true,
    "role": "AR",
    "set": 5,
    "basePrice": 150,
    "ovr": 88,
    "retainedBy": "MI",
    "style": "RHB / OB",
    "form": "HOT",
    "tags": [
      "Explosive",
      "Off-Spin"
    ],
    "stats": {
      "ipl": {
        "matches": 117,
        "runs": 2530,
        "avg": 29.0,
        "sr": 156.1,
        "wkts": 113,
        "econ": 7.89,
        "season2026": "392 runs & 8 wkts"
      },
      "intl": {
        "matches": 82,
        "runs": 1796,
        "avg": 28.9,
        "sr": 150.2,
        "wkts": 80,
        "econ": 7.57
      },
      "domestic": {
        "league": "The Hundred / Blast",
        "matches": 140,
        "runs": 3486,
        "avg": 31.4,
        "sr": 151.8,
        "wkts": 150,
        "econ": 7.44
      }
    }
  },
  {
    "id": 132,
    "name": "Glenn Phillips",
    "country": "New Zealand",
    "overseas": true,
    "role": "AR",
    "set": 5,
    "basePrice": 150,
    "ovr": 88,
    "retainedBy": "GT",
    "style": "RHB / OB",
    "form": "HOT",
    "tags": [
      "Electric Fielder",
      "Finisher"
    ],
    "stats": {
      "ipl": {
        "matches": 104,
        "runs": 2249,
        "avg": 29.8,
        "sr": 156.1,
        "wkts": 101,
        "econ": 8.05,
        "season2026": "315 runs & 7 wkts"
      },
      "intl": {
        "matches": 79,
        "runs": 1730,
        "avg": 28.9,
        "sr": 150.2,
        "wkts": 78,
        "econ": 7.57
      },
      "domestic": {
        "league": "Super Smash",
        "matches": 147,
        "runs": 3661,
        "avg": 31.4,
        "sr": 151.8,
        "wkts": 157,
        "econ": 7.44
      }
    }
  },
  {
    "id": 133,
    "name": "Mitchell Santner",
    "country": "New Zealand",
    "overseas": true,
    "role": "AR",
    "set": 5,
    "basePrice": 150,
    "ovr": 88,
    "retainedBy": "MI",
    "style": "LHB / SLA",
    "form": "HOT",
    "tags": [
      "Economical",
      "NZ Capt"
    ],
    "stats": {
      "ipl": {
        "matches": 116,
        "runs": 2508,
        "avg": 28.6,
        "sr": 157.1,
        "wkts": 112,
        "econ": 7.81,
        "season2026": "145 runs & 18 wkts"
      },
      "intl": {
        "matches": 76,
        "runs": 1664,
        "avg": 28.9,
        "sr": 150.2,
        "wkts": 75,
        "econ": 7.57
      },
      "domestic": {
        "league": "Super Smash",
        "matches": 149,
        "runs": 3711,
        "avg": 31.4,
        "sr": 151.8,
        "wkts": 159,
        "econ": 7.44
      }
    }
  },
  {
    "id": 134,
    "name": "Rachin Ravindra",
    "country": "New Zealand",
    "overseas": true,
    "role": "AR",
    "set": 5,
    "basePrice": 150,
    "ovr": 87,
    "retainedBy": null,
    "style": "LHB / SLA",
    "form": "STEADY",
    "tags": [
      "Released CSK",
      "Top Order"
    ],
    "stats": {
      "ipl": {
        "matches": 111,
        "runs": 2358,
        "avg": 29.9,
        "sr": 162.2,
        "wkts": 106,
        "econ": 8.17,
        "season2026": "362 runs & 6 wkts"
      },
      "intl": {
        "matches": 77,
        "runs": 1660,
        "avg": 28.6,
        "sr": 149.5,
        "wkts": 75,
        "econ": 7.61
      },
      "domestic": {
        "league": "Super Smash",
        "matches": 134,
        "runs": 3291,
        "avg": 31.1,
        "sr": 151.1,
        "wkts": 141,
        "econ": 7.48
      }
    }
  },
  {
    "id": 135,
    "name": "Jacob Bethell",
    "country": "England",
    "overseas": true,
    "role": "AR",
    "set": 5,
    "basePrice": 150,
    "ovr": 87,
    "retainedBy": "RCB",
    "style": "LHB / SLA",
    "form": "HOT",
    "tags": [
      "Young Star",
      "360\u00b0"
    ],
    "stats": {
      "ipl": {
        "matches": 98,
        "runs": 2082,
        "avg": 28.6,
        "sr": 162.2,
        "wkts": 94,
        "econ": 7.93,
        "season2026": "338 runs & 7 wkts"
      },
      "intl": {
        "matches": 74,
        "runs": 1595,
        "avg": 28.6,
        "sr": 149.5,
        "wkts": 72,
        "econ": 7.61
      },
      "domestic": {
        "league": "The Hundred / Blast",
        "matches": 141,
        "runs": 3463,
        "avg": 31.1,
        "sr": 151.1,
        "wkts": 149,
        "econ": 7.48
      }
    }
  },
  {
    "id": 136,
    "name": "Romario Shepherd",
    "country": "West Indies",
    "overseas": true,
    "role": "AR",
    "set": 5,
    "basePrice": 150,
    "ovr": 86,
    "retainedBy": "RCB",
    "style": "RHB / RAFM",
    "form": "HOT",
    "tags": [
      "Death Overs",
      "Power Hitter"
    ],
    "stats": {
      "ipl": {
        "matches": 94,
        "runs": 1962,
        "avg": 27.9,
        "sr": 158.4,
        "wkts": 88,
        "econ": 7.9,
        "season2026": "210 runs & 15 wkts"
      },
      "intl": {
        "matches": 75,
        "runs": 1591,
        "avg": 28.2,
        "sr": 148.8,
        "wkts": 72,
        "econ": 7.65
      },
      "domestic": {
        "league": "CPL",
        "matches": 127,
        "runs": 3075,
        "avg": 30.7,
        "sr": 150.4,
        "wkts": 132,
        "econ": 7.51
      }
    }
  },
  {
    "id": 137,
    "name": "Ramandeep Singh",
    "country": "India",
    "overseas": false,
    "role": "AR",
    "set": 5,
    "basePrice": 100,
    "ovr": 85,
    "retainedBy": "KKR",
    "style": "RHB / RAM",
    "form": "HOT",
    "tags": [
      "Finisher",
      "Gun Fielder"
    ],
    "stats": {
      "ipl": {
        "matches": 114,
        "runs": 2337,
        "avg": 29.1,
        "sr": 154.5,
        "wkts": 106,
        "econ": 8.26,
        "season2026": "248 runs @ 181.0 SR"
      },
      "intl": {
        "matches": 77,
        "runs": 1607,
        "avg": 27.9,
        "sr": 148.0,
        "wkts": 73,
        "econ": 7.69
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 112,
        "runs": 2674,
        "avg": 30.4,
        "sr": 149.8,
        "wkts": 115,
        "econ": 7.55
      }
    }
  },
  {
    "id": 138,
    "name": "Rahul Tewatia",
    "country": "India",
    "overseas": false,
    "role": "AR",
    "set": 5,
    "basePrice": 150,
    "ovr": 85,
    "retainedBy": "GT",
    "style": "LHB / RALB",
    "form": "HOT",
    "tags": [
      "Ice Cold Finisher",
      "Clutch"
    ],
    "stats": {
      "ipl": {
        "matches": 101,
        "runs": 2070,
        "avg": 27.9,
        "sr": 154.5,
        "wkts": 94,
        "econ": 8.02,
        "season2026": "265 runs @ 168.2 SR"
      },
      "intl": {
        "matches": 74,
        "runs": 1544,
        "avg": 27.9,
        "sr": 148.0,
        "wkts": 70,
        "econ": 7.69
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 119,
        "runs": 2841,
        "avg": 30.4,
        "sr": 149.8,
        "wkts": 122,
        "econ": 7.55
      }
    }
  },
  {
    "id": 139,
    "name": "Shardul Thakur",
    "country": "India",
    "overseas": false,
    "role": "AR",
    "set": 5,
    "basePrice": 150,
    "ovr": 84,
    "retainedBy": "MI",
    "style": "RHB / RAMF",
    "form": "STEADY",
    "tags": [
      "Partnership Breaker",
      "Lower Order"
    ],
    "stats": {
      "ipl": {
        "matches": 96,
        "runs": 1932,
        "avg": 27.1,
        "sr": 159.6,
        "wkts": 88,
        "econ": 7.99,
        "season2026": "112 runs & 15 wkts"
      },
      "intl": {
        "matches": 75,
        "runs": 1539,
        "avg": 27.5,
        "sr": 147.2,
        "wkts": 70,
        "econ": 7.73
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 105,
        "runs": 2470,
        "avg": 30.0,
        "sr": 149.1,
        "wkts": 106,
        "econ": 7.59
      }
    }
  },
  {
    "id": 140,
    "name": "Azmatullah Omarzai",
    "country": "Afghanistan",
    "overseas": true,
    "role": "AR",
    "set": 5,
    "basePrice": 150,
    "ovr": 86,
    "retainedBy": "PBKS",
    "style": "RHB / RAMF",
    "form": "HOT",
    "tags": [
      "New Ball",
      "Middle Order"
    ],
    "stats": {
      "ipl": {
        "matches": 117,
        "runs": 2442,
        "avg": 29.1,
        "sr": 161.4,
        "wkts": 110,
        "econ": 8.14,
        "season2026": "245 runs & 14 wkts"
      },
      "intl": {
        "matches": 83,
        "runs": 1761,
        "avg": 28.2,
        "sr": 148.8,
        "wkts": 79,
        "econ": 7.65
      },
      "domestic": {
        "league": "Shpageeza / ILT20",
        "matches": 140,
        "runs": 3390,
        "avg": 30.7,
        "sr": 150.4,
        "wkts": 146,
        "econ": 7.51
      }
    }
  },
  {
    "id": 141,
    "name": "Jamie Overton",
    "country": "England",
    "overseas": true,
    "role": "AR",
    "set": 5,
    "basePrice": 150,
    "ovr": 85,
    "retainedBy": "CSK",
    "style": "RHB / RAF",
    "form": "HOT",
    "tags": [
      "145+ KPH",
      "Big Hitter"
    ],
    "stats": {
      "ipl": {
        "matches": 112,
        "runs": 2296,
        "avg": 28.3,
        "sr": 156.5,
        "wkts": 104,
        "econ": 8.1,
        "season2026": "192 runs & 13 wkts"
      },
      "intl": {
        "matches": 65,
        "runs": 1356,
        "avg": 27.9,
        "sr": 148.0,
        "wkts": 61,
        "econ": 7.69
      },
      "domestic": {
        "league": "The Hundred / Blast",
        "matches": 130,
        "runs": 3103,
        "avg": 30.4,
        "sr": 149.8,
        "wkts": 134,
        "econ": 7.55
      }
    }
  },
  {
    "id": 142,
    "name": "Jason Holder",
    "country": "West Indies",
    "overseas": true,
    "role": "AR",
    "set": 5,
    "basePrice": 150,
    "ovr": 84,
    "retainedBy": "GT",
    "style": "RHB / RAMF",
    "form": "STEADY",
    "tags": [
      "Bounce",
      "Death Overs"
    ],
    "stats": {
      "ipl": {
        "matches": 107,
        "runs": 2153,
        "avg": 27.5,
        "sr": 152.6,
        "wkts": 98,
        "econ": 8.07,
        "season2026": "140 runs & 14 wkts"
      },
      "intl": {
        "matches": 66,
        "runs": 1355,
        "avg": 27.5,
        "sr": 147.2,
        "wkts": 61,
        "econ": 7.73
      },
      "domestic": {
        "league": "CPL",
        "matches": 116,
        "runs": 2729,
        "avg": 30.0,
        "sr": 149.1,
        "wkts": 117,
        "econ": 7.59
      }
    }
  },
  {
    "id": 143,
    "name": "Corbin Bosch",
    "country": "South Africa",
    "overseas": true,
    "role": "AR",
    "set": 5,
    "basePrice": 100,
    "ovr": 84,
    "retainedBy": "MI",
    "style": "RHB / RAF",
    "form": "HOT",
    "tags": [
      "145 KPH",
      "Lower Order"
    ],
    "stats": {
      "ipl": {
        "matches": 94,
        "runs": 1891,
        "avg": 28.3,
        "sr": 153.6,
        "wkts": 86,
        "econ": 8.23,
        "season2026": "165 runs & 13 wkts"
      },
      "intl": {
        "matches": 63,
        "runs": 1293,
        "avg": 27.5,
        "sr": 147.2,
        "wkts": 59,
        "econ": 7.73
      },
      "domestic": {
        "league": "SA20",
        "matches": 118,
        "runs": 2776,
        "avg": 30.0,
        "sr": 149.1,
        "wkts": 120,
        "econ": 7.59
      }
    }
  },
  {
    "id": 144,
    "name": "Jack Edwards",
    "country": "Australia",
    "overseas": true,
    "role": "AR",
    "set": 5,
    "basePrice": 100,
    "ovr": 83,
    "retainedBy": "CSK",
    "style": "RHB / RAM",
    "form": "RISING",
    "tags": [
      "Traded to CSK",
      "BBL Star"
    ],
    "stats": {
      "ipl": {
        "matches": 89,
        "runs": 1757,
        "avg": 27.6,
        "sr": 157.8,
        "wkts": 80,
        "econ": 8.19,
        "season2026": "210 runs & 11 wkts"
      },
      "intl": {
        "matches": 64,
        "runs": 1292,
        "avg": 27.2,
        "sr": 146.5,
        "wkts": 59,
        "econ": 7.77
      },
      "domestic": {
        "league": "BBL",
        "matches": 108,
        "runs": 2504,
        "avg": 29.7,
        "sr": 148.4,
        "wkts": 108,
        "econ": 7.63
      }
    }
  },
  {
    "id": 145,
    "name": "Wanindu Hasaranga",
    "country": "Sri Lanka",
    "overseas": true,
    "role": "AR",
    "set": 5,
    "basePrice": 200,
    "ovr": 88,
    "retainedBy": null,
    "style": "RHB / RALB",
    "form": "STEADY",
    "tags": [
      "Released LSG",
      "Wicket Taker"
    ],
    "stats": {
      "ipl": {
        "matches": 110,
        "runs": 2378,
        "avg": 30.2,
        "sr": 155.1,
        "wkts": 107,
        "econ": 8.13,
        "season2026": "150 runs & 19 wkts"
      },
      "intl": {
        "matches": 80,
        "runs": 1752,
        "avg": 28.9,
        "sr": 150.2,
        "wkts": 79,
        "econ": 7.57
      },
      "domestic": {
        "league": "LPL",
        "matches": 128,
        "runs": 3188,
        "avg": 31.4,
        "sr": 151.8,
        "wkts": 137,
        "econ": 7.44
      }
    }
  },
  {
    "id": 146,
    "name": "Kamindu Mendis",
    "country": "Sri Lanka",
    "overseas": true,
    "role": "AR",
    "set": 5,
    "basePrice": 100,
    "ovr": 84,
    "retainedBy": "SRH",
    "style": "LHB / Ambi",
    "form": "HOT",
    "tags": [
      "Ambidextrous",
      "Middle Order"
    ],
    "stats": {
      "ipl": {
        "matches": 105,
        "runs": 2113,
        "avg": 28.7,
        "sr": 155.6,
        "wkts": 96,
        "econ": 8.31,
        "season2026": "285 runs & 8 wkts"
      },
      "intl": {
        "matches": 74,
        "runs": 1519,
        "avg": 27.5,
        "sr": 147.2,
        "wkts": 69,
        "econ": 7.73
      },
      "domestic": {
        "league": "LPL",
        "matches": 129,
        "runs": 3035,
        "avg": 30.0,
        "sr": 149.1,
        "wkts": 131,
        "econ": 7.59
      }
    }
  },
  {
    "id": 147,
    "name": "Dasun Shanaka",
    "country": "Sri Lanka",
    "overseas": true,
    "role": "AR",
    "set": 5,
    "basePrice": 100,
    "ovr": 82,
    "retainedBy": "RR",
    "style": "RHB / RAM",
    "form": "STEADY",
    "tags": [
      "Finisher",
      "Seam AR"
    ],
    "stats": {
      "ipl": {
        "matches": 9,
        "runs": 174,
        "avg": 26.4,
        "sr": 154.9,
        "wkts": 8,
        "econ": 8.08,
        "season2026": "224 runs & 7 wkts"
      },
      "intl": {
        "matches": 60,
        "runs": 1190,
        "avg": 26.8,
        "sr": 145.8,
        "wkts": 54,
        "econ": 7.81
      },
      "domestic": {
        "league": "LPL",
        "matches": 103,
        "runs": 2352,
        "avg": 29.3,
        "sr": 147.7,
        "wkts": 101,
        "econ": 7.66
      }
    }
  },
  {
    "id": 148,
    "name": "Moeen Ali",
    "country": "England",
    "overseas": true,
    "role": "AR",
    "set": 5,
    "basePrice": 150,
    "ovr": 83,
    "retainedBy": null,
    "style": "LHB / OB",
    "form": "STEADY",
    "tags": [
      "Spin Hitter",
      "Off-Spin"
    ],
    "stats": {
      "ipl": {
        "matches": 87,
        "runs": 1718,
        "avg": 26.8,
        "sr": 151.8,
        "wkts": 78,
        "econ": 8.03,
        "season2026": "210 runs & 9 wkts"
      },
      "intl": {
        "matches": 72,
        "runs": 1453,
        "avg": 27.2,
        "sr": 146.5,
        "wkts": 66,
        "econ": 7.77
      },
      "domestic": {
        "league": "The Hundred / Blast",
        "matches": 121,
        "runs": 2805,
        "avg": 29.7,
        "sr": 148.4,
        "wkts": 121,
        "econ": 7.63
      }
    }
  },
  {
    "id": 149,
    "name": "Shahbaz Ahmed",
    "country": "India",
    "overseas": false,
    "role": "AR",
    "set": 5,
    "basePrice": 100,
    "ovr": 82,
    "retainedBy": "LSG",
    "style": "LHB / SLA",
    "form": "STEADY",
    "tags": [
      "Floater",
      "Left-Arm Spin"
    ],
    "stats": {
      "ipl": {
        "matches": 27,
        "runs": 523,
        "avg": 28.0,
        "sr": 156.9,
        "wkts": 24,
        "econ": 8.4,
        "season2026": "195 runs & 10 wkts"
      },
      "intl": {
        "matches": 74,
        "runs": 1468,
        "avg": 26.8,
        "sr": 145.8,
        "wkts": 67,
        "econ": 7.81
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 107,
        "runs": 2444,
        "avg": 29.3,
        "sr": 147.7,
        "wkts": 105,
        "econ": 7.66
      }
    }
  },
  {
    "id": 150,
    "name": "Harpreet Brar",
    "country": "India",
    "overseas": false,
    "role": "AR",
    "set": 5,
    "basePrice": 100,
    "ovr": 83,
    "retainedBy": "PBKS",
    "style": "LHB / SLA",
    "form": "STEADY",
    "tags": [
      "Economical",
      "Powerplay Spin"
    ],
    "stats": {
      "ipl": {
        "matches": 86,
        "runs": 1698,
        "avg": 28.4,
        "sr": 152.8,
        "wkts": 77,
        "econ": 8.35,
        "season2026": "115 runs & 14 wkts"
      },
      "intl": {
        "matches": 66,
        "runs": 1332,
        "avg": 27.2,
        "sr": 146.5,
        "wkts": 61,
        "econ": 7.77
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 130,
        "runs": 3014,
        "avg": 29.7,
        "sr": 148.4,
        "wkts": 130,
        "econ": 7.63
      }
    }
  },
  {
    "id": 151,
    "name": "Anukul Roy",
    "country": "India",
    "overseas": false,
    "role": "AR",
    "set": 5,
    "basePrice": 50,
    "ovr": 80,
    "retainedBy": "KKR",
    "style": "LHB / SLA",
    "form": "STEADY",
    "tags": [
      "Gun Fielder",
      "Economical"
    ],
    "stats": {
      "ipl": {
        "matches": 31,
        "runs": 577,
        "avg": 26.4,
        "sr": 148.1,
        "wkts": 26,
        "econ": 8.33,
        "season2026": "110 runs & 9 wkts"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 118,
        "runs": 2614,
        "avg": 28.7,
        "sr": 146.3,
        "wkts": 113,
        "econ": 7.74
      }
    }
  },
  {
    "id": 152,
    "name": "Swapnil Singh",
    "country": "India",
    "overseas": false,
    "role": "AR",
    "set": 5,
    "basePrice": 50,
    "ovr": 80,
    "retainedBy": "RCB",
    "style": "RHB / SLA",
    "form": "STEADY",
    "tags": [
      "Powerplay Spin",
      "Lucky Charm"
    ],
    "stats": {
      "ipl": {
        "matches": 12,
        "runs": 223,
        "avg": 27.2,
        "sr": 149.1,
        "wkts": 10,
        "econ": 8.49,
        "season2026": "95 runs & 10 wkts"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 120,
        "runs": 2658,
        "avg": 28.7,
        "sr": 146.3,
        "wkts": 115,
        "econ": 7.74
      }
    }
  },
  {
    "id": 153,
    "name": "Vipraj Nigam",
    "country": "India",
    "overseas": false,
    "role": "AR",
    "set": 5,
    "basePrice": 75,
    "ovr": 83,
    "retainedBy": "DC",
    "style": "RHB / RALB",
    "form": "RISING",
    "tags": [
      "Leg-Spin AR",
      "Big Hitter"
    ],
    "stats": {
      "ipl": {
        "matches": 97,
        "runs": 1915,
        "avg": 26.8,
        "sr": 154.8,
        "wkts": 87,
        "econ": 8.03,
        "season2026": "168 runs & 14 wkts"
      },
      "intl": {
        "matches": 57,
        "runs": 1150,
        "avg": 27.2,
        "sr": 146.5,
        "wkts": 52,
        "econ": 7.77
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 106,
        "runs": 2457,
        "avg": 29.7,
        "sr": 148.4,
        "wkts": 106,
        "econ": 7.63
      }
    }
  },
  {
    "id": 154,
    "name": "Suryansh Shedge",
    "country": "India",
    "overseas": false,
    "role": "AR",
    "set": 5,
    "basePrice": 75,
    "ovr": 82,
    "retainedBy": "PBKS",
    "style": "RHB / RAM",
    "form": "RISING",
    "tags": [
      "SMAT Hero",
      "Finisher"
    ],
    "stats": {
      "ipl": {
        "matches": 12,
        "runs": 232,
        "avg": 28.0,
        "sr": 150.9,
        "wkts": 10,
        "econ": 8.4,
        "season2026": "192 runs & 8 wkts"
      },
      "intl": {
        "matches": 59,
        "runs": 1170,
        "avg": 26.8,
        "sr": 145.8,
        "wkts": 53,
        "econ": 7.81
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 127,
        "runs": 2901,
        "avg": 29.3,
        "sr": 147.7,
        "wkts": 125,
        "econ": 7.66
      }
    }
  },
  {
    "id": 155,
    "name": "Musheer Khan",
    "country": "India",
    "overseas": false,
    "role": "AR",
    "set": 5,
    "basePrice": 50,
    "ovr": 81,
    "retainedBy": "PBKS",
    "style": "RHB / SLA",
    "form": "RISING",
    "tags": [
      "Domestic Prodigy",
      "All-Round"
    ],
    "stats": {
      "ipl": {
        "matches": 8,
        "runs": 152,
        "avg": 27.2,
        "sr": 156.0,
        "wkts": 7,
        "econ": 8.37,
        "season2026": "185 runs & 7 wkts"
      },
      "intl": {
        "matches": 24,
        "runs": 468,
        "avg": 26.5,
        "sr": 145.0,
        "wkts": 21,
        "econ": 7.85
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 113,
        "runs": 2542,
        "avg": 29.0,
        "sr": 147.0,
        "wkts": 110,
        "econ": 7.7
      }
    }
  },
  {
    "id": 156,
    "name": "Nishant Sindhu",
    "country": "India",
    "overseas": false,
    "role": "AR",
    "set": 5,
    "basePrice": 50,
    "ovr": 80,
    "retainedBy": "GT",
    "style": "LHB / SLA",
    "form": "RISING",
    "tags": [
      "U19 Star",
      "Haryana"
    ],
    "stats": {
      "ipl": {
        "matches": 16,
        "runs": 298,
        "avg": 26.4,
        "sr": 151.1,
        "wkts": 13,
        "econ": 8.33,
        "season2026": "160 runs & 8 wkts"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 103,
        "runs": 2282,
        "avg": 28.7,
        "sr": 146.3,
        "wkts": 98,
        "econ": 7.74
      }
    }
  },
  {
    "id": 157,
    "name": "Arshad Khan",
    "country": "India",
    "overseas": false,
    "role": "AR",
    "set": 5,
    "basePrice": 75,
    "ovr": 81,
    "retainedBy": "GT",
    "style": "LHB / LAFM",
    "form": "STEADY",
    "tags": [
      "Left-Arm Seam",
      "Lower Order"
    ],
    "stats": {
      "ipl": {
        "matches": 10,
        "runs": 190,
        "avg": 26.8,
        "sr": 157.0,
        "wkts": 8,
        "econ": 8.29,
        "season2026": "125 runs & 11 wkts"
      },
      "intl": {
        "matches": 22,
        "runs": 429,
        "avg": 26.5,
        "sr": 145.0,
        "wkts": 19,
        "econ": 7.85
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 122,
        "runs": 2745,
        "avg": 29.0,
        "sr": 147.0,
        "wkts": 118,
        "econ": 7.7
      }
    }
  },
  {
    "id": 158,
    "name": "Raj Bawa",
    "country": "India",
    "overseas": false,
    "role": "AR",
    "set": 5,
    "basePrice": 50,
    "ovr": 79,
    "retainedBy": "MI",
    "style": "LHB / RAM",
    "form": "RISING",
    "tags": [
      "U19 Final Hero",
      "Seam AR"
    ],
    "stats": {
      "ipl": {
        "matches": 21,
        "runs": 383,
        "avg": 26.4,
        "sr": 148.2,
        "wkts": 17,
        "econ": 8.46,
        "season2026": "135 runs & 7 wkts"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 91,
        "runs": 1984,
        "avg": 28.3,
        "sr": 145.6,
        "wkts": 86,
        "econ": 7.78
      }
    }
  },
  {
    "id": 159,
    "name": "Vijay Shankar",
    "country": "India",
    "overseas": false,
    "role": "AR",
    "set": 5,
    "basePrice": 75,
    "ovr": 79,
    "retainedBy": null,
    "style": "RHB / RAM",
    "form": "STEADY",
    "tags": [
      "Middle Order",
      "Experienced"
    ],
    "stats": {
      "ipl": {
        "matches": 14,
        "runs": 255,
        "avg": 25.2,
        "sr": 148.2,
        "wkts": 11,
        "econ": 8.22,
        "season2026": "190 runs & 4 wkts"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 98,
        "runs": 2137,
        "avg": 28.3,
        "sr": 145.6,
        "wkts": 92,
        "econ": 7.78
      }
    }
  },
  {
    "id": 160,
    "name": "Aaron Hardie",
    "country": "Australia",
    "overseas": true,
    "role": "AR",
    "set": 5,
    "basePrice": 100,
    "ovr": 83,
    "retainedBy": null,
    "style": "RHB / RAMF",
    "form": "STEADY",
    "tags": [
      "BBL Star",
      "Top Order AR"
    ],
    "stats": {
      "ipl": {
        "matches": 106,
        "runs": 2093,
        "avg": 28.4,
        "sr": 150.8,
        "wkts": 95,
        "econ": 8.35,
        "season2026": "280 runs & 10 wkts (BBL)"
      },
      "intl": {
        "matches": 76,
        "runs": 1534,
        "avg": 27.2,
        "sr": 146.5,
        "wkts": 70,
        "econ": 7.77
      },
      "domestic": {
        "league": "BBL",
        "matches": 130,
        "runs": 3014,
        "avg": 29.7,
        "sr": 148.4,
        "wkts": 130,
        "econ": 7.63
      }
    }
  },
  {
    "id": 161,
    "name": "Mitch Owen",
    "country": "Australia",
    "overseas": true,
    "role": "AR",
    "set": 5,
    "basePrice": 100,
    "ovr": 84,
    "retainedBy": null,
    "style": "RHB / RAM",
    "form": "HOT",
    "tags": [
      "BBL Final 100",
      "Released PBKS"
    ],
    "stats": {
      "ipl": {
        "matches": 110,
        "runs": 2213,
        "avg": 28.7,
        "sr": 155.6,
        "wkts": 100,
        "econ": 8.31,
        "season2026": "345 runs & 8 wkts (BBL)"
      },
      "intl": {
        "matches": 69,
        "runs": 1416,
        "avg": 27.5,
        "sr": 147.2,
        "wkts": 64,
        "econ": 7.73
      },
      "domestic": {
        "league": "BBL",
        "matches": 119,
        "runs": 2800,
        "avg": 30.0,
        "sr": 149.1,
        "wkts": 121,
        "econ": 7.59
      }
    }
  },
  {
    "id": 162,
    "name": "Wiaan Mulder",
    "country": "South Africa",
    "overseas": true,
    "role": "AR",
    "set": 5,
    "basePrice": 100,
    "ovr": 82,
    "retainedBy": null,
    "style": "RHB / RAM",
    "form": "STEADY",
    "tags": [
      "SA20 AR",
      "Swing"
    ],
    "stats": {
      "ipl": {
        "matches": 8,
        "runs": 155,
        "avg": 26.4,
        "sr": 155.9,
        "wkts": 7,
        "econ": 8.08,
        "season2026": "210 runs & 11 wkts"
      },
      "intl": {
        "matches": 55,
        "runs": 1091,
        "avg": 26.8,
        "sr": 145.8,
        "wkts": 50,
        "econ": 7.81
      },
      "domestic": {
        "league": "SA20",
        "matches": 123,
        "runs": 2809,
        "avg": 29.3,
        "sr": 147.7,
        "wkts": 121,
        "econ": 7.66
      }
    }
  },
  {
    "id": 163,
    "name": "George Linde",
    "country": "South Africa",
    "overseas": true,
    "role": "AR",
    "set": 5,
    "basePrice": 75,
    "ovr": 81,
    "retainedBy": null,
    "style": "LHB / SLA",
    "form": "STEADY",
    "tags": [
      "Released LSG",
      "SA20"
    ],
    "stats": {
      "ipl": {
        "matches": 4,
        "runs": 76,
        "avg": 27.6,
        "sr": 152.0,
        "wkts": 3,
        "econ": 8.45,
        "season2026": "180 runs & 12 wkts"
      },
      "intl": {
        "matches": 20,
        "runs": 390,
        "avg": 26.5,
        "sr": 145.0,
        "wkts": 18,
        "econ": 7.85
      },
      "domestic": {
        "league": "SA20",
        "matches": 109,
        "runs": 2452,
        "avg": 29.0,
        "sr": 147.0,
        "wkts": 106,
        "econ": 7.7
      }
    }
  },
  {
    "id": 164,
    "name": "Sikandar Raza",
    "country": "Zimbabwe",
    "overseas": true,
    "role": "AR",
    "set": 5,
    "basePrice": 150,
    "ovr": 85,
    "retainedBy": null,
    "style": "RHB / OB",
    "form": "HOT",
    "tags": [
      "Match Winner",
      "Mystery Spin"
    ],
    "stats": {
      "ipl": {
        "matches": 113,
        "runs": 2316,
        "avg": 28.7,
        "sr": 153.5,
        "wkts": 105,
        "econ": 8.18,
        "season2026": "310 runs & 14 wkts (T20)"
      },
      "intl": {
        "matches": 76,
        "runs": 1586,
        "avg": 27.9,
        "sr": 148.0,
        "wkts": 72,
        "econ": 7.69
      },
      "domestic": {
        "league": "Global T20",
        "matches": 111,
        "runs": 2650,
        "avg": 30.4,
        "sr": 149.8,
        "wkts": 114,
        "econ": 7.55
      }
    }
  },
  {
    "id": 165,
    "name": "Mohammad Nabi",
    "country": "Afghanistan",
    "overseas": true,
    "role": "AR",
    "set": 5,
    "basePrice": 100,
    "ovr": 82,
    "retainedBy": null,
    "style": "RHB / OB",
    "form": "STEADY",
    "tags": [
      "Veteran",
      "Economical"
    ],
    "stats": {
      "ipl": {
        "matches": 19,
        "runs": 368,
        "avg": 26.8,
        "sr": 157.9,
        "wkts": 16,
        "econ": 8.16,
        "season2026": "185 runs & 13 wkts (T20)"
      },
      "intl": {
        "matches": 66,
        "runs": 1309,
        "avg": 26.8,
        "sr": 145.8,
        "wkts": 60,
        "econ": 7.81
      },
      "domestic": {
        "league": "Shpageeza / ILT20",
        "matches": 99,
        "runs": 2261,
        "avg": 29.3,
        "sr": 147.7,
        "wkts": 97,
        "econ": 7.66
      }
    }
  },
  {
    "id": 166,
    "name": "Michael Bracewell",
    "country": "New Zealand",
    "overseas": true,
    "role": "AR",
    "set": 5,
    "basePrice": 100,
    "ovr": 83,
    "retainedBy": null,
    "style": "LHB / OB",
    "form": "STEADY",
    "tags": [
      "Finisher",
      "Off-Spin"
    ],
    "stats": {
      "ipl": {
        "matches": 103,
        "runs": 2034,
        "avg": 27.1,
        "sr": 153.8,
        "wkts": 93,
        "econ": 8.11,
        "season2026": "240 runs & 11 wkts (T20)"
      },
      "intl": {
        "matches": 58,
        "runs": 1170,
        "avg": 27.2,
        "sr": 146.5,
        "wkts": 53,
        "econ": 7.77
      },
      "domestic": {
        "league": "Super Smash",
        "matches": 122,
        "runs": 2828,
        "avg": 29.7,
        "sr": 148.4,
        "wkts": 122,
        "econ": 7.63
      }
    }
  },
  {
    "id": 167,
    "name": "Kyle Mayers",
    "country": "West Indies",
    "overseas": true,
    "role": "AR",
    "set": 5,
    "basePrice": 100,
    "ovr": 82,
    "retainedBy": null,
    "style": "LHB / RAM",
    "form": "STEADY",
    "tags": [
      "Powerplay",
      "Swing"
    ],
    "stats": {
      "ipl": {
        "matches": 21,
        "runs": 406,
        "avg": 26.4,
        "sr": 149.9,
        "wkts": 18,
        "econ": 8.08,
        "season2026": "275 runs & 6 wkts (T20)"
      },
      "intl": {
        "matches": 60,
        "runs": 1190,
        "avg": 26.8,
        "sr": 145.8,
        "wkts": 54,
        "econ": 7.81
      },
      "domestic": {
        "league": "CPL",
        "matches": 108,
        "runs": 2467,
        "avg": 29.3,
        "sr": 147.7,
        "wkts": 106,
        "econ": 7.66
      }
    }
  },
  {
    "id": 168,
    "name": "Matthew Short",
    "country": "Australia",
    "overseas": true,
    "role": "AR",
    "set": 5,
    "basePrice": 100,
    "ovr": 84,
    "retainedBy": null,
    "style": "RHB / OB",
    "form": "HOT",
    "tags": [
      "BBL MVP",
      "Opener"
    ],
    "stats": {
      "ipl": {
        "matches": 94,
        "runs": 1891,
        "avg": 28.3,
        "sr": 159.6,
        "wkts": 86,
        "econ": 8.23,
        "season2026": "395 runs & 9 wkts (BBL)"
      },
      "intl": {
        "matches": 68,
        "runs": 1396,
        "avg": 27.5,
        "sr": 147.2,
        "wkts": 63,
        "econ": 7.73
      },
      "domestic": {
        "league": "BBL",
        "matches": 113,
        "runs": 2659,
        "avg": 30.0,
        "sr": 149.1,
        "wkts": 114,
        "econ": 7.59
      }
    }
  },
  {
    "id": 169,
    "name": "Bhuvneshwar Kumar",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 6,
    "basePrice": 200,
    "ovr": 92,
    "retainedBy": "RCB",
    "style": "RAFM",
    "form": "HOT",
    "tags": [
      "28 Wkts 2026",
      "Swing King"
    ],
    "stats": {
      "ipl": {
        "matches": 141,
        "runs": 493,
        "avg": 10.5,
        "sr": 129.0,
        "wkts": 191,
        "econ": 7.84,
        "season2026": "28 wkts @ 7.52 Econ"
      },
      "intl": {
        "matches": 90,
        "runs": 198,
        "avg": 12.5,
        "sr": 111.0,
        "wkts": 128,
        "econ": 7.18
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 146,
        "runs": 452,
        "avg": 14.2,
        "sr": 111.0,
        "wkts": 214,
        "econ": 7.06
      }
    }
  },
  {
    "id": 170,
    "name": "Jofra Archer",
    "country": "England",
    "overseas": true,
    "role": "BOWL",
    "set": 6,
    "basePrice": 200,
    "ovr": 93,
    "retainedBy": "RR",
    "style": "RAF",
    "form": "HOT",
    "tags": [
      "25 Wkts 2026",
      "150 KPH"
    ],
    "stats": {
      "ipl": {
        "matches": 145,
        "runs": 797,
        "avg": 12.5,
        "sr": 123.0,
        "wkts": 198,
        "econ": 7.79,
        "season2026": "25 wkts @ 7.78 Econ"
      },
      "intl": {
        "matches": 103,
        "runs": 226,
        "avg": 12.5,
        "sr": 121.0,
        "wkts": 148,
        "econ": 7.13
      },
      "domestic": {
        "league": "The Hundred / Blast",
        "matches": 165,
        "runs": 511,
        "avg": 14.2,
        "sr": 113.0,
        "wkts": 245,
        "econ": 7.02
      }
    }
  },
  {
    "id": 171,
    "name": "Josh Hazlewood",
    "country": "Australia",
    "overseas": true,
    "role": "BOWL",
    "set": 6,
    "basePrice": 200,
    "ovr": 92,
    "retainedBy": "RCB",
    "style": "RAFM",
    "form": "HOT",
    "tags": [
      "Line & Length",
      "Powerplay"
    ],
    "stats": {
      "ipl": {
        "matches": 140,
        "runs": 770,
        "avg": 14.5,
        "sr": 131.0,
        "wkts": 189,
        "econ": 7.77,
        "season2026": "22 wkts @ 7.45 Econ"
      },
      "intl": {
        "matches": 84,
        "runs": 184,
        "avg": 11.5,
        "sr": 105.0,
        "wkts": 120,
        "econ": 7.18
      },
      "domestic": {
        "league": "BBL",
        "matches": 155,
        "runs": 480,
        "avg": 13.2,
        "sr": 133.0,
        "wkts": 228,
        "econ": 7.06
      }
    }
  },
  {
    "id": 172,
    "name": "Trent Boult",
    "country": "New Zealand",
    "overseas": true,
    "role": "BOWL",
    "set": 6,
    "basePrice": 200,
    "ovr": 91,
    "retainedBy": "MI",
    "style": "LAFM",
    "form": "HOT",
    "tags": [
      "1st Over Specialist",
      "Swing"
    ],
    "stats": {
      "ipl": {
        "matches": 135,
        "runs": 742,
        "avg": 14.5,
        "sr": 127.0,
        "wkts": 180,
        "econ": 7.75,
        "season2026": "21 wkts @ 7.88 Econ"
      },
      "intl": {
        "matches": 86,
        "runs": 189,
        "avg": 10.5,
        "sr": 109.0,
        "wkts": 121,
        "econ": 7.22
      },
      "domestic": {
        "league": "Super Smash",
        "matches": 141,
        "runs": 437,
        "avg": 12.2,
        "sr": 133.0,
        "wkts": 205,
        "econ": 7.1
      }
    }
  },
  {
    "id": 173,
    "name": "Mohammed Siraj",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 6,
    "basePrice": 200,
    "ovr": 90,
    "retainedBy": "GT",
    "style": "RAF",
    "form": "HOT",
    "tags": [
      "Powerplay",
      "Aggression"
    ],
    "stats": {
      "ipl": {
        "matches": 130,
        "runs": 715,
        "avg": 14.5,
        "sr": 123.0,
        "wkts": 172,
        "econ": 7.73,
        "season2026": "20 wkts @ 8.15 Econ"
      },
      "intl": {
        "matches": 87,
        "runs": 191,
        "avg": 9.5,
        "sr": 113.0,
        "wkts": 121,
        "econ": 7.27
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 126,
        "runs": 390,
        "avg": 11.2,
        "sr": 133.0,
        "wkts": 181,
        "econ": 7.15
      }
    }
  },
  {
    "id": 174,
    "name": "Mohammed Shami",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 6,
    "basePrice": 200,
    "ovr": 90,
    "retainedBy": "RR",
    "style": "RAF",
    "form": "HOT",
    "tags": [
      "Traded to RR",
      "Seam Position"
    ],
    "stats": {
      "ipl": {
        "matches": 117,
        "runs": 292,
        "avg": 11.5,
        "sr": 116.0,
        "wkts": 155,
        "econ": 7.87,
        "season2026": "19 wkts @ 8.02 Econ"
      },
      "intl": {
        "matches": 84,
        "runs": 184,
        "avg": 11.5,
        "sr": 110.0,
        "wkts": 117,
        "econ": 7.27
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 133,
        "runs": 412,
        "avg": 13.2,
        "sr": 118.0,
        "wkts": 191,
        "econ": 7.15
      }
    }
  },
  {
    "id": 175,
    "name": "Mitchell Starc",
    "country": "Australia",
    "overseas": true,
    "role": "BOWL",
    "set": 6,
    "basePrice": 200,
    "ovr": 90,
    "retainedBy": null,
    "style": "LAF",
    "form": "STEADY",
    "tags": [
      "Released DC",
      "Big Match"
    ],
    "stats": {
      "ipl": {
        "matches": 129,
        "runs": 451,
        "avg": 12.5,
        "sr": 125.0,
        "wkts": 170,
        "econ": 7.66,
        "season2026": "18 wkts @ 8.75 Econ"
      },
      "intl": {
        "matches": 81,
        "runs": 178,
        "avg": 8.5,
        "sr": 107.0,
        "wkts": 113,
        "econ": 7.27
      },
      "domestic": {
        "league": "BBL",
        "matches": 135,
        "runs": 418,
        "avg": 10.2,
        "sr": 131.0,
        "wkts": 194,
        "econ": 7.15
      }
    }
  },
  {
    "id": 176,
    "name": "Matheesha Pathirana",
    "country": "Sri Lanka",
    "overseas": true,
    "role": "BOWL",
    "set": 6,
    "basePrice": 200,
    "ovr": 91,
    "retainedBy": "KKR",
    "style": "RAF",
    "form": "HOT",
    "tags": [
      "18 Cr Buy",
      "Death Slinga"
    ],
    "stats": {
      "ipl": {
        "matches": 133,
        "runs": 731,
        "avg": 14.5,
        "sr": 119.0,
        "wkts": 178,
        "econ": 7.61,
        "season2026": "22 wkts @ 8.10 Econ"
      },
      "intl": {
        "matches": 94,
        "runs": 206,
        "avg": 8.5,
        "sr": 117.0,
        "wkts": 133,
        "econ": 7.22
      },
      "domestic": {
        "league": "LPL",
        "matches": 154,
        "runs": 477,
        "avg": 10.2,
        "sr": 133.0,
        "wkts": 224,
        "econ": 7.1
      }
    }
  },
  {
    "id": 177,
    "name": "Harshal Patel",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 6,
    "basePrice": 150,
    "ovr": 89,
    "retainedBy": "GT",
    "style": "RAMF",
    "form": "HOT",
    "tags": [
      "Traded to GT",
      "Slower Balls"
    ],
    "stats": {
      "ipl": {
        "matches": 111,
        "runs": 499,
        "avg": 9.5,
        "sr": 114.0,
        "wkts": 145,
        "econ": 7.78,
        "season2026": "21 wkts @ 8.65 Econ"
      },
      "intl": {
        "matches": 79,
        "runs": 173,
        "avg": 9.5,
        "sr": 108.0,
        "wkts": 109,
        "econ": 7.31
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 128,
        "runs": 396,
        "avg": 11.2,
        "sr": 116.0,
        "wkts": 182,
        "econ": 7.19
      }
    }
  },
  {
    "id": 178,
    "name": "Anshul Kamboj",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 6,
    "basePrice": 150,
    "ovr": 89,
    "retainedBy": "CSK",
    "style": "RAFM",
    "form": "HOT",
    "tags": [
      "21 Wkts 2026",
      "Breakout Star"
    ],
    "stats": {
      "ipl": {
        "matches": 123,
        "runs": 676,
        "avg": 10.5,
        "sr": 123.0,
        "wkts": 161,
        "econ": 7.92,
        "season2026": "21 wkts @ 7.94 Econ"
      },
      "intl": {
        "matches": 76,
        "runs": 167,
        "avg": 11.5,
        "sr": 105.0,
        "wkts": 105,
        "econ": 7.31
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 130,
        "runs": 403,
        "avg": 13.2,
        "sr": 129.0,
        "wkts": 185,
        "econ": 7.19
      }
    }
  },
  {
    "id": 179,
    "name": "Prasidh Krishna",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 6,
    "basePrice": 150,
    "ovr": 89,
    "retainedBy": "GT",
    "style": "RAF",
    "form": "HOT",
    "tags": [
      "Hit The Deck",
      "Middle Overs"
    ],
    "stats": {
      "ipl": {
        "matches": 110,
        "runs": 275,
        "avg": 11.5,
        "sr": 132.0,
        "wkts": 144,
        "econ": 7.71,
        "season2026": "20 wkts @ 8.12 Econ"
      },
      "intl": {
        "matches": 73,
        "runs": 160,
        "avg": 8.5,
        "sr": 102.0,
        "wkts": 101,
        "econ": 7.31
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 132,
        "runs": 409,
        "avg": 10.2,
        "sr": 118.0,
        "wkts": 188,
        "econ": 7.19
      }
    }
  },
  {
    "id": 180,
    "name": "Harshit Rana",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 6,
    "basePrice": 150,
    "ovr": 88,
    "retainedBy": "KKR",
    "style": "RAF",
    "form": "HOT",
    "tags": [
      "Slower Bouncer",
      "Death"
    ],
    "stats": {
      "ipl": {
        "matches": 105,
        "runs": 262,
        "avg": 13.5,
        "sr": 112.0,
        "wkts": 135,
        "econ": 8.04,
        "season2026": "19 wkts @ 8.48 Econ"
      },
      "intl": {
        "matches": 75,
        "runs": 165,
        "avg": 12.5,
        "sr": 106.0,
        "wkts": 103,
        "econ": 7.36
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 123,
        "runs": 381,
        "avg": 14.2,
        "sr": 114.0,
        "wkts": 173,
        "econ": 7.23
      }
    }
  },
  {
    "id": 181,
    "name": "Mayank Yadav",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 6,
    "basePrice": 150,
    "ovr": 88,
    "retainedBy": "LSG",
    "style": "RAF",
    "form": "HOT",
    "tags": [
      "155+ KPH",
      "Express Pace"
    ],
    "stats": {
      "ipl": {
        "matches": 117,
        "runs": 409,
        "avg": 14.5,
        "sr": 121.0,
        "wkts": 151,
        "econ": 7.83,
        "season2026": "17 wkts @ 7.85 Econ"
      },
      "intl": {
        "matches": 72,
        "runs": 158,
        "avg": 9.5,
        "sr": 103.0,
        "wkts": 98,
        "econ": 7.36
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 125,
        "runs": 387,
        "avg": 11.2,
        "sr": 127.0,
        "wkts": 176,
        "econ": 7.23
      }
    }
  },
  {
    "id": 182,
    "name": "T Natarajan",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 6,
    "basePrice": 150,
    "ovr": 87,
    "retainedBy": "SRH",
    "style": "LAFM",
    "form": "HOT",
    "tags": [
      "Traded to SRH",
      "Yorker Machine"
    ],
    "stats": {
      "ipl": {
        "matches": 112,
        "runs": 392,
        "avg": 14.5,
        "sr": 117.0,
        "wkts": 143,
        "econ": 7.82,
        "season2026": "18 wkts @ 8.32 Econ"
      },
      "intl": {
        "matches": 73,
        "runs": 160,
        "avg": 8.5,
        "sr": 107.0,
        "wkts": 99,
        "econ": 7.4
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 145,
        "runs": 449,
        "avg": 10.2,
        "sr": 127.0,
        "wkts": 202,
        "econ": 7.27
      }
    }
  },
  {
    "id": 183,
    "name": "Khaleel Ahmed",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 6,
    "basePrice": 150,
    "ovr": 87,
    "retainedBy": "SRH",
    "style": "LAFM",
    "form": "HOT",
    "tags": [
      "Traded to SRH",
      "Powerplay"
    ],
    "stats": {
      "ipl": {
        "matches": 99,
        "runs": 445,
        "avg": 11.5,
        "sr": 110.0,
        "wkts": 126,
        "econ": 7.96,
        "season2026": "18 wkts @ 8.45 Econ"
      },
      "intl": {
        "matches": 70,
        "runs": 154,
        "avg": 10.5,
        "sr": 104.0,
        "wkts": 95,
        "econ": 7.4
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 117,
        "runs": 362,
        "avg": 12.2,
        "sr": 112.0,
        "wkts": 163,
        "econ": 7.27
      }
    }
  },
  {
    "id": 184,
    "name": "Nathan Ellis",
    "country": "Australia",
    "overseas": true,
    "role": "BOWL",
    "set": 6,
    "basePrice": 150,
    "ovr": 88,
    "retainedBy": "SRH",
    "style": "RAFM",
    "form": "HOT",
    "tags": [
      "Traded to SRH",
      "Death Specialist"
    ],
    "stats": {
      "ipl": {
        "matches": 103,
        "runs": 257,
        "avg": 13.5,
        "sr": 132.0,
        "wkts": 133,
        "econ": 7.9,
        "season2026": "19 wkts @ 7.92 Econ"
      },
      "intl": {
        "matches": 83,
        "runs": 182,
        "avg": 10.5,
        "sr": 114.0,
        "wkts": 113,
        "econ": 7.36
      },
      "domestic": {
        "league": "BBL",
        "matches": 136,
        "runs": 421,
        "avg": 12.2,
        "sr": 114.0,
        "wkts": 191,
        "econ": 7.23
      }
    }
  },
  {
    "id": 185,
    "name": "Mukesh Kumar",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 6,
    "basePrice": 150,
    "ovr": 86,
    "retainedBy": "DC",
    "style": "RAFM",
    "form": "STEADY",
    "tags": [
      "Death Overs",
      "Yorkers"
    ],
    "stats": {
      "ipl": {
        "matches": 107,
        "runs": 588,
        "avg": 12.5,
        "sr": 115.0,
        "wkts": 135,
        "econ": 8.08,
        "season2026": "17 wkts @ 8.55 Econ"
      },
      "intl": {
        "matches": 68,
        "runs": 149,
        "avg": 11.5,
        "sr": 105.0,
        "wkts": 91,
        "econ": 7.45
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 140,
        "runs": 434,
        "avg": 13.2,
        "sr": 125.0,
        "wkts": 192,
        "econ": 7.31
      }
    }
  },
  {
    "id": 186,
    "name": "Deepak Chahar",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 6,
    "basePrice": 150,
    "ovr": 85,
    "retainedBy": "MI",
    "style": "RAMF",
    "form": "STEADY",
    "tags": [
      "Powerplay Swing",
      "New Ball"
    ],
    "stats": {
      "ipl": {
        "matches": 102,
        "runs": 561,
        "avg": 12.5,
        "sr": 111.0,
        "wkts": 127,
        "econ": 8.06,
        "season2026": "15 wkts @ 8.22 Econ"
      },
      "intl": {
        "matches": 70,
        "runs": 154,
        "avg": 10.5,
        "sr": 109.0,
        "wkts": 93,
        "econ": 7.49
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 125,
        "runs": 387,
        "avg": 12.2,
        "sr": 125.0,
        "wkts": 170,
        "econ": 7.36
      }
    }
  },
  {
    "id": 187,
    "name": "Sandeep Sharma",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 6,
    "basePrice": 100,
    "ovr": 86,
    "retainedBy": "RR",
    "style": "RAM",
    "form": "HOT",
    "tags": [
      "Death Master",
      "Swing"
    ],
    "stats": {
      "ipl": {
        "matches": 106,
        "runs": 371,
        "avg": 10.5,
        "sr": 117.0,
        "wkts": 134,
        "econ": 8.01,
        "season2026": "16 wkts @ 7.98 Econ"
      },
      "intl": {
        "matches": 82,
        "runs": 180,
        "avg": 10.5,
        "sr": 119.0,
        "wkts": 110,
        "econ": 7.45
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 114,
        "runs": 353,
        "avg": 12.2,
        "sr": 123.0,
        "wkts": 157,
        "econ": 7.31
      }
    }
  },
  {
    "id": 188,
    "name": "Tushar Deshpande",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 6,
    "basePrice": 100,
    "ovr": 84,
    "retainedBy": "RR",
    "style": "RAFM",
    "form": "STEADY",
    "tags": [
      "Wicket Taker",
      "Middle Overs"
    ],
    "stats": {
      "ipl": {
        "matches": 109,
        "runs": 272,
        "avg": 9.5,
        "sr": 128.0,
        "wkts": 134,
        "econ": 8.18,
        "season2026": "16 wkts @ 8.92 Econ"
      },
      "intl": {
        "matches": 68,
        "runs": 149,
        "avg": 11.5,
        "sr": 110.0,
        "wkts": 89,
        "econ": 7.54
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 118,
        "runs": 365,
        "avg": 13.2,
        "sr": 110.0,
        "wkts": 158,
        "econ": 7.4
      }
    }
  },
  {
    "id": 189,
    "name": "Avesh Khan",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 6,
    "basePrice": 150,
    "ovr": 85,
    "retainedBy": null,
    "style": "RAF",
    "form": "STEADY",
    "tags": [
      "Released LSG",
      "Death Overs"
    ],
    "stats": {
      "ipl": {
        "matches": 113,
        "runs": 508,
        "avg": 11.5,
        "sr": 122.0,
        "wkts": 141,
        "econ": 8.13,
        "season2026": "15 wkts @ 8.78 Econ"
      },
      "intl": {
        "matches": 81,
        "runs": 178,
        "avg": 11.5,
        "sr": 120.0,
        "wkts": 107,
        "econ": 7.49
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 136,
        "runs": 421,
        "avg": 13.2,
        "sr": 112.0,
        "wkts": 185,
        "econ": 7.36
      }
    }
  },
  {
    "id": 190,
    "name": "Yash Dayal",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 6,
    "basePrice": 100,
    "ovr": 85,
    "retainedBy": "RCB",
    "style": "LAFM",
    "form": "STEADY",
    "tags": [
      "Left-Arm Angle",
      "Death"
    ],
    "stats": {
      "ipl": {
        "matches": 100,
        "runs": 550,
        "avg": 14.5,
        "sr": 115.0,
        "wkts": 125,
        "econ": 7.92,
        "season2026": "16 wkts @ 8.64 Econ"
      },
      "intl": {
        "matches": 78,
        "runs": 171,
        "avg": 8.5,
        "sr": 117.0,
        "wkts": 103,
        "econ": 7.49
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 108,
        "runs": 334,
        "avg": 10.2,
        "sr": 121.0,
        "wkts": 147,
        "econ": 7.36
      }
    }
  },
  {
    "id": 191,
    "name": "Vaibhav Arora",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 6,
    "basePrice": 100,
    "ovr": 84,
    "retainedBy": "KKR",
    "style": "RAFM",
    "form": "STEADY",
    "tags": [
      "Powerplay Swing",
      "Outswinger"
    ],
    "stats": {
      "ipl": {
        "matches": 95,
        "runs": 522,
        "avg": 14.5,
        "sr": 111.0,
        "wkts": 117,
        "econ": 8.25,
        "season2026": "15 wkts @ 8.42 Econ"
      },
      "intl": {
        "matches": 79,
        "runs": 173,
        "avg": 12.5,
        "sr": 121.0,
        "wkts": 104,
        "econ": 7.54
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 129,
        "runs": 399,
        "avg": 14.2,
        "sr": 121.0,
        "wkts": 173,
        "econ": 7.4
      }
    }
  },
  {
    "id": 192,
    "name": "Mohsin Khan",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 6,
    "basePrice": 100,
    "ovr": 85,
    "retainedBy": "LSG",
    "style": "LAFM",
    "form": "STEADY",
    "tags": [
      "Bounce",
      "Death Overs"
    ],
    "stats": {
      "ipl": {
        "matches": 99,
        "runs": 346,
        "avg": 12.5,
        "sr": 117.0,
        "wkts": 123,
        "econ": 8.2,
        "season2026": "15 wkts @ 8.20 Econ"
      },
      "intl": {
        "matches": 72,
        "runs": 158,
        "avg": 12.5,
        "sr": 111.0,
        "wkts": 95,
        "econ": 7.49
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 117,
        "runs": 362,
        "avg": 14.2,
        "sr": 119.0,
        "wkts": 159,
        "econ": 7.36
      }
    }
  },
  {
    "id": 193,
    "name": "Lockie Ferguson",
    "country": "New Zealand",
    "overseas": true,
    "role": "BOWL",
    "set": 6,
    "basePrice": 200,
    "ovr": 86,
    "retainedBy": null,
    "style": "RAF",
    "form": "STEADY",
    "tags": [
      "150 KPH",
      "Released PBKS"
    ],
    "stats": {
      "ipl": {
        "matches": 103,
        "runs": 566,
        "avg": 14.5,
        "sr": 111.0,
        "wkts": 130,
        "econ": 8.15,
        "season2026": "15 wkts @ 8.68 Econ"
      },
      "intl": {
        "matches": 84,
        "runs": 184,
        "avg": 12.5,
        "sr": 121.0,
        "wkts": 113,
        "econ": 7.45
      },
      "domestic": {
        "league": "Super Smash",
        "matches": 136,
        "runs": 421,
        "avg": 14.2,
        "sr": 121.0,
        "wkts": 187,
        "econ": 7.31
      }
    }
  },
  {
    "id": 194,
    "name": "Anrich Nortje",
    "country": "South Africa",
    "overseas": true,
    "role": "BOWL",
    "set": 6,
    "basePrice": 200,
    "ovr": 86,
    "retainedBy": null,
    "style": "RAF",
    "form": "STEADY",
    "tags": [
      "Express Pace",
      "Released LSG"
    ],
    "stats": {
      "ipl": {
        "matches": 115,
        "runs": 287,
        "avg": 9.5,
        "sr": 120.0,
        "wkts": 145,
        "econ": 7.94,
        "season2026": "14 wkts @ 8.95 Econ"
      },
      "intl": {
        "matches": 81,
        "runs": 178,
        "avg": 9.5,
        "sr": 118.0,
        "wkts": 108,
        "econ": 7.45
      },
      "domestic": {
        "league": "SA20",
        "matches": 138,
        "runs": 427,
        "avg": 11.2,
        "sr": 110.0,
        "wkts": 190,
        "econ": 7.31
      }
    }
  },
  {
    "id": 195,
    "name": "Lungi Ngidi",
    "country": "South Africa",
    "overseas": true,
    "role": "BOWL",
    "set": 6,
    "basePrice": 150,
    "ovr": 85,
    "retainedBy": "DC",
    "style": "RAF",
    "form": "STEADY",
    "tags": [
      "Slower Ball",
      "Bounce"
    ],
    "stats": {
      "ipl": {
        "matches": 110,
        "runs": 275,
        "avg": 11.5,
        "sr": 128.0,
        "wkts": 137,
        "econ": 7.92,
        "season2026": "15 wkts @ 8.40 Econ"
      },
      "intl": {
        "matches": 63,
        "runs": 138,
        "avg": 8.5,
        "sr": 102.0,
        "wkts": 83,
        "econ": 7.49
      },
      "domestic": {
        "league": "SA20",
        "matches": 128,
        "runs": 396,
        "avg": 10.2,
        "sr": 130.0,
        "wkts": 174,
        "econ": 7.36
      }
    }
  },
  {
    "id": 196,
    "name": "Kyle Jamieson",
    "country": "New Zealand",
    "overseas": true,
    "role": "BOWL",
    "set": 6,
    "basePrice": 150,
    "ovr": 84,
    "retainedBy": "DC",
    "style": "RAFM",
    "form": "STEADY",
    "tags": [
      "Extra Bounce",
      "New Ball"
    ],
    "stats": {
      "ipl": {
        "matches": 105,
        "runs": 262,
        "avg": 11.5,
        "sr": 124.0,
        "wkts": 129,
        "econ": 8.25,
        "season2026": "14 wkts @ 8.35 Econ"
      },
      "intl": {
        "matches": 64,
        "runs": 140,
        "avg": 12.5,
        "sr": 106.0,
        "wkts": 84,
        "econ": 7.54
      },
      "domestic": {
        "league": "Super Smash",
        "matches": 114,
        "runs": 353,
        "avg": 14.2,
        "sr": 130.0,
        "wkts": 153,
        "econ": 7.4
      }
    }
  },
  {
    "id": 197,
    "name": "Gerald Coetzee",
    "country": "South Africa",
    "overseas": true,
    "role": "BOWL",
    "set": 6,
    "basePrice": 150,
    "ovr": 85,
    "retainedBy": null,
    "style": "RAF",
    "form": "HOT",
    "tags": [
      "Enforcer",
      "Middle Overs"
    ],
    "stats": {
      "ipl": {
        "matches": 109,
        "runs": 490,
        "avg": 13.5,
        "sr": 118.0,
        "wkts": 136,
        "econ": 8.2,
        "season2026": "16 wkts @ 8.80 Econ"
      },
      "intl": {
        "matches": 77,
        "runs": 169,
        "avg": 12.5,
        "sr": 116.0,
        "wkts": 102,
        "econ": 7.49
      },
      "domestic": {
        "league": "SA20",
        "matches": 132,
        "runs": 409,
        "avg": 14.2,
        "sr": 132.0,
        "wkts": 179,
        "econ": 7.36
      }
    }
  },
  {
    "id": 198,
    "name": "Mark Wood",
    "country": "England",
    "overseas": true,
    "role": "BOWL",
    "set": 6,
    "basePrice": 200,
    "ovr": 88,
    "retainedBy": null,
    "style": "RAF",
    "form": "HOT",
    "tags": [
      "155 KPH",
      "Express Pace"
    ],
    "stats": {
      "ipl": {
        "matches": 121,
        "runs": 544,
        "avg": 13.5,
        "sr": 122.0,
        "wkts": 156,
        "econ": 7.76,
        "season2026": "17 wkts (T20I 2026)"
      },
      "intl": {
        "matches": 81,
        "runs": 178,
        "avg": 8.5,
        "sr": 112.0,
        "wkts": 111,
        "econ": 7.36
      },
      "domestic": {
        "league": "The Hundred / Blast",
        "matches": 119,
        "runs": 368,
        "avg": 10.2,
        "sr": 132.0,
        "wkts": 167,
        "econ": 7.23
      }
    }
  },
  {
    "id": 199,
    "name": "Gus Atkinson",
    "country": "England",
    "overseas": true,
    "role": "BOWL",
    "set": 6,
    "basePrice": 150,
    "ovr": 85,
    "retainedBy": null,
    "style": "RAF",
    "form": "HOT",
    "tags": [
      "Hit The Deck",
      "England Star"
    ],
    "stats": {
      "ipl": {
        "matches": 108,
        "runs": 270,
        "avg": 11.5,
        "sr": 120.0,
        "wkts": 135,
        "econ": 8.13,
        "season2026": "16 wkts (T20 2026)"
      },
      "intl": {
        "matches": 71,
        "runs": 156,
        "avg": 11.5,
        "sr": 110.0,
        "wkts": 94,
        "econ": 7.49
      },
      "domestic": {
        "league": "The Hundred / Blast",
        "matches": 141,
        "runs": 437,
        "avg": 13.2,
        "sr": 130.0,
        "wkts": 192,
        "econ": 7.36
      }
    }
  },
  {
    "id": 200,
    "name": "Brydon Carse",
    "country": "England",
    "overseas": true,
    "role": "BOWL",
    "set": 6,
    "basePrice": 150,
    "ovr": 85,
    "retainedBy": "SRH",
    "style": "RAF",
    "form": "HOT",
    "tags": [
      "145 KPH",
      "Lower Order"
    ],
    "stats": {
      "ipl": {
        "matches": 95,
        "runs": 332,
        "avg": 14.5,
        "sr": 113.0,
        "wkts": 118,
        "econ": 7.92,
        "season2026": "15 wkts @ 8.50 Econ"
      },
      "intl": {
        "matches": 68,
        "runs": 149,
        "avg": 8.5,
        "sr": 107.0,
        "wkts": 90,
        "econ": 7.49
      },
      "domestic": {
        "league": "The Hundred / Blast",
        "matches": 113,
        "runs": 350,
        "avg": 10.2,
        "sr": 115.0,
        "wkts": 153,
        "econ": 7.36
      }
    }
  },
  {
    "id": 201,
    "name": "Nuwan Thushara",
    "country": "Sri Lanka",
    "overseas": true,
    "role": "BOWL",
    "set": 6,
    "basePrice": 100,
    "ovr": 84,
    "retainedBy": "RCB",
    "style": "RAFM",
    "form": "STEADY",
    "tags": [
      "Slingy Action",
      "Death"
    ],
    "stats": {
      "ipl": {
        "matches": 90,
        "runs": 315,
        "avg": 14.5,
        "sr": 109.0,
        "wkts": 111,
        "econ": 8.25,
        "season2026": "14 wkts @ 8.38 Econ"
      },
      "intl": {
        "matches": 69,
        "runs": 151,
        "avg": 12.5,
        "sr": 111.0,
        "wkts": 90,
        "econ": 7.54
      },
      "domestic": {
        "league": "LPL",
        "matches": 134,
        "runs": 415,
        "avg": 14.2,
        "sr": 115.0,
        "wkts": 180,
        "econ": 7.4
      }
    }
  },
  {
    "id": 202,
    "name": "Eshan Malinga",
    "country": "Sri Lanka",
    "overseas": true,
    "role": "BOWL",
    "set": 6,
    "basePrice": 100,
    "ovr": 84,
    "retainedBy": "SRH",
    "style": "RAF",
    "form": "RISING",
    "tags": [
      "Yorkers",
      "145 KPH"
    ],
    "stats": {
      "ipl": {
        "matches": 102,
        "runs": 459,
        "avg": 9.5,
        "sr": 118.0,
        "wkts": 125,
        "econ": 8.04,
        "season2026": "15 wkts @ 8.28 Econ"
      },
      "intl": {
        "matches": 66,
        "runs": 145,
        "avg": 9.5,
        "sr": 108.0,
        "wkts": 86,
        "econ": 7.54
      },
      "domestic": {
        "league": "LPL",
        "matches": 136,
        "runs": 421,
        "avg": 11.2,
        "sr": 128.0,
        "wkts": 183,
        "econ": 7.4
      }
    }
  },
  {
    "id": 203,
    "name": "Nandre Burger",
    "country": "South Africa",
    "overseas": true,
    "role": "BOWL",
    "set": 6,
    "basePrice": 100,
    "ovr": 85,
    "retainedBy": "RR",
    "style": "LAF",
    "form": "HOT",
    "tags": [
      "Left-Arm Express",
      "Bounce"
    ],
    "stats": {
      "ipl": {
        "matches": 106,
        "runs": 265,
        "avg": 13.5,
        "sr": 124.0,
        "wkts": 132,
        "econ": 7.99,
        "season2026": "16 wkts @ 8.18 Econ"
      },
      "intl": {
        "matches": 79,
        "runs": 173,
        "avg": 9.5,
        "sr": 118.0,
        "wkts": 105,
        "econ": 7.49
      },
      "domestic": {
        "league": "SA20",
        "matches": 124,
        "runs": 384,
        "avg": 11.2,
        "sr": 126.0,
        "wkts": 168,
        "econ": 7.36
      }
    }
  },
  {
    "id": 204,
    "name": "Kwena Maphaka",
    "country": "South Africa",
    "overseas": true,
    "role": "BOWL",
    "set": 6,
    "basePrice": 100,
    "ovr": 84,
    "retainedBy": "RR",
    "style": "LAF",
    "form": "RISING",
    "tags": [
      "Teen Express",
      "Left-Arm"
    ],
    "stats": {
      "ipl": {
        "matches": 101,
        "runs": 252,
        "avg": 13.5,
        "sr": 120.0,
        "wkts": 124,
        "econ": 7.97,
        "season2026": "14 wkts @ 8.45 Econ"
      },
      "intl": {
        "matches": 60,
        "runs": 132,
        "avg": 8.5,
        "sr": 102.0,
        "wkts": 79,
        "econ": 7.54
      },
      "domestic": {
        "league": "SA20",
        "matches": 110,
        "runs": 341,
        "avg": 10.2,
        "sr": 126.0,
        "wkts": 148,
        "econ": 7.4
      }
    }
  },
  {
    "id": 205,
    "name": "Xavier Bartlett",
    "country": "Australia",
    "overseas": true,
    "role": "BOWL",
    "set": 6,
    "basePrice": 100,
    "ovr": 84,
    "retainedBy": "PBKS",
    "style": "RAFM",
    "form": "HOT",
    "tags": [
      "Powerplay Swing",
      "BBL Star"
    ],
    "stats": {
      "ipl": {
        "matches": 88,
        "runs": 308,
        "avg": 14.5,
        "sr": 129.0,
        "wkts": 108,
        "econ": 8.11,
        "season2026": "15 wkts @ 8.15 Econ"
      },
      "intl": {
        "matches": 77,
        "runs": 169,
        "avg": 10.5,
        "sr": 119.0,
        "wkts": 101,
        "econ": 7.54
      },
      "domestic": {
        "league": "BBL",
        "matches": 112,
        "runs": 347,
        "avg": 12.2,
        "sr": 115.0,
        "wkts": 150,
        "econ": 7.4
      }
    }
  },
  {
    "id": 206,
    "name": "Spencer Johnson",
    "country": "Australia",
    "overseas": true,
    "role": "BOWL",
    "set": 6,
    "basePrice": 150,
    "ovr": 84,
    "retainedBy": null,
    "style": "LAF",
    "form": "STEADY",
    "tags": [
      "Left-Arm Pace",
      "Released KKR"
    ],
    "stats": {
      "ipl": {
        "matches": 100,
        "runs": 450,
        "avg": 11.5,
        "sr": 122.0,
        "wkts": 123,
        "econ": 8.25,
        "season2026": "13 wkts @ 8.72 Econ"
      },
      "intl": {
        "matches": 74,
        "runs": 162,
        "avg": 12.5,
        "sr": 116.0,
        "wkts": 97,
        "econ": 7.54
      },
      "domestic": {
        "league": "BBL",
        "matches": 119,
        "runs": 368,
        "avg": 14.2,
        "sr": 124.0,
        "wkts": 160,
        "econ": 7.4
      }
    }
  },
  {
    "id": 207,
    "name": "Fazalhaq Farooqi",
    "country": "Afghanistan",
    "overseas": true,
    "role": "BOWL",
    "set": 6,
    "basePrice": 150,
    "ovr": 85,
    "retainedBy": null,
    "style": "LAFM",
    "form": "HOT",
    "tags": [
      "New Ball Swing",
      "T20I Star"
    ],
    "stats": {
      "ipl": {
        "matches": 104,
        "runs": 260,
        "avg": 13.5,
        "sr": 116.0,
        "wkts": 130,
        "econ": 8.2,
        "season2026": "18 wkts (T20I 2026)"
      },
      "intl": {
        "matches": 67,
        "runs": 147,
        "avg": 12.5,
        "sr": 106.0,
        "wkts": 89,
        "econ": 7.49
      },
      "domestic": {
        "league": "Shpageeza / ILT20",
        "matches": 137,
        "runs": 424,
        "avg": 14.2,
        "sr": 126.0,
        "wkts": 186,
        "econ": 7.36
      }
    }
  },
  {
    "id": 208,
    "name": "Naveen-ul-Haq",
    "country": "Afghanistan",
    "overseas": true,
    "role": "BOWL",
    "set": 6,
    "basePrice": 150,
    "ovr": 85,
    "retainedBy": null,
    "style": "RAFM",
    "form": "STEADY",
    "tags": [
      "Slower Balls",
      "Death"
    ],
    "stats": {
      "ipl": {
        "matches": 91,
        "runs": 318,
        "avg": 10.5,
        "sr": 109.0,
        "wkts": 113,
        "econ": 7.99,
        "season2026": "16 wkts (Global T20)"
      },
      "intl": {
        "matches": 64,
        "runs": 140,
        "avg": 9.5,
        "sr": 103.0,
        "wkts": 85,
        "econ": 7.49
      },
      "domestic": {
        "league": "Shpageeza / ILT20",
        "matches": 109,
        "runs": 337,
        "avg": 11.2,
        "sr": 111.0,
        "wkts": 148,
        "econ": 7.36
      }
    }
  },
  {
    "id": 209,
    "name": "Alzarri Joseph",
    "country": "West Indies",
    "overseas": true,
    "role": "BOWL",
    "set": 6,
    "basePrice": 150,
    "ovr": 84,
    "retainedBy": null,
    "style": "RAF",
    "form": "STEADY",
    "tags": [
      "Express Pace",
      "Bounce"
    ],
    "stats": {
      "ipl": {
        "matches": 86,
        "runs": 301,
        "avg": 10.5,
        "sr": 133.0,
        "wkts": 106,
        "econ": 7.97,
        "season2026": "15 wkts (T20I 2026)"
      },
      "intl": {
        "matches": 65,
        "runs": 143,
        "avg": 8.5,
        "sr": 107.0,
        "wkts": 85,
        "econ": 7.54
      },
      "domestic": {
        "league": "CPL",
        "matches": 130,
        "runs": 403,
        "avg": 10.2,
        "sr": 111.0,
        "wkts": 175,
        "econ": 7.4
      }
    }
  },
  {
    "id": 210,
    "name": "Shamar Joseph",
    "country": "West Indies",
    "overseas": true,
    "role": "BOWL",
    "set": 6,
    "basePrice": 100,
    "ovr": 83,
    "retainedBy": null,
    "style": "RAF",
    "form": "RISING",
    "tags": [
      "Raw Pace",
      "Skiddy"
    ],
    "stats": {
      "ipl": {
        "matches": 106,
        "runs": 371,
        "avg": 10.5,
        "sr": 129.0,
        "wkts": 129,
        "econ": 8.3,
        "season2026": "14 wkts (CPL 2026)"
      },
      "intl": {
        "matches": 66,
        "runs": 145,
        "avg": 12.5,
        "sr": 111.0,
        "wkts": 86,
        "econ": 7.58
      },
      "domestic": {
        "league": "CPL",
        "matches": 115,
        "runs": 356,
        "avg": 14.2,
        "sr": 111.0,
        "wkts": 153,
        "econ": 7.44
      }
    }
  },
  {
    "id": 211,
    "name": "Matt Henry",
    "country": "New Zealand",
    "overseas": true,
    "role": "BOWL",
    "set": 6,
    "basePrice": 150,
    "ovr": 86,
    "retainedBy": null,
    "style": "RAFM",
    "form": "HOT",
    "tags": [
      "Powerplay",
      "Seam Movement"
    ],
    "stats": {
      "ipl": {
        "matches": 94,
        "runs": 329,
        "avg": 10.5,
        "sr": 133.0,
        "wkts": 118,
        "econ": 7.87,
        "season2026": "19 wkts (T20I 2026)"
      },
      "intl": {
        "matches": 70,
        "runs": 154,
        "avg": 8.5,
        "sr": 107.0,
        "wkts": 94,
        "econ": 7.45
      },
      "domestic": {
        "league": "Super Smash",
        "matches": 137,
        "runs": 424,
        "avg": 10.2,
        "sr": 111.0,
        "wkts": 188,
        "econ": 7.31
      }
    }
  },
  {
    "id": 212,
    "name": "Will O'Rourke",
    "country": "New Zealand",
    "overseas": true,
    "role": "BOWL",
    "set": 6,
    "basePrice": 100,
    "ovr": 84,
    "retainedBy": null,
    "style": "RAF",
    "form": "RISING",
    "tags": [
      "Tall Bounce",
      "Express"
    ],
    "stats": {
      "ipl": {
        "matches": 97,
        "runs": 242,
        "avg": 9.5,
        "sr": 116.0,
        "wkts": 119,
        "econ": 8.04,
        "season2026": "15 wkts (T20I 2026)"
      },
      "intl": {
        "matches": 76,
        "runs": 167,
        "avg": 9.5,
        "sr": 118.0,
        "wkts": 100,
        "econ": 7.54
      },
      "domestic": {
        "league": "Super Smash",
        "matches": 106,
        "runs": 328,
        "avg": 11.2,
        "sr": 122.0,
        "wkts": 142,
        "econ": 7.4
      }
    }
  },
  {
    "id": 213,
    "name": "Jacob Duffy",
    "country": "New Zealand",
    "overseas": true,
    "role": "BOWL",
    "set": 6,
    "basePrice": 100,
    "ovr": 83,
    "retainedBy": null,
    "style": "RAFM",
    "form": "HOT",
    "tags": [
      "New Ball",
      "T20I Star"
    ],
    "stats": {
      "ipl": {
        "matches": 92,
        "runs": 230,
        "avg": 9.5,
        "sr": 112.0,
        "wkts": 112,
        "econ": 8.02,
        "season2026": "17 wkts (T20I 2026)"
      },
      "intl": {
        "matches": 57,
        "runs": 125,
        "avg": 8.5,
        "sr": 102.0,
        "wkts": 74,
        "econ": 7.58
      },
      "domestic": {
        "league": "Super Smash",
        "matches": 126,
        "runs": 390,
        "avg": 10.2,
        "sr": 122.0,
        "wkts": 167,
        "econ": 7.44
      }
    }
  },
  {
    "id": 214,
    "name": "Ben Dwarshuis",
    "country": "Australia",
    "overseas": true,
    "role": "BOWL",
    "set": 6,
    "basePrice": 100,
    "ovr": 83,
    "retainedBy": null,
    "style": "LAFM",
    "form": "HOT",
    "tags": [
      "BBL Wicket Taker",
      "Death"
    ],
    "stats": {
      "ipl": {
        "matches": 104,
        "runs": 364,
        "avg": 10.5,
        "sr": 121.0,
        "wkts": 126,
        "econ": 8.16,
        "season2026": "19 wkts (BBL 2026)"
      },
      "intl": {
        "matches": 74,
        "runs": 162,
        "avg": 10.5,
        "sr": 119.0,
        "wkts": 96,
        "econ": 7.58
      },
      "domestic": {
        "league": "BBL",
        "matches": 128,
        "runs": 396,
        "avg": 12.2,
        "sr": 111.0,
        "wkts": 170,
        "econ": 7.44
      }
    }
  },
  {
    "id": 215,
    "name": "Riley Meredith",
    "country": "Australia",
    "overseas": true,
    "role": "BOWL",
    "set": 6,
    "basePrice": 100,
    "ovr": 82,
    "retainedBy": null,
    "style": "RAF",
    "form": "STEADY",
    "tags": [
      "150 KPH",
      "BBL Regular"
    ],
    "stats": {
      "ipl": {
        "matches": 25,
        "runs": 87,
        "avg": 12.5,
        "sr": 129.0,
        "wkts": 30,
        "econ": 8.14,
        "season2026": "15 wkts (BBL 2026)"
      },
      "intl": {
        "matches": 56,
        "runs": 123,
        "avg": 9.5,
        "sr": 103.0,
        "wkts": 72,
        "econ": 7.63
      },
      "domestic": {
        "league": "BBL",
        "matches": 119,
        "runs": 368,
        "avg": 11.2,
        "sr": 131.0,
        "wkts": 156,
        "econ": 7.48
      }
    }
  },
  {
    "id": 216,
    "name": "Jason Behrendorff",
    "country": "Australia",
    "overseas": true,
    "role": "BOWL",
    "set": 6,
    "basePrice": 100,
    "ovr": 83,
    "retainedBy": null,
    "style": "LAFM",
    "form": "STEADY",
    "tags": [
      "Powerplay Swing",
      "Economical"
    ],
    "stats": {
      "ipl": {
        "matches": 103,
        "runs": 566,
        "avg": 14.5,
        "sr": 123.0,
        "wkts": 125,
        "econ": 8.09,
        "season2026": "16 wkts (BBL 2026)"
      },
      "intl": {
        "matches": 68,
        "runs": 149,
        "avg": 9.5,
        "sr": 113.0,
        "wkts": 88,
        "econ": 7.58
      },
      "domestic": {
        "league": "BBL",
        "matches": 102,
        "runs": 316,
        "avg": 11.2,
        "sr": 133.0,
        "wkts": 135,
        "econ": 7.44
      }
    }
  },
  {
    "id": 217,
    "name": "Reece Topley",
    "country": "England",
    "overseas": true,
    "role": "BOWL",
    "set": 6,
    "basePrice": 100,
    "ovr": 82,
    "retainedBy": null,
    "style": "LAFM",
    "form": "STEADY",
    "tags": [
      "Tall Left-Arm",
      "Bounce"
    ],
    "stats": {
      "ipl": {
        "matches": 15,
        "runs": 82,
        "avg": 14.5,
        "sr": 119.0,
        "wkts": 18,
        "econ": 8.07,
        "season2026": "13 wkts (T20 2026)"
      },
      "intl": {
        "matches": 70,
        "runs": 154,
        "avg": 8.5,
        "sr": 117.0,
        "wkts": 90,
        "econ": 7.63
      },
      "domestic": {
        "league": "The Hundred / Blast",
        "matches": 123,
        "runs": 381,
        "avg": 10.2,
        "sr": 133.0,
        "wkts": 161,
        "econ": 7.48
      }
    }
  },
  {
    "id": 218,
    "name": "Luke Wood",
    "country": "England",
    "overseas": true,
    "role": "BOWL",
    "set": 6,
    "basePrice": 75,
    "ovr": 81,
    "retainedBy": null,
    "style": "LAFM",
    "form": "STEADY",
    "tags": [
      "Released GT",
      "Swing"
    ],
    "stats": {
      "ipl": {
        "matches": 23,
        "runs": 126,
        "avg": 10.5,
        "sr": 127.0,
        "wkts": 27,
        "econ": 8.4,
        "season2026": "12 wkts (T20 2026)"
      },
      "intl": {
        "matches": 27,
        "runs": 59,
        "avg": 12.5,
        "sr": 121.0,
        "wkts": 34,
        "econ": 7.68
      },
      "domestic": {
        "league": "The Hundred / Blast",
        "matches": 114,
        "runs": 353,
        "avg": 14.2,
        "sr": 129.0,
        "wkts": 148,
        "econ": 7.52
      }
    }
  },
  {
    "id": 219,
    "name": "Mustafizur Rahman",
    "country": "Bangladesh",
    "overseas": true,
    "role": "BOWL",
    "set": 6,
    "basePrice": 150,
    "ovr": 85,
    "retainedBy": null,
    "style": "LAFM",
    "form": "STEADY",
    "tags": [
      "Cutters",
      "Death Specialist"
    ],
    "stats": {
      "ipl": {
        "matches": 98,
        "runs": 245,
        "avg": 11.5,
        "sr": 116.0,
        "wkts": 122,
        "econ": 8.13,
        "season2026": "17 wkts (T20I 2026)"
      },
      "intl": {
        "matches": 71,
        "runs": 156,
        "avg": 11.5,
        "sr": 110.0,
        "wkts": 94,
        "econ": 7.49
      },
      "domestic": {
        "league": "Global T20",
        "matches": 116,
        "runs": 359,
        "avg": 13.2,
        "sr": 118.0,
        "wkts": 158,
        "econ": 7.36
      }
    }
  },
  {
    "id": 220,
    "name": "Taskin Ahmed",
    "country": "Bangladesh",
    "overseas": true,
    "role": "BOWL",
    "set": 6,
    "basePrice": 100,
    "ovr": 83,
    "retainedBy": null,
    "style": "RAF",
    "form": "STEADY",
    "tags": [
      "Hit The Deck",
      "New Ball"
    ],
    "stats": {
      "ipl": {
        "matches": 101,
        "runs": 555,
        "avg": 10.5,
        "sr": 127.0,
        "wkts": 123,
        "econ": 8.3,
        "season2026": "16 wkts (T20I 2026)"
      },
      "intl": {
        "matches": 76,
        "runs": 167,
        "avg": 12.5,
        "sr": 121.0,
        "wkts": 99,
        "econ": 7.58
      },
      "domestic": {
        "league": "Global T20",
        "matches": 120,
        "runs": 372,
        "avg": 14.2,
        "sr": 129.0,
        "wkts": 159,
        "econ": 7.44
      }
    }
  },
  {
    "id": 221,
    "name": "Dushmantha Chameera",
    "country": "Sri Lanka",
    "overseas": true,
    "role": "BOWL",
    "set": 6,
    "basePrice": 100,
    "ovr": 82,
    "retainedBy": null,
    "style": "RAF",
    "form": "STEADY",
    "tags": [
      "Express Pace",
      "Skiddy"
    ],
    "stats": {
      "ipl": {
        "matches": 19,
        "runs": 104,
        "avg": 10.5,
        "sr": 123.0,
        "wkts": 22,
        "econ": 8.28,
        "season2026": "13 wkts (T20 2026)"
      },
      "intl": {
        "matches": 58,
        "runs": 127,
        "avg": 11.5,
        "sr": 105.0,
        "wkts": 74,
        "econ": 7.63
      },
      "domestic": {
        "league": "LPL",
        "matches": 106,
        "runs": 328,
        "avg": 13.2,
        "sr": 129.0,
        "wkts": 139,
        "econ": 7.48
      }
    }
  },
  {
    "id": 222,
    "name": "Akash Deep",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 6,
    "basePrice": 100,
    "ovr": 84,
    "retainedBy": null,
    "style": "RAF",
    "form": "HOT",
    "tags": [
      "Seam Movement",
      "Test/T20"
    ],
    "stats": {
      "ipl": {
        "matches": 92,
        "runs": 414,
        "avg": 9.5,
        "sr": 114.0,
        "wkts": 113,
        "econ": 8.04,
        "season2026": "14 wkts @ 8.35 Econ"
      },
      "intl": {
        "matches": 66,
        "runs": 145,
        "avg": 9.5,
        "sr": 108.0,
        "wkts": 86,
        "econ": 7.54
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 111,
        "runs": 344,
        "avg": 11.2,
        "sr": 116.0,
        "wkts": 149,
        "econ": 7.4
      }
    }
  },
  {
    "id": 223,
    "name": "Yash Thakur",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 6,
    "basePrice": 75,
    "ovr": 82,
    "retainedBy": "PBKS",
    "style": "RAFM",
    "form": "STEADY",
    "tags": [
      "Death Overs",
      "Vidarbha"
    ],
    "stats": {
      "ipl": {
        "matches": 21,
        "runs": 73,
        "avg": 14.5,
        "sr": 125.0,
        "wkts": 25,
        "econ": 8.21,
        "season2026": "13 wkts @ 8.70 Econ"
      },
      "intl": {
        "matches": 72,
        "runs": 158,
        "avg": 10.5,
        "sr": 119.0,
        "wkts": 92,
        "econ": 7.63
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 115,
        "runs": 356,
        "avg": 12.2,
        "sr": 127.0,
        "wkts": 151,
        "econ": 7.48
      }
    }
  },
  {
    "id": 224,
    "name": "Vyshak Vijaykumar",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 6,
    "basePrice": 75,
    "ovr": 82,
    "retainedBy": "PBKS",
    "style": "RAM",
    "form": "STEADY",
    "tags": [
      "Knuckle Ball",
      "Death"
    ],
    "stats": {
      "ipl": {
        "matches": 30,
        "runs": 135,
        "avg": 9.5,
        "sr": 134.0,
        "wkts": 36,
        "econ": 8.35,
        "season2026": "13 wkts @ 8.55 Econ"
      },
      "intl": {
        "matches": 69,
        "runs": 151,
        "avg": 12.5,
        "sr": 116.0,
        "wkts": 88,
        "econ": 7.63
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 117,
        "runs": 362,
        "avg": 14.2,
        "sr": 116.0,
        "wkts": 153,
        "econ": 7.48
      }
    }
  },
  {
    "id": 225,
    "name": "Rasikh Dar",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 6,
    "basePrice": 100,
    "ovr": 84,
    "retainedBy": "RCB",
    "style": "RAFM",
    "form": "HOT",
    "tags": [
      "Death Overs",
      "Slower Balls"
    ],
    "stats": {
      "ipl": {
        "matches": 103,
        "runs": 360,
        "avg": 14.5,
        "sr": 125.0,
        "wkts": 127,
        "econ": 8.11,
        "season2026": "15 wkts @ 8.42 Econ"
      },
      "intl": {
        "matches": 77,
        "runs": 169,
        "avg": 10.5,
        "sr": 119.0,
        "wkts": 101,
        "econ": 7.54
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 122,
        "runs": 378,
        "avg": 12.2,
        "sr": 127.0,
        "wkts": 164,
        "econ": 7.4
      }
    }
  },
  {
    "id": 226,
    "name": "Jaydev Unadkat",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 6,
    "basePrice": 100,
    "ovr": 82,
    "retainedBy": "SRH",
    "style": "LAFM",
    "form": "STEADY",
    "tags": [
      "Cutters",
      "Veteran"
    ],
    "stats": {
      "ipl": {
        "matches": 4,
        "runs": 10,
        "avg": 13.5,
        "sr": 108.0,
        "wkts": 4,
        "econ": 8.28,
        "season2026": "13 wkts @ 8.60 Econ"
      },
      "intl": {
        "matches": 63,
        "runs": 138,
        "avg": 11.5,
        "sr": 110.0,
        "wkts": 81,
        "econ": 7.63
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 126,
        "runs": 390,
        "avg": 13.2,
        "sr": 114.0,
        "wkts": 165,
        "econ": 7.48
      }
    }
  },
  {
    "id": 227,
    "name": "Ishant Sharma",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 6,
    "basePrice": 75,
    "ovr": 80,
    "retainedBy": null,
    "style": "RAFM",
    "form": "STEADY",
    "tags": [
      "Released GT",
      "Knuckle Ball"
    ],
    "stats": {
      "ipl": {
        "matches": 15,
        "runs": 82,
        "avg": 12.5,
        "sr": 119.0,
        "wkts": 17,
        "econ": 8.46,
        "season2026": "11 wkts @ 8.75 Econ"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 95,
        "runs": 294,
        "avg": 14.2,
        "sr": 125.0,
        "wkts": 122,
        "econ": 7.57
      }
    }
  },
  {
    "id": 228,
    "name": "Umran Malik",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 6,
    "basePrice": 75,
    "ovr": 81,
    "retainedBy": null,
    "style": "RAF",
    "form": "STEADY",
    "tags": [
      "150+ KPH",
      "Raw Pace"
    ],
    "stats": {
      "ipl": {
        "matches": 9,
        "runs": 31,
        "avg": 14.5,
        "sr": 113.0,
        "wkts": 10,
        "econ": 8.4,
        "season2026": "10 wkts @ 9.10 Econ"
      },
      "intl": {
        "matches": 25,
        "runs": 55,
        "avg": 12.5,
        "sr": 111.0,
        "wkts": 31,
        "econ": 7.68
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 114,
        "runs": 353,
        "avg": 14.2,
        "sr": 127.0,
        "wkts": 148,
        "econ": 7.52
      }
    }
  },
  {
    "id": 229,
    "name": "Mukesh Choudhary",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 6,
    "basePrice": 50,
    "ovr": 81,
    "retainedBy": "CSK",
    "style": "LAFM",
    "form": "STEADY",
    "tags": [
      "Powerplay Swing",
      "Left-Arm"
    ],
    "stats": {
      "ipl": {
        "matches": 30,
        "runs": 135,
        "avg": 11.5,
        "sr": 134.0,
        "wkts": 35,
        "econ": 8.2,
        "season2026": "12 wkts @ 8.48 Econ"
      },
      "intl": {
        "matches": 10,
        "runs": 22,
        "avg": 9.5,
        "sr": 108.0,
        "wkts": 12,
        "econ": 7.68
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 121,
        "runs": 375,
        "avg": 11.2,
        "sr": 112.0,
        "wkts": 157,
        "econ": 7.52
      }
    }
  },
  {
    "id": 230,
    "name": "Kartik Tyagi",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 6,
    "basePrice": 50,
    "ovr": 80,
    "retainedBy": "KKR",
    "style": "RAF",
    "form": "STEADY",
    "tags": [
      "145 KPH",
      "Yorkers"
    ],
    "stats": {
      "ipl": {
        "matches": 26,
        "runs": 117,
        "avg": 11.5,
        "sr": 130.0,
        "wkts": 30,
        "econ": 8.18,
        "season2026": "11 wkts @ 8.85 Econ"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 106,
        "runs": 328,
        "avg": 10.2,
        "sr": 112.0,
        "wkts": 136,
        "econ": 7.57
      }
    }
  },
  {
    "id": 231,
    "name": "Akash Madhwal",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 6,
    "basePrice": 75,
    "ovr": 81,
    "retainedBy": null,
    "style": "RAFM",
    "form": "STEADY",
    "tags": [
      "Death Yorkers",
      "Uttarakhand"
    ],
    "stats": {
      "ipl": {
        "matches": 4,
        "runs": 10,
        "avg": 9.5,
        "sr": 108.0,
        "wkts": 4,
        "econ": 8.12,
        "season2026": "12 wkts @ 8.65 Econ"
      },
      "intl": {
        "matches": 8,
        "runs": 17,
        "avg": 8.5,
        "sr": 102.0,
        "wkts": 10,
        "econ": 7.68
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 95,
        "runs": 294,
        "avg": 10.2,
        "sr": 110.0,
        "wkts": 123,
        "econ": 7.52
      }
    }
  },
  {
    "id": 232,
    "name": "Chetan Sakariya",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 6,
    "basePrice": 50,
    "ovr": 80,
    "retainedBy": null,
    "style": "LAFM",
    "form": "STEADY",
    "tags": [
      "Slower Ball",
      "Left-Arm"
    ],
    "stats": {
      "ipl": {
        "matches": 28,
        "runs": 70,
        "avg": 9.5,
        "sr": 132.0,
        "wkts": 32,
        "econ": 8.46,
        "season2026": "11 wkts @ 8.50 Econ"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 115,
        "runs": 356,
        "avg": 14.2,
        "sr": 110.0,
        "wkts": 147,
        "econ": 7.57
      }
    }
  },
  {
    "id": 233,
    "name": "Gurjapneet Singh",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 6,
    "basePrice": 50,
    "ovr": 81,
    "retainedBy": "CSK",
    "style": "LAFM",
    "form": "RISING",
    "tags": [
      "Tall Left-Arm",
      "TNPL Star"
    ],
    "stats": {
      "ipl": {
        "matches": 22,
        "runs": 99,
        "avg": 11.5,
        "sr": 126.0,
        "wkts": 26,
        "econ": 8.4,
        "season2026": "13 wkts @ 8.25 Econ"
      },
      "intl": {
        "matches": 10,
        "runs": 22,
        "avg": 12.5,
        "sr": 116.0,
        "wkts": 12,
        "econ": 7.68
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 99,
        "runs": 306,
        "avg": 14.2,
        "sr": 112.0,
        "wkts": 128,
        "econ": 7.52
      }
    }
  },
  {
    "id": 234,
    "name": "Varun Chakaravarthy",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 7,
    "basePrice": 200,
    "ovr": 94,
    "retainedBy": "KKR",
    "style": "RALB / Mystery",
    "form": "HOT",
    "tags": [
      "No. 1 T20I Spinner",
      "Middle Overs"
    ],
    "stats": {
      "ipl": {
        "matches": 130,
        "runs": 325,
        "avg": 11.5,
        "sr": 132.0,
        "wkts": 180,
        "econ": 7.45,
        "season2026": "24 wkts @ 7.12 Econ"
      },
      "intl": {
        "matches": 87,
        "runs": 191,
        "avg": 8.5,
        "sr": 102.0,
        "wkts": 126,
        "econ": 7.09
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 149,
        "runs": 461,
        "avg": 10.2,
        "sr": 118.0,
        "wkts": 223,
        "econ": 6.98
      }
    }
  },
  {
    "id": 235,
    "name": "Kuldeep Yadav",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 7,
    "basePrice": 200,
    "ovr": 93,
    "retainedBy": "LSG",
    "style": "LALC",
    "form": "HOT",
    "tags": [
      "Traded to LSG",
      "Wicket Taker"
    ],
    "stats": {
      "ipl": {
        "matches": 125,
        "runs": 312,
        "avg": 13.5,
        "sr": 112.0,
        "wkts": 171,
        "econ": 7.79,
        "season2026": "22 wkts @ 7.45 Econ"
      },
      "intl": {
        "matches": 88,
        "runs": 193,
        "avg": 12.5,
        "sr": 106.0,
        "wkts": 127,
        "econ": 7.13
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 140,
        "runs": 434,
        "avg": 14.2,
        "sr": 114.0,
        "wkts": 208,
        "econ": 7.02
      }
    }
  },
  {
    "id": 236,
    "name": "Yuzvendra Chahal",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 7,
    "basePrice": 200,
    "ovr": 91,
    "retainedBy": "PBKS",
    "style": "RALB",
    "form": "HOT",
    "tags": [
      "IPL All-Time Top Wkts",
      "Flight"
    ],
    "stats": {
      "ipl": {
        "matches": 128,
        "runs": 704,
        "avg": 12.5,
        "sr": 123.0,
        "wkts": 171,
        "econ": 7.61,
        "season2026": "21 wkts @ 8.18 Econ"
      },
      "intl": {
        "matches": 94,
        "runs": 206,
        "avg": 8.5,
        "sr": 117.0,
        "wkts": 133,
        "econ": 7.22
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 144,
        "runs": 446,
        "avg": 10.2,
        "sr": 125.0,
        "wkts": 209,
        "econ": 7.1
      }
    }
  },
  {
    "id": 237,
    "name": "Noor Ahmad",
    "country": "Afghanistan",
    "overseas": true,
    "role": "BOWL",
    "set": 7,
    "basePrice": 200,
    "ovr": 92,
    "retainedBy": "CSK",
    "style": "LALC",
    "form": "HOT",
    "tags": [
      "Wrist Spin",
      "Chepauk Weapon"
    ],
    "stats": {
      "ipl": {
        "matches": 132,
        "runs": 462,
        "avg": 14.5,
        "sr": 117.0,
        "wkts": 178,
        "econ": 7.56,
        "season2026": "23 wkts @ 7.35 Econ"
      },
      "intl": {
        "matches": 86,
        "runs": 189,
        "avg": 8.5,
        "sr": 107.0,
        "wkts": 122,
        "econ": 7.18
      },
      "domestic": {
        "league": "Shpageeza / ILT20",
        "matches": 162,
        "runs": 502,
        "avg": 10.2,
        "sr": 127.0,
        "wkts": 238,
        "econ": 7.06
      }
    }
  },
  {
    "id": 238,
    "name": "Ravi Bishnoi",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 7,
    "basePrice": 200,
    "ovr": 90,
    "retainedBy": "RR",
    "style": "RALB",
    "form": "HOT",
    "tags": [
      "Googly Specialist",
      "7.2 Cr Buy"
    ],
    "stats": {
      "ipl": {
        "matches": 110,
        "runs": 275,
        "avg": 13.5,
        "sr": 128.0,
        "wkts": 145,
        "econ": 7.73,
        "season2026": "20 wkts @ 7.82 Econ"
      },
      "intl": {
        "matches": 92,
        "runs": 202,
        "avg": 9.5,
        "sr": 118.0,
        "wkts": 128,
        "econ": 7.27
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 131,
        "runs": 406,
        "avg": 11.2,
        "sr": 114.0,
        "wkts": 188,
        "econ": 7.15
      }
    }
  },
  {
    "id": 239,
    "name": "R Sai Kishore",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 7,
    "basePrice": 150,
    "ovr": 88,
    "retainedBy": "GT",
    "style": "SLA",
    "form": "HOT",
    "tags": [
      "Tall Left-Arm",
      "Economical"
    ],
    "stats": {
      "ipl": {
        "matches": 113,
        "runs": 621,
        "avg": 12.5,
        "sr": 111.0,
        "wkts": 146,
        "econ": 7.9,
        "season2026": "18 wkts @ 7.48 Econ"
      },
      "intl": {
        "matches": 78,
        "runs": 171,
        "avg": 10.5,
        "sr": 109.0,
        "wkts": 107,
        "econ": 7.36
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 136,
        "runs": 421,
        "avg": 12.2,
        "sr": 125.0,
        "wkts": 191,
        "econ": 7.23
      }
    }
  },
  {
    "id": 240,
    "name": "Suyash Sharma",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 7,
    "basePrice": 100,
    "ovr": 86,
    "retainedBy": "RCB",
    "style": "RALB",
    "form": "HOT",
    "tags": [
      "Quick Leg-Spin",
      "Attacking"
    ],
    "stats": {
      "ipl": {
        "matches": 117,
        "runs": 526,
        "avg": 11.5,
        "sr": 122.0,
        "wkts": 148,
        "econ": 8.08,
        "season2026": "17 wkts @ 7.95 Econ"
      },
      "intl": {
        "matches": 83,
        "runs": 182,
        "avg": 11.5,
        "sr": 120.0,
        "wkts": 111,
        "econ": 7.45
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 140,
        "runs": 434,
        "avg": 13.2,
        "sr": 112.0,
        "wkts": 192,
        "econ": 7.31
      }
    }
  },
  {
    "id": 241,
    "name": "Rahul Chahar",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 7,
    "basePrice": 100,
    "ovr": 85,
    "retainedBy": "CSK",
    "style": "RALB",
    "form": "STEADY",
    "tags": [
      "Leg-Spin",
      "Middle Overs"
    ],
    "stats": {
      "ipl": {
        "matches": 112,
        "runs": 504,
        "avg": 13.5,
        "sr": 130.0,
        "wkts": 140,
        "econ": 8.06,
        "season2026": "15 wkts @ 8.12 Econ"
      },
      "intl": {
        "matches": 65,
        "runs": 143,
        "avg": 10.5,
        "sr": 104.0,
        "wkts": 86,
        "econ": 7.49
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 130,
        "runs": 403,
        "avg": 12.2,
        "sr": 132.0,
        "wkts": 177,
        "econ": 7.36
      }
    }
  },
  {
    "id": 242,
    "name": "Digvesh Rathi",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 7,
    "basePrice": 75,
    "ovr": 86,
    "retainedBy": "LSG",
    "style": "RALB",
    "form": "HOT",
    "tags": [
      "Mystery Spin",
      "DPL Breakout"
    ],
    "stats": {
      "ipl": {
        "matches": 116,
        "runs": 290,
        "avg": 9.5,
        "sr": 124.0,
        "wkts": 146,
        "econ": 8.01,
        "season2026": "18 wkts @ 7.64 Econ"
      },
      "intl": {
        "matches": 77,
        "runs": 169,
        "avg": 10.5,
        "sr": 114.0,
        "wkts": 103,
        "econ": 7.45
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 114,
        "runs": 353,
        "avg": 12.2,
        "sr": 110.0,
        "wkts": 157,
        "econ": 7.31
      }
    }
  },
  {
    "id": 243,
    "name": "Zeeshan Ansari",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 7,
    "basePrice": 75,
    "ovr": 84,
    "retainedBy": "DC",
    "style": "RALB",
    "form": "RISING",
    "tags": [
      "Traded to DC",
      "Leg-Spin"
    ],
    "stats": {
      "ipl": {
        "matches": 94,
        "runs": 517,
        "avg": 14.5,
        "sr": 135.0,
        "wkts": 116,
        "econ": 8.18,
        "season2026": "15 wkts @ 7.92 Econ"
      },
      "intl": {
        "matches": 63,
        "runs": 138,
        "avg": 11.5,
        "sr": 105.0,
        "wkts": 82,
        "econ": 7.54
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 118,
        "runs": 365,
        "avg": 13.2,
        "sr": 121.0,
        "wkts": 158,
        "econ": 7.4
      }
    }
  },
  {
    "id": 244,
    "name": "Adam Zampa",
    "country": "Australia",
    "overseas": true,
    "role": "BOWL",
    "set": 7,
    "basePrice": 200,
    "ovr": 89,
    "retainedBy": null,
    "style": "RALB",
    "form": "HOT",
    "tags": [
      "T20I Star",
      "Middle Overs"
    ],
    "stats": {
      "ipl": {
        "matches": 115,
        "runs": 402,
        "avg": 10.5,
        "sr": 109.0,
        "wkts": 150,
        "econ": 7.71,
        "season2026": "19 wkts (T20I 2026)"
      },
      "intl": {
        "matches": 78,
        "runs": 171,
        "avg": 8.5,
        "sr": 107.0,
        "wkts": 108,
        "econ": 7.31
      },
      "domestic": {
        "league": "BBL",
        "matches": 137,
        "runs": 424,
        "avg": 10.2,
        "sr": 123.0,
        "wkts": 195,
        "econ": 7.19
      }
    }
  },
  {
    "id": 245,
    "name": "Maheesh Theekshana",
    "country": "Sri Lanka",
    "overseas": true,
    "role": "BOWL",
    "set": 7,
    "basePrice": 150,
    "ovr": 87,
    "retainedBy": null,
    "style": "OB / Mystery",
    "form": "STEADY",
    "tags": [
      "Powerplay Spin",
      "Carrom Ball"
    ],
    "stats": {
      "ipl": {
        "matches": 118,
        "runs": 295,
        "avg": 9.5,
        "sr": 120.0,
        "wkts": 151,
        "econ": 7.89,
        "season2026": "16 wkts @ 7.75 Econ"
      },
      "intl": {
        "matches": 84,
        "runs": 184,
        "avg": 9.5,
        "sr": 118.0,
        "wkts": 114,
        "econ": 7.4
      },
      "domestic": {
        "league": "LPL",
        "matches": 141,
        "runs": 437,
        "avg": 11.2,
        "sr": 110.0,
        "wkts": 196,
        "econ": 7.27
      }
    }
  },
  {
    "id": 246,
    "name": "Akeal Hosein",
    "country": "West Indies",
    "overseas": true,
    "role": "BOWL",
    "set": 7,
    "basePrice": 150,
    "ovr": 87,
    "retainedBy": "CSK",
    "style": "SLA",
    "form": "HOT",
    "tags": [
      "Powerplay Arm Ball",
      "CSK Retained"
    ],
    "stats": {
      "ipl": {
        "matches": 105,
        "runs": 367,
        "avg": 12.5,
        "sr": 113.0,
        "wkts": 134,
        "econ": 8.03,
        "season2026": "17 wkts @ 7.38 Econ"
      },
      "intl": {
        "matches": 81,
        "runs": 178,
        "avg": 11.5,
        "sr": 115.0,
        "wkts": 110,
        "econ": 7.4
      },
      "domestic": {
        "league": "CPL",
        "matches": 148,
        "runs": 458,
        "avg": 13.2,
        "sr": 119.0,
        "wkts": 206,
        "econ": 7.27
      }
    }
  },
  {
    "id": 247,
    "name": "AM Ghazanfar",
    "country": "Afghanistan",
    "overseas": true,
    "role": "BOWL",
    "set": 7,
    "basePrice": 150,
    "ovr": 87,
    "retainedBy": "MI",
    "style": "OB / Mystery",
    "form": "HOT",
    "tags": [
      "Teen Mystery Spin",
      "Carrom Ball"
    ],
    "stats": {
      "ipl": {
        "matches": 117,
        "runs": 526,
        "avg": 13.5,
        "sr": 122.0,
        "wkts": 149,
        "econ": 7.82,
        "season2026": "16 wkts @ 7.42 Econ"
      },
      "intl": {
        "matches": 78,
        "runs": 171,
        "avg": 8.5,
        "sr": 112.0,
        "wkts": 106,
        "econ": 7.4
      },
      "domestic": {
        "league": "Shpageeza / ILT20",
        "matches": 115,
        "runs": 356,
        "avg": 10.2,
        "sr": 132.0,
        "wkts": 160,
        "econ": 7.27
      }
    }
  },
  {
    "id": 248,
    "name": "Mujeeb Ur Rahman",
    "country": "Afghanistan",
    "overseas": true,
    "role": "BOWL",
    "set": 7,
    "basePrice": 150,
    "ovr": 85,
    "retainedBy": null,
    "style": "OB / Mystery",
    "form": "STEADY",
    "tags": [
      "Powerplay Spin",
      "Economical"
    ],
    "stats": {
      "ipl": {
        "matches": 96,
        "runs": 336,
        "avg": 12.5,
        "sr": 133.0,
        "wkts": 120,
        "econ": 7.99,
        "season2026": "15 wkts (Global T20)"
      },
      "intl": {
        "matches": 64,
        "runs": 140,
        "avg": 9.5,
        "sr": 103.0,
        "wkts": 85,
        "econ": 7.49
      },
      "domestic": {
        "league": "Shpageeza / ILT20",
        "matches": 119,
        "runs": 368,
        "avg": 11.2,
        "sr": 119.0,
        "wkts": 162,
        "econ": 7.36
      }
    }
  },
  {
    "id": 249,
    "name": "Adil Rashid",
    "country": "England",
    "overseas": true,
    "role": "BOWL",
    "set": 7,
    "basePrice": 200,
    "ovr": 88,
    "retainedBy": null,
    "style": "RALB",
    "form": "HOT",
    "tags": [
      "Googly Master",
      "England Star"
    ],
    "stats": {
      "ipl": {
        "matches": 108,
        "runs": 378,
        "avg": 12.5,
        "sr": 109.0,
        "wkts": 139,
        "econ": 7.9,
        "season2026": "18 wkts (T20I 2026)"
      },
      "intl": {
        "matches": 88,
        "runs": 193,
        "avg": 10.5,
        "sr": 119.0,
        "wkts": 120,
        "econ": 7.36
      },
      "domestic": {
        "league": "The Hundred / Blast",
        "matches": 141,
        "runs": 437,
        "avg": 12.2,
        "sr": 119.0,
        "wkts": 198,
        "econ": 7.23
      }
    }
  },
  {
    "id": 250,
    "name": "Tabraiz Shamsi",
    "country": "South Africa",
    "overseas": true,
    "role": "BOWL",
    "set": 7,
    "basePrice": 150,
    "ovr": 85,
    "retainedBy": null,
    "style": "LALC",
    "form": "STEADY",
    "tags": [
      "Wrist Spin",
      "Wicket Taker"
    ],
    "stats": {
      "ipl": {
        "matches": 95,
        "runs": 522,
        "avg": 10.5,
        "sr": 135.0,
        "wkts": 118,
        "econ": 7.92,
        "season2026": "16 wkts (SA20 2026)"
      },
      "intl": {
        "matches": 78,
        "runs": 171,
        "avg": 8.5,
        "sr": 117.0,
        "wkts": 103,
        "econ": 7.49
      },
      "domestic": {
        "league": "SA20",
        "matches": 128,
        "runs": 396,
        "avg": 10.2,
        "sr": 117.0,
        "wkts": 174,
        "econ": 7.36
      }
    }
  },
  {
    "id": 251,
    "name": "Keshav Maharaj",
    "country": "South Africa",
    "overseas": true,
    "role": "BOWL",
    "set": 7,
    "basePrice": 150,
    "ovr": 85,
    "retainedBy": null,
    "style": "SLA",
    "form": "STEADY",
    "tags": [
      "Economical",
      "SA20 Capt"
    ],
    "stats": {
      "ipl": {
        "matches": 107,
        "runs": 267,
        "avg": 11.5,
        "sr": 116.0,
        "wkts": 133,
        "econ": 8.06,
        "season2026": "15 wkts (SA20 2026)"
      },
      "intl": {
        "matches": 75,
        "runs": 165,
        "avg": 10.5,
        "sr": 114.0,
        "wkts": 99,
        "econ": 7.49
      },
      "domestic": {
        "league": "SA20",
        "matches": 130,
        "runs": 403,
        "avg": 12.2,
        "sr": 130.0,
        "wkts": 177,
        "econ": 7.36
      }
    }
  },
  {
    "id": 252,
    "name": "Gudakesh Motie",
    "country": "West Indies",
    "overseas": true,
    "role": "BOWL",
    "set": 7,
    "basePrice": 100,
    "ovr": 85,
    "retainedBy": null,
    "style": "SLA",
    "form": "HOT",
    "tags": [
      "CPL Star",
      "Lower Order"
    ],
    "stats": {
      "ipl": {
        "matches": 94,
        "runs": 329,
        "avg": 14.5,
        "sr": 109.0,
        "wkts": 117,
        "econ": 8.2,
        "season2026": "17 wkts (CPL 2026)"
      },
      "intl": {
        "matches": 72,
        "runs": 158,
        "avg": 12.5,
        "sr": 111.0,
        "wkts": 95,
        "econ": 7.49
      },
      "domestic": {
        "league": "CPL",
        "matches": 137,
        "runs": 424,
        "avg": 14.2,
        "sr": 115.0,
        "wkts": 186,
        "econ": 7.36
      }
    }
  },
  {
    "id": 253,
    "name": "Ish Sodhi",
    "country": "New Zealand",
    "overseas": true,
    "role": "BOWL",
    "set": 7,
    "basePrice": 100,
    "ovr": 83,
    "retainedBy": null,
    "style": "RALB",
    "form": "STEADY",
    "tags": [
      "Tall Leggie",
      "T20I Regular"
    ],
    "stats": {
      "ipl": {
        "matches": 97,
        "runs": 242,
        "avg": 13.5,
        "sr": 120.0,
        "wkts": 118,
        "econ": 8.02,
        "season2026": "14 wkts (T20I 2026)"
      },
      "intl": {
        "matches": 57,
        "runs": 125,
        "avg": 8.5,
        "sr": 102.0,
        "wkts": 74,
        "econ": 7.58
      },
      "domestic": {
        "league": "Super Smash",
        "matches": 106,
        "runs": 328,
        "avg": 10.2,
        "sr": 126.0,
        "wkts": 141,
        "econ": 7.44
      }
    }
  },
  {
    "id": 254,
    "name": "Tanveer Sangha",
    "country": "Australia",
    "overseas": true,
    "role": "BOWL",
    "set": 7,
    "basePrice": 100,
    "ovr": 82,
    "retainedBy": null,
    "style": "RALB",
    "form": "RISING",
    "tags": [
      "BBL Leggie",
      "Flight"
    ],
    "stats": {
      "ipl": {
        "matches": 12,
        "runs": 30,
        "avg": 13.5,
        "sr": 116.0,
        "wkts": 14,
        "econ": 8.35,
        "season2026": "15 wkts (BBL 2026)"
      },
      "intl": {
        "matches": 59,
        "runs": 129,
        "avg": 12.5,
        "sr": 106.0,
        "wkts": 76,
        "econ": 7.63
      },
      "domestic": {
        "league": "BBL",
        "matches": 127,
        "runs": 393,
        "avg": 14.2,
        "sr": 126.0,
        "wkts": 167,
        "econ": 7.48
      }
    }
  },
  {
    "id": 255,
    "name": "Todd Murphy",
    "country": "Australia",
    "overseas": true,
    "role": "BOWL",
    "set": 7,
    "basePrice": 75,
    "ovr": 81,
    "retainedBy": null,
    "style": "OB",
    "form": "STEADY",
    "tags": [
      "Off-Spin",
      "Control"
    ],
    "stats": {
      "ipl": {
        "matches": 8,
        "runs": 20,
        "avg": 13.5,
        "sr": 112.0,
        "wkts": 9,
        "econ": 8.34,
        "season2026": "12 wkts (BBL 2026)"
      },
      "intl": {
        "matches": 24,
        "runs": 52,
        "avg": 11.5,
        "sr": 110.0,
        "wkts": 30,
        "econ": 7.68
      },
      "domestic": {
        "league": "BBL",
        "matches": 113,
        "runs": 350,
        "avg": 13.2,
        "sr": 126.0,
        "wkts": 146,
        "econ": 7.52
      }
    }
  },
  {
    "id": 256,
    "name": "Rehan Ahmed",
    "country": "England",
    "overseas": true,
    "role": "BOWL",
    "set": 7,
    "basePrice": 100,
    "ovr": 83,
    "retainedBy": null,
    "style": "RALB",
    "form": "RISING",
    "tags": [
      "Leg-Spin AR",
      "Young"
    ],
    "stats": {
      "ipl": {
        "matches": 83,
        "runs": 456,
        "avg": 12.5,
        "sr": 131.0,
        "wkts": 101,
        "econ": 8.09,
        "season2026": "14 wkts (Hundred 2026)"
      },
      "intl": {
        "matches": 68,
        "runs": 149,
        "avg": 9.5,
        "sr": 113.0,
        "wkts": 88,
        "econ": 7.58
      },
      "domestic": {
        "league": "The Hundred / Blast",
        "matches": 117,
        "runs": 362,
        "avg": 11.2,
        "sr": 113.0,
        "wkts": 155,
        "econ": 7.44
      }
    }
  },
  {
    "id": 257,
    "name": "Rishad Hossain",
    "country": "Bangladesh",
    "overseas": true,
    "role": "BOWL",
    "set": 7,
    "basePrice": 100,
    "ovr": 84,
    "retainedBy": null,
    "style": "RALB",
    "form": "HOT",
    "tags": [
      "Leg-Spin",
      "Big Hitter"
    ],
    "stats": {
      "ipl": {
        "matches": 87,
        "runs": 304,
        "avg": 10.5,
        "sr": 109.0,
        "wkts": 107,
        "econ": 8.04,
        "season2026": "17 wkts (T20I 2026)"
      },
      "intl": {
        "matches": 61,
        "runs": 134,
        "avg": 9.5,
        "sr": 103.0,
        "wkts": 80,
        "econ": 7.54
      },
      "domestic": {
        "league": "Global T20",
        "matches": 106,
        "runs": 328,
        "avg": 11.2,
        "sr": 111.0,
        "wkts": 142,
        "econ": 7.4
      }
    }
  },
  {
    "id": 258,
    "name": "Jeffrey Vandersay",
    "country": "Sri Lanka",
    "overseas": true,
    "role": "BOWL",
    "set": 7,
    "basePrice": 75,
    "ovr": 81,
    "retainedBy": null,
    "style": "RALB",
    "form": "STEADY",
    "tags": [
      "Leg-Spin",
      "LPL"
    ],
    "stats": {
      "ipl": {
        "matches": 19,
        "runs": 104,
        "avg": 12.5,
        "sr": 123.0,
        "wkts": 22,
        "econ": 8.4,
        "season2026": "13 wkts (LPL 2026)"
      },
      "intl": {
        "matches": 11,
        "runs": 24,
        "avg": 12.5,
        "sr": 121.0,
        "wkts": 14,
        "econ": 7.68
      },
      "domestic": {
        "league": "LPL",
        "matches": 124,
        "runs": 384,
        "avg": 14.2,
        "sr": 113.0,
        "wkts": 161,
        "econ": 7.52
      }
    }
  },
  {
    "id": 259,
    "name": "Dunith Wellalage",
    "country": "Sri Lanka",
    "overseas": true,
    "role": "BOWL",
    "set": 7,
    "basePrice": 100,
    "ovr": 83,
    "retainedBy": null,
    "style": "SLA",
    "form": "RISING",
    "tags": [
      "Left-Arm Spin AR",
      "Tight"
    ],
    "stats": {
      "ipl": {
        "matches": 94,
        "runs": 423,
        "avg": 11.5,
        "sr": 114.0,
        "wkts": 114,
        "econ": 8.16,
        "season2026": "14 wkts (LPL 2026)"
      },
      "intl": {
        "matches": 59,
        "runs": 129,
        "avg": 10.5,
        "sr": 104.0,
        "wkts": 76,
        "econ": 7.58
      },
      "domestic": {
        "league": "LPL",
        "matches": 128,
        "runs": 396,
        "avg": 12.2,
        "sr": 124.0,
        "wkts": 170,
        "econ": 7.44
      }
    }
  },
  {
    "id": 260,
    "name": "Mayank Markande",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 7,
    "basePrice": 75,
    "ovr": 82,
    "retainedBy": "MI",
    "style": "RALB",
    "form": "STEADY",
    "tags": [
      "Leg-Spin",
      "Punjab"
    ],
    "stats": {
      "ipl": {
        "matches": 6,
        "runs": 27,
        "avg": 11.5,
        "sr": 110.0,
        "wkts": 7,
        "econ": 8.14,
        "season2026": "13 wkts @ 8.25 Econ"
      },
      "intl": {
        "matches": 61,
        "runs": 134,
        "avg": 9.5,
        "sr": 108.0,
        "wkts": 78,
        "econ": 7.63
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 114,
        "runs": 353,
        "avg": 11.2,
        "sr": 124.0,
        "wkts": 149,
        "econ": 7.48
      }
    }
  },
  {
    "id": 261,
    "name": "Shreyas Gopal",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 7,
    "basePrice": 50,
    "ovr": 81,
    "retainedBy": "CSK",
    "style": "RALB",
    "form": "STEADY",
    "tags": [
      "Googly",
      "Karnataka"
    ],
    "stats": {
      "ipl": {
        "matches": 14,
        "runs": 63,
        "avg": 13.5,
        "sr": 118.0,
        "wkts": 16,
        "econ": 8.12,
        "season2026": "12 wkts @ 8.10 Econ"
      },
      "intl": {
        "matches": 18,
        "runs": 39,
        "avg": 8.5,
        "sr": 112.0,
        "wkts": 22,
        "econ": 7.68
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 105,
        "runs": 325,
        "avg": 10.2,
        "sr": 120.0,
        "wkts": 136,
        "econ": 7.52
      }
    }
  },
  {
    "id": 262,
    "name": "Manimaran Siddharth",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 7,
    "basePrice": 50,
    "ovr": 82,
    "retainedBy": "RR",
    "style": "SLA",
    "form": "STEADY",
    "tags": [
      "Traded to RR",
      "Powerplay Spin"
    ],
    "stats": {
      "ipl": {
        "matches": 8,
        "runs": 20,
        "avg": 9.5,
        "sr": 112.0,
        "wkts": 9,
        "econ": 8.07,
        "season2026": "12 wkts @ 7.65 Econ"
      },
      "intl": {
        "matches": 55,
        "runs": 121,
        "avg": 8.5,
        "sr": 102.0,
        "wkts": 70,
        "econ": 7.63
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 123,
        "runs": 381,
        "avg": 10.2,
        "sr": 122.0,
        "wkts": 161,
        "econ": 7.48
      }
    }
  },
  {
    "id": 263,
    "name": "Manav Suthar",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 7,
    "basePrice": 50,
    "ovr": 81,
    "retainedBy": "GT",
    "style": "SLA",
    "form": "RISING",
    "tags": [
      "India A",
      "Left-Arm Spin"
    ],
    "stats": {
      "ipl": {
        "matches": 4,
        "runs": 10,
        "avg": 9.5,
        "sr": 108.0,
        "wkts": 4,
        "econ": 8.4,
        "season2026": "11 wkts @ 7.80 Econ"
      },
      "intl": {
        "matches": 20,
        "runs": 44,
        "avg": 12.5,
        "sr": 106.0,
        "wkts": 25,
        "econ": 7.68
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 109,
        "runs": 337,
        "avg": 14.2,
        "sr": 122.0,
        "wkts": 141,
        "econ": 7.52
      }
    }
  },
  {
    "id": 264,
    "name": "Harsh Dubey",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 7,
    "basePrice": 50,
    "ovr": 82,
    "retainedBy": "SRH",
    "style": "SLA",
    "form": "HOT",
    "tags": [
      "Ranji MVP",
      "Left-Arm Spin"
    ],
    "stats": {
      "ipl": {
        "matches": 10,
        "runs": 45,
        "avg": 13.5,
        "sr": 114.0,
        "wkts": 12,
        "econ": 8.35,
        "season2026": "13 wkts @ 7.72 Econ"
      },
      "intl": {
        "matches": 69,
        "runs": 151,
        "avg": 12.5,
        "sr": 116.0,
        "wkts": 88,
        "econ": 7.63
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 132,
        "runs": 409,
        "avg": 14.2,
        "sr": 120.0,
        "wkts": 173,
        "econ": 7.48
      }
    }
  },
  {
    "id": 265,
    "name": "Karn Sharma",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 7,
    "basePrice": 75,
    "ovr": 80,
    "retainedBy": null,
    "style": "RALB",
    "form": "STEADY",
    "tags": [
      "Veteran Leggie",
      "Trophy Winner"
    ],
    "stats": {
      "ipl": {
        "matches": 21,
        "runs": 73,
        "avg": 12.5,
        "sr": 125.0,
        "wkts": 24,
        "econ": 8.18,
        "season2026": "10 wkts @ 8.45 Econ"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 101,
        "runs": 313,
        "avg": 10.2,
        "sr": 131.0,
        "wkts": 129,
        "econ": 7.57
      }
    }
  },
  {
    "id": 266,
    "name": "Piyush Chawla",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 7,
    "basePrice": 75,
    "ovr": 80,
    "retainedBy": null,
    "style": "RALB",
    "form": "STEADY",
    "tags": [
      "IPL Veteran",
      "Googly"
    ],
    "stats": {
      "ipl": {
        "matches": 30,
        "runs": 135,
        "avg": 13.5,
        "sr": 134.0,
        "wkts": 35,
        "econ": 8.32,
        "season2026": "11 wkts @ 8.30 Econ"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 103,
        "runs": 319,
        "avg": 12.2,
        "sr": 120.0,
        "wkts": 132,
        "econ": 7.57
      }
    }
  },
  {
    "id": 267,
    "name": "Jayant Yadav",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 7,
    "basePrice": 50,
    "ovr": 79,
    "retainedBy": "GT",
    "style": "OB",
    "form": "STEADY",
    "tags": [
      "Off-Spin",
      "Powerplay"
    ],
    "stats": {
      "ipl": {
        "matches": 10,
        "runs": 45,
        "avg": 9.5,
        "sr": 114.0,
        "wkts": 11,
        "econ": 8.3,
        "season2026": "8 wkts @ 7.85 Econ"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 94,
        "runs": 291,
        "avg": 11.2,
        "sr": 116.0,
        "wkts": 119,
        "econ": 7.61
      }
    }
  },
  {
    "id": 268,
    "name": "Prashant Solanki",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 7,
    "basePrice": 30,
    "ovr": 79,
    "retainedBy": "KKR",
    "style": "RALB",
    "form": "RISING",
    "tags": [
      "Mumbai Leggie",
      "Flight"
    ],
    "stats": {
      "ipl": {
        "matches": 19,
        "runs": 104,
        "avg": 10.5,
        "sr": 123.0,
        "wkts": 22,
        "econ": 8.44,
        "season2026": "10 wkts @ 8.15 Econ"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 96,
        "runs": 297,
        "avg": 13.2,
        "sr": 129.0,
        "wkts": 121,
        "econ": 7.61
      }
    }
  },
  {
    "id": 269,
    "name": "Kumar Kartikeya",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 7,
    "basePrice": 50,
    "ovr": 80,
    "retainedBy": null,
    "style": "LALC",
    "form": "STEADY",
    "tags": [
      "Wrist Spin",
      "MP"
    ],
    "stats": {
      "ipl": {
        "matches": 13,
        "runs": 45,
        "avg": 12.5,
        "sr": 117.0,
        "wkts": 15,
        "econ": 8.39,
        "season2026": "11 wkts @ 8.20 Econ"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 114,
        "runs": 353,
        "avg": 13.2,
        "sr": 131.0,
        "wkts": 146,
        "econ": 7.57
      }
    }
  },
  {
    "id": 270,
    "name": "Vignesh Puthur",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 7,
    "basePrice": 50,
    "ovr": 81,
    "retainedBy": null,
    "style": "LALC",
    "form": "RISING",
    "tags": [
      "Kerala Chinaman",
      "MI Scout"
    ],
    "stats": {
      "ipl": {
        "matches": 19,
        "runs": 104,
        "avg": 10.5,
        "sr": 123.0,
        "wkts": 22,
        "econ": 8.34,
        "season2026": "12 wkts @ 8.05 Econ"
      },
      "intl": {
        "matches": 27,
        "runs": 59,
        "avg": 11.5,
        "sr": 105.0,
        "wkts": 34,
        "econ": 7.68
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 103,
        "runs": 319,
        "avg": 13.2,
        "sr": 129.0,
        "wkts": 133,
        "econ": 7.52
      }
    }
  },
  {
    "id": 271,
    "name": "Pravin Dubey",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 7,
    "basePrice": 30,
    "ovr": 78,
    "retainedBy": null,
    "style": "RALB",
    "form": "STEADY",
    "tags": [
      "Released PBKS",
      "Leggie"
    ],
    "stats": {
      "ipl": {
        "matches": 17,
        "runs": 59,
        "avg": 14.5,
        "sr": 121.0,
        "wkts": 19,
        "econ": 8.35,
        "season2026": "8 wkts @ 8.35 Econ"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 90,
        "runs": 279,
        "avg": 11.2,
        "sr": 127.0,
        "wkts": 112,
        "econ": 7.65
      }
    }
  },
  {
    "id": 272,
    "name": "Tanush Kotian",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 7,
    "basePrice": 50,
    "ovr": 81,
    "retainedBy": null,
    "style": "OB",
    "form": "HOT",
    "tags": [
      "Mumbai AR",
      "Economical"
    ],
    "stats": {
      "ipl": {
        "matches": 21,
        "runs": 73,
        "avg": 14.5,
        "sr": 125.0,
        "wkts": 24,
        "econ": 8.27,
        "season2026": "12 wkts (SMAT 2026)"
      },
      "intl": {
        "matches": 25,
        "runs": 55,
        "avg": 10.5,
        "sr": 119.0,
        "wkts": 31,
        "econ": 7.68
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 112,
        "runs": 347,
        "avg": 12.2,
        "sr": 127.0,
        "wkts": 145,
        "econ": 7.52
      }
    }
  },
  {
    "id": 273,
    "name": "Shams Mulani",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 7,
    "basePrice": 50,
    "ovr": 80,
    "retainedBy": null,
    "style": "SLA",
    "form": "STEADY",
    "tags": [
      "Mumbai Capt",
      "All-Round"
    ],
    "stats": {
      "ipl": {
        "matches": 17,
        "runs": 59,
        "avg": 14.5,
        "sr": 121.0,
        "wkts": 19,
        "econ": 8.25,
        "season2026": "13 wkts (SMAT 2026)"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 97,
        "runs": 300,
        "avg": 11.2,
        "sr": 127.0,
        "wkts": 124,
        "econ": 7.57
      }
    }
  },
  {
    "id": 274,
    "name": "Ashwani Kumar",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 8,
    "basePrice": 50,
    "ovr": 82,
    "retainedBy": "MI",
    "style": "LAFM",
    "form": "HOT",
    "tags": [
      "Left-Arm Seam",
      "MI Breakout"
    ],
    "stats": {
      "ipl": {
        "matches": 8,
        "runs": 20,
        "avg": 13.5,
        "sr": 112.0,
        "wkts": 9,
        "econ": 8.35,
        "season2026": "13 wkts @ 8.22 Econ"
      },
      "intl": {
        "matches": 59,
        "runs": 129,
        "avg": 12.5,
        "sr": 106.0,
        "wkts": 76,
        "econ": 7.63
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 102,
        "runs": 316,
        "avg": 14.2,
        "sr": 114.0,
        "wkts": 134,
        "econ": 7.48
      }
    }
  },
  {
    "id": 275,
    "name": "Auqib Dar",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 8,
    "basePrice": 50,
    "ovr": 81,
    "retainedBy": "DC",
    "style": "RAFM",
    "form": "RISING",
    "tags": [
      "J&K Pace",
      "DC Retained"
    ],
    "stats": {
      "ipl": {
        "matches": 4,
        "runs": 10,
        "avg": 13.5,
        "sr": 108.0,
        "wkts": 4,
        "econ": 8.34,
        "season2026": "11 wkts @ 8.35 Econ"
      },
      "intl": {
        "matches": 12,
        "runs": 26,
        "avg": 11.5,
        "sr": 110.0,
        "wkts": 15,
        "econ": 7.68
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 123,
        "runs": 381,
        "avg": 13.2,
        "sr": 114.0,
        "wkts": 159,
        "econ": 7.52
      }
    }
  },
  {
    "id": 276,
    "name": "Kartik Sharma",
    "country": "India",
    "overseas": false,
    "role": "WK",
    "set": 8,
    "basePrice": 50,
    "ovr": 81,
    "retainedBy": "CSK",
    "style": "RHB / WK",
    "form": "RISING",
    "tags": [
      "Rajasthan Teen",
      "Big Hitter"
    ],
    "stats": {
      "ipl": {
        "matches": 13,
        "runs": 351,
        "avg": 32.5,
        "sr": 157.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "215 runs @ 168.0 SR"
      },
      "intl": {
        "matches": 25,
        "runs": 675,
        "avg": 31.5,
        "sr": 146.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 125,
        "runs": 3687,
        "avg": 33.5,
        "sr": 147.0,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 277,
    "name": "Ramakrishna Ghosh",
    "country": "India",
    "overseas": false,
    "role": "AR",
    "set": 8,
    "basePrice": 30,
    "ovr": 79,
    "retainedBy": "CSK",
    "style": "RHB / RAM",
    "form": "RISING",
    "tags": [
      "Maharashtra",
      "Seam AR"
    ],
    "stats": {
      "ipl": {
        "matches": 24,
        "runs": 438,
        "avg": 25.6,
        "sr": 151.2,
        "wkts": 20,
        "econ": 8.3,
        "season2026": "145 runs & 7 wkts"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 94,
        "runs": 2050,
        "avg": 28.3,
        "sr": 145.6,
        "wkts": 89,
        "econ": 7.78
      }
    }
  },
  {
    "id": 278,
    "name": "Madhav Tiwari",
    "country": "India",
    "overseas": false,
    "role": "AR",
    "set": 8,
    "basePrice": 30,
    "ovr": 78,
    "retainedBy": "DC",
    "style": "RHB / RAM",
    "form": "RISING",
    "tags": [
      "MP Seam AR",
      "DC Retained"
    ],
    "stats": {
      "ipl": {
        "matches": 4,
        "runs": 71,
        "avg": 24.9,
        "sr": 146.4,
        "wkts": 3,
        "econ": 8.26,
        "season2026": "120 runs & 6 wkts"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 84,
        "runs": 1803,
        "avg": 28.0,
        "sr": 144.9,
        "wkts": 78,
        "econ": 7.81
      }
    }
  },
  {
    "id": 279,
    "name": "Tripurana Vijay",
    "country": "India",
    "overseas": false,
    "role": "AR",
    "set": 8,
    "basePrice": 30,
    "ovr": 79,
    "retainedBy": "DC",
    "style": "RHB / OB",
    "form": "RISING",
    "tags": [
      "Andhra",
      "Off-Spin AR"
    ],
    "stats": {
      "ipl": {
        "matches": 26,
        "runs": 474,
        "avg": 25.2,
        "sr": 152.2,
        "wkts": 22,
        "econ": 8.22,
        "season2026": "135 runs & 8 wkts"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 103,
        "runs": 2246,
        "avg": 28.3,
        "sr": 145.6,
        "wkts": 97,
        "econ": 7.78
      }
    }
  },
  {
    "id": 280,
    "name": "Aman Rao Perala",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 8,
    "basePrice": 30,
    "ovr": 79,
    "retainedBy": "RR",
    "style": "RHB",
    "form": "RISING",
    "tags": [
      "Hyderabad",
      "RR Retained"
    ],
    "stats": {
      "ipl": {
        "matches": 7,
        "runs": 181,
        "avg": 31.9,
        "sr": 155.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "188 runs @ 155.0 SR"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 105,
        "runs": 2999,
        "avg": 32.6,
        "sr": 145.4,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 281,
    "name": "Brijesh Sharma",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 8,
    "basePrice": 30,
    "ovr": 78,
    "retainedBy": "RR",
    "style": "RAFM",
    "form": "RISING",
    "tags": [
      "RR Retained",
      "Pace"
    ],
    "stats": {
      "ipl": {
        "matches": 15,
        "runs": 82,
        "avg": 14.5,
        "sr": 119.0,
        "wkts": 17,
        "econ": 8.35,
        "season2026": "9 wkts @ 8.40 Econ"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 95,
        "runs": 294,
        "avg": 11.2,
        "sr": 121.0,
        "wkts": 119,
        "econ": 7.65
      }
    }
  },
  {
    "id": 282,
    "name": "Ashok Sharma",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 8,
    "basePrice": 30,
    "ovr": 79,
    "retainedBy": "GT",
    "style": "RAF",
    "form": "RISING",
    "tags": [
      "145 KPH",
      "GT Retained"
    ],
    "stats": {
      "ipl": {
        "matches": 9,
        "runs": 31,
        "avg": 10.5,
        "sr": 113.0,
        "wkts": 10,
        "econ": 8.3,
        "season2026": "10 wkts @ 8.55 Econ"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 114,
        "runs": 353,
        "avg": 11.2,
        "sr": 123.0,
        "wkts": 144,
        "econ": 7.61
      }
    }
  },
  {
    "id": 283,
    "name": "Gurnoor Brar",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 8,
    "basePrice": 30,
    "ovr": 80,
    "retainedBy": "GT",
    "style": "RAF",
    "form": "RISING",
    "tags": [
      "Tall Pacer",
      "Punjab"
    ],
    "stats": {
      "ipl": {
        "matches": 15,
        "runs": 82,
        "avg": 14.5,
        "sr": 119.0,
        "wkts": 17,
        "econ": 8.25,
        "season2026": "11 wkts @ 8.48 Econ"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 102,
        "runs": 316,
        "avg": 11.2,
        "sr": 121.0,
        "wkts": 131,
        "econ": 7.57
      }
    }
  },
  {
    "id": 284,
    "name": "Sarthak Ranjan",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 8,
    "basePrice": 30,
    "ovr": 78,
    "retainedBy": "KKR",
    "style": "RHB",
    "form": "RISING",
    "tags": [
      "Delhi",
      "KKR Retained"
    ],
    "stats": {
      "ipl": {
        "matches": 26,
        "runs": 658,
        "avg": 30.6,
        "sr": 144.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "165 runs @ 148.0 SR"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 106,
        "runs": 2977,
        "avg": 32.2,
        "sr": 144.6,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 285,
    "name": "Saurabh Dubey",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 8,
    "basePrice": 30,
    "ovr": 78,
    "retainedBy": "KKR",
    "style": "LAFM",
    "form": "RISING",
    "tags": [
      "Vidarbha",
      "Left-Arm"
    ],
    "stats": {
      "ipl": {
        "matches": 7,
        "runs": 38,
        "avg": 14.5,
        "sr": 111.0,
        "wkts": 8,
        "econ": 8.56,
        "season2026": "9 wkts @ 8.45 Econ"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 108,
        "runs": 334,
        "avg": 14.2,
        "sr": 121.0,
        "wkts": 135,
        "econ": 7.65
      }
    }
  },
  {
    "id": 286,
    "name": "Yudhvir Singh",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 8,
    "basePrice": 30,
    "ovr": 79,
    "retainedBy": "RR",
    "style": "RAF",
    "form": "STEADY",
    "tags": [
      "J&K Express",
      "Powerplay"
    ],
    "stats": {
      "ipl": {
        "matches": 13,
        "runs": 45,
        "avg": 12.5,
        "sr": 117.0,
        "wkts": 15,
        "econ": 8.51,
        "season2026": "10 wkts @ 8.75 Econ"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 97,
        "runs": 300,
        "avg": 14.2,
        "sr": 119.0,
        "wkts": 123,
        "econ": 7.61
      }
    }
  },
  {
    "id": 287,
    "name": "Abhinandan Singh",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 8,
    "basePrice": 30,
    "ovr": 78,
    "retainedBy": "RCB",
    "style": "RAFM",
    "form": "RISING",
    "tags": [
      "Karnataka",
      "RCB Retained"
    ],
    "stats": {
      "ipl": {
        "matches": 9,
        "runs": 31,
        "avg": 12.5,
        "sr": 113.0,
        "wkts": 10,
        "econ": 8.49,
        "season2026": "9 wkts @ 8.38 Econ"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 117,
        "runs": 362,
        "avg": 13.2,
        "sr": 119.0,
        "wkts": 146,
        "econ": 7.65
      }
    }
  },
  {
    "id": 288,
    "name": "Harnoor Pannu",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 8,
    "basePrice": 30,
    "ovr": 79,
    "retainedBy": "PBKS",
    "style": "LHB",
    "form": "RISING",
    "tags": [
      "U19 Opener",
      "PBKS Retained"
    ],
    "stats": {
      "ipl": {
        "matches": 31,
        "runs": 802,
        "avg": 33.1,
        "sr": 151.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "195 runs @ 146.5 SR"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 101,
        "runs": 2884,
        "avg": 32.6,
        "sr": 145.4,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 289,
    "name": "Prince Yadav",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 8,
    "basePrice": 30,
    "ovr": 80,
    "retainedBy": "LSG",
    "style": "RAFM",
    "form": "RISING",
    "tags": [
      "DPL Star",
      "Yorkers"
    ],
    "stats": {
      "ipl": {
        "matches": 9,
        "runs": 31,
        "avg": 12.5,
        "sr": 113.0,
        "wkts": 10,
        "econ": 8.39,
        "season2026": "11 wkts @ 8.30 Econ"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 124,
        "runs": 384,
        "avg": 13.2,
        "sr": 119.0,
        "wkts": 159,
        "econ": 7.57
      }
    }
  },
  {
    "id": 290,
    "name": "Arshin Kulkarni",
    "country": "India",
    "overseas": false,
    "role": "AR",
    "set": 8,
    "basePrice": 30,
    "ovr": 80,
    "retainedBy": "LSG",
    "style": "RHB / RAM",
    "form": "RISING",
    "tags": [
      "U19 All-Rounder",
      "Opener"
    ],
    "stats": {
      "ipl": {
        "matches": 18,
        "runs": 335,
        "avg": 25.6,
        "sr": 155.1,
        "wkts": 15,
        "econ": 8.17,
        "season2026": "178 runs & 6 wkts"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 91,
        "runs": 2016,
        "avg": 28.7,
        "sr": 146.3,
        "wkts": 87,
        "econ": 7.74
      }
    }
  },
  {
    "id": 291,
    "name": "Digvijay Deshmukh",
    "country": "India",
    "overseas": false,
    "role": "AR",
    "set": 8,
    "basePrice": 30,
    "ovr": 77,
    "retainedBy": null,
    "style": "RHB / RAM",
    "form": "STEADY",
    "tags": [
      "Maharashtra",
      "Seam AR"
    ],
    "stats": {
      "ipl": {
        "matches": 16,
        "runs": 280,
        "avg": 25.7,
        "sr": 150.5,
        "wkts": 13,
        "econ": 8.55,
        "season2026": "125 runs & 7 wkts"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 114,
        "runs": 2408,
        "avg": 27.6,
        "sr": 144.2,
        "wkts": 104,
        "econ": 7.85
      }
    }
  },
  {
    "id": 292,
    "name": "Pyla Avinash",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 8,
    "basePrice": 30,
    "ovr": 78,
    "retainedBy": null,
    "style": "RHB",
    "form": "RISING",
    "tags": [
      "Andhra",
      "Six Hitter"
    ],
    "stats": {
      "ipl": {
        "matches": 22,
        "runs": 556,
        "avg": 31.8,
        "sr": 151.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "172 runs @ 162.4 SR"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 102,
        "runs": 2865,
        "avg": 32.2,
        "sr": 144.6,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 293,
    "name": "Naman Tiwari",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 8,
    "basePrice": 30,
    "ovr": 79,
    "retainedBy": null,
    "style": "LAFM",
    "form": "RISING",
    "tags": [
      "U19 Left-Arm",
      "Released LSG"
    ],
    "stats": {
      "ipl": {
        "matches": 16,
        "runs": 40,
        "avg": 11.5,
        "sr": 120.0,
        "wkts": 18,
        "econ": 8.44,
        "season2026": "10 wkts @ 8.32 Econ"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 121,
        "runs": 375,
        "avg": 13.2,
        "sr": 130.0,
        "wkts": 153,
        "econ": 7.61
      }
    }
  },
  {
    "id": 294,
    "name": "Himmat Singh",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 8,
    "basePrice": 30,
    "ovr": 78,
    "retainedBy": null,
    "style": "RHB",
    "form": "STEADY",
    "tags": [
      "Delhi Capt",
      "Middle Order"
    ],
    "stats": {
      "ipl": {
        "matches": 12,
        "runs": 303,
        "avg": 30.6,
        "sr": 148.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "185 runs @ 144.0 SR"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 106,
        "runs": 2977,
        "avg": 32.2,
        "sr": 144.6,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 295,
    "name": "Raghu Sharma",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 8,
    "basePrice": 30,
    "ovr": 78,
    "retainedBy": "MI",
    "style": "RALB",
    "form": "STEADY",
    "tags": [
      "Punjab Leggie",
      "MI Squad"
    ],
    "stats": {
      "ipl": {
        "matches": 5,
        "runs": 17,
        "avg": 14.5,
        "sr": 109.0,
        "wkts": 5,
        "econ": 8.56,
        "season2026": "9 wkts @ 8.10 Econ"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 113,
        "runs": 350,
        "avg": 14.2,
        "sr": 115.0,
        "wkts": 141,
        "econ": 7.65
      }
    }
  },
  {
    "id": 296,
    "name": "Satyanarayana Raju",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 8,
    "basePrice": 30,
    "ovr": 78,
    "retainedBy": null,
    "style": "RAFM",
    "form": "RISING",
    "tags": [
      "Andhra Pace",
      "Yorkers"
    ],
    "stats": {
      "ipl": {
        "matches": 14,
        "runs": 63,
        "avg": 9.5,
        "sr": 118.0,
        "wkts": 16,
        "econ": 8.35,
        "season2026": "10 wkts @ 8.40 Econ"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 115,
        "runs": 356,
        "avg": 11.2,
        "sr": 128.0,
        "wkts": 144,
        "econ": 7.65
      }
    }
  },
  {
    "id": 297,
    "name": "Krishnan Shrijith",
    "country": "India",
    "overseas": false,
    "role": "WK",
    "set": 8,
    "basePrice": 30,
    "ovr": 79,
    "retainedBy": null,
    "style": "LHB / WK",
    "form": "RISING",
    "tags": [
      "Karnataka",
      "Top Order"
    ],
    "stats": {
      "ipl": {
        "matches": 20,
        "runs": 517,
        "avg": 31.5,
        "sr": 150.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "210 runs (SMAT 2026)"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 104,
        "runs": 2970,
        "avg": 32.6,
        "sr": 145.4,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 298,
    "name": "Andre Siddarth",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 8,
    "basePrice": 30,
    "ovr": 79,
    "retainedBy": null,
    "style": "RHB",
    "form": "RISING",
    "tags": [
      "Tamil Nadu Teen",
      "Classical"
    ],
    "stats": {
      "ipl": {
        "matches": 29,
        "runs": 750,
        "avg": 32.3,
        "sr": 154.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "195 runs (TNPL/SMAT)"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 106,
        "runs": 3027,
        "avg": 32.6,
        "sr": 145.4,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 299,
    "name": "Shaikh Rasheed",
    "country": "India",
    "overseas": false,
    "role": "BAT",
    "set": 8,
    "basePrice": 30,
    "ovr": 79,
    "retainedBy": null,
    "style": "RHB",
    "form": "RISING",
    "tags": [
      "Andhra",
      "U19 Vice-Capt"
    ],
    "stats": {
      "ipl": {
        "matches": 10,
        "runs": 258,
        "avg": 33.1,
        "sr": 147.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "188 runs (SMAT 2026)"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 108,
        "runs": 3084,
        "avg": 32.6,
        "sr": 145.4,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 300,
    "name": "Kamlesh Nagarkoti",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 8,
    "basePrice": 30,
    "ovr": 78,
    "retainedBy": null,
    "style": "RAF",
    "form": "STEADY",
    "tags": [
      "145 KPH",
      "Electric Fielder"
    ],
    "stats": {
      "ipl": {
        "matches": 18,
        "runs": 81,
        "avg": 11.5,
        "sr": 122.0,
        "wkts": 20,
        "econ": 8.56,
        "season2026": "9 wkts (SMAT 2026)"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 98,
        "runs": 303,
        "avg": 14.2,
        "sr": 124.0,
        "wkts": 122,
        "econ": 7.65
      }
    }
  },
  {
    "id": 301,
    "name": "Simarjeet Singh",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 8,
    "basePrice": 50,
    "ovr": 80,
    "retainedBy": null,
    "style": "RAF",
    "form": "STEADY",
    "tags": [
      "145 KPH",
      "Powerplay"
    ],
    "stats": {
      "ipl": {
        "matches": 25,
        "runs": 87,
        "avg": 14.5,
        "sr": 129.0,
        "wkts": 29,
        "econ": 8.32,
        "season2026": "11 wkts @ 8.60 Econ"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 98,
        "runs": 303,
        "avg": 12.2,
        "sr": 115.0,
        "wkts": 125,
        "econ": 7.57
      }
    }
  },
  {
    "id": 302,
    "name": "Kuldeep Sen",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 8,
    "basePrice": 50,
    "ovr": 80,
    "retainedBy": null,
    "style": "RAF",
    "form": "STEADY",
    "tags": [
      "145+ KPH",
      "MP"
    ],
    "stats": {
      "ipl": {
        "matches": 18,
        "runs": 81,
        "avg": 11.5,
        "sr": 122.0,
        "wkts": 21,
        "econ": 8.46,
        "season2026": "11 wkts @ 8.70 Econ"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 105,
        "runs": 325,
        "avg": 14.2,
        "sr": 124.0,
        "wkts": 134,
        "econ": 7.57
      }
    }
  },
  {
    "id": 303,
    "name": "Mohit Sharma",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 8,
    "basePrice": 75,
    "ovr": 81,
    "retainedBy": null,
    "style": "RAM",
    "form": "STEADY",
    "tags": [
      "Slower Ball Veteran",
      "Death"
    ],
    "stats": {
      "ipl": {
        "matches": 12,
        "runs": 30,
        "avg": 13.5,
        "sr": 116.0,
        "wkts": 14,
        "econ": 8.4,
        "season2026": "13 wkts @ 8.65 Econ"
      },
      "intl": {
        "matches": 24,
        "runs": 52,
        "avg": 12.5,
        "sr": 106.0,
        "wkts": 30,
        "econ": 7.68
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 124,
        "runs": 384,
        "avg": 14.2,
        "sr": 126.0,
        "wkts": 161,
        "econ": 7.52
      }
    }
  },
  {
    "id": 304,
    "name": "Darshan Nalkande",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 8,
    "basePrice": 30,
    "ovr": 78,
    "retainedBy": null,
    "style": "RAFM",
    "form": "STEADY",
    "tags": [
      "Vidarbha",
      "Hit The Deck"
    ],
    "stats": {
      "ipl": {
        "matches": 10,
        "runs": 45,
        "avg": 11.5,
        "sr": 114.0,
        "wkts": 11,
        "econ": 8.42,
        "season2026": "10 wkts (SMAT 2026)"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 111,
        "runs": 344,
        "avg": 12.2,
        "sr": 124.0,
        "wkts": 139,
        "econ": 7.65
      }
    }
  },
  {
    "id": 305,
    "name": "Manoj Bhandage",
    "country": "India",
    "overseas": false,
    "role": "AR",
    "set": 8,
    "basePrice": 30,
    "ovr": 79,
    "retainedBy": null,
    "style": "LHB / RAM",
    "form": "RISING",
    "tags": [
      "Karnataka Finisher",
      "Six Hitter"
    ],
    "stats": {
      "ipl": {
        "matches": 16,
        "runs": 292,
        "avg": 26.1,
        "sr": 150.2,
        "wkts": 13,
        "econ": 8.38,
        "season2026": "175 runs & 7 wkts"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 100,
        "runs": 2181,
        "avg": 28.3,
        "sr": 145.6,
        "wkts": 94,
        "econ": 7.78
      }
    }
  },
  {
    "id": 306,
    "name": "Mohit Rathee",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 8,
    "basePrice": 30,
    "ovr": 77,
    "retainedBy": null,
    "style": "RALB",
    "form": "RISING",
    "tags": [
      "Services Leggie",
      "Lower Order"
    ],
    "stats": {
      "ipl": {
        "matches": 27,
        "runs": 148,
        "avg": 14.5,
        "sr": 131.0,
        "wkts": 30,
        "econ": 8.54,
        "season2026": "9 wkts (SMAT 2026)"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 104,
        "runs": 322,
        "avg": 13.2,
        "sr": 133.0,
        "wkts": 128,
        "econ": 7.69
      }
    }
  },
  {
    "id": 307,
    "name": "Ajay Mandal",
    "country": "India",
    "overseas": false,
    "role": "AR",
    "set": 8,
    "basePrice": 30,
    "ovr": 78,
    "retainedBy": null,
    "style": "LHB / SLA",
    "form": "STEADY",
    "tags": [
      "Chhattisgarh",
      "All-Round"
    ],
    "stats": {
      "ipl": {
        "matches": 21,
        "runs": 375,
        "avg": 26.1,
        "sr": 147.4,
        "wkts": 17,
        "econ": 8.5,
        "season2026": "140 runs & 9 wkts"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 87,
        "runs": 1867,
        "avg": 28.0,
        "sr": 144.9,
        "wkts": 81,
        "econ": 7.81
      }
    }
  },
  {
    "id": 308,
    "name": "Manvanth Kumar",
    "country": "India",
    "overseas": false,
    "role": "AR",
    "set": 8,
    "basePrice": 30,
    "ovr": 78,
    "retainedBy": null,
    "style": "LHB / RAM",
    "form": "RISING",
    "tags": [
      "Karnataka",
      "Maharaja Trophy"
    ],
    "stats": {
      "ipl": {
        "matches": 14,
        "runs": 250,
        "avg": 24.9,
        "sr": 147.4,
        "wkts": 11,
        "econ": 8.26,
        "season2026": "155 runs & 8 wkts"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 94,
        "runs": 2018,
        "avg": 28.0,
        "sr": 144.9,
        "wkts": 87,
        "econ": 7.81
      }
    }
  },
  {
    "id": 309,
    "name": "Kunal Singh Rathore",
    "country": "India",
    "overseas": false,
    "role": "WK",
    "set": 8,
    "basePrice": 30,
    "ovr": 77,
    "retainedBy": null,
    "style": "LHB / WK",
    "form": "RISING",
    "tags": [
      "Rajasthan",
      "Power Hitter"
    ],
    "stats": {
      "ipl": {
        "matches": 10,
        "runs": 247,
        "avg": 32.1,
        "sr": 144.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "160 runs (SMAT 2026)"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 115,
        "runs": 3176,
        "avg": 31.8,
        "sr": 143.8,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 310,
    "name": "Kulwant Khejroliya",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 8,
    "basePrice": 30,
    "ovr": 77,
    "retainedBy": null,
    "style": "LAFM",
    "form": "STEADY",
    "tags": [
      "Left-Arm Seam",
      "MP"
    ],
    "stats": {
      "ipl": {
        "matches": 19,
        "runs": 104,
        "avg": 14.5,
        "sr": 123.0,
        "wkts": 21,
        "econ": 8.4,
        "season2026": "9 wkts (SMAT 2026)"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 82,
        "runs": 254,
        "avg": 11.2,
        "sr": 133.0,
        "wkts": 101,
        "econ": 7.69
      }
    }
  },
  {
    "id": 311,
    "name": "Prithviraj Yarra",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 8,
    "basePrice": 30,
    "ovr": 77,
    "retainedBy": null,
    "style": "LAFM",
    "form": "STEADY",
    "tags": [
      "Andhra Left-Arm",
      "Swing"
    ],
    "stats": {
      "ipl": {
        "matches": 12,
        "runs": 30,
        "avg": 11.5,
        "sr": 116.0,
        "wkts": 13,
        "econ": 8.54,
        "season2026": "8 wkts (SMAT 2026)"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 89,
        "runs": 275,
        "avg": 13.2,
        "sr": 118.0,
        "wkts": 110,
        "econ": 7.69
      }
    }
  },
  {
    "id": 312,
    "name": "Arjun Tendulkar",
    "country": "India",
    "overseas": false,
    "role": "AR",
    "set": 8,
    "basePrice": 30,
    "ovr": 78,
    "retainedBy": "LSG",
    "style": "LHB / LAFM",
    "form": "STEADY",
    "tags": [
      "Goa",
      "New Ball Swing"
    ],
    "stats": {
      "ipl": {
        "matches": 6,
        "runs": 107,
        "avg": 26.1,
        "sr": 150.4,
        "wkts": 4,
        "econ": 8.5,
        "season2026": "95 runs & 10 wkts"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 107,
        "runs": 2297,
        "avg": 28.0,
        "sr": 144.9,
        "wkts": 99,
        "econ": 7.81
      }
    }
  },
  {
    "id": 313,
    "name": "Sakib Hussain",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 8,
    "basePrice": 30,
    "ovr": 77,
    "retainedBy": null,
    "style": "RAF",
    "form": "RISING",
    "tags": [
      "Bihar Pace",
      "Raw Speed"
    ],
    "stats": {
      "ipl": {
        "matches": 30,
        "runs": 135,
        "avg": 13.5,
        "sr": 134.0,
        "wkts": 33,
        "econ": 8.47,
        "season2026": "9 wkts (SMAT 2026)"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 93,
        "runs": 288,
        "avg": 12.2,
        "sr": 120.0,
        "wkts": 115,
        "econ": 7.69
      }
    }
  },
  {
    "id": 314,
    "name": "Sushant Mishra",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 8,
    "basePrice": 30,
    "ovr": 78,
    "retainedBy": null,
    "style": "LAFM",
    "form": "RISING",
    "tags": [
      "Jharkhand Left-Arm",
      "Swing"
    ],
    "stats": {
      "ipl": {
        "matches": 8,
        "runs": 20,
        "avg": 11.5,
        "sr": 112.0,
        "wkts": 9,
        "econ": 8.42,
        "season2026": "10 wkts (SMAT 2026)"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 116,
        "runs": 359,
        "avg": 12.2,
        "sr": 118.0,
        "wkts": 145,
        "econ": 7.65
      }
    }
  },
  {
    "id": 315,
    "name": "Vidwath Kaverappa",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 8,
    "basePrice": 50,
    "ovr": 81,
    "retainedBy": null,
    "style": "RAFM",
    "form": "HOT",
    "tags": [
      "Karnataka",
      "New Ball Seam"
    ],
    "stats": {
      "ipl": {
        "matches": 12,
        "runs": 30,
        "avg": 11.5,
        "sr": 116.0,
        "wkts": 14,
        "econ": 8.34,
        "season2026": "15 wkts (SMAT 2026)"
      },
      "intl": {
        "matches": 16,
        "runs": 35,
        "avg": 11.5,
        "sr": 110.0,
        "wkts": 20,
        "econ": 7.68
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 103,
        "runs": 319,
        "avg": 13.2,
        "sr": 118.0,
        "wkts": 133,
        "econ": 7.52
      }
    }
  },
  {
    "id": 316,
    "name": "Rajan Kumar",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 8,
    "basePrice": 30,
    "ovr": 77,
    "retainedBy": null,
    "style": "LAFM",
    "form": "RISING",
    "tags": [
      "Uttarakhand",
      "Left-Arm"
    ],
    "stats": {
      "ipl": {
        "matches": 13,
        "runs": 45,
        "avg": 12.5,
        "sr": 117.0,
        "wkts": 14,
        "econ": 8.54,
        "season2026": "9 wkts (SMAT 2026)"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 104,
        "runs": 322,
        "avg": 13.2,
        "sr": 131.0,
        "wkts": 128,
        "econ": 7.69
      }
    }
  },
  {
    "id": 317,
    "name": "Avinash Singh",
    "country": "India",
    "overseas": false,
    "role": "BOWL",
    "set": 8,
    "basePrice": 30,
    "ovr": 77,
    "retainedBy": null,
    "style": "RAF",
    "form": "RISING",
    "tags": [
      "J&K Express",
      "145+ KPH"
    ],
    "stats": {
      "ipl": {
        "matches": 6,
        "runs": 27,
        "avg": 9.5,
        "sr": 110.0,
        "wkts": 6,
        "econ": 8.33,
        "season2026": "8 wkts (SMAT 2026)"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 111,
        "runs": 344,
        "avg": 10.2,
        "sr": 116.0,
        "wkts": 137,
        "econ": 7.69
      }
    }
  },
  {
    "id": 318,
    "name": "Mayank Dagar",
    "country": "India",
    "overseas": false,
    "role": "AR",
    "set": 8,
    "basePrice": 30,
    "ovr": 78,
    "retainedBy": null,
    "style": "RHB / SLA",
    "form": "STEADY",
    "tags": [
      "Himachal",
      "Economical"
    ],
    "stats": {
      "ipl": {
        "matches": 28,
        "runs": 500,
        "avg": 24.9,
        "sr": 154.4,
        "wkts": 23,
        "econ": 8.26,
        "season2026": "110 runs & 10 wkts"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 94,
        "runs": 2018,
        "avg": 28.0,
        "sr": 144.9,
        "wkts": 87,
        "econ": 7.81
      }
    }
  },
  {
    "id": 319,
    "name": "Rishi Dhawan",
    "country": "India",
    "overseas": false,
    "role": "AR",
    "set": 8,
    "basePrice": 50,
    "ovr": 79,
    "retainedBy": null,
    "style": "RHB / RAM",
    "form": "STEADY",
    "tags": [
      "Himachal Capt",
      "Swing AR"
    ],
    "stats": {
      "ipl": {
        "matches": 6,
        "runs": 109,
        "avg": 25.2,
        "sr": 150.2,
        "wkts": 5,
        "econ": 8.22,
        "season2026": "165 runs & 11 wkts"
      },
      "intl": {
        "matches": 0,
        "runs": 0,
        "avg": 0.0,
        "sr": 0.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "SMAT / Ranji",
        "matches": 118,
        "runs": 2573,
        "avg": 28.3,
        "sr": 145.6,
        "wkts": 111,
        "econ": 7.78
      }
    }
  },
  {
    "id": 320,
    "name": "Saurabh Netravalkar",
    "country": "USA",
    "overseas": true,
    "role": "BOWL",
    "set": 8,
    "basePrice": 75,
    "ovr": 82,
    "retainedBy": null,
    "style": "LAFM",
    "form": "HOT",
    "tags": [
      "Associate Star",
      "Powerplay Swing"
    ],
    "stats": {
      "ipl": {
        "matches": 10,
        "runs": 45,
        "avg": 9.5,
        "sr": 114.0,
        "wkts": 12,
        "econ": 8.14,
        "season2026": "18 wkts (MLC/T20I)"
      },
      "intl": {
        "matches": 61,
        "runs": 134,
        "avg": 9.5,
        "sr": 108.0,
        "wkts": 78,
        "econ": 7.63
      },
      "domestic": {
        "league": "Global T20",
        "matches": 104,
        "runs": 322,
        "avg": 11.2,
        "sr": 116.0,
        "wkts": 136,
        "econ": 7.48
      }
    }
  },
  {
    "id": 321,
    "name": "Aaron Jones",
    "country": "USA",
    "overseas": true,
    "role": "BAT",
    "set": 8,
    "basePrice": 50,
    "ovr": 79,
    "retainedBy": null,
    "style": "RHB",
    "form": "STEADY",
    "tags": [
      "Associate Star",
      "Six Hitter"
    ],
    "stats": {
      "ipl": {
        "matches": 8,
        "runs": 207,
        "avg": 32.3,
        "sr": 149.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "265 runs (MLC/T20I)"
      },
      "intl": {
        "matches": 12,
        "runs": 312,
        "avg": 30.6,
        "sr": 144.2,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "Global T20",
        "matches": 92,
        "runs": 2627,
        "avg": 32.6,
        "sr": 145.4,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 322,
    "name": "Andries Gous",
    "country": "USA",
    "overseas": true,
    "role": "WK",
    "set": 8,
    "basePrice": 50,
    "ovr": 80,
    "retainedBy": null,
    "style": "RHB / WK",
    "form": "HOT",
    "tags": [
      "MLC Star",
      "Aggressive Opener"
    ],
    "stats": {
      "ipl": {
        "matches": 30,
        "runs": 793,
        "avg": 33.2,
        "sr": 156.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "310 runs (MLC 2026)"
      },
      "intl": {
        "matches": 14,
        "runs": 371,
        "avg": 31.0,
        "sr": 145.1,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "Global T20",
        "matches": 110,
        "runs": 3193,
        "avg": 33.1,
        "sr": 146.2,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 323,
    "name": "Ali Khan",
    "country": "USA",
    "overseas": true,
    "role": "BOWL",
    "set": 8,
    "basePrice": 50,
    "ovr": 80,
    "retainedBy": null,
    "style": "RAF",
    "form": "STEADY",
    "tags": [
      "Death Yorkers",
      "CPL/MLC"
    ],
    "stats": {
      "ipl": {
        "matches": 11,
        "runs": 60,
        "avg": 10.5,
        "sr": 115.0,
        "wkts": 12,
        "econ": 8.25,
        "season2026": "15 wkts (CPL/MLC)"
      },
      "intl": {
        "matches": 27,
        "runs": 59,
        "avg": 9.5,
        "sr": 113.0,
        "wkts": 34,
        "econ": 7.72
      },
      "domestic": {
        "league": "Global T20",
        "matches": 112,
        "runs": 347,
        "avg": 11.2,
        "sr": 129.0,
        "wkts": 143,
        "econ": 7.57
      }
    }
  },
  {
    "id": 324,
    "name": "Brandon McMullen",
    "country": "Scotland",
    "overseas": true,
    "role": "AR",
    "set": 8,
    "basePrice": 50,
    "ovr": 81,
    "retainedBy": null,
    "style": "RHB / RAM",
    "form": "HOT",
    "tags": [
      "Associate Star",
      "Top Order AR"
    ],
    "stats": {
      "ipl": {
        "matches": 17,
        "runs": 323,
        "avg": 26.4,
        "sr": 154.0,
        "wkts": 14,
        "econ": 8.21,
        "season2026": "285 runs & 11 wkts"
      },
      "intl": {
        "matches": 25,
        "runs": 487,
        "avg": 26.5,
        "sr": 145.0,
        "wkts": 22,
        "econ": 7.85
      },
      "domestic": {
        "league": "Global T20",
        "matches": 101,
        "runs": 2272,
        "avg": 29.0,
        "sr": 147.0,
        "wkts": 98,
        "econ": 7.7
      }
    }
  },
  {
    "id": 325,
    "name": "George Munsey",
    "country": "Scotland",
    "overseas": true,
    "role": "BAT",
    "set": 8,
    "basePrice": 50,
    "ovr": 80,
    "retainedBy": null,
    "style": "LHB",
    "form": "STEADY",
    "tags": [
      "Reverse Sweep",
      "Opener"
    ],
    "stats": {
      "ipl": {
        "matches": 13,
        "runs": 343,
        "avg": 32.0,
        "sr": 156.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "295 runs (T20I 2026)"
      },
      "intl": {
        "matches": 25,
        "runs": 662,
        "avg": 31.0,
        "sr": 145.1,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "Global T20",
        "matches": 121,
        "runs": 3512,
        "avg": 33.1,
        "sr": 146.2,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 326,
    "name": "Bas de Leede",
    "country": "Netherlands",
    "overseas": true,
    "role": "AR",
    "set": 8,
    "basePrice": 75,
    "ovr": 82,
    "retainedBy": null,
    "style": "RHB / RAMF",
    "form": "HOT",
    "tags": [
      "Dutch Star",
      "All-Round"
    ],
    "stats": {
      "ipl": {
        "matches": 4,
        "runs": 77,
        "avg": 27.6,
        "sr": 150.9,
        "wkts": 3,
        "econ": 8.32,
        "season2026": "260 runs & 14 wkts"
      },
      "intl": {
        "matches": 63,
        "runs": 1250,
        "avg": 26.8,
        "sr": 145.8,
        "wkts": 57,
        "econ": 7.81
      },
      "domestic": {
        "league": "Global T20",
        "matches": 126,
        "runs": 2878,
        "avg": 29.3,
        "sr": 147.7,
        "wkts": 124,
        "econ": 7.66
      }
    }
  },
  {
    "id": 327,
    "name": "Logan van Beek",
    "country": "Netherlands",
    "overseas": true,
    "role": "AR",
    "set": 8,
    "basePrice": 50,
    "ovr": 80,
    "retainedBy": null,
    "style": "RHB / RAMF",
    "form": "STEADY",
    "tags": [
      "Death Bowler",
      "Super Over Hero"
    ],
    "stats": {
      "ipl": {
        "matches": 15,
        "runs": 279,
        "avg": 27.2,
        "sr": 151.1,
        "wkts": 12,
        "econ": 8.49,
        "season2026": "145 runs & 13 wkts"
      },
      "intl": {
        "matches": 23,
        "runs": 440,
        "avg": 26.2,
        "sr": 144.2,
        "wkts": 20,
        "econ": 7.89
      },
      "domestic": {
        "league": "Global T20",
        "matches": 95,
        "runs": 2104,
        "avg": 28.7,
        "sr": 146.3,
        "wkts": 91,
        "econ": 7.74
      }
    }
  },
  {
    "id": 328,
    "name": "Paul van Meekeren",
    "country": "Netherlands",
    "overseas": true,
    "role": "BOWL",
    "set": 8,
    "basePrice": 50,
    "ovr": 79,
    "retainedBy": null,
    "style": "RAF",
    "form": "STEADY",
    "tags": [
      "Express Pace",
      "Bounce"
    ],
    "stats": {
      "ipl": {
        "matches": 11,
        "runs": 60,
        "avg": 12.5,
        "sr": 115.0,
        "wkts": 12,
        "econ": 8.44,
        "season2026": "14 wkts (T20I 2026)"
      },
      "intl": {
        "matches": 23,
        "runs": 50,
        "avg": 11.5,
        "sr": 105.0,
        "wkts": 28,
        "econ": 7.77
      },
      "domestic": {
        "league": "Global T20",
        "matches": 116,
        "runs": 359,
        "avg": 13.2,
        "sr": 125.0,
        "wkts": 147,
        "econ": 7.61
      }
    }
  },
  {
    "id": 329,
    "name": "Gerhard Erasmus",
    "country": "Namibia",
    "overseas": true,
    "role": "AR",
    "set": 8,
    "basePrice": 50,
    "ovr": 80,
    "retainedBy": null,
    "style": "RHB / OB",
    "form": "STEADY",
    "tags": [
      "Namibia Capt",
      "Mystery Spin"
    ],
    "stats": {
      "ipl": {
        "matches": 17,
        "runs": 316,
        "avg": 26.8,
        "sr": 152.1,
        "wkts": 14,
        "econ": 8.41,
        "season2026": "275 runs & 11 wkts"
      },
      "intl": {
        "matches": 21,
        "runs": 402,
        "avg": 26.2,
        "sr": 144.2,
        "wkts": 18,
        "econ": 7.89
      },
      "domestic": {
        "league": "Global T20",
        "matches": 104,
        "runs": 2304,
        "avg": 28.7,
        "sr": 146.3,
        "wkts": 99,
        "econ": 7.74
      }
    }
  },
  {
    "id": 330,
    "name": "Ruben Trumpelmann",
    "country": "Namibia",
    "overseas": true,
    "role": "BOWL",
    "set": 8,
    "basePrice": 50,
    "ovr": 80,
    "retainedBy": null,
    "style": "LAFM",
    "form": "HOT",
    "tags": [
      "1st Over Swing",
      "Left-Arm"
    ],
    "stats": {
      "ipl": {
        "matches": 26,
        "runs": 117,
        "avg": 11.5,
        "sr": 130.0,
        "wkts": 30,
        "econ": 8.18,
        "season2026": "16 wkts (T20I 2026)"
      },
      "intl": {
        "matches": 10,
        "runs": 22,
        "avg": 8.5,
        "sr": 112.0,
        "wkts": 12,
        "econ": 7.72
      },
      "domestic": {
        "league": "Global T20",
        "matches": 106,
        "runs": 328,
        "avg": 10.2,
        "sr": 112.0,
        "wkts": 136,
        "econ": 7.57
      }
    }
  },
  {
    "id": 331,
    "name": "Muhammad Waseem",
    "country": "UAE",
    "overseas": true,
    "role": "BAT",
    "set": 8,
    "basePrice": 50,
    "ovr": 81,
    "retainedBy": null,
    "style": "RHB",
    "form": "HOT",
    "tags": [
      "ILT20 Star",
      "Powerplay Sixes"
    ],
    "stats": {
      "ipl": {
        "matches": 4,
        "runs": 108,
        "avg": 31.8,
        "sr": 147.0,
        "wkts": 0,
        "econ": 0.0,
        "season2026": "340 runs (ILT20 2026)"
      },
      "intl": {
        "matches": 8,
        "runs": 216,
        "avg": 31.5,
        "sr": 146.0,
        "wkts": 0,
        "econ": 0.0
      },
      "domestic": {
        "league": "Global T20",
        "matches": 95,
        "runs": 2802,
        "avg": 33.5,
        "sr": 147.0,
        "wkts": 0,
        "econ": 0.0
      }
    }
  },
  {
    "id": 332,
    "name": "Sandeep Lamichhane",
    "country": "Nepal",
    "overseas": true,
    "role": "BOWL",
    "set": 8,
    "basePrice": 75,
    "ovr": 81,
    "retainedBy": null,
    "style": "RALB",
    "form": "STEADY",
    "tags": [
      "Nepal Star",
      "Leg-Spin"
    ],
    "stats": {
      "ipl": {
        "matches": 13,
        "runs": 45,
        "avg": 10.5,
        "sr": 117.0,
        "wkts": 15,
        "econ": 8.27,
        "season2026": "17 wkts (T20I 2026)"
      },
      "intl": {
        "matches": 21,
        "runs": 46,
        "avg": 10.5,
        "sr": 119.0,
        "wkts": 26,
        "econ": 7.68
      },
      "domestic": {
        "league": "Global T20",
        "matches": 97,
        "runs": 300,
        "avg": 12.2,
        "sr": 123.0,
        "wkts": 126,
        "econ": 7.52
      }
    }
  },
  {
    "id": 333,
    "name": "Dipendra Singh Airee",
    "country": "Nepal",
    "overseas": true,
    "role": "AR",
    "set": 8,
    "basePrice": 50,
    "ovr": 81,
    "retainedBy": null,
    "style": "RHB / OB",
    "form": "HOT",
    "tags": [
      "9-Ball 50",
      "Electric Fielder"
    ],
    "stats": {
      "ipl": {
        "matches": 22,
        "runs": 418,
        "avg": 27.6,
        "sr": 151.0,
        "wkts": 19,
        "econ": 8.45,
        "season2026": "290 runs & 12 wkts"
      },
      "intl": {
        "matches": 10,
        "runs": 195,
        "avg": 26.5,
        "sr": 145.0,
        "wkts": 9,
        "econ": 7.85
      },
      "domestic": {
        "league": "Global T20",
        "matches": 99,
        "runs": 2227,
        "avg": 29.0,
        "sr": 147.0,
        "wkts": 96,
        "econ": 7.7
      }
    }
  }
];

module.exports = { PLAYERS, SET_NAMES };
