

import React, { useState, useEffect, useCallback } from "react";
import { Link, useLocation, Navigate, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { User } from "@/api/entities";
import { CompanyProfile } from "@/api/entities";
import { UserBranchAccess } from "@/api/entities";
import { Branch } from "@/api/entities";
import AuditLogger from "./components/utils/AuditLogger";
import TransactionAutomationService from "./components/services/TransactionAutomationService";
import {
  Building2,
  Home,
  ArrowLeftRight,
  Receipt,
  FileText,
  CreditCard,
  Users,
  Package,
  BarChart3,
  Settings,
  Menu,
  LogOut,
  ChevronDown,
  FileArchive,
  Bell,
  Search,
  Plus,
  Star,
  Layers,
  Clock,
  Smartphone,
  DollarSign,
  Shield,
  Trophy,
  AlertTriangle,
  RefreshCw,
  FileText as FileTextIcon,
  Receipt as ReceiptIcon,
  UserPlus as UserPlusIcon,
  BrainCircuit as BrainCircuitIcon,
  Repeat,
  User as UserIcon,
  CalendarCheck,
  AlertCircle,
  Wallet,
  HelpCircle,
  LifeBuoy,
  LayoutDashboard,
  ChevronRight,
  UserCircle,
  Briefcase as BriefcaseIcon,
  Calendar,
  PiggyBank,
  Banknote,
  Calculator,
  TrendingUp,
  Loader2,
  PenSquare,
  MailCheck,
  Rocket,
  Goal
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  SidebarProvider
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ThemeProvider, useTheme } from "./components/ThemeProvider";
import ThemeSwitcher from "./components/ThemeSwitcher";
import SEO from "./components/utils/SEO";
import { useToast } from '@/components/ui/use-toast';
import QuickAddModal from './components/utils/QuickAddModal';
import BranchSelector from './components/branches/BranchSelector';
import SmartNotifications from "./components/dashboard/SmartNotifications";
import DataService from "./components/services/DataService";
import { Toaster } from "@/components/ui/toaster";
import DialogErrorBoundary from "./components/utils/DialogErrorBoundary";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './components/ui/dialog';
import { Label } from './components/ui/label';

const CompleteProfileModal = ({ user, onComplete }) => {
    const [fullName, setFullName] = useState(user.full_name || '');
    const [isSaving, setIsSaving] = useState(false);
    const { toast } = useToast();

    const handleSave = async () => {
        if (!fullName.trim()) {
            toast({ title: 'Name is required', variant: 'destructive' });
            return;
        }
        setIsSaving(true);
        try {
            await User.updateMyUserData({ full_name: fullName.trim() });
            toast({ title: 'Profile Updated!', description: 'Your name has been saved.' });
            onComplete();
        } catch (error) {
            console.error('Failed to update user name:', error);
            toast({ title: 'Save Failed', description: 'Could not update your name.', variant: 'destructive' });
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <Dialog open={true} onOpenChange={() => {}}>
            <DialogContent className="neu-card sm:max-w-[425px]" onInteractOutside={(e) => e.preventDefault()}>
                <DialogHeader>
                    <DialogTitle>Complete Your Profile</DialogTitle>
                    <DialogDescription>
                        Welcome! Let's get your full name set up before you continue.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="full_name" className="text-right">
                            Full Name
                        </Label>
                        <Input
                            id="full_name"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            className="col-span-3 neu-inset"
                            placeholder="e.g., Jane Doe"
                        />
                    </div>
                </div>
                 <div className="flex justify-end">
                    <Button onClick={handleSave} disabled={isSaving}>
                        {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : 'Save and Continue'}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
};

const coreModules = [
  { title: "Dashboard", url: createPageUrl("Dashboard"), icon: Home, description: "Business overview" },
  { title: "Invoicing", url: createPageUrl("Invoicing"), icon: FileText, description: "Create & manage invoices" },
  { title: "Expenses", url: createPageUrl("Expenses"), icon: BriefcaseIcon, description: "Track business expenses" },
  { title: "Transactions", url: createPageUrl("Transactions"), icon: ArrowLeftRight, description: "Financial transactions" },
  { title: "Bank Reconciliation", url: createPageUrl("BankReconciliation"), icon: Repeat, description: "Match bank transactions", badge: "AI" }
];

const advancedModules = [
  { title: "Inventory", url: createPageUrl("ItemsManagement"), icon: Package, description: "Manage products & stock" },
  { title: "Reports", url: createPageUrl("Reports"), icon: BarChart3, description: "Financial reports" },
  { title: "Payroll", url: createPageUrl("Payroll"), icon: Users, description: "Salaries & compliance" },
  { title: "VAT Centre", url: createPageUrl("VATCentre"), icon: Shield, description: "Automated tax returns", badge: "AUTO" },
  { title: "M-Pesa Hub", url: createPageUrl("MPesaIntegration"), icon: Smartphone, description: "Connect & reconcile M-Pesa", badge: "NEW" }
];

const staffModules = [];

const businessModules = [
  { title: "Subscription Management", url: createPageUrl("SubscriptionManagement"), icon: CreditCard, description: "Manage your plan & billing" },
  { title: "Referrals & Rewards", url: createPageUrl("Referrals"), icon: Trophy, description: "Earn free months" },
  { title: "eWallet", url: createPageUrl("EWallet"), icon: Wallet, description: "Top-up and manage your balance" },
  { title: "PeakCapital", url: createPageUrl("PeakCapital"), icon: DollarSign, description: "Access business financing", badge: "NEW" }
];

const intelligenceModules = [
    // Removed all intelligence modules as requested
];

const systemModules = [
  { title: "Audit Trail", url: createPageUrl("AuditLog"), icon: FileArchive, description: "Complete activity logs" },
  { title: "Settings", url: createPageUrl("Settings"), icon: Settings, description: "Company, users & permissions" }
];

const CompanyInfo = ({ companyProfile }) => {
  if (!companyProfile?.company_id) {
    return null;
  }
  return (
    <div className="neu-card px-4 py-2 rounded-xl">
      <div className="text-center">
        <p className="text-xs text-neu-text-secondary font-medium">Company ID</p>
        <p className="text-sm font-bold text-neu-accent">{companyProfile.company_id}</p>
      </div>
    </div>
  );
};

const MenuSection = ({ title, items, icon: SectionIcon, location }) => (
  <SidebarGroup>
    <SidebarGroupLabel className="text-xs font-semibold text-neu-text-secondary uppercase tracking-wider px-3 py-2 flex items-center gap-2">
      <SectionIcon className="w-3 h-3" />
      {title}
    </SidebarGroupLabel>
    <SidebarGroupContent>
      <SidebarMenu className="space-y-2">
        {items.map((item) => {
          const isActive = location.pathname === item.url;
          return (
            <SidebarMenuItem key={item.title}>
              <SidebarMenuButton asChild>
                <Link
                  to={item.url}
                  className={`group flex items-center gap-3 px-3 py-3 rounded-2xl transition-all duration-200 ${
                    isActive
                      ? 'neu-inset text-neu-accent font-medium'
                      : 'text-neu-text-secondary hover:text-neu-text-primary'
                  }`}
                >
                  <div className={`p-1.5 rounded-xl transition-colors ${
                    isActive ? 'neu-button' : 'neu-inset group-hover:bg-neu-base/50'
                  }`}>
                    <item.icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm truncate">{item.title}</span>
                      {item.badge && (
                        <Badge className="text-xs px-2 py-0.5 neu-button border-0 shrink-0 text-neu-accent">
                          {item.badge}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs truncate text-neu-text-secondary">
                      {item.description}
                    </p>
                  </div>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          );
        })}
      </SidebarMenu>
    </SidebarGroupContent>
  </SidebarGroup>
);

const BusinessSidebar = ({ user, handleLogout, location, companyProfile }) => {
  const getVisibleModules = (role) => {
    if (role === 'Employee') {
      return {
        core: [],
        advanced: [],
        intelligence: [],
        business: [],
        system: [],
        staff: staffModules,
      };
    }
    
    if (role === 'Account Manager') {
      return {
        core: [{ title: "Invoicing", url: createPageUrl("Invoicing"), icon: FileText, description: "Create & manage invoices" }], // Only invoicing, no dashboard
        advanced: [],
        intelligence: [],
        business: [],
        system: [],
        staff: [],
      };
    }
    
    if (role === 'Auditor') {
      return {
        core: [
          { title: "Dashboard", url: createPageUrl("Dashboard"), icon: Home, description: "Business overview (View Only)" },
          { title: "Invoicing", url: createPageUrl("Invoicing"), icon: FileText, description: "View invoices" },
          { title: "Expenses", url: createPageUrl("Expenses"), icon: BriefcaseIcon, description: "View expenses" },
          { title: "Transactions", url: createPageUrl("Transactions"), icon: ArrowLeftRight, description: "View transactions" },
        ],
        advanced: [
          { title: "Reports", url: createPageUrl("Reports"), icon: BarChart3, description: "Financial reports" },
          { title: "Payroll", url: createPageUrl("Payroll"), icon: Users, description: "View payroll data" },
        ],
        intelligence: [],
        business: [],
        system: [
          { title: "Audit Trail", url: createPageUrl("AuditLog"), icon: FileArchive, description: "Complete activity logs" }
        ],
        staff: [],
      };
    }
    
    return {
      core: coreModules,
      advanced: advancedModules,
      intelligence: intelligenceModules, // This will be empty now
      business: businessModules,
      system: systemModules,
      staff: staffModules,
    };
  };

  const visibleModules = getVisibleModules(user?.app_role);

  return (
    <Sidebar
      className={`border-r-0 bg-neu-base shadow-none no-print w-64 transition-all duration-300`}
    >
      <SidebarHeader className="p-6">
        <div className="neu-card p-4 flex items-center gap-3">
          <div className="relative">
            <div className="w-12 h-12 neu-button rounded-2xl flex items-center justify-center">
              <Building2 className="w-7 h-7 text-neu-accent" />
            </div>
            <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full neu-button animate-pulse"></div>
          </div>
          <div>
              <h2 className="font-bold text-2xl text-neu-text-primary">
                PeakBooks
              </h2>
              <p className="text-xs text-neu-text-secondary font-medium">Business Accounting Suite</p>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="p-4 space-y-6">
        {visibleModules.core.length > 0 && <MenuSection title="Core" items={visibleModules.core} icon={Star} location={location} />}
        {visibleModules.intelligence.length > 0 && <MenuSection title="Intelligence" items={visibleModules.intelligence} icon={BrainCircuitIcon} location={location} />}
        {visibleModules.advanced.length > 0 && <MenuSection title="Advanced" items={visibleModules.advanced} icon={Layers} location={location} />}
        {visibleModules.staff.length > 0 && <MenuSection title="Staff" items={visibleModules.staff} icon={BriefcaseIcon} location={location} />}
        {visibleModules.business.length > 0 && <MenuSection title="Business" items={visibleModules.business} icon={CreditCard} location={location} />}
        {visibleModules.system.length > 0 && <MenuSection title="System" items={visibleModules.system} icon={Settings} location={location} />}
      </SidebarContent>

      <SidebarFooter className="p-4">
        {user && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="w-full justify-start p-3 h-auto neu-button rounded-2xl">
                <div className="flex items-center gap-3 w-full">
                  <div className="relative">
                    <div className="w-10 h-10 neu-inset rounded-xl flex items-center justify-center">
                      <span className="text-neu-text-primary font-bold text-sm">
                        {user.full_name?.charAt(0) || 'U'}
                      </span>
                    </div>
                    <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-neu-base"></div>
                  </div>
                  <div className="flex-1 min-w-0 text-left">
                      <p className="font-semibold text-sm truncate text-neu-text-primary">{user.full_name || 'User'}</p>
                      <p className="text-xs text-neu-text-secondary truncate">{user.email}</p>
                  </div>
                  <ChevronDown className="w-4 h-4 text-neu-text-secondary" />
                </div>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64 neu-card border-none">
              <div className="p-3">
                <p className="font-semibold text-neu-text-primary">{user.full_name}</p>
                <p className="text-sm text-neu-text-secondary">{user.email}</p>
              </div>
              <ThemeSwitcher />
              {user && (user.role === 'admin' || user.email === 'admin@peakbooks.app') && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => window.location.href = createPageUrl('AdminPortal')}>
                    <Shield className="mr-2 h-4 w-4" />
                    <span>Admin Portal</span>
                  </DropdownMenuItem>
                </>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout} className="text-red-600 focus:text-red-700">
                <LogOut className="w-4 h-4 mr-2" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </SidebarFooter>
    </Sidebar>
  );
};

const AdminSidebar = ({ handleLogout, user }) => (
    <Sidebar className="border-r-0 bg-neu-base shadow-none no-print w-64">
        <SidebarHeader className="p-6">
            <div className="neu-card p-4 flex items-center gap-3">
                <div className="relative">
                    <div className="w-12 h-12 neu-button rounded-2xl flex items-center justify-center">
                        <Shield className="w-7 h-7 text-neu-accent" />
                    </div>
                </div>
                <div>
                    <h2 className="font-bold text-lg text-neu-text-primary">Admin Portal</h2>
                    <p className="text-xs text-neu-text-secondary font-medium">PeakBooks Platform</p>
                </div>
            </div>
        </SidebarHeader>
        <SidebarContent className="p-4">
             <SidebarMenu>
                <SidebarMenuItem>
                    <SidebarMenuButton asChild>
                        <Link to={createPageUrl('Dashboard')} className="group flex items-center gap-3 px-3 py-3 rounded-2xl transition-all duration-200 text-neu-text-secondary hover:text-neu-text-primary hover:neu-button">
                             <div className="p-1.5 rounded-xl transition-colors neu-inset group-hover:neu-button">
                                <LayoutDashboard className="w-4 h-4" />
                            </div>
                            <span className="font-medium text-sm">Open Business App</span>
                        </Link>
                    </SidebarMenuButton>
                </SidebarMenuItem>
             </SidebarMenu>
        </SidebarContent>
        <SidebarFooter className="p-4">
            {user && (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="w-full justify-start p-3 h-auto neu-button rounded-2xl">
                             <div className="flex items-center gap-3 w-full">
                                <div className="w-10 h-10 neu-inset rounded-xl flex items-center justify-center">
                                    <span className="text-neu-text-primary font-bold text-sm">
                                        {user.full_name?.charAt(0) || 'A'}
                                    </span>
                                </div>
                                <div className="flex-1 min-w-0 text-left">
                                    <p className="font-semibold text-sm truncate text-neu-text-primary">{user.full_name || 'Admin'}</p>
                                    <p className="text-xs text-neu-text-secondary truncate">{user.email}</p>
                                </div>
                            </div>
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-64 neu-card border-none">
                        <DropdownMenuItem onClick={handleLogout} className="text-red-600 focus:text-red-700">
                            <LogOut className="w-4 h-4 mr-2" />
                            Sign out
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            )}
        </SidebarFooter>
    </Sidebar>
);

const publicPages = ['MarketingSite', 'Referrals', 'CustomerPortal'];

const ErrorBoundary = ({ children, fallback }) => {
  const [hasError, setHasError] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const handleError = (err) => {
      console.error('Application Error:', err);
      setError(err);
      setHasError(true);
    };

    const syncErrorHandler = (event) => {
      handleError(event.error || new Error(event.message || 'Unknown synchronous error'));
      event.preventDefault();
    };

    const promiseRejectionHandler = (event) => {
      handleError(event.reason || new Error('Unknown promise rejection'));
      event.preventDefault();
    };

    window.addEventListener('error', syncErrorHandler);
    window.addEventListener('unhandledrejection', promiseRejectionHandler);

    return () => {
      window.removeEventListener('error', syncErrorHandler);
      window.removeEventListener('unhandledrejection', promiseRejectionHandler);
    };
  }, []);

  if (hasError) {
    return fallback || (
      <div className="min-h-screen bg-neu-base flex items-center justify-center p-6">
        <Card className="max-w-md w-full neu-card">
          <CardHeader>
            <div className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="w-5 h-5" />
              <CardTitle>Application Error</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-neu-text-secondary">
              We're experiencing technical difficulties. Please try refreshing the page.
            </p>
            <div className="text-xs text-neu-text-secondary neu-inset p-3 rounded-xl break-all">
              Error: {error?.message || 'Unknown error occurred'}
            </div>
            <Button
              onClick={() => window.location.reload()}
              className="w-full neu-button-interactive"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh Page
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return children;
};

const MainLayout = ({ children, currentPageName }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [companyProfile, setCompanyProfile] = useState(null);
  const [businessData, setBusinessData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [appError, setAppError] = useState(null);
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [quickAddView, setQuickAddView] = useState('invoice');
  const [userBranches, setUserBranches] = useState([]);
  const [selectedBranch, setSelectedBranch] = useState('all');
  const [showProfileCompletionNag, setShowProfileCompletionNag] = useState(false);
  const [showCompleteProfileModal, setShowCompleteProfileModal] = useState(false);

  const { toast } = useToast();

  const handleLogout = useCallback(async () => {
    try {
      try {
        await AuditLogger.logLogout();
      } catch (auditError) {
          console.warn("Audit logging unavailable during logout:", auditError.message);
      }

      await User.logout();
      setUser(null);
      setCompanyProfile(null);
      toast({ title: "Logged out successfully.", description: "You have been securely signed out." });
      window.location.href = createPageUrl('MarketingSite');
    } catch (error) {
      console.error("Error during logout:", error);
      toast({
        title: "Logout Error",
        description: "Failed to log out. Please try again.",
        variant: "destructive"
      });
      setUser(null);
      setCompanyProfile(null);
      window.location.href = createPageUrl('MarketingSite');
    }
  }, [toast]);

  useEffect(() => {
    let logoutTimer;
    const fiveMinutes = 5 * 60 * 1000;

    const resetTimer = () => {
      clearTimeout(logoutTimer);
      logoutTimer = setTimeout(() => {
        if (user && !publicPages.includes(currentPageName)) {
          console.log("User inactive for 5 minutes. Logging out.");
          toast({
            title: "Session Expired",
            description: "You have been logged out due to inactivity.",
            variant: "destructive"
          });
          handleLogout();
        }
      }, fiveMinutes);
    };

    const events = ['mousemove', 'mousedown', 'keypress', 'scroll', 'touchstart'];
    events.forEach(event => window.addEventListener(event, resetTimer));
    
    resetTimer();

    return () => {
      clearTimeout(logoutTimer);
      events.forEach(event => window.removeEventListener(event, resetTimer));
    };
  }, [user, currentPageName, toast, handleLogout]);

  const handleSessionExpiration = async () => {
    console.log("Session expired or invalid. Logging out automatically.");
    try {
      await User.logout();
    } catch (e) {
      console.error("Logout failed during session expiration flow, but redirecting anyway.", e);
    } finally {
        toast({
            title: "Session Expired",
            description: "For your security, you have been logged out. Please sign in again.",
            variant: "destructive"
        });
        setTimeout(() => {
            window.location.href = createPageUrl('MarketingSite');
        }, 500);
    }
  };

  const generateSmartNotifications = useCallback((businessData) => {
    const notifications = [];
    const today = new Date();
    
    if (businessData && businessData.invoices && Array.isArray(businessData.invoices)) {
      const overdueInvoices = businessData.invoices.filter(inv => {
        if (!inv.due_date || inv.status === 'paid') return false;
        const dueDate = new Date(inv.due_date);
        return dueDate < today && inv.status !== 'cancelled';
      });

      const upcomingDue = businessData.invoices.filter(inv => {
        if (!inv.due_date || inv.status === 'paid') return false;
        const dueDate = new Date(inv.due_date);
        const daysDiff = (dueDate - today) / (1000 * 60 * 60 * 24);
        return daysDiff <= 7 && daysDiff >= 0 && inv.status !== 'cancelled';
      });

      if (overdueInvoices.length > 0) {
        notifications.push({
          id: 'overdue-invoices',
          type: 'warning',
          title: `${overdueInvoices.length} Overdue Invoice${overdueInvoices.length > 1 ? 's' : ''}`,
          message: `You have ${overdueInvoices.length} invoice${overdueInvoices.length > 1 ? 's' : ''} past due date requiring attention.`,
          action: 'View Invoices',
          onClick: () => navigate(createPageUrl('Invoicing'))
        });
      }

      if (upcomingDue.length > 0) {
        notifications.push({
          id: 'upcoming-due',
          type: 'info',
          title: `${upcomingDue.length} Invoice${upcomingDue.length > 1 ? 's' : ''} Due Soon`,
          message: `${upcomingDue.length} invoice${upcomingDue.length > 1 ? 's' : ''} ${upcomingDue.length > 1 ? 'are' : 'is'} due within 7 days.`,
          action: 'Review',
          onClick: () => navigate(createPageUrl('Invoicing'))
        });
      }

      if (businessData.invoices.length > 0 && businessData.invoices.filter(inv => new Date(inv.invoice_date).toDateString() === today.toDateString()).length === 0) {
        notifications.push({ 
          id: 'no_invoice_today', 
          type: 'opportunity', 
          title: "No invoices sent today", 
          message: "Could you be missing out on sales?", 
          priority: 'medium', 
          icon: FileText 
        });
      }
    }

    const taxDueDate = new Date(today.getFullYear(), today.getMonth(), 20);
    if (today.getDate() >= 15 && today.getDate() <= 20) {
        notifications.push({ 
          id: 'vat_due', 
          type: 'tax', 
          title: "VAT Returns Due Soon", 
          message: `Your VAT returns are due on ${taxDueDate.toLocaleDateString()}`, 
          priority: 'high', 
          icon: DollarSign 
        });
    }

    setNotifications(notifications);
  }, [navigate]);

  const fetchUserAndProfile = useCallback(async () => {
      const isPublic = publicPages.includes(currentPageName);
      const isAdminPage = ['AdminPortal', 'AdminDashboard'].includes(currentPageName);

      try {
        const userData = await User.me();
        setUser(userData);
        
        // --- START NEW ONBOARDING LOGIC ---

        // 1. Redirect if logged in and on a public page
        if (isPublic) {
            navigate(createPageUrl('Dashboard'), { replace: true });
            return; // Stop further execution as we are redirecting
        }
        
        // 2. Force name completion if missing
        if (!userData.full_name) {
            setShowCompleteProfileModal(true);
            setIsLoading(false); // Stop loading to show the modal
            return; 
        }
        
        // 3. Force company profile completion
        if (!userData.company_id && currentPageName !== 'Settings') {
            setShowProfileCompletionNag(true);
            // Optionally, force redirect to settings:
            // navigate(createPageUrl('Settings'));
        } else {
            setShowProfileCompletionNag(false);
        }
        
        // --- END NEW ONBOARDING LOGIC ---

        if (userData.role !== 'admin' && isAdminPage) {
            navigate(createPageUrl('Dashboard'), { replace: true });
            setIsLoading(false);
            return;
        }

        TransactionAutomationService.setToast(toast);

        if (userData.company_id) {
          try {
            // CRITICAL FIX: Fetch profile by company_id from user record
            const companyProfiles = await CompanyProfile.filter({ company_id: userData.company_id });
            const userCompanyProfile = companyProfiles[0] || null;
            setCompanyProfile(userCompanyProfile);

            // Now, load other data using the confirmed profile
            if (userCompanyProfile) {
                const loadedBusinessData = await DataService.loadDashboardData();
                setBusinessData(loadedBusinessData);
              
                const accessibleBranches = await Branch.filter({ company_id: userCompanyProfile.id });
                setUserBranches(Array.isArray(accessibleBranches) ? accessibleBranches : []);
                generateSmartNotifications(loadedBusinessData);
            }

          } catch (dataError) {
            console.error("Error loading business data:", dataError);
            setAppError({
                type: 'data_error',
                message: 'Could not load your business data.',
                details: dataError.message,
            });
          }
        } else {
            // New user, no company data to load
            setCompanyProfile(null);
            setUserBranches([]);
            setNotifications([]);
            setBusinessData(null);
        }

        try {
          await AuditLogger.logLogin();
        } catch (auditError) {
          console.warn("Audit logging unavailable during login:", auditError.message);
        }

        setAppError(null);
      } catch (error) {
        // This catch block means user is not logged in
        setUser(null);
        if (!isPublic) {
            // If on a private page without being logged in, redirect to MarketingSite
            navigate(createPageUrl('MarketingSite'), { replace: true });
        }
      } finally {
        setIsLoading(false);
      }
    }, [currentPageName, navigate, toast, generateSmartNotifications]);


  useEffect(() => {
    fetchUserAndProfile();
  }, [fetchUserAndProfile]);

  const handleProfileComplete = () => {
      setShowCompleteProfileModal(false);
      fetchUserAndProfile(); // Re-fetch all data with the new name
  };

  const handleSelectBranch = (branchId) => {
    setSelectedBranch(branchId);
    const branchName = branchId === 'all' 
      ? 'all branches' 
      : (Array.isArray(userBranches) ? userBranches.find(b => b.id === branchId)?.branch_name : 'selected branch') || 'selected branch';
    
    toast({
        title: "Switched View",
        description: `Now viewing data for ${branchName}.`
    });
  };
  
  const handleOpenQuickAdd = (view) => {
    setQuickAddView(view);
    setIsQuickAddOpen(true);
  };
  
  const handleLogoutAndLogin = async () => {
    try {
      await User.logout();
    } catch (e) {
      console.error("Logout failed during re-auth flow, but proceeding to login page anyway.", e);
    }
    window.location.href = createPageUrl('MarketingSite');
  };


  if (appError) {
    return (
      <div className="min-h-screen bg-neu-base flex items-center justify-center p-6">
        <Card className="max-w-lg w-full neu-card">
          <CardHeader>
            <div className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="w-5 h-5" />
              <CardTitle>
                {appError.type === 'auth_error' ? 'Authentication Error' : 'App Loading Error'}
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-neu-text-primary">
              {appError.message}
            </p>
            <div className="text-xs text-neu-text-secondary neu-inset p-3 rounded-xl break-all">
              <strong>Details:</strong><br />
              {appError.details}
            </div>
            {appError.type === 'auth_error' ? (
              <Button onClick={handleLogoutAndLogin} className="w-full neu-button-interactive">
                <LogOut className="w-4 h-4 mr-2" />
                Logout & Login Again
              </Button>
            ) : (
              <div className="flex gap-2">
                <Button
                  onClick={() => window.location.href = createPageUrl('MarketingSite')}
                  className="flex-1 neu-button-interactive"
                >
                  Go to Home
                </Button>
                <Button
                  onClick={() => window.location.reload()}
                  variant="outline"
                  className="flex-1 neu-button"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Retry
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-neu-base flex items-center justify-center">
        <div className="text-center">
          <div className="relative">
            <div className="w-20 h-20 neu-inset rounded-full flex items-center justify-center mx-auto mb-6">
              <div className="w-12 h-12 neu-button rounded-full animate-spin">
                <div className="w-3 h-3 bg-neu-accent rounded-full ml-2 mt-2"></div>
              </div>
            </div>
          </div>
          <h2 className="text-xl font-semibold text-neu-text-primary mb-2">PeakBooks</h2>
          <p className="text-neu-text-secondary">Loading your workspace...</p>
        </div>
      </div>
    );
  }

  if (publicPages.includes(currentPageName) && !user) {
    return <>{children}</>;
  }

  // Show the profile completion modal before anything else if required
  if (showCompleteProfileModal && user) {
      return <CompleteProfileModal user={user} onComplete={handleProfileComplete} />;
  }

  const isAdminView = ['AdminPortal', 'AdminDashboard'].includes(currentPageName);

  return (
    <ErrorBoundary>
      <SidebarProvider>
        <SEO
          title="PeakBooks | Professional Accounting Suite for Kenyan Businesses"
          description="The all-in-one cloud accounting platform for invoicing, expenses, payroll, and M-Pesa payments. Simplify your finances and grow your business with PeakBooks."
          keywords="accounting software, invoicing, expense tracking, payroll, kenya, m-pesa, smb accounting, cloud accounting, peakbooks"
          ogUrl="https://peakbooks.app"
          ogImage="https://images.unsplash.com/photo-1554224155-1696413565d3?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%33D%3D&auto=format&fit=crop&w=1200&q=80"
        />
        <div className="min-h-screen flex w-full bg-neu-base overflow-x-hidden">
          {isAdminView ? (
              <AdminSidebar user={user} handleLogout={handleLogout} />
          ) : (
              <BusinessSidebar
                user={user}
                handleLogout={handleLogout}
                location={location}
                companyProfile={companyProfile}
              />
          )}

          <main className={`flex-1 flex flex-col min-w-0 w-full`}>
            <header className="neu-card mx-4 mt-4 px-6 py-4 shadow-none no-print w-auto">
              <>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="lg:hidden neu-button p-2 rounded-xl"
                      onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
                    >
                      <Menu className="w-5 h-5" />
                    </Button>
                    <div>
                      <h1 className="text-xl font-semibold text-neu-text-primary">
                        {currentPageName === 'Dashboard' && companyProfile?.company_name
                          ? `${companyProfile.company_name}`
                          : currentPageName}
                      </h1>
                      {currentPageName === 'Dashboard' && (
                          <p className="text-sm text-neu-text-secondary">Here's your business snapshot</p>
                      )}
                    </div>
                    <div className="hidden md:flex items-center gap-3">
                      <div className="relative neu-inset rounded-2xl">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-neu-text-secondary w-4 h-4" />
                        <Input
                          placeholder="Search transactions, invoices..."
                          className="pl-10 w-80 bg-transparent border-none focus:ring-0 focus:ring-offset-0"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <CompanyInfo companyProfile={companyProfile} />

                    <BranchSelector 
                      branches={userBranches}
                      selectedBranch={selectedBranch}
                      onSelectBranch={handleSelectBranch}
                    />

                    <Button variant="ghost" size="sm" className="hidden md:flex items-center gap-2 neu-button text-neu-accent">
                      <Trophy className="w-4 h-4" />
                      <span className="font-bold">{companyProfile?.peak_points_balance || 0}</span>
                      <span>PeakPoints</span>
                    </Button>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                          <Button variant="outline" size="sm" className="hidden md:flex items-center gap-2 neu-button">
                          <Plus className="w-4 h-4" />
                          Quick Add
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-56 neu-card border-none">
                        <DropdownMenuLabel>Create New</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => handleOpenQuickAdd('invoice')}>
                          <FileTextIcon className="mr-2 h-4 w-4" />
                          <span>Invoice</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleOpenQuickAdd('expense')}>
                          <ReceiptIcon className="mr-2 h-4 w-4" />
                          <span>Expense</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleOpenQuickAdd('customer')}>
                          <UserPlusIcon className="mr-2 h-4 w-4" />
                          <span>Customer</span>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>

                    <SmartNotifications 
                      user={user}
                      notifications={notifications}
                      invoices={businessData?.invoices || []}
                    />

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="relative h-10 w-10 rounded-full neu-button">
                             <div className="w-8 h-8 rounded-full neu-inset flex items-center justify-center text-neu-text-primary font-semibold">
                                 {user?.full_name?.charAt(0).toUpperCase() || <UserCircle />}
                             </div>
                          </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-56 neu-card border-none">
                          <DropdownMenuLabel>My Account</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => window.location.href = createPageUrl('Settings')}>
                              <Settings className="mr-2 h-4 w-4" />
                              <span>Settings</span>
                          </DropdownMenuItem>
                          {user?.role === 'admin' && (
                            <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => navigate(createPageUrl('AdminPortal'))}>
                                    <Shield className="mr-2 h-4 w-4" />
                                    <span>Admin Portal</span>
                                </DropdownMenuItem>
                            </>
                          )}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={handleLogout} className="text-red-500">
                              <LogOut className="mr-2 h-4 w-4" />
                              <span>Log out</span>
                          </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
                 {showProfileCompletionNag && (
                      <div className="mt-4 p-3 neu-inset rounded-xl flex items-center justify-between gap-4 bg-yellow-50 border border-yellow-200">
                          <div className="flex items-center gap-3">
                              <AlertCircle className="h-5 w-5 text-yellow-600" />
                              <p className="text-sm font-medium text-yellow-800">
                                  Please complete your company profile to unlock all features.
                              </p>
                          </div>
                          <Button
                              onClick={() => navigate(createPageUrl('Settings'))}
                              className="neu-button-interactive bg-yellow-100 text-yellow-800 hover:bg-yellow-200 text-xs px-3 py-1 h-auto"
                          >
                              Go to Settings
                          </Button>
                      </div>
                  )}
              </>
            </header>

            <div className="flex-1 overflow-auto w-full p-4">
              {children}
            </div>
          </main>
        </div>
        
        <QuickAddModal 
          open={isQuickAddOpen}
          onOpenChange={setIsQuickAddOpen}
          initialView={quickAddView}
          onSuccess={async () => {
              // Re-fetch data instead of just setting business data
              await fetchUserAndProfile();
          }}
        />
      </SidebarProvider>
    </ErrorBoundary>
  );
};

export default function Layout({ children, currentPageName }) {
  return (
    <ThemeProvider defaultTheme="light" storageKey="peakbooks-theme">
      <DialogErrorBoundary>
        <MainLayout currentPageName={currentPageName}>{children}</MainLayout>
      </DialogErrorBoundary>
      <Toaster />
      <style jsx global>{`
        html {
          cache-control: no-cache, no-store, must-revalidate;
          pragma: no-cache;
          expires: 0;
        }
        
        html, body {
          overflow-x: hidden !important;
          width: 100%;
          max-width: 100%;
        }

        * {
          box-sizing: border-box;
        }

        .min-w-0 {
          min-width: 0;
        }

        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap');

        * {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        }

        .bg-neu-base {
          background-color: #e0e0e0;
        }
        
        .text-neu-text-primary {
          color: #2c2c2c;
        }
        
        .text-neu-text-secondary {
          color: #6b7280;
        }
        
.text-neu-accent {
          color: #4f46e5;
        }
        
        .neu-card {
          background: #e0e0e0;
          border-radius: 24px;
          box-shadow: 
            9px 9px 18px rgba(174, 174, 192, 0.4),
            -9px -9px 18px rgba(255, 255, 255, 0.8);
          border: none;
        }
        
        .neu-button {
          background: #e0e0e0;
          border-radius: 16px;
          box-shadow: 
            6px 6px 12px rgba(174, 174, 192, 0.4),
            -6px -6px 12px rgba(255, 255, 255, 0.8);
          border: none;
          color: #2c2c2c;
        }
        
        .neu-button-interactive {
          background: #e0e0e0;
          border-radius: 16px;
          box-shadow: 
            6px 6px 12px rgba(174, 174, 192, 0.4),
            -6px -6px 12px rgba(255, 255, 255, 0.8);
          border: none;
          color: #2c2c2c;
          transition: all 0.2s ease-in-out;
        }
        
        .neu-button-interactive:hover {
          box-shadow: 
            8px 8px 16px rgba(174, 174, 192, 0.5),
            -8px -8px 16px rgba(255, 255, 255, 0.9);
          transform: translateY(-1px);
        }
        
        .neu-button-interactive:active {
          box-shadow: 
            inset 3px 3px 6px rgba(174, 174, 192, 0.3),
            inset -3px -3px 6px rgba(255, 255, 255, 0.7);
          transform: translateY(0);
        }
        
        .neu-inset {
          background: #e0e0e0;
          box-shadow: 
            inset 4px 4px 8px rgba(174, 174, 192, 0.3),
            inset -4px -4px 8px rgba(255, 255, 255, 0.7);
          border: none;
        }
        
        .neu-button-hover {
          background: #e5e5e5;
        }
        
        .neu-button:focus,
        .neu-button-interactive:focus,
        .neu-card:focus {
          outline: none;
          box-shadow: 
            6px 6px 12px rgba(174, 174, 192, 0.4),
            -6px -6px 12px rgba(255, 255, 255, 0.8),
            0 0 0 3px rgba(79, 70, 229, 0.1);
        }
        
        .neu-card,
        .neu-button,
        .neu-button-interactive,
        .neu-inset {
          transition: box-shadow 0.2s ease-in-out;
        }
        
        ::-webkit-scrollbar {
          width: 8px;
          height: 8px;
        }
        
        ::-webkit-scrollbar-track {
          background: #e0e0e0;
          border-radius: 4px;
          box-shadow: inset 2px 2px 4px rgba(174, 174, 192, 0.2);
        }
        
        ::-webkit-scrollbar-thumb {
          background: #e0e0e0;
          border-radius: 4px;
          box-shadow: 
            2px 2px 4px rgba(174, 174, 192, 0.3),
            -2px -2px 4px rgba(255, 255, 255, 0.7);
        }
        
        ::-webkit-scrollbar-thumb:hover {
          box-shadow: 
            3px 3px 6px rgba(174, 174, 192, 0.4),
            -3px -3px 6px rgba(255, 255, 255, 0.8);
        }

        :root {
          --radius: 0.75rem;
        }

        @media print {
          .no-print {
            display: none !important;
          }
          body {
            background: white !important;
          }
          main, .flex-1.overflow-auto {
            display: block !important;
            overflow: visible !important;
            height: auto !important;
            padding: 0;
            margin: 0;
          }
          .printable-content {
            box-shadow: none !important;
            border: none !important;
          }
        }
      `}</style>
      
      <script dangerouslySetInnerHTML={{
          __html: `
            if ('serviceWorker' in navigator) {
              window.addEventListener('load', function() {
                navigator.serviceWorker.getRegistrations().then(function(registrations) {
                  for(let registration of registrations) {
                    registration.unregister();
                  }
                }).then(function() {
                    console.log('Old service workers unregistered.');
                    navigator.serviceWorker.register('/sw.js').then(function(registration) {
                      console.log('New ServiceWorker registration successful with scope: ', registration.scope);
                    }, function(err) {
                      console.log('ServiceWorker registration failed: ', err);
                    });
                });
              });
            }

            function checkForUpdates() {
              console.log('Checking for app updates...');
              fetch('/version.json?t=' + new Date().getTime())
                .then(res => res.json())
                .then(data => {
                  const currentVersion = localStorage.getItem('appVersion');
                  if (currentVersion && currentVersion !== data.version) {
                    console.log('New version found! Reloading...');
                    localStorage.setItem('appVersion', data.version);
                    // Force a hard reload to clear cache
                    window.location.reload(true);
                  } else {
                    localStorage.setItem('appVersion', data.version);
                  }
                })
                .catch(() => console.log('Could not check for updates.'));
            }

            // Check immediately on load
            checkForUpdates();
            // And check periodically
            setInterval(checkForUpdates, 60000);
          `
      }} />
    </ThemeProvider>
  );
}

