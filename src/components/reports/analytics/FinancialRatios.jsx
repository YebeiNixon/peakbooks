import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { TrendingUp, TrendingDown, Scale, HandCoins, Activity, Briefcase } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const RatioCard = ({ title, value, interpretation, icon, idealRange, tooltip }) => {
  const Icon = icon;
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Card className="neu-button hover:shadow-lg transition-shadow duration-300">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{title}</CardTitle>
              <Icon className="h-4 w-4 text-neu-text-secondary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-neu-text-primary">{value}</div>
              <p className="text-xs text-neu-text-secondary mt-1">{interpretation}</p>
              {idealRange && <p className="text-xs text-blue-600 mt-1">Ideal Range: {idealRange}</p>}
            </CardContent>
          </Card>
        </TooltipTrigger>
        <TooltipContent className="neu-card max-w-xs">
          <p>{tooltip}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

export default function FinancialRatios({ accounts = [], invoices = [], expenses = [] }) {
    
    // Helper to calculate total balance for account subtypes
    const getSubtypeTotal = (subtype) => {
        return (accounts || [])
            .filter(acc => acc.account_subtype === subtype)
            .reduce((sum, acc) => sum + (acc.balance || 0), 0);
    };

    // Calculate totals for ratio components
    const totalCurrentAssets = getSubtypeTotal('current_asset');
    const totalCurrentLiabilities = getSubtypeTotal('current_liability');
    const totalAssets = getSubtypeTotal('current_asset') + getSubtypeTotal('non_current_asset');
    const totalLiabilities = getSubtypeTotal('current_liability') + getSubtypeTotal('non_current_liability');
    const totalEquity = getSubtypeTotal('share_capital') + getSubtypeTotal('retained_earnings') + getSubtypeTotal('other_equity');
    const inventory = getSubtypeTotal('inventory'); // Assuming an inventory subtype exists or is mapped to a specific account

    const totalRevenue = (invoices || []).reduce((sum, inv) => sum + (inv.subtotal || 0), 0);
    const costOfGoodsSold = (expenses || []).filter(exp => exp.category === 'cost_of_sales').reduce((sum, exp) => sum + (exp.amount || 0), 0);
    const totalExpenses = (expenses || []).reduce((sum, exp) => sum + (exp.amount || 0), 0);

    // --- Calculate Ratios ---

    // 1. Liquidity Ratios
    const currentRatio = totalCurrentLiabilities > 0 ? (totalCurrentAssets / totalCurrentLiabilities).toFixed(2) : 'N/A';
    const quickRatio = totalCurrentLiabilities > 0 ? ((totalCurrentAssets - inventory) / totalCurrentLiabilities).toFixed(2) : 'N/A';

    // 2. Profitability Ratios
    const grossProfit = totalRevenue - costOfGoodsSold;
    const grossProfitMargin = totalRevenue > 0 ? ((grossProfit / totalRevenue) * 100).toFixed(2) + '%' : 'N/A';
    
    const netProfit = totalRevenue - totalExpenses;
    const netProfitMargin = totalRevenue > 0 ? ((netProfit / totalRevenue) * 100).toFixed(2) + '%' : 'N/A';
    
    const returnOnAssets = totalAssets > 0 ? ((netProfit / totalAssets) * 100).toFixed(2) + '%' : 'N/A';

    // 3. Leverage Ratios
    const debtToEquityRatio = totalEquity > 0 ? (totalLiabilities / totalEquity).toFixed(2) : 'N/A';

    // 4. Efficiency Ratios
    const assetTurnoverRatio = totalAssets > 0 ? (totalRevenue / totalAssets).toFixed(2) : 'N/A';

    return (
        <div>
            <div className="mb-6">
                <h3 className="text-xl font-semibold text-neu-text-primary">Financial Ratios Analysis</h3>
                <p className="text-neu-text-secondary">Key metrics to assess the financial health and performance of the business.</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Liquidity */}
                <RatioCard
                    title="Current Ratio"
                    value={currentRatio}
                    interpretation={currentRatio > 1.5 ? "Healthy liquidity" : "May face short-term risk"}
                    icon={Scale}
                    idealRange="> 1.5"
                    tooltip="Measures ability to pay short-term obligations with short-term assets. A higher ratio is better."
                />
                <RatioCard
                    title="Quick Ratio (Acid-Test)"
                    value={quickRatio}
                    interpretation={quickRatio > 1 ? "Strong immediate liquidity" : "Reliant on inventory"}
                    icon={Scale}
                    idealRange="> 1.0"
                    tooltip="Similar to Current Ratio but excludes less liquid inventory. Tests ability to pay current liabilities without selling inventory."
                />

                {/* Profitability */}
                <RatioCard
                    title="Net Profit Margin"
                    value={netProfitMargin}
                    interpretation="Profit per shilling of revenue"
                    icon={TrendingUp}
                    tooltip="Shows how much net profit is generated as a percentage of revenue. Higher is better."
                />
                <RatioCard
                    title="Gross Profit Margin"
                    value={grossProfitMargin}
                    interpretation="Profit after cost of goods"
                    icon={TrendingUp}
                    tooltip="Indicates how efficiently the business produces its goods or services. Higher is better."
                />
                <RatioCard
                    title="Return on Assets (ROA)"
                    value={returnOnAssets}
                    interpretation="Efficiency in using assets"
                    icon={Briefcase}
                    tooltip="Measures how profitably a company uses its assets. Higher is better."
                />
                
                {/* Leverage */}
                <RatioCard
                    title="Debt-to-Equity Ratio"
                    value={debtToEquityRatio}
                    interpretation={debtToEquityRatio > 1 ? "More debt than equity" : "Less debt than equity"}
                    icon={TrendingDown}
                    idealRange="< 1.5"
                    tooltip="Indicates the proportion of company financing that comes from debt versus equity. A lower ratio is generally safer."
                />

                 {/* Efficiency */}
                 <RatioCard
                    title="Asset Turnover Ratio"
                    value={assetTurnoverRatio}
                    interpretation="Efficiency of asset use for sales"
                    icon={Activity}
                    tooltip="Measures how efficiently a company uses its assets to generate sales revenue. A higher ratio is generally better."
                />
            </div>
        </div>
    );
}