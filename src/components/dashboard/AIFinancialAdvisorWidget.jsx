import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, Loader2, MessageSquare } from 'lucide-react';
import { agentSDK } from "@/agents";

const consultantNames = ["Alex", "Jordan", "Taylor", "Casey", "Riley"];

const getFirstName = (fullName) => {
    if (!fullName) return 'there';
    return fullName.split(' ')[0];
};

export default function AIFinancialAdvisorWidget({ 
    invoices = [], 
    expenses = [], 
    transactions = [], 
    customers = [], 
    companyProfile, 
    period, 
    user, 
    onHistoryChange
}) {
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [conversation, setConversation] = useState(null);
    const scrollAreaRef = useRef(null);

    const initializeConversation = useCallback(async () => {
        try {
            const conv = await agentSDK.createConversation({
                agent_name: "financial_analyst"
            });
            setConversation(conv);

            // Add welcome message if no messages exist
            if (!conv.messages || conv.messages.length === 0) {
                const randomConsultant = consultantNames[Math.floor(Math.random() * consultantNames.length)];
                const userName = getFirstName(user?.full_name);
                const welcomeMessage = `Hello ${userName}, my name is ${randomConsultant}, and I am your business assistant for today. What can I help you fix or figure out?`;
                
                await agentSDK.addMessage(conv, {
                    role: "assistant",
                    content: welcomeMessage
                });
            }
        } catch (error) {
            console.error("Failed to initialize conversation:", error);
        }
    }, [user]);

    useEffect(() => {
        initializeConversation();
    }, [initializeConversation]);

    useEffect(() => {
        if (scrollAreaRef.current) {
            const viewport = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
            if (viewport) {
                viewport.scrollTop = viewport.scrollHeight;
            }
        }
    }, [messages]);

    useEffect(() => {
        if (!conversation) return;

        const unsubscribe = agentSDK.subscribeToConversation(conversation.id, (data) => {
            setMessages(data.messages || []);
            setIsLoading(data.status === 'running');
            
            if (onHistoryChange && data.messages) {
                onHistoryChange(data.messages);
            }
        });

        return () => unsubscribe();
    }, [conversation, onHistoryChange]);

    const handleSend = async () => {
        if (!input.trim() || !conversation || isLoading) return;

        const messageText = input;
        setInput('');

        try {
            await agentSDK.addMessage(conversation, {
                role: "user",
                content: messageText
            });
        } catch (error) {
            console.error("Failed to send message:", error);
        }
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const suggestedQuestions = [
        "What was my revenue last month?",
        "Show me my top 5 expenses",
        "How many overdue invoices do I have?",
        "What's my profit margin trend?",
        "Which customers owe me money?"
    ];

    return (
        <div className="flex flex-col h-full max-h-96">
            <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-neu-accent" />
                    <span className="text-sm font-medium text-neu-text-primary">AI Financial Analysis</span>
                </div>
            </div>

            <ScrollArea className="flex-1 neu-inset rounded-xl p-3 mb-3" ref={scrollAreaRef}>
                <div className="space-y-3">
                    {messages.length === 0 ? (
                        <div className="text-center py-4">
                            <p className="text-sm text-neu-text-secondary mb-4">
                                Ask me anything about your business finances. I'm here to help with unlimited analysis!
                            </p>
                            <div className="grid gap-2">
                                {suggestedQuestions.slice(0, 3).map((question, index) => (
                                    <button
                                        key={index}
                                        onClick={() => setInput(question)}
                                        className="text-xs text-neu-accent hover:underline text-left"
                                    >
                                        {question}
                                    </button>
                                ))}
                            </div>
                        </div>
                    ) : (
                        messages.map((message, index) => (
                            <div
                                key={index}
                                className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                            >
                                <div
                                    className={`max-w-[85%] px-3 py-2 rounded-lg text-sm ${
                                        message.role === 'user'
                                            ? 'bg-neu-accent text-white'
                                            : 'neu-button text-neu-text-primary'
                                    }`}
                                >
                                    {message.content}
                                </div>
                            </div>
                        ))
                    )}
                    
                    {isLoading && (
                        <div className="flex justify-start">
                            <div className="neu-button px-3 py-2 rounded-lg text-sm text-neu-text-primary">
                                <Loader2 className="w-4 h-4 animate-spin" />
                            </div>
                        </div>
                    )}
                </div>
            </ScrollArea>

            <div className="flex gap-2">
                <Input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Ask about your business finances..."
                    className="flex-1 neu-inset border-none"
                    disabled={isLoading}
                />
                <Button
                    onClick={handleSend}
                    disabled={isLoading || !input.trim()}
                    className="neu-button-interactive"
                    size="icon"
                >
                    {isLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                        <Send className="w-4 h-4" />
                    )}
                </Button>
            </div>
        </div>
    );
}