
import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowUpRight, ArrowDownRight, Minus } from "lucide-react";

// Define styles for different change types outside the component to avoid re-creation on render
const changeStyles = {
  positive: 'text-green-600',
  negative: 'text-red-600',
  neutral: 'text-gray-600', // Added for consistency if a neutral state is desired for 'Minus'
};

const iconStyles = {
  positive: 'bg-green-100 text-green-600', // Assuming text-color applies to the icon inside
  negative: 'bg-red-100 text-red-600',
  neutral: 'bg-gray-100 text-gray-600',
};

export default function MetricCard({ 
  title, 
  value, 
  change, 
  changeType = 'positive', // Default to positive as per outline
  icon: Icon, 
  loading = false,
  formatter = (val) => val?.toLocaleString() || '0'
}) {

  // Ensure consistent formatting for currency values
  const formatValue = (val) => {
    if (typeof val === 'number') {
      if (title.toLowerCase().includes('outstanding') || title.toLowerCase().includes('receivable')) {
        return `KES ${val.toLocaleString()}`;
      }
      return formatter(val);
    }
    return val || '0';
  };

  // Determine which change icon to use
  const ChangeIcon = 
    changeType === 'positive' ? ArrowUpRight : 
    changeType === 'negative' ? ArrowDownRight : 
    Minus; // For neutral or other cases

  return (
    <Card className="neu-card hover:shadow-lg transition-all duration-300">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <p className="text-sm font-medium text-neu-text-secondary tracking-wide uppercase">
              {title}
            </p>
            {loading ? (
              <div className="animate-pulse h-8 bg-gray-200 rounded w-24"></div>
            ) : (
              <div className="text-2xl font-bold text-neu-text-primary">
                {formatValue(value)}
              </div>
            )}
            {change !== undefined && !loading && (
              <div className={`flex items-center text-sm ${changeStyles[changeType] || changeStyles.neutral}`}>
                <span className="flex items-center">
                  <ChangeIcon className="w-4 h-4 mr-1" />
                  {Math.abs(change)}%
                </span>
                <span className="ml-1 text-neu-text-secondary">vs last month</span>
              </div>
            )}
          </div>
          <div className={`p-3 rounded-2xl ${iconStyles[changeType] || iconStyles.neutral} transition-colors`}>
            <Icon className="w-6 h-6" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
