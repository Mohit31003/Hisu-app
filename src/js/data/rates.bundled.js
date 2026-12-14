/* js/data/rates.bundled.js — app ke andar wali copy. Internet na ho to yahi chalega. */
window.FHRatesBundled = {
  "version": 3,
  "updatedOn": "2026-12-01",
  "source": "Finance Ministry (small savings) — verify before use",
  "savings": {
    "ppf": {
      "rate": 7.1,
      "limit": 150000,
      "years": 15
    },
    "ssy": {
      "rate": 8.2,
      "limit": 150000,
      "years": 21
    },
    "scss": {
      "rate": 8.2,
      "limit": 3000000,
      "years": 5
    },
    "nsc": {
      "rate": 7.7,
      "years": 5
    },
    "kvp": {
      "rate": 7.5
    },
    "mis": {
      "rate": 7.4,
      "singleLimit": 900000,
      "jointLimit": 1500000,
      "years": 5
    },
    "taxSaverFd": {
      "years": 5
    },
    "fd": {
      "rate": 7.25
    },
    "rd": {
      "rate": 7.0
    }
  },
  "tax": {
    "fy": "2026-27",
    "cess": 4,
    "limit80c": 150000,
    "newRegimeRebateLimit": 700000,
    "newRegimeSlabs": [
      {
        "upto": 300000,
        "rate": 0
      },
      {
        "upto": 700000,
        "rate": 5
      },
      {
        "upto": 1000000,
        "rate": 10
      },
      {
        "upto": 1200000,
        "rate": 15
      },
      {
        "upto": 1500000,
        "rate": 20
      },
      {
        "upto": null,
        "rate": 30
      }
    ],
    "oldRegimeSlabs": [
      {
        "upto": 500000,
        "rate": 5
      },
      {
        "upto": 1000000,
        "rate": 20
      },
      {
        "upto": null,
        "rate": 30
      }
    ],
    "oldRegimeExemption": {
      "below60": 250000,
      "60to80": 300000,
      "above80": 500000
    },
    "rebate87aLimit": 500000
  },
  "retirement": {
    "epsSalaryCap": 15000,
    "epsMinPension": 1000,
    "epsMaxPension": 7500
  }
};
