import CartApi from '../../src/api/cart';
import { getBODLEvents } from '../../src/bodl/helpers';

describe('Cart Api Class', () => {
    let cart;
    let bodlEvents;

    beforeEach(() => {
        bodlEvents = getBODLEvents();
        cart = new CartApi();

        cart.makeRequest = jest.fn((_, _1, _2, _3, cb) => {
            cb(null, {
                data: {
                    cart_id: '77d0405d-1d8c-41d7-b610-e05577510cb5',
                    cart_item: {
                        id: '2f6ee649-62f8-469a-9f70-43662025d901',
                        hash: '1284827bbcd39b403d24df2cfd3103ab',
                        product_id: 86,
                        thumbnail:
                            'https://build-bcapp-vm-2022-10-13t13-31-44z.store.bcdev/store/eusgb9764o/products/86/images/286/ablebrewingsystem4.1670518947.190.285.jpg?c=1',
                        url: 'https://my-dev-store-949192786.store.bcdev/able-brewing-system',
                    },
                    channel_id: 1,
                    currency: 'USD',
                    cart_value: 499.5,
                    line_items: [
                        {
                            product_id: 86,
                            product_name: '[Sample] Chemex Coffeemaker 3 Cup',
                            sku: 'CC3C',
                            base_price: 49.5,
                            sale_price: 49.5,
                            retail_price: 0,
                            purchase_price: 49.5,
                            quantity: 1,
                            currency: 'USD',
                            discount: 0,
                            brand_name: 'Bigcommerce',
                            category_names: ['Kitchen', 'Shop All'],
                        },
                    ],
                },
            });
        });
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('should be able to initialize', () => {
        expect(cart).toBeDefined();
    });

    it('should be able to emit event on item', () => {
        const addItem = jest.fn();
        bodlEvents.cart.addItem(addItem);
        cart.itemAdd({}, jest.fn());

        expect(addItem).toHaveBeenCalled();
    });

    it('should be able to emit event on item remove', () => {
        const removeItem = jest.fn();
        bodlEvents.cart.removeItem(removeItem);
        cart.itemRemove(1, jest.fn());

        expect(removeItem).toHaveBeenCalled();
    });

    it('should be able to call api on item add', () => {
        cart.itemAdd({}, jest.fn());

        expect(cart.makeRequest).toHaveBeenCalled();
    });

    it('should pass requestOptions baseUrl to makeRequest when provided to itemAdd', () => {
        const baseUrl = 'https://site.com/es';
        cart.itemAdd({}, jest.fn(), { baseUrl });

        expect(cart.makeRequest).toHaveBeenCalledWith(
            expect.stringContaining('/cart/add'),
            'POST',
            expect.objectContaining({ baseUrl }),
            true,
            expect.any(Function),
        );
    });

    it('should pass requestOptions baseUrl to makeRequest when provided to handleItemAdd', () => {
        const baseUrl = 'https://site.com/fr';
        cart.handleItemAdd({}, jest.fn(), { baseUrl });

        expect(cart.makeRequest).toHaveBeenCalledWith(
            expect.stringContaining('/cart/add'),
            'POST',
            expect.objectContaining({ baseUrl }),
            true,
            expect.any(Function),
        );
    });

    it('should work without requestOptions (backward compatibility)', () => {
        cart.itemAdd({}, jest.fn());

        expect(cart.makeRequest).toHaveBeenCalledWith(
            expect.stringContaining('/cart/add'),
            'POST',
            expect.not.objectContaining({ baseUrl: expect.anything() }),
            true,
            expect.any(Function),
        );
    });

    it('should be able to call api on item remove', () => {
        cart.itemRemove(1, jest.fn());

        expect(cart.makeRequest).toHaveBeenCalled();
    });
});

describe('getShippingQuotes', () => {
    let cart;

    beforeEach(() => {
        cart = new CartApi();
        cart.remoteRequest = jest.fn();
    });

    // Mirrors: utils.api.cart.getShippingQuotes(params, 'cart/shipping-quotes', callback)
    test('3-arg call (no requestOptions): template and params are forwarded', () => {
        const callback = jest.fn();

        cart.getShippingQuotes({ zip: '10001' }, 'cart/shipping-quotes', callback);

        expect(cart.remoteRequest).toHaveBeenCalledWith(
            '/shipping-quote',
            'GET',
            expect.objectContaining({ params: { zip: '10001' }, template: 'cart/shipping-quotes' }),
            callback,
        );
    });

    // Mirrors: utils.api.cart.getShippingQuotes(params, 'cart/shipping-quotes', callback, { baseUrl: secureBaseUrl })
    test('4-arg call (with baseUrl): baseUrl is forwarded and template is not overwritten', () => {
        const callback = jest.fn();

        cart.getShippingQuotes({ zip: '10001' }, 'cart/shipping-quotes', callback, { baseUrl: 'https://store.example.com/es' });

        const [, , passedOptions] = cart.remoteRequest.mock.calls[0];
        expect(passedOptions.baseUrl).toBe('https://store.example.com/es');
        expect(passedOptions.template).toBe('cart/shipping-quotes');
        expect(passedOptions.params).toEqual({ zip: '10001' });
    });

    // Regression: baseUrl must not be silently dropped when renderWith is omitted
    test('3-arg call without renderWith (params, callback, requestOptions): baseUrl is forwarded', () => {
        const callback = jest.fn();

        cart.getShippingQuotes({ zip: '10001' }, callback, { baseUrl: 'https://store.example.com/es' });

        const [, , passedOptions, actualCallback] = cart.remoteRequest.mock.calls[0];
        expect(actualCallback).toBe(callback);
        expect(passedOptions.baseUrl).toBe('https://store.example.com/es');
        expect(passedOptions.params).toEqual({ zip: '10001' });
    });
});

describe('updateLocale', () => {
    const token = 'gql-token';
    let cart;
    let originalFetch;

    const mockFetchResponse = (body, { ok = true, status = 200 } = {}) => {
        global.fetch = jest.fn(() => Promise.resolve({ ok, status, json: () => Promise.resolve(body) }));
    };

    beforeEach(() => {
        cart = new CartApi();
        originalFetch = global.fetch;
    });

    afterEach(() => {
        global.fetch = originalFetch;
    });

    test.each([
        ['cartId', [null, 'it-IT', token]],
        ['cartId (empty)', ['', 'it-IT', token]],
        ['locale', ['cart-1', undefined, token]],
        ['token', ['cart-1', 'it-IT', '  ']],
    ])('returns an error without a request when %s is missing', (_, args) => {
        global.fetch = jest.fn();
        const callback = jest.fn();

        cart.updateLocale(...args, callback);

        expect(global.fetch).not.toHaveBeenCalled();
        expect(callback).toHaveBeenCalledWith(expect.any(Error));
    });

    test('sends the mutation and returns the updated cart', async () => {
        const updated = { entityId: 'cart-1', locale: 'it-IT' };
        mockFetchResponse({ data: { cart: { updateCartLocale: { cart: updated } } } });
        const callback = jest.fn();

        await cart.updateLocale('cart-1', 'it-IT', token, callback);

        const [url, config] = global.fetch.mock.calls[0];
        expect(url).toBe('/graphql');
        expect(config.method).toBe('POST');
        expect(config.headers.Authorization).toBe(`Bearer ${token}`);
        expect(JSON.parse(config.body).variables).toEqual({
            input: { cartEntityId: 'cart-1', data: { locale: 'it-IT' } },
        });
        expect(callback).toHaveBeenCalledWith(null, updated);
    });

    test('prefixes the endpoint with baseUrl and forwards abortSignal', async () => {
        mockFetchResponse({ data: { cart: { updateCartLocale: { cart: {} } } } });
        const { signal } = new AbortController();

        await cart.updateLocale('cart-1', 'it-IT', token, jest.fn(), {
            baseUrl: 'https://store.example.com/it',
            abortSignal: signal,
        });

        const [url, config] = global.fetch.mock.calls[0];
        expect(url).toBe('https://store.example.com/it/graphql');
        expect(config.signal).toBe(signal);
    });

    test('returns an error when the GraphQL response contains errors', async () => {
        mockFetchResponse({ errors: [{ message: 'Cart not found' }] });
        const callback = jest.fn();

        await cart.updateLocale('cart-1', 'it-IT', token, callback);

        expect(callback.mock.calls[0][0]).toEqual(expect.objectContaining({ message: 'Cart not found' }));
    });

    test('returns an error when the mutation result contains errors', async () => {
        mockFetchResponse({
            data: {
                cart: {
                    updateCartLocale: {
                        cart: null,
                        errors: [{ __typename: 'LocaleInvalidError', message: 'Invalid locale' }],
                    },
                },
            },
        });
        const callback = jest.fn();

        await cart.updateLocale('cart-1', 'xx-XX', token, callback);

        expect(callback).toHaveBeenCalledTimes(1);
        expect(callback.mock.calls[0][0]).toEqual(expect.objectContaining({ message: 'Invalid locale' }));
    });

    test('returns an error on a non-OK HTTP response', async () => {
        mockFetchResponse({}, { ok: false, status: 401 });
        const callback = jest.fn();

        await cart.updateLocale('cart-1', 'it-IT', token, callback);

        expect(callback.mock.calls[0][0].message).toContain('401');
    });

    test('returns an error when the request fails', async () => {
        global.fetch = jest.fn(() => Promise.reject(new Error('network down')));
        const callback = jest.fn();

        await cart.updateLocale('cart-1', 'it-IT', token, callback);

        expect(callback.mock.calls[0][0]).toEqual(expect.objectContaining({ message: 'network down' }));
    });
});
