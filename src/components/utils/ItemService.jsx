import { Item } from '@/api/entities';

class ItemService {
    /**
     * Safely get an item by ID, returning null if not found instead of throwing
     */
    static async safeGet(itemId) {
        try {
            if (!itemId) return null;
            return await Item.get(itemId);
        } catch (error) {
            console.warn(`Item ${itemId} not found or could not be retrieved:`, error);
            return null;
        }
    }

    /**
     * Get items with cost information for COGS calculations
     */
    static async getItemsWithCosts(itemIds) {
        const items = [];
        
        for (const itemId of itemIds) {
            const item = await this.safeGet(itemId);
            if (item) {
                items.push(item);
            }
        }
        
        return items;
    }

    /**
     * Calculate total COGS for line items
     */
    static async calculateCOGS(lineItems) {
        let totalCOGS = 0;
        
        if (!Array.isArray(lineItems)) return totalCOGS;
        
        for (const lineItem of lineItems) {
            if (lineItem.item_id) {
                const item = await this.safeGet(lineItem.item_id);
                if (item && item.item_type === 'inventory' && item.cost_price && item.cost_price > 0) {
                    totalCOGS += item.cost_price * lineItem.quantity;
                }
            }
        }
        
        return totalCOGS;
    }
}

export default ItemService;