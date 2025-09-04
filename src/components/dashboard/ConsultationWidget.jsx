import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Phone, Clock, CheckCircle, Send } from "lucide-react";
import { motion } from "framer-motion";
import { ConsultationRequest } from '@/api/entities';
import { useToast } from "@/components/ui/use-toast";

export default function ConsultationWidget({ user, companyProfile, chatHistory }) {
    const [requestMessage, setRequestMessage] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSubmitted, setIsSubmitted] = useState(false);
    const { toast } = useToast();

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!requestMessage.trim() || isSubmitting) return;

        setIsSubmitting(true);
        try {
            await ConsultationRequest.create({
                company_id: user?.company_id,
                company_name: companyProfile?.company_name || 'Unknown Company',
                user_id: user?.id,
                user_name: user?.full_name || 'Unknown User',
                user_email: user?.email,
                request_message: requestMessage,
                chat_history: JSON.stringify(chatHistory || [])
            });

            setIsSubmitted(true);
            toast({
                title: "Call Requested",
                description: "We'll contact you within 24 hours to schedule your consultation.",
            });
        } catch (error) {
            console.error('Failed to submit consultation request:', error);
            toast({
                title: "Request Failed",
                description: "Please try again or contact support directly.",
                variant: "destructive",
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    if (isSubmitted) {
        return (
            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col items-center justify-center h-full text-center p-6"
            >
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                    <CheckCircle className="w-8 h-8 text-green-600" />
                </div>
                <h3 className="text-lg font-semibold text-neu-text-primary mb-2">Request Submitted!</h3>
                <p className="text-neu-text-secondary mb-4">
                    Thank you for your interest. One of our consultants will contact you within 24 hours to schedule your call.
                </p>
                <p className="text-sm text-neu-text-secondary">
                    We'll reach out via email or phone to confirm your preferred time.
                </p>
            </motion.div>
        );
    }

    return (
        <div className="flex flex-col h-full neu-inset p-4 rounded-2xl">
            {/* Header Section */}
            <div className="text-center mb-6">
                <div className="w-12 h-12 bg-neu-accent bg-opacity-20 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Phone className="w-6 h-6 text-neu-accent" />
                </div>
                <h3 className="text-lg font-semibold text-neu-text-primary mb-2">Expert Financial Consultation</h3>
                <p className="text-sm text-neu-text-secondary">
                    Our team of Financial and Strategy Consultants are ready to provide personalized support for your business. Describe your needs below to schedule a call.
                </p>
            </div>

            {/* Features */}
            <div className="space-y-3 mb-6">
                <div className="flex items-center gap-3">
                    <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0" />
                    <span className="text-sm text-neu-text-primary">Certified Financial Consultants</span>
                </div>
                <div className="flex items-center gap-3">
                    <Clock className="w-4 h-4 text-blue-600 flex-shrink-0" />
                    <span className="text-sm text-neu-text-primary">30-60 minute consultation call</span>
                </div>
                <div className="flex items-center gap-3">
                    <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0" />
                    <span className="text-sm text-neu-text-primary">Kenya-specific business advice</span>
                </div>
            </div>

            {/* Request Form */}
            <form onSubmit={handleSubmit} className="flex flex-col flex-grow">
                <div className="flex-grow">
                    <Textarea
                        value={requestMessage}
                        onChange={(e) => setRequestMessage(e.target.value)}
                        placeholder="Describe what you'd like to discuss: financial planning, tax optimization, business growth strategies, compliance, etc."
                        className="w-full h-32 resize-none neu-inset border-0 rounded-2xl"
                        required
                    />
                </div>
                
                <div className="mt-4 pt-4 border-t">
                    <Button 
                        type="submit" 
                        disabled={isSubmitting || !requestMessage.trim()}
                        className="w-full neu-button-interactive py-3 rounded-2xl"
                    >
                        {isSubmitting ? (
                            <>
                                <Phone className="w-4 h-4 mr-2 animate-pulse" />
                                Submitting Request...
                            </>
                        ) : (
                            <>
                                <Send className="w-4 h-4 mr-2" />
                                Schedule Expert Call
                            </>
                        )}
                    </Button>
                </div>
            </form>
        </div>
    );
}