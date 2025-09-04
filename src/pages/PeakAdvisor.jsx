
import React, { useState, useEffect, useRef } from 'react';
import { agentSDK } from "@/agents";
import { User } from "@/api/entities";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import MessageBubble from '../components/agents/MessageBubble';
import { BrainCircuit, Send, Loader2, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const consultantNames = ["Alex", "Jordan", "Taylor", "Casey", "Riley"];

const getFirstName = (fullName) => {
    if (!fullName) return 'there';
    return fullName.split(' ')[0];
};

export default function PeakAdvisorPage({ agentName = "financial_analyst", title = "PeakAdvisor", subtitle = "Your AI-Powered Financial Analyst" }) {
    const [conversation, setConversation] = useState(null);
    const [messages, setMessages] = useState([]);
    const [userInput, setUserInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const scrollAreaRef = useRef(null);

    useEffect(() => {
        const startConversation = async () => {
            try {
                const currentUser = await User.me();
                const conv = await agentSDK.createConversation({
                    agent_name: agentName
                });
                setConversation(conv);
                // Set an initial greeting message from the assistant
                if (conv.messages.length === 0) {
                    const randomConsultant = consultantNames[Math.floor(Math.random() * consultantNames.length)];
                    const userName = getFirstName(currentUser?.full_name);
                    const welcomeMessage = `Hello ${userName}, my name is ${randomConsultant}, and I am your business assistant for today. What can I help you fix or figure out?`;

                     await agentSDK.addMessage(conv, {
                        role: "assistant",
                        content: welcomeMessage
                    });
                }
            } catch (error) {
                console.error("Failed to create conversation:", error);
            }
        };
        startConversation();
    }, [agentName]);
    
    useEffect(() => {
        if (!conversation) return;

        const unsubscribe = agentSDK.subscribeToConversation(conversation.id, (data) => {
            setMessages(data.messages);
            setIsLoading(data.status === 'running');
        });

        return () => unsubscribe();

    }, [conversation]);

    useEffect(() => {
        // Auto-scroll to bottom
        if (scrollAreaRef.current) {
            const viewport = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
            if (viewport) {
                viewport.scrollTop = viewport.scrollHeight;
            }
        }
    }, [messages]);

    const handleSendMessage = async (e) => {
        e.preventDefault();
        if (!userInput.trim() || !conversation || isLoading) return;

        const messageContent = userInput;
        setUserInput('');

        try {
            await agentSDK.addMessage(conversation, {
                role: "user",
                content: messageContent,
            });
        } catch (error) {
            console.error("Failed to send message:", error);
        }
    };

    return (
        <div className="p-4 md:p-6 bg-neu-base min-h-full flex flex-col">
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="neu-card p-6 md:p-8 mb-6"
            >
                <div className="flex items-center gap-4">
                    <div className="w-16 h-16 neu-button rounded-3xl flex items-center justify-center">
                        <BrainCircuit className="w-8 h-8 text-neu-accent" />
                    </div>
                    <div className="flex-1">
                        <div className="flex items-center gap-3">
                            <h1 className="text-3xl md:text-4xl font-bold text-neu-text-primary">
                                {title}
                            </h1>
                        </div>
                        <p className="text-neu-text-secondary text-base md:text-lg mt-1">{subtitle}</p>
                    </div>
                </div>
            </motion.div>

            <Card className="neu-card flex-grow flex flex-col overflow-hidden">
                <CardContent className="p-0 flex-grow flex flex-col">
                    <ScrollArea className="flex-grow p-4 md:p-6" ref={scrollAreaRef}>
                        <AnimatePresence>
                            <div className="space-y-6">
                                {messages.map((msg, index) => (
                                    <motion.div
                                        key={msg.id || index}
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -10 }}
                                        transition={{ duration: 0.3 }}
                                    >
                                        <MessageBubble message={msg} />
                                    </motion.div>
                                ))}
                                {isLoading && messages[messages.length-1]?.role === 'user' && (
                                     <motion.div
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.3 }}
                                    >
                                        <MessageBubble message={{role: 'assistant', content: '...'}} />
                                    </motion.div>
                                )}
                            </div>
                        </AnimatePresence>
                    </ScrollArea>
                    
                    <div className="p-4 border-t-0 neu-inset m-4 rounded-2xl">
                        <form onSubmit={handleSendMessage} className="flex items-center gap-4">
                            <Input
                                value={userInput}
                                onChange={(e) => setUserInput(e.target.value)}
                                placeholder="Ask anything about your business finances - unlimited questions!"
                                className="flex-grow bg-transparent border-none focus-visible:ring-0 focus-visible:ring-offset-0 text-neu-text-primary placeholder:text-neu-text-secondary"
                                disabled={isLoading || !conversation}
                            />
                            <Button type="submit" className="neu-button-interactive rounded-xl" disabled={isLoading || !userInput.trim()}>
                                {isLoading ? (
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                ) : (
                                    <Send className="w-5 h-5" />
                                )}
                            </Button>
                        </form>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
