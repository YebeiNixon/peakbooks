class RequestManager {
    constructor() {
        this.requestQueue = [];
        this.activeRequests = 0;
        this.maxConcurrentRequests = 3; // Reduce concurrent requests
        this.rateLimitDelay = 2000; // 2 second delay after rate limit
        this.isProcessing = false;
        this.cache = new Map();
        this.cacheExpiry = 5 * 60 * 1000; // 5 minute cache
        this.retryDelays = [1000, 2000, 5000]; // Progressive retry delays
    }

    async makeRequest(key, requestFunction, cacheKey = null, maxRetries = 3) {
        // Check cache first
        if (cacheKey) {
            const cached = this.getFromCache(cacheKey);
            if (cached) {
                console.log(`Using cached data for ${key}`);
                return cached;
            }
        }

        return new Promise((resolve, reject) => {
            this.requestQueue.push({
                key,
                requestFunction,
                cacheKey,
                maxRetries,
                currentRetry: 0,
                resolve,
                reject
            });

            this.processQueue();
        });
    }

    async processQueue() {
        if (this.isProcessing || this.activeRequests >= this.maxConcurrentRequests || this.requestQueue.length === 0) {
            return;
        }

        this.isProcessing = true;
        
        while (this.requestQueue.length > 0 && this.activeRequests < this.maxConcurrentRequests) {
            const request = this.requestQueue.shift();
            this.processRequest(request);
        }

        this.isProcessing = false;
    }

    async processRequest(request) {
        this.activeRequests++;
        
        try {
            console.log(`Processing request: ${request.key} (${this.activeRequests}/${this.maxConcurrentRequests})`);
            
            const result = await request.requestFunction();
            
            // Cache successful results
            if (request.cacheKey) {
                this.setCache(request.cacheKey, result);
            }
            
            request.resolve(result);
            
        } catch (error) {
            await this.handleRequestError(request, error);
        } finally {
            this.activeRequests--;
            
            // Process next items in queue
            setTimeout(() => this.processQueue(), 100);
        }
    }

    async handleRequestError(request, error) {
        const isRateLimit = this.isRateLimitError(error);
        const shouldRetry = request.currentRetry < request.maxRetries;

        console.error(`Request failed for ${request.key}:`, error.message);

        if (isRateLimit && shouldRetry) {
            const delay = isRateLimit ? this.rateLimitDelay : this.retryDelays[request.currentRetry] || 5000;
            
            console.log(`Rate limited. Retrying ${request.key} in ${delay}ms (attempt ${request.currentRetry + 1}/${request.maxRetries})`);
            
            request.currentRetry++;
            
            // Add back to queue with delay
            setTimeout(() => {
                this.requestQueue.unshift(request); // Put at front of queue
                this.processQueue();
            }, delay);
            
        } else {
            // Final failure - return empty array instead of throwing
            console.warn(`Request failed permanently for ${request.key}, returning empty array`);
            request.resolve([]);
        }
    }

    isRateLimitError(error) {
        return error.response?.status === 429 || 
               error.message?.includes('Rate limit exceeded') ||
               error.message?.includes('429');
    }

    getFromCache(key) {
        const cached = this.cache.get(key);
        if (cached && (Date.now() - cached.timestamp) < this.cacheExpiry) {
            return cached.data;
        }
        return null;
    }

    setCache(key, data) {
        this.cache.set(key, {
            data: data,
            timestamp: Date.now()
        });
    }

    // Clear cache for fresh data
    clearCache(pattern = null) {
        if (pattern) {
            for (const key of this.cache.keys()) {
                if (key.includes(pattern)) {
                    this.cache.delete(key);
                }
            }
        } else {
            this.cache.clear();
        }
    }

    // Get queue status for debugging
    getStatus() {
        return {
            queueLength: this.requestQueue.length,
            activeRequests: this.activeRequests,
            cacheSize: this.cache.size
        };
    }
}

export default new RequestManager();