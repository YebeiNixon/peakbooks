import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Smartphone, 
  Download, 
  Code, 
  Layers, 
  Zap, 
  Shield,
  Globe,
  Users,
  BarChart3,
  FileText,
  CreditCard,
  Settings
} from 'lucide-react';
import { motion } from 'framer-motion';

// This component serves as a blueprint for the native app structure
export default function NativeAppShell() {
  const [activeTab, setActiveTab] = useState('overview');

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="flex items-center justify-center mb-6">
            <div className="w-20 h-20 bg-gradient-to-r from-blue-600 to-purple-600 rounded-3xl flex items-center justify-center">
              <Smartphone className="w-10 h-10 text-white" />
            </div>
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            PeakBooks Native App
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Complete React Native application structure with offline capabilities, 
            voice commands, and native integrations
          </p>
        </motion.div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="structure">App Structure</TabsTrigger>
            <TabsTrigger value="features">Native Features</TabsTrigger>
            <TabsTrigger value="deployment">Deployment</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="mt-8">
            <div className="grid md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Code className="w-5 h-5 text-blue-600" />
                    Technology Stack
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-2">Frontend</h4>
                      <div className="flex flex-wrap gap-2">
                        {['React Native', 'TypeScript', 'Expo', 'React Navigation', 'React Hook Form'].map((tech) => (
                          <Badge key={tech} variant="secondary">{tech}</Badge>
                        ))}
                      </div>
                    </div>
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-2">State Management</h4>
                      <div className="flex flex-wrap gap-2">
                        {['Redux Toolkit', 'RTK Query', 'Async Storage'].map((tech) => (
                          <Badge key={tech} variant="secondary">{tech}</Badge>
                        ))}
                      </div>
                    </div>
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-2">Native Features</h4>
                      <div className="flex flex-wrap gap-2">
                        {['Camera', 'Voice Recognition', 'Biometric Auth', 'Push Notifications'].map((tech) => (
                          <Badge key={tech} variant="secondary">{tech}</Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Zap className="w-5 h-5 text-green-600" />
                    Key Capabilities
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3">
                    {[
                      'Offline-first architecture with sync',
                      'Voice commands for quick actions',
                      'Camera-based receipt scanning',
                      'Biometric authentication',
                      'Real-time push notifications',
                      'Native M-Pesa integration',
                      'Background data synchronization',
                      'Gesture-based navigation'
                    ].map((capability, index) => (
                      <li key={index} className="flex items-center gap-3">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <span className="text-gray-700">{capability}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="structure" className="mt-8">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Layers className="w-5 h-5 text-purple-600" />
                  Application Structure
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="bg-gray-900 text-green-400 p-6 rounded-lg font-mono text-sm overflow-x-auto">
                  <pre>{`
📱 PeakBooksNative/
├── 📁 src/
│   ├── 📁 components/           # Reusable UI components
│   │   ├── 📁 common/          # Buttons, Cards, Forms
│   │   ├── 📁 business/        # Invoice, Expense cards
│   │   └── 📁 charts/          # Chart components
│   ├── 📁 screens/             # App screens/pages
│   │   ├── 📁 auth/           # Login, Register
│   │   ├── 📁 dashboard/      # Main dashboard
│   │   ├── 📁 invoicing/      # Invoice management
│   │   ├── 📁 expenses/       # Expense tracking
│   │   ├── 📁 reports/        # Financial reports
│   │   └── 📁 settings/       # User preferences
│   ├── 📁 navigation/          # Navigation setup
│   │   ├── AppNavigator.tsx   # Main navigator
│   │   ├── TabNavigator.tsx   # Bottom tabs
│   │   └── StackNavigator.tsx # Stack navigation
│   ├── 📁 services/           # API & business logic
│   │   ├── api.ts            # API configuration
│   │   ├── auth.ts           # Authentication
│   │   ├── offline.ts        # Offline sync
│   │   └── voice.ts          # Voice commands
│   ├── 📁 store/             # Redux store
│   │   ├── slices/           # Redux slices
│   │   └── index.ts          # Store configuration
│   ├── 📁 utils/             # Helper functions
│   │   ├── permissions.ts    # Device permissions
│   │   ├── biometric.ts      # Biometric auth
│   │   └── camera.ts         # Camera utilities
│   └── 📁 assets/            # Images, fonts, icons
├── 📁 android/               # Android-specific code
├── 📁 ios/                   # iOS-specific code
├── app.json                  # Expo configuration
├── package.json              # Dependencies
└── README.md                # Setup instructions
                  `}</pre>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="features" className="mt-8">
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                {
                  icon: FileText,
                  title: 'Smart Invoicing',
                  description: 'Create invoices with voice input, camera scanning, and instant M-Pesa payment links',
                  features: ['Voice-to-text invoice creation', 'OCR business card scanning', 'Instant payment links', 'Offline invoice creation']
                },
                {
                  icon: CreditCard,
                  title: 'Expense Management',
                  description: 'Capture receipts with camera, automatic categorization, and GPS location tracking',
                  features: ['Receipt photo capture', 'AI categorization', 'GPS location tagging', 'Mileage tracking']
                },
                {
                  icon: BarChart3,
                  title: 'Real-time Analytics',
                  description: 'Interactive charts, cash flow insights, and business performance metrics',
                  features: ['Touch-interactive charts', 'Swipe-through reports', 'Voice report summaries', 'Export & share']
                },
                {
                  icon: Users,
                  title: 'Team Collaboration',
                  description: 'Multi-user access, approval workflows, and real-time synchronization',
                  features: ['Role-based permissions', 'Push notifications', 'Comment threads', 'Activity timeline']
                },
                {
                  icon: Shield,
                  title: 'Security & Compliance',
                  description: 'Biometric authentication, encrypted data, and KRA compliance features',
                  features: ['Fingerprint/Face ID', 'End-to-end encryption', 'Automated backups', 'Audit trails']
                },
                {
                  icon: Globe,
                  title: 'Offline Capabilities',
                  description: 'Work without internet, automatic sync, and conflict resolution',
                  features: ['Offline data storage', 'Background sync', 'Conflict resolution', 'Queue management']
                }
              ].map((feature, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card className="h-full">
                    <CardHeader>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl flex items-center justify-center">
                          <feature.icon className="w-5 h-5 text-white" />
                        </div>
                        <CardTitle className="text-lg">{feature.title}</CardTitle>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-gray-600 mb-4">{feature.description}</p>
                      <ul className="space-y-2">
                        {feature.features.map((item, itemIndex) => (
                          <li key={itemIndex} className="flex items-center gap-2 text-sm text-gray-700">
                            <div className="w-1.5 h-1.5 bg-blue-500 rounded-full"></div>
                            {item}
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="deployment" className="mt-8">
            <div className="grid md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Download className="w-5 h-5 text-green-600" />
                    Development Setup
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <h4 className="font-semibold mb-2">Prerequisites</h4>
                      <ul className="text-sm space-y-1 text-gray-600">
                        <li>• Node.js 16+</li>
                        <li>• Expo CLI</li>
                        <li>• Android Studio / Xcode</li>
                        <li>• React Native CLI</li>
                      </ul>
                    </div>
                    
                    <div className="bg-gray-900 text-green-400 p-4 rounded-lg font-mono text-sm">
                      <div>npm install -g expo-cli</div>
                      <div>expo init PeakBooksNative</div>
                      <div>cd PeakBooksNative</div>
                      <div>npm start</div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Settings className="w-5 h-5 text-blue-600" />
                    Build & Distribution
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <h4 className="font-semibold mb-2">Android Build</h4>
                      <div className="bg-gray-900 text-green-400 p-3 rounded text-sm font-mono">
                        expo build:android
                      </div>
                    </div>
                    
                    <div>
                      <h4 className="font-semibold mb-2">iOS Build</h4>
                      <div className="bg-gray-900 text-green-400 p-3 rounded text-sm font-mono">
                        expo build:ios
                      </div>
                    </div>
                    
                    <div>
                      <h4 className="font-semibold mb-2">Store Deployment</h4>
                      <ul className="text-sm space-y-1 text-gray-600">
                        <li>• Google Play Console</li>
                        <li>• Apple App Store Connect</li>
                        <li>• Expo Application Services (EAS)</li>
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="mt-12 text-center"
        >
          <Card className="bg-gradient-to-r from-blue-600 to-purple-600 text-white">
            <CardContent className="p-8">
              <h2 className="text-2xl font-bold mb-4">Ready to Build?</h2>
              <p className="text-blue-100 mb-6 max-w-2xl mx-auto">
                This structure provides everything needed to create a world-class native accounting app 
                with offline capabilities, voice commands, and seamless user experience.
              </p>
              <Button 
                size="lg" 
                className="bg-white text-blue-600 hover:bg-gray-100"
              >
                <Download className="w-5 h-5 mr-2" />
                Download Complete Code Package
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}