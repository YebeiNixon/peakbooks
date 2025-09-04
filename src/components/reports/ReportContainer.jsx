import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { motion } from 'framer-motion';

export default function ReportContainer({ title, subtitle, children }) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="h-full"
        >
            <Card className="bg-white/80 backdrop-blur-sm shadow-xl rounded-2xl h-full flex flex-col">
                <CardHeader>
                    <CardTitle className="text-xl font-bold text-slate-800">
                        {title}
                    </CardTitle>
                    {subtitle && <CardDescription>{subtitle}</CardDescription>}
                </CardHeader>
                <CardContent className="flex-grow">
                    {children}
                </CardContent>
            </Card>
        </motion.div>
    );
}