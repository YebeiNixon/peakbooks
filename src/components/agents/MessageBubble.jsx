import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Button } from "@/components/ui/button";
import { Copy, Zap, CheckCircle2, AlertCircle, Loader2, ChevronRight, Clock, User as UserIcon, BrainCircuit } from 'lucide-react';
import { cn } from "@/lib/utils";
import { useToast } from "@/components/ui/use-toast";

const FunctionDisplay = ({ toolCall }) => {
    const [expanded, setExpanded] = useState(false);
    const { toast } = useToast();
    
    const name = toolCall?.name || 'Function';
    const status = toolCall?.status || 'pending';
    const results = toolCall?.results;
    
    const parsedResults = (() => {
        if (!results) return null;
        try {
            return typeof results === 'string' ? JSON.parse(results) : results;
        } catch {
            return results;
        }
    })();
    
    const isError = status === 'failed' || status === 'error' || (parsedResults?.success === false);
    
    const statusConfig = {
        pending: { icon: Clock, color: 'text-slate-400', text: 'Thinking...' },
        running: { icon: Loader2, color: 'text-slate-500', text: 'Accessing Data...', spin: true },
        in_progress: { icon: Loader2, color: 'text-slate-500', text: 'Accessing Data...', spin: true },
        completed: isError ? 
            { icon: AlertCircle, color: 'text-red-500', text: 'Error' } : 
            { icon: CheckCircle2, color: 'text-green-600', text: 'Analyzed' },
        success: { icon: CheckCircle2, color: 'text-green-600', text: 'Analyzed' },
        failed: { icon: AlertCircle, color: 'text-red-500', text: 'Error' },
        error: { icon: AlertCircle, color: 'text-red-500', text: 'Error' }
    }[status] || { icon: Zap, color: 'text-slate-500', text: '' };
    
    const Icon = statusConfig.icon;
    const formattedName = `Read ${name.replace(/_/g, ' ')}`;
    
    return (
        <div className="mt-2 text-xs">
            <button
                onClick={() => setExpanded(!expanded)}
                className={cn(
                    "flex items-center gap-2 px-3 py-1.5 rounded-lg border transition-all w-full text-left",
                    "hover:bg-slate-50",
                    expanded ? "bg-slate-50 border-slate-300" : "bg-white border-slate-200"
                )}
            >
                <Icon className={cn("h-3 w-3", statusConfig.color, statusConfig.spin && "animate-spin")} />
                <span className="text-slate-700 capitalize">{formattedName}</span>
                {statusConfig.text && (
                    <span className={cn("text-slate-500 ml-auto", isError && "text-red-600")}>
                        {statusConfig.text}
                    </span>
                )}
                {!statusConfig.spin && (toolCall.arguments_string || results) && (
                    <ChevronRight className={cn("h-3 w-3 text-slate-400 transition-transform", 
                        expanded && "rotate-90")} />
                )}
            </button>
            
            {expanded && !statusConfig.spin && (
                <div className="mt-1.5 ml-3 pl-3 border-l-2 border-slate-200 space-y-2 py-2">
                    {toolCall.arguments_string && (
                        <div>
                            <div className="text-xs text-slate-500 mb-1 font-medium">Parameters:</div>
                            <pre className="bg-slate-50 rounded-md p-2 text-xs text-slate-600 whitespace-pre-wrap">
                                {(() => {
                                    try {
                                        return JSON.stringify(JSON.parse(toolCall.arguments_string), null, 2);
                                    } catch {
                                        return toolCall.arguments_string;
                                    }
                                })()}
                            </pre>
                        </div>
                    )}
                    {parsedResults && (
                        <div>
                            <div className="text-xs text-slate-500 mb-1 font-medium">Result:</div>
                            <pre className="bg-slate-50 rounded-md p-2 text-xs text-slate-600 whitespace-pre-wrap max-h-48 overflow-auto">
                                {typeof parsedResults === 'object' ? 
                                    JSON.stringify(parsedResults, null, 2) : parsedResults}
                            </pre>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default function MessageBubble({ message }) {
    const isUser = message.role === 'user';
    const { toast } = useToast();

    return (
        <div className={cn("flex items-start gap-3 w-full", isUser ? "justify-end" : "justify-start")}>
            {!isUser && (
                <div className="w-8 h-8 rounded-full neu-button flex items-center justify-center flex-shrink-0">
                    <BrainCircuit className="w-5 h-5 text-neu-accent" />
                </div>
            )}
            <div className={cn("max-w-[85%] flex flex-col", isUser ? 'items-end' : 'items-start')}>
                <div className={cn(
                    "rounded-2xl px-4 py-2.5 text-sm",
                    isUser 
                        ? "bg-slate-800 text-white neu-card" 
                        : "bg-white border-none neu-card"
                )}>
                    {message.content === '...' ? (
                        <div className="flex items-center gap-2 text-slate-500">
                           <Loader2 className="w-4 h-4 animate-spin" />
                           Thinking...
                        </div>
                    ) : (
                        <ReactMarkdown 
                            className="prose prose-sm prose-slate max-w-none [&>*:first-child]:mt-0 [&>*:last-child]:mb-0"
                            components={{
                                code: ({ inline, className, children, ...props }) => {
                                    const match = /language-(\w+)/.exec(className || '');
                                    return !inline && match ? (
                                        <div className="relative group/code my-2">
                                            <pre className="bg-slate-900 text-slate-100 rounded-lg p-3 overflow-x-auto">
                                                <code className={className} {...props}>{children}</code>
                                            </pre>
                                            <Button
                                                size="icon"
                                                variant="ghost"
                                                className="absolute top-2 right-2 h-6 w-6 opacity-0 group-hover/code:opacity-100 bg-slate-800 hover:bg-slate-700"
                                                onClick={() => {
                                                    navigator.clipboard.writeText(String(children).replace(/\n$/, ''));
                                                    toast({ description: "Code copied to clipboard." });
                                                }}
                                            >
                                                <Copy className="h-3 w-3 text-slate-400" />
                                            </Button>
                                        </div>
                                    ) : (
                                        <code className="px-1 py-0.5 rounded bg-slate-100 text-slate-700 text-xs">
                                            {children}
                                        </code>
                                    );
                                },
                                p: ({ children }) => <p className="my-1 leading-relaxed">{children}</p>,
                                ul: ({ children }) => <ul className="my-1 ml-4 list-disc space-y-1">{children}</ul>,
                                ol: ({ children }) => <ol className="my-1 ml-4 list-decimal space-y-1">{children}</ol>,
                            }}
                        >
                            {message.content}
                        </ReactMarkdown>
                    )}
                </div>
                
                {message.tool_calls?.length > 0 && (
                    <div className="space-y-2 mt-2 w-full max-w-md">
                        {message.tool_calls.map((toolCall, idx) => (
                            <FunctionDisplay key={idx} toolCall={toolCall} />
                        ))}
                    </div>
                )}
            </div>
             {isUser && (
                <div className="w-8 h-8 rounded-full neu-inset flex items-center justify-center flex-shrink-0">
                    <UserIcon className="w-5 h-5 text-neu-text-primary" />
                </div>
            )}
        </div>
    );
}