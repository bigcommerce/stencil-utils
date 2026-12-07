import request from '../lib/request';

export default class {
    /**
     * @Constructor
     */
    constructor(version) {
        this.remoteVersion = version || 'v1';
        this.remoteBaseEndpoint = '/remote/';
    }

    /**
     *
     * @param {String} url
     * @param {String} method ['GET', 'POST', 'PUT', 'DELETE']
     * @param {Object} options
     * @param {Boolean} remote
     * @param {Function} callback
     */
    makeRequest(url, method, options, remote, callback) {
        request(url, {
            method,
            remote,
            requestOptions: options,
        }, callback);
    }

    /**
     *
     * @param {String} endpoint
     * @param {String} method ['GET', 'POST', 'PUT', 'DELETE']
     * @param {Object} options
     * @param {Function} callback
     */
    remoteRequest(endpoint, method, options, callback) {
        const remoteUrl = this.remoteBaseEndpoint + this.remoteVersion + endpoint;

        this.makeRequest(remoteUrl, method, options, true, callback);
    }

    /**
     * Send a Storefront GraphQL request. The callback receives the response's `data`.
     *
     * @param {String} query
     * @param {Object} variables
     * @param {String} token - Storefront API token
     * @param {Object} options - { baseUrl, abortSignal }
     * @param {Function} callback
     */
    makeGqlRequest(query, variables, token, options, callback) {
        const { baseUrl, abortSignal } = options || {};

        return fetch(`${baseUrl || ''}/graphql`, {
            method: 'POST',
            credentials: 'same-origin',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ query, variables }),
            signal: abortSignal || null,
        })
            .then((response) => {
                if (!response.ok) {
                    throw new Error(`GraphQL request failed: HTTP ${response.status}`);
                }

                return response.json();
            })
            .then((result) => {
                if (result.errors && result.errors.length > 0) {
                    throw new Error(result.errors.map((error) => error.message).join('; '));
                }

                return result.data;
            })
            .then((data) => callback(null, data), (err) => callback(err));
    }
}
