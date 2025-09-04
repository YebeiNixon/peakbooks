import Layout from "./Layout.jsx";

import Dashboard from "./Dashboard";

import Transactions from "./Transactions";

import Invoicing from "./Invoicing";

import Expenses from "./Expenses";

import Payroll from "./Payroll";

import AuditLog from "./AuditLog";

import Reports from "./Reports";

import BankReconciliation from "./BankReconciliation";

import MobileDev from "./MobileDev";

import Settings from "./Settings";

import ScheduledTransactions from "./ScheduledTransactions";

import SubscriptionManagement from "./SubscriptionManagement";

import AdminDashboard from "./AdminDashboard";

import Marketing from "./Marketing";

import AdminPortal from "./AdminPortal";

import MPesaIntegration from "./MPesaIntegration";

import Onboarding from "./Onboarding";

import Referrals from "./Referrals";

import CustomerStatement from "./CustomerStatement";

import PartnerPortal from "./PartnerPortal";

import PartnerSignup from "./PartnerSignup";

import FinancialForecasting from "./FinancialForecasting";

import CustomerPortal from "./CustomerPortal";

import PublicStore from "./PublicStore";

import MarketingSite from "./MarketingSite";

import EWallet from "./EWallet";

import ItemsManagement from "./ItemsManagement";

import IntelligenceDashboard from "./IntelligenceDashboard";

import Inventory from "./Inventory";

import PeakCapital from "./PeakCapital";

import VATCentre from "./VATCentre";

import TFAVerification from "./TFAVerification";

import PeakAdvisor from "./PeakAdvisor";

import CFOAgent from "./CFOAgent";

import InvoiceClerk from "./InvoiceClerk";

import CollectionsAgent from "./CollectionsAgent";

import OnboardingAgent from "./OnboardingAgent";

import { BrowserRouter as Router, Route, Routes, useLocation } from 'react-router-dom';

const PAGES = {
    
    Dashboard: Dashboard,
    
    Transactions: Transactions,
    
    Invoicing: Invoicing,
    
    Expenses: Expenses,
    
    Payroll: Payroll,
    
    AuditLog: AuditLog,
    
    Reports: Reports,
    
    BankReconciliation: BankReconciliation,
    
    MobileDev: MobileDev,
    
    Settings: Settings,
    
    ScheduledTransactions: ScheduledTransactions,
    
    SubscriptionManagement: SubscriptionManagement,
    
    AdminDashboard: AdminDashboard,
    
    Marketing: Marketing,
    
    AdminPortal: AdminPortal,
    
    MPesaIntegration: MPesaIntegration,
    
    Onboarding: Onboarding,
    
    Referrals: Referrals,
    
    CustomerStatement: CustomerStatement,
    
    PartnerPortal: PartnerPortal,
    
    PartnerSignup: PartnerSignup,
    
    FinancialForecasting: FinancialForecasting,
    
    CustomerPortal: CustomerPortal,
    
    PublicStore: PublicStore,
    
    MarketingSite: MarketingSite,
    
    EWallet: EWallet,
    
    ItemsManagement: ItemsManagement,
    
    IntelligenceDashboard: IntelligenceDashboard,
    
    Inventory: Inventory,
    
    PeakCapital: PeakCapital,
    
    VATCentre: VATCentre,
    
    TFAVerification: TFAVerification,
    
    PeakAdvisor: PeakAdvisor,
    
    CFOAgent: CFOAgent,
    
    InvoiceClerk: InvoiceClerk,
    
    CollectionsAgent: CollectionsAgent,
    
    OnboardingAgent: OnboardingAgent,
    
}

function _getCurrentPage(url) {
    if (url.endsWith('/')) {
        url = url.slice(0, -1);
    }
    let urlLastPart = url.split('/').pop();
    if (urlLastPart.includes('?')) {
        urlLastPart = urlLastPart.split('?')[0];
    }

    const pageName = Object.keys(PAGES).find(page => page.toLowerCase() === urlLastPart.toLowerCase());
    return pageName || Object.keys(PAGES)[0];
}

// Create a wrapper component that uses useLocation inside the Router context
function PagesContent() {
    const location = useLocation();
    const currentPage = _getCurrentPage(location.pathname);
    
    return (
        <Layout currentPageName={currentPage}>
            <Routes>            
                
                    <Route path="/" element={<Dashboard />} />
                
                
                <Route path="/Dashboard" element={<Dashboard />} />
                
                <Route path="/Transactions" element={<Transactions />} />
                
                <Route path="/Invoicing" element={<Invoicing />} />
                
                <Route path="/Expenses" element={<Expenses />} />
                
                <Route path="/Payroll" element={<Payroll />} />
                
                <Route path="/AuditLog" element={<AuditLog />} />
                
                <Route path="/Reports" element={<Reports />} />
                
                <Route path="/BankReconciliation" element={<BankReconciliation />} />
                
                <Route path="/MobileDev" element={<MobileDev />} />
                
                <Route path="/Settings" element={<Settings />} />
                
                <Route path="/ScheduledTransactions" element={<ScheduledTransactions />} />
                
                <Route path="/SubscriptionManagement" element={<SubscriptionManagement />} />
                
                <Route path="/AdminDashboard" element={<AdminDashboard />} />
                
                <Route path="/Marketing" element={<Marketing />} />
                
                <Route path="/AdminPortal" element={<AdminPortal />} />
                
                <Route path="/MPesaIntegration" element={<MPesaIntegration />} />
                
                <Route path="/Onboarding" element={<Onboarding />} />
                
                <Route path="/Referrals" element={<Referrals />} />
                
                <Route path="/CustomerStatement" element={<CustomerStatement />} />
                
                <Route path="/PartnerPortal" element={<PartnerPortal />} />
                
                <Route path="/PartnerSignup" element={<PartnerSignup />} />
                
                <Route path="/FinancialForecasting" element={<FinancialForecasting />} />
                
                <Route path="/CustomerPortal" element={<CustomerPortal />} />
                
                <Route path="/PublicStore" element={<PublicStore />} />
                
                <Route path="/MarketingSite" element={<MarketingSite />} />
                
                <Route path="/EWallet" element={<EWallet />} />
                
                <Route path="/ItemsManagement" element={<ItemsManagement />} />
                
                <Route path="/IntelligenceDashboard" element={<IntelligenceDashboard />} />
                
                <Route path="/Inventory" element={<Inventory />} />
                
                <Route path="/PeakCapital" element={<PeakCapital />} />
                
                <Route path="/VATCentre" element={<VATCentre />} />
                
                <Route path="/TFAVerification" element={<TFAVerification />} />
                
                <Route path="/PeakAdvisor" element={<PeakAdvisor />} />
                
                <Route path="/CFOAgent" element={<CFOAgent />} />
                
                <Route path="/InvoiceClerk" element={<InvoiceClerk />} />
                
                <Route path="/CollectionsAgent" element={<CollectionsAgent />} />
                
                <Route path="/OnboardingAgent" element={<OnboardingAgent />} />
                
            </Routes>
        </Layout>
    );
}

export default function Pages() {
    return (
        <Router>
            <PagesContent />
        </Router>
    );
}