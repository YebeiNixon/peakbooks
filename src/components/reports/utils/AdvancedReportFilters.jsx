import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Calendar, Filter, X, Save, FolderOpen } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { format } from "date-fns";
import { useToast } from "@/components/ui/use-toast";

export default function AdvancedReportFilters({ 
    onFiltersChange, 
    availableCustomers = [], 
    availableSuppliers = [], 
    availableAccounts = [],
    availableCategories = [],
    reportType = 'general'
}) {
    const [filters, setFilters] = useState({
        dateRange: {
            type: 'this_year',
            customStartDate: null,
            customEndDate: null
        },
        accounts: [],
        customers: [],
        suppliers: [],
        categories: [],
        amountRange: {
            min: '',
            max: ''
        },
        status: 'all',
        includeInactive: false,
        groupBy: 'none',
        sortBy: 'date',
        sortOrder: 'desc'
    });

    const [savedFilters, setSavedFilters] = useState([]);
    const [showSaveDialog, setShowSaveDialog] = useState(false);
    const [filterName, setFilterName] = useState('');
    const { toast } = useToast();

    const dateRangeOptions = [
        { value: 'today', label: 'Today' },
        { value: 'yesterday', label: 'Yesterday' },
        { value: 'this_week', label: 'This Week' },
        { value: 'last_week', label: 'Last Week' },
        { value: 'this_month', label: 'This Month' },
        { value: 'last_month', label: 'Last Month' },
        { value: 'this_quarter', label: 'This Quarter' },
        { value: 'last_quarter', label: 'Last Quarter' },
        { value: 'this_year', label: 'This Year' },
        { value: 'last_year', label: 'Last Year' },
        { value: 'custom', label: 'Custom Range' }
    ];

    const groupByOptions = {
        'profit_loss': [
            { value: 'none', label: 'No Grouping' },
            { value: 'month', label: 'By Month' },
            { value: 'quarter', label: 'By Quarter' },
            { value: 'category', label: 'By Category' }
        ],
        'sales': [
            { value: 'none', label: 'No Grouping' },
            { value: 'customer', label: 'By Customer' },
            { value: 'item', label: 'By Item' },
            { value: 'month', label: 'By Month' }
        ],
        'expenses': [
            { value: 'none', label: 'No Grouping' },
            { value: 'supplier', label: 'By Supplier' },
            { value: 'category', label: 'By Category' },
            { value: 'month', label: 'By Month' }
        ],
        'general': [
            { value: 'none', label: 'No Grouping' },
            { value: 'month', label: 'By Month' },
            { value: 'category', label: 'By Category' }
        ]
    };

    useEffect(() => {
        onFiltersChange(filters);
    }, [filters, onFiltersChange]);

    useEffect(() => {
        // Load saved filters from localStorage
        const saved = localStorage.getItem('reportFilters');
        if (saved) {
            try {
                setSavedFilters(JSON.parse(saved));
            } catch (error) {
                console.error('Failed to load saved filters:', error);
            }
        }
    }, []);

    const handleFilterChange = (key, value) => {
        setFilters(prev => ({
            ...prev,
            [key]: value
        }));
    };

    const handleNestedFilterChange = (parentKey, childKey, value) => {
        setFilters(prev => ({
            ...prev,
            [parentKey]: {
                ...prev[parentKey],
                [childKey]: value
            }
        }));
    };

    const handleMultiSelectChange = (key, value, checked) => {
        setFilters(prev => ({
            ...prev,
            [key]: checked 
                ? [...prev[key], value]
                : prev[key].filter(item => item !== value)
        }));
    };

    const clearAllFilters = () => {
        setFilters({
            dateRange: {
                type: 'this_year',
                customStartDate: null,
                customEndDate: null
            },
            accounts: [],
            customers: [],
            suppliers: [],
            categories: [],
            amountRange: {
                min: '',
                max: ''
            },
            status: 'all',
            includeInactive: false,
            groupBy: 'none',
            sortBy: 'date',
            sortOrder: 'desc'
        });
    };

    const saveFilters = () => {
        if (!filterName.trim()) {
            toast({
                title: "Filter Name Required",
                description: "Please enter a name for your filter preset",
                variant: "destructive"
            });
            return;
        }

        const newSavedFilter = {
            id: Date.now().toString(),
            name: filterName,
            filters: { ...filters },
            createdAt: new Date().toISOString()
        };

        const updatedSaved = [...savedFilters, newSavedFilter];
        setSavedFilters(updatedSaved);
        localStorage.setItem('reportFilters', JSON.stringify(updatedSaved));

        toast({
            title: "Filter Saved",
            description: `Filter preset "${filterName}" has been saved`
        });

        setShowSaveDialog(false);
        setFilterName('');
    };

    const loadSavedFilter = (savedFilter) => {
        setFilters(savedFilter.filters);
        toast({
            title: "Filter Loaded",
            description: `Applied filter preset "${savedFilter.name}"`
        });
    };

    const deleteSavedFilter = (filterId) => {
        const updatedSaved = savedFilters.filter(f => f.id !== filterId);
        setSavedFilters(updatedSaved);
        localStorage.setItem('reportFilters', JSON.stringify(updatedSaved));
        
        toast({
            title: "Filter Deleted",
            description: "Filter preset has been removed"
        });
    };

    const getActiveFiltersCount = () => {
        let count = 0;
        if (filters.dateRange.type !== 'this_year') count++;
        if (filters.accounts.length > 0) count++;
        if (filters.customers.length > 0) count++;
        if (filters.suppliers.length > 0) count++;
        if (filters.categories.length > 0) count++;
        if (filters.amountRange.min || filters.amountRange.max) count++;
        if (filters.status !== 'all') count++;
        if (filters.includeInactive) count++;
        if (filters.groupBy !== 'none') count++;
        return count;
    };

    return (
        <Card className="neu-card">
            <CardHeader>
                <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                        <Filter className="w-5 h-5 text-neu-accent" />
                        <CardTitle>Advanced Filters</CardTitle>
                        {getActiveFiltersCount() > 0 && (
                            <Badge variant="secondary">
                                {getActiveFiltersCount()} active
                            </Badge>
                        )}
                    </div>
                    <div className="flex gap-2">
                        {savedFilters.length > 0 && (
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button variant="outline" size="sm">
                                        <FolderOpen className="w-4 h-4 mr-2" />
                                        Saved Filters
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-80">
                                    <div className="space-y-2">
                                        <h4 className="font-medium">Saved Filter Presets</h4>
                                        {savedFilters.map((savedFilter) => (
                                            <div key={savedFilter.id} className="flex items-center justify-between p-2 border rounded">
                                                <div>
                                                    <div className="font-medium">{savedFilter.name}</div>
                                                    <div className="text-xs text-gray-500">
                                                        {format(new Date(savedFilter.createdAt), 'MMM dd, yyyy')}
                                                    </div>
                                                </div>
                                                <div className="flex gap-1">
                                                    <Button size="sm" variant="ghost" onClick={() => loadSavedFilter(savedFilter)}>
                                                        Load
                                                    </Button>
                                                    <Button size="sm" variant="ghost" onClick={() => deleteSavedFilter(savedFilter.id)}>
                                                        <X className="w-3 h-3" />
                                                    </Button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </PopoverContent>
                            </Popover>
                        )}
                        <Button variant="outline" size="sm" onClick={() => setShowSaveDialog(true)}>
                            <Save className="w-4 h-4 mr-2" />
                            Save Filters
                        </Button>
                        <Button variant="outline" size="sm" onClick={clearAllFilters}>
                            Clear All
                        </Button>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="space-y-6">
                {/* Date Range */}
                <div className="space-y-2">
                    <Label>Date Range</Label>
                    <div className="flex gap-2">
                        <Select 
                            value={filters.dateRange.type} 
                            onValueChange={(value) => handleNestedFilterChange('dateRange', 'type', value)}
                        >
                            <SelectTrigger className="flex-1">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {dateRangeOptions.map(option => (
                                    <SelectItem key={option.value} value={option.value}>
                                        {option.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        
                        {filters.dateRange.type === 'custom' && (
                            <>
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button variant="outline">
                                            <Calendar className="w-4 h-4 mr-2" />
                                            {filters.dateRange.customStartDate 
                                                ? format(filters.dateRange.customStartDate, 'MMM dd, yyyy')
                                                : 'Start Date'
                                            }
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0">
                                        <CalendarComponent
                                            mode="single"
                                            selected={filters.dateRange.customStartDate}
                                            onSelect={(date) => handleNestedFilterChange('dateRange', 'customStartDate', date)}
                                        />
                                    </PopoverContent>
                                </Popover>
                                
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button variant="outline">
                                            <Calendar className="w-4 h-4 mr-2" />
                                            {filters.dateRange.customEndDate 
                                                ? format(filters.dateRange.customEndDate, 'MMM dd, yyyy')
                                                : 'End Date'
                                            }
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0">
                                        <CalendarComponent
                                            mode="single"
                                            selected={filters.dateRange.customEndDate}
                                            onSelect={(date) => handleNestedFilterChange('dateRange', 'customEndDate', date)}
                                        />
                                    </PopoverContent>
                                </Popover>
                            </>
                        )}
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {/* Customers Filter */}
                    {availableCustomers.length > 0 && (
                        <div className="space-y-2">
                            <Label>Customers ({filters.customers.length} selected)</Label>
                            <div className="max-h-32 overflow-y-auto border rounded p-2 space-y-1">
                                {availableCustomers.map(customer => (
                                    <div key={customer.id} className="flex items-center space-x-2">
                                        <Checkbox
                                            id={`customer-${customer.id}`}
                                            checked={filters.customers.includes(customer.id)}
                                            onCheckedChange={(checked) => 
                                                handleMultiSelectChange('customers', customer.id, checked)
                                            }
                                        />
                                        <Label htmlFor={`customer-${customer.id}`} className="text-sm">
                                            {customer.customer_name}
                                        </Label>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Suppliers Filter */}
                    {availableSuppliers.length > 0 && (
                        <div className="space-y-2">
                            <Label>Suppliers ({filters.suppliers.length} selected)</Label>
                            <div className="max-h-32 overflow-y-auto border rounded p-2 space-y-1">
                                {availableSuppliers.map(supplier => (
                                    <div key={supplier.id} className="flex items-center space-x-2">
                                        <Checkbox
                                            id={`supplier-${supplier.id}`}
                                            checked={filters.suppliers.includes(supplier.id)}
                                            onCheckedChange={(checked) => 
                                                handleMultiSelectChange('suppliers', supplier.id, checked)
                                            }
                                        />
                                        <Label htmlFor={`supplier-${supplier.id}`} className="text-sm">
                                            {supplier.supplier_name}
                                        </Label>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Categories Filter */}
                    {availableCategories.length > 0 && (
                        <div className="space-y-2">
                            <Label>Categories ({filters.categories.length} selected)</Label>
                            <div className="max-h-32 overflow-y-auto border rounded p-2 space-y-1">
                                {availableCategories.map(category => (
                                    <div key={category} className="flex items-center space-x-2">
                                        <Checkbox
                                            id={`category-${category}`}
                                            checked={filters.categories.includes(category)}
                                            onCheckedChange={(checked) => 
                                                handleMultiSelectChange('categories', category, checked)
                                            }
                                        />
                                        <Label htmlFor={`category-${category}`} className="text-sm capitalize">
                                            {category.replace('_', ' ')}
                                        </Label>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Amount Range */}
                <div className="space-y-2">
                    <Label>Amount Range (KES)</Label>
                    <div className="flex gap-2">
                        <Input
                            type="number"
                            placeholder="Min amount"
                            value={filters.amountRange.min}
                            onChange={(e) => handleNestedFilterChange('amountRange', 'min', e.target.value)}
                        />
                        <Input
                            type="number"
                            placeholder="Max amount"
                            value={filters.amountRange.max}
                            onChange={(e) => handleNestedFilterChange('amountRange', 'max', e.target.value)}
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Status Filter */}
                    <div className="space-y-2">
                        <Label>Status</Label>
                        <Select value={filters.status} onValueChange={(value) => handleFilterChange('status', value)}>
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Status</SelectItem>
                                <SelectItem value="active">Active</SelectItem>
                                <SelectItem value="inactive">Inactive</SelectItem>
                                <SelectItem value="pending">Pending</SelectItem>
                                <SelectItem value="completed">Completed</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Group By */}
                    <div className="space-y-2">
                        <Label>Group By</Label>
                        <Select value={filters.groupBy} onValueChange={(value) => handleFilterChange('groupBy', value)}>
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {(groupByOptions[reportType] || groupByOptions.general).map(option => (
                                    <SelectItem key={option.value} value={option.value}>
                                        {option.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Sort Options */}
                    <div className="space-y-2">
                        <Label>Sort By</Label>
                        <div className="flex gap-2">
                            <Select value={filters.sortBy} onValueChange={(value) => handleFilterChange('sortBy', value)}>
                                <SelectTrigger className="flex-1">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="date">Date</SelectItem>
                                    <SelectItem value="amount">Amount</SelectItem>
                                    <SelectItem value="name">Name</SelectItem>
                                    <SelectItem value="status">Status</SelectItem>
                                </SelectContent>
                            </Select>
                            <Select value={filters.sortOrder} onValueChange={(value) => handleFilterChange('sortOrder', value)}>
                                <SelectTrigger className="w-24">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="asc">Asc</SelectItem>
                                    <SelectItem value="desc">Desc</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </div>

                {/* Additional Options */}
                <div className="flex items-center space-x-2">
                    <Checkbox
                        id="includeInactive"
                        checked={filters.includeInactive}
                        onCheckedChange={(checked) => handleFilterChange('includeInactive', checked)}
                    />
                    <Label htmlFor="includeInactive">Include inactive records</Label>
                </div>
            </CardContent>

            {/* Save Filter Dialog */}
            {showSaveDialog && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white p-6 rounded-lg w-96">
                        <h3 className="text-lg font-medium mb-4">Save Filter Preset</h3>
                        <Input
                            placeholder="Enter filter name..."
                            value={filterName}
                            onChange={(e) => setFilterName(e.target.value)}
                            className="mb-4"
                        />
                        <div className="flex justify-end gap-2">
                            <Button variant="outline" onClick={() => setShowSaveDialog(false)}>
                                Cancel
                            </Button>
                            <Button onClick={saveFilters}>
                                Save
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </Card>
    );
}