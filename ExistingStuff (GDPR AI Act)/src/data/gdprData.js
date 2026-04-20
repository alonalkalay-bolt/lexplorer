// General Data Protection Regulation (GDPR) Data
// Regulation (EU) 2016/679

// =============================================================================
// METADATA
// =============================================================================
export const gdprMetadata = {
    title: "Regulation (EU) 2016/679 - General Data Protection Regulation",
    shortTitle: "GDPR",
    officialReference: "OJ L 119, 4.5.2016",
    dateOfAdoption: "27 April 2016",
    dateOfEntry: "24 May 2016",
    dateOfApplication: "25 May 2018",
    totalRecitals: 173,
    totalArticles: 99,
    totalChapters: 11,
    totalAnnexes: 0,
    eurLexUrl: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A32016R0679"
};

// =============================================================================
// RELATED RECITALS MAPPINGS
// Maps articles to their suitable/related recitals
// =============================================================================
export const articleRecitalMappings = {
    1: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
    2: [14, 15, 16, 17, 18, 19, 20, 21, 27],
    3: [22, 23, 24, 25],
    4: [26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37],
    5: [39],
    6: [40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 155],
    7: [32, 42, 43],
    8: [38, 58],
    9: [51, 52, 53, 54, 55, 56],
    10: [],
    11: [57],
    12: [58, 59, 60, 61, 62],
    13: [60, 61, 62],
    14: [60, 61, 62],
    15: [63, 64],
    16: [65],
    17: [65, 66],
    18: [67],
    19: [],
    20: [68],
    21: [69, 70],
    22: [71, 72, 91],
    23: [73],
    24: [74, 75, 76, 77],
    25: [78],
    26: [79],
    27: [80],
    28: [81],
    29: [81],
    30: [82],
    31: [82],
    32: [75, 76, 77, 78, 79, 83],
    33: [85, 87, 88],
    34: [86, 87, 88],
    35: [75, 84, 89, 90, 91, 92, 93],
    36: [94, 95, 96],
    37: [97],
    38: [97],
    39: [97],
    40: [98, 99],
    41: [],
    42: [100],
    43: [],
    44: [101, 102],
    45: [103, 104, 105, 106, 107],
    46: [108, 109],
    47: [],
    48: [115],
    49: [111, 112, 113],
    50: [],
    51: [117, 118, 119],
    52: [117],
    53: [122],
    54: [],
    55: [122],
    56: [124, 125, 126, 127, 128],
    57: [123],
    58: [129],
    59: [],
    60: [130],
    61: [135],
    62: [136],
    63: [137],
    64: [],
    65: [138],
    66: [],
    67: [],
    68: [],
    69: [],
    70: [139],
    71: [],
    72: [],
    73: [],
    74: [],
    75: [],
    76: [],
    77: [141],
    78: [143],
    79: [145],
    80: [142],
    81: [],
    82: [146, 147],
    83: [148, 149, 150, 151, 152],
    84: [153],
    85: [4],
    86: [154],
    87: [],
    88: [155],
    89: [156, 157, 158, 159, 160, 161, 162, 163],
    90: [164, 165],
    91: [165],
    92: [166],
    93: [167, 168],
    94: [171],
    95: [173],
    96: [171],
    97: [],
    98: [],
    99: []
};

// =============================================================================
// CHAPTERS STRUCTURE
// =============================================================================
export const chapters = [
    {
        number: "I",
        romanNumeral: "I",
        title: "General Provisions",
        articleRange: [1, 4],
        sections: []
    },
    {
        number: "II",
        romanNumeral: "II",
        title: "Principles",
        articleRange: [5, 11],
        sections: []
    },
    {
        number: "III",
        romanNumeral: "III",
        title: "Rights of the Data Subject",
        articleRange: [12, 23],
        sections: [
            { number: 1, title: "Transparency and Modalities", articleRange: [12, 12] },
            { number: 2, title: "Information and Access to Personal Data", articleRange: [13, 15] },
            { number: 3, title: "Rectification and Erasure", articleRange: [16, 20] },
            { number: 4, title: "Right to Object and Automated Individual Decision-Making", articleRange: [21, 22] },
            { number: 5, title: "Restrictions", articleRange: [23, 23] }
        ]
    },
    {
        number: "IV",
        romanNumeral: "IV",
        title: "Controller and Processor",
        articleRange: [24, 43],
        sections: [
            { number: 1, title: "General Obligations", articleRange: [24, 31] },
            { number: 2, title: "Security of Personal Data", articleRange: [32, 34] },
            { number: 3, title: "Data Protection Impact Assessment and Prior Consultation", articleRange: [35, 36] },
            { number: 4, title: "Data Protection Officer", articleRange: [37, 39] },
            { number: 5, title: "Codes of Conduct and Certification", articleRange: [40, 43] }
        ]
    },
    {
        number: "V",
        romanNumeral: "V",
        title: "Transfers of Personal Data to Third Countries or International Organisations",
        articleRange: [44, 50],
        sections: []
    },
    {
        number: "VI",
        romanNumeral: "VI",
        title: "Independent Supervisory Authorities",
        articleRange: [51, 59],
        sections: [
            { number: 1, title: "Independent Status", articleRange: [51, 54] },
            { number: 2, title: "Competence, Tasks and Powers", articleRange: [55, 59] }
        ]
    },
    {
        number: "VII",
        romanNumeral: "VII",
        title: "Cooperation and Consistency",
        articleRange: [60, 76],
        sections: [
            { number: 1, title: "Cooperation", articleRange: [60, 62] },
            { number: 2, title: "Consistency", articleRange: [63, 67] },
            { number: 3, title: "European Data Protection Board", articleRange: [68, 76] }
        ]
    },
    {
        number: "VIII",
        romanNumeral: "VIII",
        title: "Remedies, Liability and Penalties",
        articleRange: [77, 84],
        sections: []
    },
    {
        number: "IX",
        romanNumeral: "IX",
        title: "Provisions Relating to Specific Processing Situations",
        articleRange: [85, 91],
        sections: []
    },
    {
        number: "X",
        romanNumeral: "X",
        title: "Delegated Acts and Implementing Acts",
        articleRange: [92, 93],
        sections: []
    },
    {
        number: "XI",
        romanNumeral: "XI",
        title: "Final Provisions",
        articleRange: [94, 99],
        sections: []
    }
];

// No Annexes in GDPR primarily, but keeping structure for compatibility
export const annexes = [];

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================
export const getArticleUrl = (articleNumber) => `/gdpr/article/${articleNumber}`;
export const getRecitalUrl = (recitalNumber) => `/gdpr/recital/${recitalNumber}`;
export const getChapterUrl = (chapterNumber) => `/gdpr/chapter/${chapterNumber}`;

export const getChapterForArticle = (articleNumber) => {
    return chapters.find(ch =>
        articleNumber >= ch.articleRange[0] && articleNumber <= ch.articleRange[1]
    );
};

export const getRelatedRecitals = (articleNumber) => {
    return articleRecitalMappings[articleNumber] || [];
};

// Parse cross-references
export const parseReferences = (text) => {
    const references = {
        articles: [],
        recitals: [],
        chapters: []
    };

    // Match Article references
    const articleMatches = text.matchAll(/Article\s+(\d+)/gi);
    for (const match of articleMatches) {
        references.articles.push(parseInt(match[1]));
    }

    // Match Recital references  
    const recitalMatches = text.matchAll(/Recital\s+(\d+)/gi);
    for (const match of recitalMatches) {
        references.recitals.push(parseInt(match[1]));
    }

    return references;
};

export default {
    gdprMetadata,
    chapters,
    annexes,
    articleRecitalMappings,
    getArticleUrl,
    getRecitalUrl,
    getChapterUrl,
    getChapterForArticle,
    getRelatedRecitals,
    parseReferences
};
