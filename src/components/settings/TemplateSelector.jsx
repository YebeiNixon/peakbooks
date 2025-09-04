import React from 'react';
import { CheckCircle } from 'lucide-react';

const TemplateSelector = ({ currentTemplate, onSelectTemplate }) => {
    const templates = [
        {
            id: 'classic',
            name: 'Classic',
            description: 'Logo on the left',
            style: { justifyContent: 'flex-start' }
        },
        {
            id: 'modern',
            name: 'Modern',
            description: 'Logo in the center',
            style: { justifyContent: 'center' }
        },
        {
            id: 'bold',
            name: 'Bold',
            description: 'Logo on the right',
            style: { justifyContent: 'flex-end' }
        }
    ];

    return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {templates.map((template) => (
                <div
                    key={template.id}
                    onClick={() => onSelectTemplate(template.id)}
                    className={`cursor-pointer rounded-lg border-2 p-4 transition-all duration-200 relative ${
                        currentTemplate === template.id
                            ? 'border-neu-accent shadow-lg'
                            : 'border-gray-200 hover:border-gray-400'
                    }`}
                >
                    {currentTemplate === template.id && (
                        <CheckCircle className="absolute top-2 right-2 h-5 w-5 text-neu-accent" />
                    )}
                    <div className="h-24 bg-gray-100 rounded-md flex items-center p-4" style={template.style}>
                        <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center text-xs text-gray-500">
                            Logo
                        </div>
                    </div>
                    <div className="mt-4 text-center">
                        <h3 className="font-semibold text-neu-text-primary">{template.name}</h3>
                        <p className="text-sm text-neu-text-secondary">{template.description}</p>
                    </div>
                </div>
            ))}
        </div>
    );
};

export default TemplateSelector;