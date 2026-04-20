// EU AI Act - Complete Index
// Provides metadata, chapters and helper functions
// Articles, recitals, and annexes are now fetched from Firestore

import {
    euAIActMetadata,
    chapters,
    articleRecitalMappings,
    annexRecitalMappings,
    getArticleUrl,
    getRecitalUrl,
    getAnnexUrl,
    getChapterUrl,
    getSectionUrl,
    getChapterForArticle,
    getSectionForArticle,
    getRelatedRecitals,
    getAnnexRelatedRecitals,
    parseReferences
} from './euAIActData';

export {
    euAIActMetadata,
    chapters,
    articleRecitalMappings,
    annexRecitalMappings,
    getArticleUrl,
    getRecitalUrl,
    getAnnexUrl,
    getChapterUrl,
    getSectionUrl,
    getChapterForArticle,
    getSectionForArticle,
    getRelatedRecitals,
    getAnnexRelatedRecitals,
    parseReferences
};

export default { metadata: euAIActMetadata, chapters };
