const queryString = require('./query-string');

/**
 * Normalize querystring params. Remove empty array values
 * @param {string} params
 * @returns {string} Normalized querystring
 */
export const normalizeQueryStringParams = (params) => {
    const qsParams = queryString.parse(params);
    const paramString = queryString.stringify(qsParams, {
        filterValues: true,
    });
    return paramString;
};

/**
 * Check whether a value is a string with non-whitespace content
 * @param {*} value
 * @returns {boolean}
 */
export const isNonEmptyString = (value) => typeof value === 'string' && value.trim() !== '';

export default {
    normalizeQueryStringParams,
    isNonEmptyString,
};
