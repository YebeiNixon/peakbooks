import React from 'react';

class DialogErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error) {
        // Check if it's a Dialog-related error
        if (error?.message?.includes('DialogPortal') || error?.message?.includes('Dialog')) {
            return { hasError: true, error };
        }
        return null;
    }

    componentDidCatch(error, errorInfo) {
        if (error?.message?.includes('DialogPortal')) {
            console.error('Dialog Error caught:', error, errorInfo);
        }
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="p-4 border border-red-200 rounded-lg bg-red-50">
                    <h3 className="text-red-800 font-semibold">Dialog Error</h3>
                    <p className="text-red-600 text-sm">
                        A dialog component failed to render properly. Please refresh the page.
                    </p>
                    <button 
                        onClick={() => this.setState({ hasError: false, error: null })}
                        className="mt-2 px-3 py-1 bg-red-600 text-white rounded text-sm hover:bg-red-700"
                    >
                        Retry
                    </button>
                </div>
            );
        }

        return this.props.children;
    }
}

export default DialogErrorBoundary;