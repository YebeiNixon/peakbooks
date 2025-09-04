import { InventoryValuation } from '@/api/entities';
import { Transaction } from '@/api/entities';
import { Item } from '@/api/entities';

class InventoryValuationService {
    constructor() {
        this.valuationMethods = {
            fifo: 'First In, First Out',
            lifo: 'Last In, First Out', 
            weighted_average: 'Weighted Average'
        };
    }

    async updateItemValuation(itemId, purchaseQuantity, unitCost, purchaseDate, method = 'weighted_average') {
        try {
            let valuation = await this.getOrCreateValuation(itemId, method);
            
            switch (method) {
                case 'fifo':
                    valuation = this.updateFIFO(valuation, purchaseQuantity, unitCost, purchaseDate);
                    break;
                case 'lifo':
                    valuation = this.updateLIFO(valuation, purchaseQuantity, unitCost, purchaseDate);
                    break;
                case 'weighted_average':
                default:
                    valuation = this.updateWeightedAverage(valuation, purchaseQuantity, unitCost);
                    break;
            }

            await InventoryValuation.update(valuation.id, valuation);
            return valuation;
        } catch (error) {
            console.error('Error updating inventory valuation:', error);
            throw error;
        }
    }

    async processItemIssue(itemId, issuedQuantity, method = 'weighted_average') {
        try {
            let valuation = await this.getOrCreateValuation(itemId, method);
            let totalCostOfGoodsSold = 0;

            if (valuation.total_quantity_on_hand < issuedQuantity) {
                throw new Error('Insufficient inventory quantity');
            }

            switch (method) {
                case 'fifo':
                    totalCostOfGoodsSold = this.issueFIFO(valuation, issuedQuantity);
                    break;
                case 'lifo':
                    totalCostOfGoodsSold = this.issueLIFO(valuation, issuedQuantity);
                    break;
                case 'weighted_average':
                default:
                    totalCostOfGoodsSold = this.issueWeightedAverage(valuation, issuedQuantity);
                    break;
            }

            valuation.total_quantity_on_hand -= issuedQuantity;
            valuation.total_value = valuation.total_quantity_on_hand * valuation.weighted_average_cost;
            valuation.last_updated = new Date().toISOString();

            await InventoryValuation.update(valuation.id, valuation);
            return { valuation, costOfGoodsSold: totalCostOfGoodsSold };
        } catch (error) {
            console.error('Error processing item issue:', error);
            throw error;
        }
    }

    async getOrCreateValuation(itemId, method) {
        try {
            const existingValuations = await InventoryValuation.filter({ item_id: itemId });
            
            if (existingValuations.length > 0) {
                return existingValuations[0];
            }

            // Create new valuation record
            const newValuation = await InventoryValuation.create({
                item_id: itemId,
                valuation_method: method,
                cost_layers: [],
                weighted_average_cost: 0,
                total_quantity_on_hand: 0,
                total_value: 0,
                last_updated: new Date().toISOString()
            });

            return newValuation;
        } catch (error) {
            console.error('Error getting or creating valuation:', error);
            throw error;
        }
    }

    updateWeightedAverage(valuation, newQuantity, unitCost) {
        const currentValue = valuation.total_value || 0;
        const currentQuantity = valuation.total_quantity_on_hand || 0;
        const newValue = newQuantity * unitCost;

        const totalValue = currentValue + newValue;
        const totalQuantity = currentQuantity + newQuantity;

        valuation.weighted_average_cost = totalQuantity > 0 ? totalValue / totalQuantity : 0;
        valuation.total_quantity_on_hand = totalQuantity;
        valuation.total_value = totalValue;
        valuation.last_updated = new Date().toISOString();

        return valuation;
    }

    updateFIFO(valuation, newQuantity, unitCost, purchaseDate) {
        if (!valuation.cost_layers) {
            valuation.cost_layers = [];
        }

        // Add new cost layer
        valuation.cost_layers.push({
            purchase_date: purchaseDate,
            quantity: newQuantity,
            unit_cost: unitCost,
            remaining_quantity: newQuantity,
            batch_reference: `BATCH_${Date.now()}`
        });

        // Sort by purchase date (oldest first for FIFO)
        valuation.cost_layers.sort((a, b) => new Date(a.purchase_date) - new Date(b.purchase_date));

        valuation.total_quantity_on_hand = (valuation.total_quantity_on_hand || 0) + newQuantity;
        valuation.total_value = valuation.cost_layers.reduce((total, layer) => 
            total + (layer.remaining_quantity * layer.unit_cost), 0);
        
        // Update weighted average for reference
        valuation.weighted_average_cost = valuation.total_quantity_on_hand > 0 ? 
            valuation.total_value / valuation.total_quantity_on_hand : 0;
        
        valuation.last_updated = new Date().toISOString();
        return valuation;
    }

    updateLIFO(valuation, newQuantity, unitCost, purchaseDate) {
        if (!valuation.cost_layers) {
            valuation.cost_layers = [];
        }

        // Add new cost layer
        valuation.cost_layers.push({
            purchase_date: purchaseDate,
            quantity: newQuantity,
            unit_cost: unitCost,
            remaining_quantity: newQuantity,
            batch_reference: `BATCH_${Date.now()}`
        });

        // Sort by purchase date (newest first for LIFO)
        valuation.cost_layers.sort((a, b) => new Date(b.purchase_date) - new Date(a.purchase_date));

        valuation.total_quantity_on_hand = (valuation.total_quantity_on_hand || 0) + newQuantity;
        valuation.total_value = valuation.cost_layers.reduce((total, layer) => 
            total + (layer.remaining_quantity * layer.unit_cost), 0);
        
        valuation.weighted_average_cost = valuation.total_quantity_on_hand > 0 ? 
            valuation.total_value / valuation.total_quantity_on_hand : 0;
        
        valuation.last_updated = new Date().toISOString();
        return valuation;
    }

    issueWeightedAverage(valuation, issuedQuantity) {
        const costOfGoodsSold = issuedQuantity * valuation.weighted_average_cost;
        return costOfGoodsSold;
    }

    issueFIFO(valuation, issuedQuantity) {
        let remainingToIssue = issuedQuantity;
        let totalCostOfGoodsSold = 0;

        // Process cost layers from oldest first
        valuation.cost_layers.sort((a, b) => new Date(a.purchase_date) - new Date(b.purchase_date));

        for (let layer of valuation.cost_layers) {
            if (remainingToIssue <= 0) break;

            const quantityFromThisLayer = Math.min(remainingToIssue, layer.remaining_quantity);
            totalCostOfGoodsSold += quantityFromThisLayer * layer.unit_cost;
            
            layer.remaining_quantity -= quantityFromThisLayer;
            remainingToIssue -= quantityFromThisLayer;
        }

        // Remove empty layers
        valuation.cost_layers = valuation.cost_layers.filter(layer => layer.remaining_quantity > 0);

        return totalCostOfGoodsSold;
    }

    issueLIFO(valuation, issuedQuantity) {
        let remainingToIssue = issuedQuantity;
        let totalCostOfGoodsSold = 0;

        // Process cost layers from newest first
        valuation.cost_layers.sort((a, b) => new Date(b.purchase_date) - new Date(a.purchase_date));

        for (let layer of valuation.cost_layers) {
            if (remainingToIssue <= 0) break;

            const quantityFromThisLayer = Math.min(remainingToIssue, layer.remaining_quantity);
            totalCostOfGoodsSold += quantityFromThisLayer * layer.unit_cost;
            
            layer.remaining_quantity -= quantityFromThisLayer;
            remainingToIssue -= quantityFromThisLayer;
        }

        // Remove empty layers
        valuation.cost_layers = valuation.cost_layers.filter(layer => layer.remaining_quantity > 0);

        return totalCostOfGoodsSold;
    }

    async generateInventoryValuationReport(method = 'weighted_average') {
        try {
            const items = await Item.filter({ item_type: 'inventory' });
            const valuations = await InventoryValuation.filter({ valuation_method: method });

            const report = items.map(item => {
                const valuation = valuations.find(v => v.item_id === item.id);
                return {
                    item_id: item.id,
                    item_name: item.item_name,
                    quantity_on_hand: valuation?.total_quantity_on_hand || 0,
                    average_cost: valuation?.weighted_average_cost || 0,
                    total_value: valuation?.total_value || 0,
                    valuation_method: method,
                    last_updated: valuation?.last_updated || null
                };
            });

            return {
                report,
                total_inventory_value: report.reduce((sum, item) => sum + item.total_value, 0),
                generated_at: new Date().toISOString(),
                method: method
            };
        } catch (error) {
            console.error('Error generating inventory valuation report:', error);
            throw error;
        }
    }
}

export default new InventoryValuationService();