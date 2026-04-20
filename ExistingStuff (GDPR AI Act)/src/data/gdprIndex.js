// GDPR Complete Index
// Provides metadata, chapters and helper functions
// Articles, recitals, and annexes are now fetched from Firestore

import {
    gdprMetadata,
    chapters,
    articleRecitalMappings,
    getArticleUrl,
    getRecitalUrl,
    getChapterUrl,
    getChapterForArticle,
    getRelatedRecitals,
    parseReferences
} from './gdprData';

export {
    gdprMetadata,
    chapters,
    articleRecitalMappings,
    getArticleUrl,
    getRecitalUrl,
    getChapterUrl,
    getChapterForArticle,
    getRelatedRecitals,
    parseReferences
};

export default { metadata: gdprMetadata, chapters };
