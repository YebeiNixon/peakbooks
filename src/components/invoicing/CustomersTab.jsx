import React, { useState, useEffect, useCallback } from 'react';
import { Customer } from '@/api/entities';
import { User } from '@/api/entities';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Search, Edit, Trash2, MoreHorizontal, Mail, Phone, User as UserIcon, Users, FileArchive, Eye, Upload, FileText, Settings, Send } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import AuditLogger from '../utils/AuditLogger';
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import CustomerFormModal from './CustomerFormModal';
import CustomerDocumentManager from './CustomerDocumentManager';
import CustomerStatementView from './CustomerStatementView';

// Simple custom dropdown to avoid portal issues
const CustomerActionMenu = ({ customer, onEdit, onView, onDelete, onManageDocuments, onSendStatement, onEnablePortal, children }) => {
    const [isOpen, setIsOpen] = useState(false);
    const menuRef = React.useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    return (
        <div className="relative" ref={menuRef}>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setIsOpen(!isOpen)}>
                <MoreHorizontal className="h-4 w-4" />
            </Button>
            {isOpen && (
                <div 
                    className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg z-20 border p-1"
                    onClick={() => setIsOpen(false)}
                >
                    <div className="px-3 py-1 text-xs text-gray-500">Customer Actions</div>
                    <button
                        onClick={() => onView(customer)}
                        className="w-full text-left flex items-center px-3 py-2 text-sm text-gray-700 rounded-md hover:bg-gray-100"
                    >
                        <Eye className="mr-2 h-4 w-4" /> View Details
                    </button>
                    <button
                        onClick={() => onEdit(customer)}
                        className="w-full text-left flex items-center px-3 py-2 text-sm text-gray-700 rounded-md hover:bg-gray-100"
                    >
                        <Edit className="mr-2 h-4 w-4" /> Edit Customer
                    </button>
                    <div className="border-t my-1"></div>
                    <div className="px-3 py-1 text-xs text-gray-500">Documents & Communication</div>
                    <button
                        onClick={() => onManageDocuments(customer)}
                        className="w-full text-left flex items-center px-3 py-2 text-sm text-gray-700 rounded-md hover:bg-gray-100"
                    >
                        <FileArchive className="mr-2 h-4 w-4" /> Manage Documents
                    </button>
                    <button
                        onClick={() => onSendStatement(customer)}
                        className="w-full text-left flex items-center px-3 py-2 text-sm text-gray-700 rounded-md hover:bg-gray-100"
                    >
                        <FileText className="mr-2 h-4 w-4" /> Send Statement
                    </button>
                    <button
                        onClick={() => onEnablePortal(customer)}
                        className="w-full text-left flex items-center px-3 py-2 text-sm text-gray-700 rounded-md hover:bg-gray-100"
                    >
                        <Settings className="mr-2 h-4 w-4" /> Enable Client Portal
                    </button>
                    <div className="border-t my-1"></div>
                    <div className="px-3 py-1 text-xs text-gray-500">Management</div>
                    <button
                        onClick={() => onDelete(customer.id)}
                        className="w-full text-left flex items-center px-3 py-2 text-sm text-red-600 rounded-md hover:bg-red-50"
                    >
                        <Trash2 className="mr-2 h-4 w-4" /> Delete Customer
                    </button>
                </div>
            )}
        </div>
    );
};

export default function CustomersTab() {
    const [customers, setCustomers] = useState([]);
    const [accountManagers, setAccountManagers] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingCustomer, setEditingCustomer] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [currentUser, setCurrentUser] = useState(null);
    const [showDocManager, setShowDocManager] = useState(false);
    const [customerForDocs, setCustomerForDocs] = useState(null);
    const [showStatement, setShowStatement] = useState(false);
    const [customerForStatement, setCustomerForStatement] = useState(null);
    const [showBulkUpload, setShowBulkUpload] = useState(false);
    const { toast } = useToast();

    const loadCurrentUser = useCallback(async () => {
        try {
            const user = await User.me();
            setCurrentUser(user);
        } catch (error) {
            console.error('Error loading current user:', error);
        }
    }, []);

    const loadAccountManagers = useCallback(async () => {
        try {
            const user = await User.me();
            if (!user.company_id) return;
            const users = await User.filter({ company_id: user.company_id, app_role: 'Account Manager' });
            setAccountManagers(users);
        } catch (error) {
            console.error('Error loading account managers:', error);
        }
    }, []);

    const loadCustomers = useCallback(async () => {
        setIsLoading(true);
        try {
            const user = await User.me();
            if (!user.company_id) {
                setCustomers([]);
                return;
            }
            
            let fetchedCustomers = await Customer.filter({ company_id: user.company_id });

            if (user.app_role === 'Account Manager') {
                fetchedCustomers = fetchedCustomers.filter(customer =>
                    customer.assigned_account_manager === user.email
                );
            }

            setCustomers(fetchedCustomers);
        } catch (error) {
            console.error('Error loading customers:', error);
            toast({ title: "Error", description: "Failed to load customers.", variant: "destructive" });
        } finally {
            setIsLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        loadCurrentUser();
        loadAccountManagers();
        loadCustomers();
    }, [loadCurrentUser, loadAccountManagers, loadCustomers]);
    
    const handleDeleteCustomer = async (customerId) => {
        if (window.confirm("Are you sure you want to delete this customer? This action cannot be undone.")) {
            try {
                await Customer.delete(customerId);
                toast({ title: 'Customer deleted successfully' });
                await AuditLogger.logDelete('Customer', customerId, '');
                loadCustomers();
            } catch (error) {
                console.error('Error deleting customer:', error);
                toast({
                    title: "Error",
                    description: "Failed to delete customer. They may have associated invoices or transactions.",
                    variant: "destructive"
                });
            }
        }
    };

    const handleViewCustomer = (customer) => {
        // For now, just show customer details in a toast
        // This could be expanded to a proper detail view modal
        toast({
            title: `Customer: ${customer.customer_name}`,
            description: `Email: ${customer.email || 'N/A'}, Phone: ${customer.phone_number || 'N/A'}`
        });
    };

    const handleManageDocuments = (customer) => {
        setCustomerForDocs(customer);
        setShowDocManager(true);
    };

    const handleSendStatement = (customer) => {
        setCustomerForStatement(customer);
        setShowStatement(true);
    };

    const handleEnablePortal = (customer) => {
        // This would enable client portal access for the customer
        toast({
            title: "Client Portal",
            description: `Client portal access will be enabled for ${customer.customer_name}. This feature is coming soon.`
        });
    };

    const handleSaveCustomer = async (formData, customerId) => {
        try {
            let customer;
            if (customerId) {
                // Update existing customer
                customer = await Customer.update(customerId, formData);
                toast({ title: 'Customer updated successfully' });
                await AuditLogger.logUpdate('Customer', customerId, '', formData);
            } else {
                // Create new customer
                const user = await User.me();
                customer = await Customer.create({ ...formData, company_id: user.company_id });
                toast({ title: 'Customer created successfully' });
                await AuditLogger.logCreate('Customer', customer.id, '', formData);
            }
            setShowForm(false);
            setEditingCustomer(null);
            loadCustomers();
        } catch (error) {
            console.error('Error saving customer:', error);
            toast({
                title: "Error",
                description: `Failed to save customer: ${error.message || 'Unknown error'}`,
                variant: "destructive"
            });
        }
    };

    const handleCreateCustomer = () => {
        // Close any other modals first
        setShowDocManager(false);
        setShowStatement(false);
        setEditingCustomer(null);
        setShowForm(true);
    };

    const handleEditCustomer = (customer) => {
        // Close any other modals first
        setShowDocManager(false);
        setShowStatement(false);
        setEditingCustomer(customer);
        setShowForm(true);
    };

    const handleCloseForm = () => {
        setShowForm(false);
        setEditingCustomer(null);
    };

    const filteredCustomers = customers.filter(customer =>
        (customer.customer_name && customer.customer_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (customer.email && customer.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (customer.phone_number && customer.phone_number.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    const canManageCustomers = currentUser && ['Director', 'Accountant', 'Manager'].includes(currentUser.app_role);
    
    if (showDocManager) {
        return <CustomerDocumentManager 
                    customer={customerForDocs} 
                    onBack={() => setShowDocManager(false)} 
               />;
    }

    if (showStatement) {
        return <CustomerStatementView 
                    customer={customerForStatement} 
                    onBack={() => setShowStatement(false)} 
               />;
    }

    return (
        <div className="space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="relative flex-1 max-w-sm w-full">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <Input
                        placeholder="Search customers..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10 w-full"
                    />
                </div>
                {canManageCustomers && (
                    <div className="flex gap-2">
                        <Button onClick={handleCreateCustomer} className="bg-blue-600 hover:bg-blue-700">
                            <Plus className="w-4 h-4 mr-2" />
                            Add Customer
                        </Button>
                    </div>
                )}
            </div>

            {isLoading ? (
                <div className="space-y-4">
                    {[1, 2, 3].map(i => (
                        <div key={i} className="p-4 border rounded-lg animate-pulse">
                            <div className="h-4 bg-gray-200 rounded w-1/4 mb-2"></div>
                            <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                        </div>
                    ))}
                </div>
            ) : filteredCustomers.length > 0 ? (
                <div className="grid gap-4">
                    {filteredCustomers.map((customer) => (
                        <Card key={customer.id} className="p-4">
                            <div className="flex justify-between items-start">
                                <div className="flex-1">
                                    <h3 className="font-semibold text-lg">{customer.customer_name}</h3>
                                    {customer.email && (
                                        <p className="text-sm text-gray-600 flex items-center mt-1">
                                            <Mail className="w-3 h-3 mr-1" /> {customer.email}
                                        </p>
                                    )}
                                    {customer.phone_number && (
                                        <p className="text-sm text-gray-600 flex items-center mt-1">
                                            <Phone className="w-3 h-3 mr-1" /> {customer.phone_number}
                                        </p>
                                    )}
                                    {customer.assigned_account_manager && (
                                        <Badge variant="outline" className="mt-2 text-xs">
                                            <UserIcon className="w-3 h-3 mr-1" /> 
                                            {accountManagers.find(m => m.email === customer.assigned_account_manager)?.full_name || customer.assigned_account_manager}
                                        </Badge>
                                    )}
                                    {customer.opening_balance && customer.opening_balance !== 0 && (
                                        <Badge variant="outline" className="mt-2 ml-2 text-xs">
                                            Opening Balance: KES {customer.opening_balance.toLocaleString()}
                                        </Badge>
                                    )}
                                </div>
                                {canManageCustomers && (
                                    <CustomerActionMenu
                                        customer={customer}
                                        onEdit={handleEditCustomer}
                                        onView={handleViewCustomer}
                                        onDelete={handleDeleteCustomer}
                                        onManageDocuments={handleManageDocuments}
                                        onSendStatement={handleSendStatement}
                                        onEnablePortal={handleEnablePortal}
                                    />
                                )}
                            </div>
                        </Card>
                    ))}
                </div>
            ) : (
                <div className="text-center py-8 text-gray-500">
                    <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>No customers found matching your search.</p>
                    {canManageCustomers && (
                        <Button onClick={handleCreateCustomer} className="mt-4">
                            <Plus className="w-4 h-4 mr-2" />
                            Add Your First Customer
                        </Button>
                    )}
                </div>
            )}

            {/* Customer Form Modal */}
            <CustomerFormModal
                isOpen={showForm}
                customer={editingCustomer}
                accountManagers={accountManagers}
                onSave={handleSaveCustomer}
                onCancel={handleCloseForm}
            />
        </div>
    );
}