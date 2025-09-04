
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Brain, Sparkles, Phone } from "lucide-react";
import AIFinancialAdvisorWidget from './AIFinancialAdvisorWidget';
import ConsultationWidget from './ConsultationWidget';

export default function PeakAdvisorWidget({ invoices, expenses, transactions, customers, companyProfile, period, user }) {
    const [chatHistory, setChatHistory] = useState([]);
    
    return (
        <Card className="neu-card h-full flex flex-col">
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-neu-text-primary">
                    <Sparkles className="w-6 h-6 text-neu-accent" />
                    <span>PeakAdvisor</span>
                </CardTitle>
            </CardHeader>
            <CardContent className="flex-grow">
                <Tabs defaultValue="ai" className="h-full flex flex-col">
                    <TabsList className="grid w-full grid-cols-2 neu-inset p-1 rounded-2xl">
                        <TabsTrigger value="ai" className="data-[state=active]:neu-button data-[state=active]:text-neu-text-primary text-neu-text-secondary rounded-xl transition-all">
                            <Brain className="w-4 h-4 mr-2" />
                            PeakAdvisor Online
                        </TabsTrigger>
                        <TabsTrigger value="consult" className="data-[state=active]:neu-button data-[state=active]:text-neu-text-primary text-neu-text-secondary rounded-xl transition-all">
                            <Phone className="w-4 h-4 mr-2" />
                            Schedule Expert Call
                        </TabsTrigger>
                    </TabsList>
                    <TabsContent value="ai" className="mt-4 flex-grow">
                        <AIFinancialAdvisorWidget 
                            invoices={invoices}
                            expenses={expenses}
                            transactions={transactions}
                            customers={customers}
                            companyProfile={companyProfile}
                            period={period}
                            user={user}
                            onHistoryChange={setChatHistory}
                        />
                    </TabsContent>
                    <TabsContent value="consult" className="mt-4 flex-grow">
                        <ConsultationWidget 
                            companyProfile={companyProfile} 
                            chatHistory={chatHistory}
                        />
                    </TabsContent>
                </Tabs>
            </CardContent>
        </Card>
    );
}
