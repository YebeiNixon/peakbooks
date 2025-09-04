import { exchangeRates } from '@/api/functions';

class CurrencyService {
    constructor() {
        this.exchangeRates = {};
        this.baseCurrency = 'KES';
        this.lastUpdate = null;
        this.cache = new Map(); // Add local cache
        this.cacheExpiry = 30 * 60 * 1000; // 30 minutes cache
        this.rateLimitDelay = 60 * 1000; // 1 minute delay after rate limit
        this.lastRateLimitTime = null;
        this.fallbackRates = {
            // Static fallback rates as of common knowledge (approximate)
            'USD': { 'KES': 150, 'EUR': 0.85, 'GBP': 0.75 },
            'KES': { 'USD': 0.0067, 'EUR': 0.0057, 'GBP': 0.005 },
            'EUR': { 'USD': 1.18, 'KES': 175, 'GBP': 0.88 },
            'GBP': { 'USD': 1.33, 'KES': 200, 'EUR': 1.14 }
        };
        
        this.supportedCurrencies = [
            { code: 'KES', name: 'Kenyan Shilling', symbol: 'KES' },
            { code: 'USD', name: 'US Dollar', symbol: 'USD' },
            { code: 'EUR', name: 'Euro', symbol: 'EUR' },
            { code: 'GBP', name: 'British Pound', symbol: 'GBP' },
            { code: 'ZAR', name: 'South African Rand', symbol: 'ZAR' },
            { code: 'TZS', name: 'Tanzanian Shilling', symbol: 'TZS' },
            { code: 'UGX', name: 'Ugandan Shilling', symbol: 'UGX' }
        ];
    }

    getSupportedCurrencies() {
        return this.supportedCurrencies;
    }

    // Check if we're in rate limit cooldown
    isRateLimited() {
        if (!this.lastRateLimitTime) return false;
        return (Date.now() - this.lastRateLimitTime) < this.rateLimitDelay;
    }

    // Get cached rate if available and not expired
    getCachedRate(fromCurrency, toCurrency) {
        const key = `${fromCurrency}_${toCurrency}`;
        const cached = this.cache.get(key);
        
        if (cached && (Date.now() - cached.timestamp) < this.cacheExpiry) {
            console.log(`Using cached rate for ${key}: ${cached.rate}`);
            return cached.rate;
        }
        
        return null;
    }

    // Cache the exchange rate
    setCachedRate(fromCurrency, toCurrency, rate) {
        const key = `${fromCurrency}_${toCurrency}`;
        this.cache.set(key, {
            rate: rate,
            timestamp: Date.now()
        });
    }

    // Get fallback rate from static rates
    getFallbackRate(fromCurrency, toCurrency) {
        if (this.fallbackRates[fromCurrency] && this.fallbackRates[fromCurrency][toCurrency]) {
            console.warn(`Using fallback rate for ${fromCurrency} to ${toCurrency}`);
            return this.fallbackRates[fromCurrency][toCurrency];
        }
        
        // Try inverse rate
        if (this.fallbackRates[toCurrency] && this.fallbackRates[toCurrency][fromCurrency]) {
            const inverseRate = 1 / this.fallbackRates[toCurrency][fromCurrency];
            console.warn(`Using inverse fallback rate for ${fromCurrency} to ${toCurrency}: ${inverseRate}`);
            return inverseRate;
        }
        
        return 1; // Last resort
    }

    async getCurrentRate(fromCurrency, toCurrency) {
        if (fromCurrency === toCurrency) return 1;
        
        // Check cache first
        const cachedRate = this.getCachedRate(fromCurrency, toCurrency);
        if (cachedRate) {
            return cachedRate;
        }
        
        // Check if we're rate limited
        if (this.isRateLimited()) {
            console.warn('Rate limited, using fallback rate');
            return this.getFallbackRate(fromCurrency, toCurrency);
        }
        
        try {
            const response = await exchangeRates({
                action: 'getCurrentRate',
                baseCurrency: fromCurrency,
                targetCurrency: toCurrency
            });

            if (response.data?.success && response.data.rate) {
                const rate = response.data.rate;
                this.setCachedRate(fromCurrency, toCurrency, rate);
                console.log(`Fetched fresh rate for ${fromCurrency} to ${toCurrency}: ${rate}`);
                return rate;
            } else {
                throw new Error('Invalid response from exchange rate service');
            }
            
        } catch (error) {
            console.error('Error fetching exchange rate:', error);
            
            // Handle specific rate limit error
            if (error.message?.includes('Rate limit exceeded') || 
                error.response?.data?.error?.includes('Rate limit exceeded') ||
                error.response?.data?.error === 'Rate limit exceeded') {
                this.lastRateLimitTime = Date.now();
                console.warn('Rate limit detected, cooling down for 1 minute');
            }
            
            // Use fallback rate
            const fallbackRate = this.getFallbackRate(fromCurrency, toCurrency);
            console.warn(`API failed, using fallback rate: ${fallbackRate}`);
            return fallbackRate;
        }
    }

    async convertAmount(amount, fromCurrency, toCurrency) {
        if (fromCurrency === toCurrency) return amount;
        
        const rate = await this.getCurrentRate(fromCurrency, toCurrency);
        return amount * rate;
    }

    formatCurrency(amount, currency = 'KES') {
        const formatter = new Intl.NumberFormat('en-KE', {
            style: 'currency',
            currency: currency,
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });

        try {
            return formatter.format(amount);
        } catch (error) {
            // Fallback for unsupported currencies
            return `${currency} ${Number(amount).toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        }
    }

    // Clear cache when needed
    clearCache() {
        this.cache.clear();
        console.log('Exchange rate cache cleared');
    }

    // Get cache status for debugging
    getCacheStatus() {
        const entries = Array.from(this.cache.entries()).map(([key, value]) => ({
            pair: key,
            rate: value.rate,
            age: Math.round((Date.now() - value.timestamp) / 1000 / 60) // age in minutes
        }));

        return {
            entries: entries,
            rateLimited: this.isRateLimited(),
            rateLimitCooldownRemaining: this.lastRateLimitTime ? 
                Math.max(0, this.rateLimitDelay - (Date.now() - this.lastRateLimitTime)) / 1000 : 0
        };
    }
}

export default new CurrencyService();