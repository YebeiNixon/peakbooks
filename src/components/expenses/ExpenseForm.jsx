
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { UploadFile } from '@/api/integrations';
import { Expense } from '@/api/entities';
import { Supplier } from '@/api/entities';
import { BankAccount } from '@/api/entities';
import { User } from '@/api/entities';
import { Branch } from '@/api/entities';
import { Item } from '@/api/entities'; // New import for Item entity
import { useToast } from '@/components/ui/use-toast';
import TransactionAutomationService from '../services/TransactionAutomationService'; // Keeping existing import
import { Save, X, Loader2, Plus, Search, Edit } from 'lucide-react'; // Added Search, Edit
import { format } from 'date-fns';
import { motion } from 'framer-motion'; // New import for motion

// Quick Supplier Creation Form
const QuickSupplierForm = ({ onSupplierCreated, onCancel }) => {
  const [supplierData, setSupplierData] = useState({
    supplier_name: '',
    contact_person: '',
    contact_email: '',
    phone_number: '',
    address: '',
    rating: 3
  });
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      // CRITICAL FIX: Add company_id to supplier data
      const user = await User.me();
      if (!user?.company_id) {
        toast({ title: "Error", description: "Company information missing.", variant: "destructive" });
        setIsSaving(false);
        return;
      }

      const supplierWithCompany = {
        ...supplierData,
        company_id: user.company_id // Add required company_id
      };

      const newSupplier = await Supplier.create(supplierWithCompany);
      toast({ title: "Success", description: "Supplier created successfully." });
      onSupplierCreated(newSupplier);
    } catch (error) {
      console.error('Error creating supplier:', error);
      toast({ title: "Error", description: "Failed to create supplier.", variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Add New Supplier</DialogTitle>
      </DialogHeader>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label htmlFor="supplier_name">Supplier Name *</Label>
          <Input
            id="supplier_name"
            value={supplierData.supplier_name}
            onChange={(e) => setSupplierData({...supplierData, supplier_name: e.target.value})}
            placeholder="e.g., Safaricom Ltd"
            required
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="contact_person">Contact Person</Label>
            <Input
              id="contact_person"
              value={supplierData.contact_person}
              onChange={(e) => setSupplierData({...supplierData, contact_person: e.target.value})}
              placeholder="John Doe"
            />
          </div>
          <div>
            <Label htmlFor="contact_email">Email</Label>
            <Input
              id="contact_email"
              type="email"
              value={supplierData.contact_email}
              onChange={(e) => setSupplierData({...supplierData, contact_email: e.target.value})}
              placeholder="john@company.com"
            />
          </div>
        </div>
        <div>
          <Label htmlFor="phone_number">Phone Number</Label>
          <Input
            id="phone_number"
            value={supplierData.phone_number}
            onChange={(e) => setSupplierData({...supplierData, phone_number: e.target.value})}
            placeholder="+254 700 000 000"
          />
        </div>
        <div>
          <Label htmlFor="address">Address</Label>
          <Input
            id="address"
            value={supplierData.address}
            onChange={(e) => setSupplierData({...supplierData, address: e.target.value})}
            placeholder="Physical address"
          />
        </div>
        <div>
          <Label>Rating</Label>
          <div className="flex gap-1 mt-1">
            {[1, 2, 3, 4, 5].map(rating => (
              <button
                key={rating}
                type="button"
                onClick={() => setSupplierData({...supplierData, rating})}
                className={`w-6 h-6 rounded-full ${
                  supplierData.rating >= rating 
                    ? 'bg-yellow-400 text-yellow-900' 
                    : 'bg-gray-200 text-gray-400'
                } flex items-center justify-center text-xs font-bold hover:scale-110 transition-transform`}
              >
                ★
              </button>
            ))}
          </div>
        </div>
        <div className="flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSaving}>
            {isSaving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
            Create Supplier
          </Button>
        </div>
      </form>
    </DialogContent>
  );
};

// Cost of Sales Item Selection Modal
const CostOfSalesModal = ({ open, onOpenChange, onItemsSelected, items, initialSelectedItems }) => {
    const [selectedItems, setSelectedItems] = useState(initialSelectedItems || []);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        setSelectedItems(initialSelectedItems || []);
    }, [initialSelectedItems, open]);

    const filteredItems = items.filter(item => 
        item.item_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.description?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleItemToggle = (item) => {
        setSelectedItems(prev => {
            const exists = prev.find(si => si.item_id === item.id); // Check item_id as per payload structure
            if (exists) {
                return prev.filter(si => si.item_id !== item.id);
            } else {
                // When adding, map to the structure needed for selectedCostItems
                return [...prev, { item_id: item.id, item_name: item.item_name, cost_price: item.cost_price || 0, quantity_affected: 1, description: item.description, current_stock: item.current_stock }];
            }
        });
    };

    const updateItemQuantity = (itemId, quantity) => {
        setSelectedItems(prev => prev.map(item => 
            item.item_id === itemId ? { ...item, quantity_affected: quantity } : item
        ));
    };

    const handleConfirm = () => {
        onItemsSelected(selectedItems);
        onOpenChange(false);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="neu-card border-none max-w-4xl max-h-[80vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle>Select Items Affected by Cost of Sales</DialogTitle>
                    <DialogDescription>
                        Choose which inventory items this expense affects and specify quantities.
                    </DialogDescription>
                </DialogHeader>
                
                <div className="space-y-4 flex-grow overflow-hidden flex flex-col">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-neu-text-secondary" />
                        <Input
                            placeholder="Search items..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-10 neu-inset border-none"
                        />
                    </div>

                    <div className="max-h-96 overflow-y-auto pr-2"> {/* Added pr-2 for scrollbar spacing */}
                        <div className="space-y-2">
                            {filteredItems.length === 0 && (
                                <p className="text-center text-neu-text-secondary py-4">No items found matching your search.</p>
                            )}
                            {filteredItems.map(item => {
                                const isSelected = selectedItems.some(si => si.item_id === item.id);
                                const selectedItem = selectedItems.find(si => si.item_id === item.id);
                                
                                return (
                                    <div key={item.id} className="neu-inset p-4 rounded-lg">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-3">
                                                <Checkbox
                                                    checked={isSelected}
                                                    onCheckedChange={() => handleItemToggle(item)}
                                                />
                                                <div>
                                                    <p className="font-medium text-neu-text-primary">{item.item_name}</p>
                                                    <p className="text-sm text-neu-text-secondary">{item.description}</p>
                                                    <p className="text-xs text-neu-text-secondary">
                                                        Stock: {item.current_stock || 0} | Cost: KES {(item.cost_price || 0).toLocaleString()}
                                                    </p>
                                                </div>
                                            </div>
                                            
                                            {isSelected && (
                                                <div className="flex items-center gap-2">
                                                    <Label className="text-xs">Qty:</Label>
                                                    <Input
                                                        type="number"
                                                        min="1"
                                                        value={selectedItem?.quantity_affected || 1}
                                                        onChange={(e) => updateItemQuantity(item.id, parseInt(e.target.value) || 1)}
                                                        className="w-20 neu-inset border-none text-center"
                                                    />
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {selectedItems.length > 0 && (
                        <div className="neu-card p-4 bg-blue-50 mt-4">
                            <h4 className="font-medium text-neu-text-primary mb-2">
                                Selected Items ({selectedItems.length})
                            </h4>
                            <div className="space-y-1 text-sm">
                                {selectedItems.map(item => (
                                    <div key={item.item_id} className="flex justify-between">
                                        <span>{item.item_name} × {item.quantity_affected}</span>
                                        <span>Cost Impact: KES {((item.cost_price || 0) * item.quantity_affected).toLocaleString()}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                <DialogFooter className="mt-4">
                    <Button variant="outline" onClick={() => onOpenChange(false)} className="neu-button">
                        Cancel
                    </Button>
                    <Button onClick={handleConfirm} className="neu-button-interactive" disabled={selectedItems.length === 0}>
                        Confirm Selection ({selectedItems.length} items)
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

const getInitialExpenseData = (expense) => {
  if (expense) {
    return {
      ...expense,
      expense_date: expense.expense_date ? format(new Date(expense.expense_date), 'yyyy-MM-dd') : format(new Date(), 'yyyy-MM-dd'),
      payment_date: expense.payment_date ? format(new Date(expense.payment_date), 'yyyy-MM-dd') : format(new Date(), 'yyyy-MM-dd'),
      due_date: expense.due_date ? format(new Date(expense.due_date), 'yyyy-MM-dd') : '',
      amount: expense.amount || '',
      status: expense.status || 'paid',
      notes: expense.notes || '', // Added notes to initial data
      cost_of_sales_items: expense.cost_of_sales_items || [], // Added cost_of_sales_items to initial data
    };
  }
  return {
    id: null,
    company_id: '',
    branch_id: '',
    vendor_name: '',
    supplier_id: '',
    expense_date: format(new Date(), 'yyyy-MM-dd'),
    description: '',
    amount: '',
    category: '',
    status: 'paid',
    receipt_url: '',
    payment_date: format(new Date(), 'yyyy-MM-dd'),
    payment_method: 'mpesa',
    bank_account_id: '',
    due_date: '',
    currency: 'KES',
    reference_number: '',
    notes: '', // Added notes for new expense
    cost_of_sales_items: [], // Added cost_of_sales_items for new expense
  };
};

export default function ExpenseForm({ expense, onSave, onCancel }) {
  const [expenseData, setExpenseData] = useState(getInitialExpenseData(expense));
  const [isLoading, setIsLoading] = useState(false);
  const [receiptFile, setReceiptFile] = useState(null);
  const [bankAccounts, setBankAccounts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [isSupplierDialogOpen, setIsSupplierDialogOpen] = useState(false);
  const { toast } = useToast();
  
  const [items, setItems] = useState([]); // New state for items
  const [showCostOfSalesModal, setShowCostOfSalesModal] = useState(false); // New state for modal visibility
  const [selectedCostItems, setSelectedCostItems] = useState(expense?.cost_of_sales_items || []); // New state for selected cost items

  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const user = await User.me();
        if (user && user.company_id && !expense) {
          const branches = await Branch.filter({ company_id: user.company_id });
          const headOfficeBranch = branches.find(b => b.is_head_office) || branches[0];
          
          setExpenseData(prev => ({
            ...prev, 
            company_id: user.company_id,
            branch_id: headOfficeBranch?.id || ''
          }));
        }

        // Load suppliers, bank accounts, and items concurrently
        const [supplierData, accounts, itemsData] = await Promise.all([
          Supplier.list(),
          BankAccount.list(),
          Item.list() // Fetch items
        ]);
        
        setSuppliers(supplierData || []);
        setBankAccounts(accounts || []);
        setItems(itemsData || []); // Set items
      } catch (error) {
        console.error("Error loading initial data:", error);
        toast({ title: "Error", description: "Failed to load necessary data.", variant: "destructive" });
      }
    };
    loadInitialData();
  }, [expense]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setExpenseData(prev => ({ ...prev, [name]: value }));
  };

  const handleSelectChange = (name, value) => {
    setExpenseData(prev => ({ ...prev, [name]: value }));
  };

  const handleSupplierChange = (supplierId) => {
    const selectedSupplier = suppliers.find(s => s.id === supplierId);
    setExpenseData(prev => ({
      ...prev,
      supplier_id: supplierId,
      vendor_name: selectedSupplier ? selectedSupplier.supplier_name : ''
    }));
  };

  const handleSupplierCreated = (newSupplier) => {
    setSuppliers(prev => [...prev, newSupplier]);
    setExpenseData(prev => ({
      ...prev,
      supplier_id: newSupplier.id,
      vendor_name: newSupplier.supplier_name
    }));
    setIsSupplierDialogOpen(false);
    toast({ title: "Success", description: "Supplier added and selected." });
  };

  const handleFileChange = (e) => {
    setReceiptFile(e.target.files[0]);
  };

  // Handle category change to show cost of sales modal
  const handleCategoryChange = (category) => {
    setExpenseData(prev => ({ ...prev, category }));
    
    if (category === 'cost_of_sales') {
      setShowCostOfSalesModal(true);
    }
  };

  const handleCostItemsSelected = (selectedItems) => {
    setSelectedCostItems(selectedItems);
    // Construct a note based on selected items
    const itemsNotes = selectedItems.map(item => `${item.item_name} (Qty: ${item.quantity_affected})`).join(', ');
    setExpenseData(prev => ({
      ...prev,
      cost_of_sales_items: selectedItems, // Store the full selected items for re-editing
      notes: itemsNotes ? `Items affected: ${itemsNotes}` : ''
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!expenseData.description || !expenseData.amount || !expenseData.category) {
      toast({
        title: "Missing fields",
        description: "Please fill in description, amount, and category.",
        variant: "destructive",
      });
      return;
    }
    
    if (isNaN(parseFloat(expenseData.amount))) {
      toast({
        title: "Invalid Amount",
        description: "Please enter a valid number for the amount.",
        variant: "destructive",
      });
      return;
    }

    // CRITICAL FIX: Validate bank account balance for paid expenses
    if (expenseData.status === 'paid' && expenseData.bank_account_id) {
      const selectedAccount = bankAccounts.find(acc => acc.id === expenseData.bank_account_id);
      const expenseAmount = parseFloat(expenseData.amount);
      
      if (selectedAccount && selectedAccount.current_balance < expenseAmount) {
        toast({
          title: "Insufficient Balance",
          description: `Account ${selectedAccount.account_name} has balance of ${selectedAccount.currency || 'KES'} ${selectedAccount.current_balance.toLocaleString()}. Cannot pay expense of ${expenseData.currency || 'KES'} ${expenseAmount.toLocaleString()}. Please ensure bank reconciliation is up to date.`,
          variant: "destructive"
        });
        return;
      }
    }

    setIsLoading(true);

    let finalReceiptUrl = expenseData.receipt_url;

    try {
      if (receiptFile) {
        const { file_url } = await UploadFile({ file: receiptFile });
        finalReceiptUrl = file_url;
      }

      const user = await User.me();
      if (!user?.company_id) {
          toast({ title: "Error", description: "Company information missing.", variant: "destructive" });
          setIsLoading(false); 
          return;
      }

      let branchId = expenseData.branch_id;
      if (!branchId) {
        const branches = await Branch.filter({ company_id: user.company_id });
        const headOfficeBranch = branches.find(b => b.is_head_office) || branches[0];
        branchId = headOfficeBranch?.id;
        
        if (!branchId) {
          toast({ title: "Error", description: "No branch found. Please set up branches in settings.", variant: "destructive" });
          setIsLoading(false);
          return;
        }
      }

      const expensePayload = {
          id: expense?.id || null, // Include id for update operation in parent, or null for new
          branch_id: branchId,
          expense_date: expenseData.expense_date,
          supplier_id: expenseData.supplier_id,
          description: expenseData.description,
          amount: parseFloat(expenseData.amount),
          category: expenseData.category,
          status: expenseData.status || 'unpaid', 
          receipt_url: finalReceiptUrl,
          currency: expenseData.currency || 'KES', 
          reference_number: expenseData.reference_number || '', 
          payment_date: expenseData.payment_date,
          payment_method: expenseData.payment_method,
          bank_account_id: expenseData.bank_account_id,
          due_date: expenseData.due_date,
          notes: expenseData.notes, // Included notes
      };

      if (expenseData.category === 'cost_of_sales' && selectedCostItems.length > 0) {
        expensePayload.cost_of_sales_items = selectedCostItems.map(item => ({
            item_id: item.item_id, // Use item_id as per expected backend structure
            quantity_affected: item.quantity_affected,
            cost_impact: (item.cost_price || 0) * item.quantity_affected
        }));
      }
      
      if (typeof onSave === 'function') {
        await onSave(expensePayload);
      } else {
         console.error("onSave prop is not a function or is missing in ExpenseForm");
         toast({title: "Save Error", description: "Could not save the expense. 'onSave' handler is missing or invalid.", variant: "destructive"});
      }

      // If expense is paid, update bank account balance
      if (expenseData.status === 'paid' && expenseData.bank_account_id) {
        const selectedAccount = bankAccounts.find(acc => acc.id === expenseData.bank_account_id);
        if (selectedAccount) {
          await BankAccount.update(expenseData.bank_account_id, {
            ...selectedAccount,
            current_balance: selectedAccount.current_balance - parseFloat(expenseData.amount)
          });
        }
      }

    } catch (error) {
      console.error("Expense form error:", error);
      toast({ title: "Error", description: `Failed to prepare expense data: ${error.message}`, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
    >
      <div className="neu-card w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-neu-text-primary">
              {expense ? 'Edit Expense' : 'Create New Expense'}
            </h2>
            <Button variant="ghost" onClick={onCancel} className="neu-button">
              <X className="w-5 h-5" />
            </Button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="supplier_select">Vendor/Supplier</Label>
                <div className="flex gap-2">
                  <Select value={expenseData.supplier_id} onValueChange={handleSupplierChange}>
                    <SelectTrigger className="flex-1">
                      <SelectValue placeholder="Select or search supplier..." />
                    </SelectTrigger>
                    <SelectContent>
                      {suppliers.map(supplier => (
                        <SelectItem key={supplier.id} value={supplier.id}>
                          <div className="flex flex-col">
                            <span className="font-medium">{supplier.supplier_name}</span>
                            {supplier.contact_email && (
                              <span className="text-xs text-gray-500">{supplier.contact_email}</span>
                            )}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Dialog open={isSupplierDialogOpen} onOpenChange={setIsSupplierDialogOpen}>
                    <DialogTrigger asChild>
                      <Button type="button" variant="outline" size="icon">
                        <Plus className="w-4 h-4" />
                      </Button>
                    </DialogTrigger>
                    <QuickSupplierForm
                      onSupplierCreated={handleSupplierCreated}
                      onCancel={() => setIsSupplierDialogOpen(false)}
                    />
                  </Dialog>
                </div>
                {!expenseData.supplier_id && (
                  <div className="mt-2">
                    <Input
                      name="vendor_name"
                      value={expenseData.vendor_name}
                      onChange={handleChange}
                      placeholder="Or type supplier name manually"
                      className="text-sm"
                    />
                  </div>
                )}
              </div>
              <div>
                <Label htmlFor="expense_date">Expense Date</Label>
                <Input id="expense_date" name="expense_date" type="date" value={expenseData.expense_date} onChange={handleChange} required />
              </div>
            </div>

            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea id="description" name="description" value={expenseData.description} onChange={handleChange} placeholder="e.g., Monthly internet bill" required />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="amount">Amount (KES)</Label>
                <Input id="amount" name="amount" type="number" step="0.01" value={expenseData.amount} onChange={handleChange} placeholder="e.g., 5000" required />
              </div>
              <div>
                <Label htmlFor="category">Category *</Label>
                <Select value={expenseData.category} onValueChange={handleCategoryChange}>
                  <SelectTrigger className="neu-inset border-none">
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent className="neu-card border-none">
                    <SelectItem value="transport">Transport</SelectItem>
                    <SelectItem value="utilities">Utilities</SelectItem>
                    <SelectItem value="office_supplies">Office Supplies</SelectItem>
                    <SelectItem value="marketing">Marketing</SelectItem>
                    <SelectItem value="meals">Meals</SelectItem>
                    <SelectItem value="travel">Travel</SelectItem>
                    <SelectItem value="equipment">Equipment</SelectItem>
                    <SelectItem value="software">Software</SelectItem>
                    <SelectItem value="rent">Rent</SelectItem>
                    <SelectItem value="insurance">Insurance</SelectItem>
                    <SelectItem value="professional_services">Professional Services</SelectItem>
                    <SelectItem value="cost_of_sales">Cost of Sales</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Show selected cost items if category is cost of sales */}
            {expenseData.category === 'cost_of_sales' && selectedCostItems.length > 0 && (
              <div className="neu-inset p-4 rounded-lg">
                <div className="flex justify-between items-center mb-2">
                  <Label className="text-neu-text-primary font-medium">Affected Inventory Items</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowCostOfSalesModal(true)}
                    className="text-neu-accent"
                  >
                    <Edit className="w-4 h-4 mr-1" />
                    Modify
                  </Button>
                </div>
                <div className="space-y-2">
                  {selectedCostItems.map(item => (
                    <div key={item.item_id} className="flex justify-between items-center text-sm">
                      <span>{item.item_name} × {item.quantity_affected}</span>
                      <span className="text-neu-text-secondary">
                        Cost: KES {((item.cost_price || 0) * item.quantity_affected).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            <div>
              <Label htmlFor="status">Status</Label>
              <Select name="status" value={expenseData.status} onValueChange={(value) => handleSelectChange('status', value)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="unpaid">Unpaid</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {expenseData.status === 'paid' && (
              <div className="p-4 border rounded-md bg-slate-50 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="payment_date">Payment Date</Label>
                    <Input id="payment_date" name="payment_date" type="date" value={expenseData.payment_date} onChange={handleChange} />
                  </div>
                  <div>
                    <Label htmlFor="bank_account_id">Paid From Account</Label>
                    <Select name="bank_account_id" value={expenseData.bank_account_id} onValueChange={(value) => handleSelectChange('bank_account_id', value)}>
                      <SelectTrigger><SelectValue placeholder="Select account" /></SelectTrigger>
                      <SelectContent>
                        {bankAccounts.map(account => (
                          <SelectItem key={account.id} value={account.id}>
                            <div className="flex flex-col">
                              <span className="font-medium">{account.account_name}</span>
                              <span className="text-xs text-gray-500">{account.bank_name} - {account.account_number}</span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {bankAccounts.length === 0 && (
                      <p className="text-xs text-amber-600 mt-1">
                        No bank accounts found. Set up your accounts in Settings → Banking.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {expenseData.status === 'unpaid' && (
              <div className="p-4 border rounded-md bg-amber-50 space-y-4">
                <div>
                    <Label htmlFor="due_date">Due Date</Label>
                    <Input id="due_date" name="due_date" type="date" value={expenseData.due_date} onChange={handleChange} />
                  </div>
              </div>
            )}

            <div>
              <Label htmlFor="reference_number">Reference Number (Optional)</Label>
              <Input id="reference_number" name="reference_number" value={expenseData.reference_number} onChange={handleChange} placeholder="e.g., INV-2023-001" />
            </div>

            <div>
              <Label htmlFor="receipt">Attach Receipt</Label>
              <Input id="receipt" type="file" onChange={handleFileChange} />
              {expenseData.receipt_url && !receiptFile && (
                <a href={expenseData.receipt_url} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline mt-1 block">
                  View current receipt
                </a>
              )}
            </div>

            <div className="flex justify-end gap-4 pt-4">
              <Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>
                <X className="w-4 h-4 mr-2" /> Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                {expense?.id ? 'Save Changes' : 'Create Expense'}
              </Button>
            </div>
          </form>
        </div>
      </div>

      {/* Cost of Sales Modal */}
      <CostOfSalesModal
        open={showCostOfSalesModal}
        onOpenChange={setShowCostOfSalesModal}
        onItemsSelected={handleCostItemsSelected}
        items={items}
        initialSelectedItems={selectedCostItems}
      />
    </motion.div>
  );
}
