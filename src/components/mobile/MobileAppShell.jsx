import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Home, 
  FileText, 
  PlusCircle, 
  BarChart3, 
  Settings,
  Bell,
  Search,
  Camera,
  Mic,
  Menu,
  X
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';

// Mobile Navigation Bar
const MobileNavBar = ({ activeTab, onTabChange, unreadCount = 0 }) => {
  const tabs = [
    { id: 'home', icon: Home, label: 'Home' },
    { id: 'invoices', icon: FileText, label: 'Invoices' },
    { id: 'create', icon: PlusCircle, label: 'Create', special: true },
    { id: 'reports', icon: BarChart3, label: 'Reports' },
    { id: 'settings', icon: Settings, label: 'Settings' }
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-4 py-2 safe-area-bottom">
      <div className="flex justify-around items-center">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;
          
          return (
            <motion.button
              key={tab.id}
              whileTap={{ scale: 0.95 }}
              onClick={() => onTabChange(tab.id)}
              className={`flex flex-col items-center py-2 px-3 relative ${
                tab.special 
                  ? 'bg-blue-600 rounded-full p-3 -mt-6 shadow-lg' 
                  : ''
              }`}
            >
              {tab.id === 'settings' && unreadCount > 0 && (
                <Badge className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-red-500 text-white text-xs flex items-center justify-center">
                  {unreadCount}
                </Badge>
              )}
              
              <Icon 
                className={`w-6 h-6 ${
                  tab.special 
                    ? 'text-white' 
                    : isActive 
                      ? 'text-blue-600' 
                      : 'text-gray-400'
                }`} 
              />
              
              {!tab.special && (
                <span className={`text-xs mt-1 ${
                  isActive ? 'text-blue-600 font-medium' : 'text-gray-400'
                }`}>
                  {tab.label}
                </span>
              )}
              
              {isActive && !tab.special && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute -top-1 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-blue-600 rounded-full"
                />
              )}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};

// Mobile Header
const MobileHeader = ({ title, subtitle, onMenuPress, showSearch = false, showNotifications = false }) => {
  const [showSearchBar, setShowSearchBar] = useState(false);

  return (
    <div className="bg-white border-b border-gray-200 px-4 py-3 safe-area-top">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={onMenuPress}
            className="p-2 -ml-2 rounded-lg hover:bg-gray-100"
          >
            <Menu className="w-6 h-6 text-gray-700" />
          </motion.button>
          
          <div>
            <h1 className="text-lg font-semibold text-gray-900">{title}</h1>
            {subtitle && (
              <p className="text-sm text-gray-500">{subtitle}</p>
            )}
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {showSearch && (
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowSearchBar(!showSearchBar)}
              className="p-2 rounded-lg hover:bg-gray-100"
            >
              <Search className="w-5 h-5 text-gray-600" />
            </motion.button>
          )}
          
          {showNotifications && (
            <motion.button
              whileTap={{ scale: 0.95 }}
              className="p-2 rounded-lg hover:bg-gray-100 relative"
            >
              <Bell className="w-5 h-5 text-gray-600" />
              <div className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></div>
            </motion.button>
          )}
        </div>
      </div>
      
      <AnimatePresence>
        {showSearchBar && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-3"
          >
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search invoices, customers..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                autoFocus
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// Quick Action Floating Button
const QuickActionFAB = ({ onAction }) => {
  const [isOpen, setIsOpen] = useState(false);
  
  const actions = [
    { id: 'invoice', icon: FileText, label: 'New Invoice', color: 'bg-blue-600' },
    { id: 'expense', icon: Camera, label: 'Scan Receipt', color: 'bg-green-600' },
    { id: 'voice', icon: Mic, label: 'Voice Command', color: 'bg-purple-600' }
  ];

  return (
    <div className="fixed bottom-20 right-4 z-50">
      <AnimatePresence>
        {isOpen && (
          <div className="mb-4 space-y-3">
            {actions.map((action, index) => {
              const Icon = action.icon;
              return (
                <motion.button
                  key={action.id}
                  initial={{ opacity: 0, x: 20, scale: 0.8 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: 20, scale: 0.8 }}
                  transition={{ delay: index * 0.1 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    onAction(action.id);
                    setIsOpen(false);
                  }}
                  className={`flex items-center gap-3 ${action.color} text-white px-4 py-3 rounded-full shadow-lg`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-sm font-medium">{action.label}</span>
                </motion.button>
              );
            })}
          </div>
        )}
      </AnimatePresence>
      
      <motion.button
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(!isOpen)}
        className="w-14 h-14 bg-blue-600 text-white rounded-full shadow-lg flex items-center justify-center"
      >
        <motion.div
          animate={{ rotate: isOpen ? 45 : 0 }}
          transition={{ duration: 0.2 }}
        >
          <PlusCircle className="w-7 h-7" />
        </motion.div>
      </motion.button>
    </div>
  );
};

// Mobile Card Component
const MobileCard = ({ children, className = "", ...props }) => {
  return (
    <motion.div
      whileTap={{ scale: 0.98 }}
      className={`bg-white rounded-2xl shadow-sm border border-gray-100 p-4 ${className}`}
      {...props}
    >
      {children}
    </motion.div>
  );
};

// Main Mobile App Shell
export default function MobileAppShell({ children, currentPage = 'home' }) {
  const [activeTab, setActiveTab] = useState(currentPage);
  const [showSidebar, setShowSidebar] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(3);

  const handleQuickAction = (actionId) => {
    switch (actionId) {
      case 'invoice':
        // Navigate to invoice creation
        window.location.href = '/invoicing?action=create';
        break;
      case 'expense':
        // Open camera for receipt scanning
        // This would integrate with the AI Receipt Processor
        break;
      case 'voice':
        // Activate voice commands
        // This would integrate with the Voice Command Processor
        break;
    }
  };

  const getPageTitle = (page) => {
    const titles = {
      home: 'Dashboard',
      invoices: 'Invoices', 
      reports: 'Reports',
      settings: 'Settings'
    };
    return titles[page] || 'PeakBooks';
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Mobile Header */}
      <MobileHeader
        title={getPageTitle(activeTab)}
        subtitle="Welcome back!"
        onMenuPress={() => setShowSidebar(true)}
        showSearch={activeTab === 'invoices'}
        showNotifications={true}
      />

      {/* Sidebar */}
      <AnimatePresence>
        {showSidebar && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black z-40"
              onClick={() => setShowSidebar(false)}
            />
            
            <motion.div
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              className="fixed left-0 top-0 bottom-0 w-80 bg-white z-50 shadow-xl"
            >
              <div className="p-6">
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
                      <span className="text-white font-bold">PB</span>
                    </div>
                    <div>
                      <h2 className="font-semibold text-gray-900">PeakBooks</h2>
                      <p className="text-sm text-gray-500">Business Suite</p>
                    </div>
                  </div>
                  
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowSidebar(false)}
                  >
                    <X className="w-5 h-5" />
                  </Button>
                </div>
                
                {/* Navigation items would go here */}
                <div className="space-y-2">
                  {/* Add navigation items */}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="px-4 py-6">
        {children}
      </div>

      {/* Bottom Navigation */}
      <MobileNavBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        unreadCount={unreadNotifications}
      />

      {/* Quick Action FAB */}
      <QuickActionFAB onAction={handleQuickAction} />
      
      {/* Mobile-specific styles */}
      <style jsx global>{`
        .safe-area-top {
          padding-top: env(safe-area-inset-top);
        }
        
        .safe-area-bottom {
          padding-bottom: env(safe-area-inset-bottom);
        }
        
        @media (max-width: 768px) {
          body {
            -webkit-overflow-scrolling: touch;
          }
        }
      `}</style>
    </div>
  );
}

// Export components for use in other parts of the app
export { MobileCard, MobileHeader, MobileNavBar, QuickActionFAB };